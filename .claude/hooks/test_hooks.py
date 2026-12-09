#!/usr/bin/env python3
"""Fundly's cases for guard_one_way_doors.py (adapted from phuryn/product-engineering guardrail-hooks).

Pipes sample PreToolUse JSON into the guard and checks what it decides: every one-way door must ask,
and the look-alikes (feature-branch pushes, dry runs, branch names containing "main") must pass.
Run after every edit to the hook:  python3 .claude/hooks/test_hooks.py
"""
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
GUARD = os.path.join(HERE, "guard_one_way_doors.py")


def run(command, cwd):
    payload = {"session_id": "test", "cwd": cwd, "hook_event_name": "PreToolUse", "tool_name": "Bash",
               "tool_input": {"command": command, "description": "test"}}
    env = {k: v for k, v in os.environ.items() if k not in ("ONE_WAY_DOORS_CONFIG", "ONE_WAY_DOORS_MODE")}
    p = subprocess.run([sys.executable, GUARD], input=json.dumps(payload), capture_output=True,
                       encoding="utf-8", env=env, cwd=cwd)
    decision = json.loads(p.stdout)["hookSpecificOutput"]["permissionDecision"] if p.stdout.strip() else None
    return p.returncode, decision


def repo_on(branch):
    d = tempfile.mkdtemp(prefix="guard-repo-")
    os.makedirs(os.path.join(d, ".git"))
    with open(os.path.join(d, ".git", "HEAD"), "w", encoding="utf-8") as fh:
        fh.write(f"ref: refs/heads/{branch}\n")
    return d


def main():
    on_feature, on_main = repo_on("retirement-planner"), repo_on("main")
    cases = [  # (name, command, cwd, expected decision)
        ("canary answers", "true guard-canary", on_feature, "ask"),
        ("push to main asks", "git push origin main", on_feature, "ask"),
        ("push HEAD:main asks", "git push origin HEAD:main", on_feature, "ask"),
        ("push -u main asks", "git push -u origin main", on_feature, "ask"),
        ("chained ff-merge and push asks", "git checkout main && git merge --ff-only retirement-planner && git push origin main", on_feature, "ask"),
        ("bare push while on main asks", "git push", on_main, "ask"),
        ("bare push -q origin while on main asks", "git push -q origin", on_main, "ask"),
        ("gh pr merge asks", "gh pr merge 12 --squash", on_feature, "ask"),
        ("production wrangler deploy asks", "npx wrangler deploy", on_feature, "ask"),
        ("feature-branch push passes", "git push -q origin retirement-planner", on_feature, None),
        ("bare push on a feature branch passes", "git push", on_feature, None),
        ("branch named like main passes", "git push origin main-fix", on_feature, None),
        ("branch ending in /main passes", "git push origin feature/main", on_feature, None),
        ("fetch of main passes", "git fetch origin main && git log origin/main --oneline -1", on_feature, None),
        ("wrangler dry run passes", "npx wrangler deploy --dry-run", on_feature, None),
        ("wrangler preview passes", "npx wrangler preview", on_feature, None),
        ("heredoc that only mentions a push passes", "cat > notes.md <<'EOF'\nthen: git push origin main\nEOF", on_feature, None),
        ("ordinary command passes", "npm run build", on_feature, None),
    ]
    failed = 0
    for name, cmd, cwd, want in cases:
        code, got = run(cmd, cwd)
        ok = code == 0 and got == want
        failed += not ok
        print(("PASS " if ok else "FAIL ") + f"{name}: exit {code}, decision {got}, expected {want}")
    print(f"{len(cases) - failed}/{len(cases)} passed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
