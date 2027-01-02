#!/usr/bin/env python3
"""30 test households, taxed by a second calculator written from official figures (it imports nothing from src/).
Fundly supplies the cash flows (withdrawals, Social Security, pension); this file recomputes the first-year taxes
on them and compares. Usage: python3 scripts/households.py [report.md]"""
import json, math, subprocess, sys, pathlib

# ── Federal, tax year 2027: Rev. Proc. 2026-35 (brackets, deduction, gains); IRC 86 (Social Security), 151(d)
# (senior deduction), 1411 (NIIT), 72(t) (early withdrawals). CMS 2027 IRMAA. SSA 2027 wage base.
BR = {"s": [(0,.10),(12800,.12),(52025,.22),(109125,.24),(208325,.32),(264550,.35),(661375,.37)],
      "j": [(0,.10),(25600,.12),(104050,.22),(218250,.24),(416650,.32),(529100,.35),(793650,.37)]}
STD, EXTRA65 = {"s": 16600, "j": 33200}, {"s": 2100, "j": 1700}
GAINS = {"s": (51050, 563200), "j": (102100, 633600)}
SSB = {"s": (25000, 34000), "j": (32000, 44000)}
IRMAA_AT = {"s": [112000,141000,177000,212000,500000], "j": [224000,282000,354000,424000,750000]}
IRMAA_MO = [83.7+15.4, 209.4+39.7, 335+64, 460.6+88.3, 502.4+96.4]
WAGE_BASE = 192300

def tax_by(table, x):
    return sum((min(x, table[i+1][0] if i+1 < len(table) else math.inf) - lo) * r
               for i, (lo, r) in enumerate(table) if x > lo)

def federal(k, ordinary, gains, interest, ss, ages):
    other = ordinary + gains
    prov, (b1, b2) = other + 0.5*ss, SSB[k]
    if prov <= b1: tss = 0
    elif prov <= b2: tss = min(0.5*(prov-b1), 0.5*ss)
    else: tss = min(0.85*ss, 0.85*(prov-b2) + min(0.5*ss, 0.5*(b2-b1)))
    agi = other + tss
    old = sum(a >= 65 for a in ages)
    ded = STD[k] + EXTRA65[k]*old + old*max(0, 6000 - 0.06*max(0, agi - (75000 if k == "s" else 150000)))
    ord_ti = max(0, agi - gains - ded)
    g = max(0, gains - max(0, ded - (agi - gains)))
    lo, hi = GAINS[k]
    band = lambda a, b: max(0, min(ord_ti+g, b) - max(ord_ti, a))
    niit = 0.038 * min(gains + interest, max(0, agi - (200000 if k == "s" else 250000)))
    std = STD[k] + EXTRA65[k]*old
    return dict(tax=tax_by(BR[k], ord_ti) + .15*band(lo, hi) + .2*band(hi, math.inf) + niit,
                agi=agi, tss=tss, ti=max(0, agi - ded), std=std, senior=ded - std)

# ── States: the newest published figures (2027 brackets for Colorado), applied to 2027 income as Fundly does.
def mn(h):  # DOR 2026 inflation-adjusted amounts; Minn. Stat. 290.0123 and 290.0132 subd. 26
    k, f = h["k"], h["fed"]
    thr = 86410 if k == "s" else 110780
    keep = min(1, 0.1*math.ceil(max(0, f["agi"]-thr)/4000))
    old = sum(a >= 65 for a in h["ages"])
    std = (15300 if k == "s" else 30600) + old*(2000 if k == "s" else 1600)
    over1 = max(0, min(f["agi"], 337800) - 244400); over2 = max(0, f["agi"] - 337800)
    std -= min(0.8*std, 0.03*over1 + 0.10*over2)
    ti = max(0, f["agi"] - f["tss"]*(1-keep) - std)
    br = {"s": [(0,.0535),(33310,.068),(109430,.0785),(203150,.0985)], "j": [(0,.0535),(48700,.068),(193480,.0785),(337930,.0985)]}
    return tax_by(br[k], ti)

def co(h):  # DR 0104 / 0104AD; C.R.S. 39-22-104(4)(f): 4.4% of federal taxable income less the age-capped subtraction
    f, sub = h["fed"], 0
    for p in h["people"]:
        tss = f["tss"] * p["ss"] / h["ss"] if h["ss"] else 0
        inc = p["draw"] + p["pension"]
        cap = 24000 if p["age"] >= 65 else 20000 if p["age"] >= 55 else 0
        if not cap: continue
        limit = 75000 if h["k"] == "s" else 95000
        if p["age"] >= 65 or f["agi"] <= limit: sub += tss + min(inc, max(0, cap - tss))
        else: sub += min(cap, tss + inc)
    std = f["std"]
    if f["agi"] > 300000: std = min(std, 1000 if h["k"] == "s" else 2000)  # Proposition MM addback, 2026 on
    ti = max(0, f["agi"] - std - f["senior"] - sub)
    # 2027 (Amendment 87, Legislative Council ballot book): same dollar brackets for every filer, never indexed
    tax, lo = 0, 0
    for hi, rate in ((25000, .037), (100000, .042), (500000, .044), (750000, .074), (1000000, .079), (float("inf"), .084)):
        tax += max(0, min(ti, hi) - lo) * rate
        lo = hi
    return tax

def pa(h):  # PA-40: 3.07% of pay (including your own plan and IRA contributions), interest, dividends and gains
    early = sum(p["draw"] for p in h["people"] if p["age"] < 59.5)  # cost recovery ignored: all treated as taxable
    return 0.0307 * (h["wages"] + h["gains"] + h["interest"] + early)

def il(h):  # IL-1040 and Pub 120: retirement income and Social Security subtracted; $2,925 exemption, $1,000 at 65
    agi = h["fed"]["agi"]
    base = agi - h["fed"]["tss"] - sum(p["draw"] + p["pension"] for p in h["people"])
    exempt = sum(2925 + (1000 if p["age"] >= 65 else 0) for p in h["people"])
    if agi > (250000 if h["k"] == "s" else 500000): exempt = 0
    return 0.0495 * max(0, base - exempt)

def fl(h): return 0

def ca(h):  # FTB 2026 rate schedules and credits (Tax News, Oct 2026); FTB 3805P 2.5% on early withdrawals
    f, k = h["fed"], h["k"]
    ti = max(0, f["agi"] - f["tss"] - (5900 if k == "s" else 11800))
    br = {"s": [(0,.01),(11456,.02),(27157,.04),(42861,.06),(59498,.08),(75197,.093),(384109,.103),(460927,.113),(768213,.123),(1000000,.133)],
          "j": [(0,.01),(22912,.02),(54314,.04),(85722,.06),(118996,.08),(150394,.093),(768218,.103),(921854,.113),(1000000,.123),(1536426,.133)]}
    credits = sum(158*(2 if a >= 65 else 1) for a in h["ages"])
    limit = 260778 if k == "s" else 521561
    if f["agi"] > limit: credits = max(0, credits - 6*math.ceil((f["agi"]-limit)/2500)*sum(2 if a >= 65 else 1 for a in h["ages"]))
    early = sum(p["draw"] for p in h["people"] if p["age"] < 59.5)
    return max(0, tax_by(br[k], ti) - credits) + 0.025*early

STATES = dict(MN=mn, CO=co, PA=pa, IL=il, FL=fl, CA=ca)

def person(age, retAge=None, **kw): return dict(age=age, retAge=retAge or age, **kw)
def households():
    out = []
    for i, st in enumerate(STATES):
        order = ["conv", "smart", "prop"][i % 3]
        out += [
            dict(id=f"{st}-1", state=st, kind="Single, 67, modest", spend=45000,
                 people=[person(67, preTax=600000, ssPia=2200, claimAge=67)]),
            dict(id=f"{st}-2", state=st, kind="Couple, 66 and 64, pension", spend=90000, order=order,
                 people=[person(66, preTax=900000, ssPia=2600, claimAge=66, pension=1000, pensionAge=65),
                         person(64, preTax=300000, ssPia=1400, claimAge=62 if i % 2 else 67)]),
            dict(id=f"{st}-3", state=st, kind="Single, 76, high income", spend=220000,
                 people=[person(76, preTax=3000000, taxable=800000, ssPia=3800, claimAge=70, pension=4000, pensionAge=65)]),
            dict(id=f"{st}-4", state=st, kind="Single, 57, early retiree", spend=55000, order=order,
                 people=[person(57, preTax=900000, taxable=[0, 300000, 20000][i % 3], ssPia=2000, claimAge=67)]),
            dict(id=f"{st}-5", state=st, kind="Couple, one retired at 63, one working", spend=80000,
                 people=[person(63, preTax=800000, ssPia=2400, claimAge=62),
                         person(55, 62, preTax=400000, income=120000, defPct=10, ssPia=1800, claimAge=67)]),
        ]
    # Two cases past income limits that the thirty above don't reach.
    out += [
        dict(id="CA-6", state="CA", kind="Single, 76, above the credit phase-out", spend=260000,
             people=[person(76, preTax=4000000, taxable=800000, ssPia=3800, claimAge=70, pension=4000, pensionAge=65)]),
        dict(id="FL-6", state="FL", kind="Couple, both 68, senior deduction phasing out", spend=150000,
             people=[person(68, preTax=2000000, ssPia=3000, claimAge=67), person(68, preTax=800000, ssPia=2000, claimAge=67)]),
    ]
    return out

# A retiree already collecting is entered by the check they get now: ssPia x the factor (3,800 x 1.24 = 4,712 a month).
FACTOR = {62: .70, 63: .75, 64: .80, 65: 1-2/15, 66: 1-1/15, 67: 1, 68: 1.08, 69: 1.16, 70: 1.24}

def check(h, c):
    k = "j" if len(h["people"]) == 2 else "s"
    retired = [p["retAge"] <= p["age"] for p in h["people"]]
    # Who the household withdrawal comes from: penalty-free (59½+) money first, then the rest, by balance.
    bal = [p["preTax"] for p in h["people"]]; rmd = [b/{76: 23.7}.get(p["age"], math.inf) for b, p in zip(bal, h["people"])]
    take, left = [min(c["wP"], r) for r in rmd], c["wP"] - min(c["wP"], sum(rmd))
    for test in (lambda p: p["age"] >= 59.5, lambda p: True):
        room = [(bal[i]-take[i]) if test(p) else 0 for i, p in enumerate(h["people"])]
        if left > 0 and sum(room) > 0:
            share = min(1, left/sum(room)); take = [t + r*share for t, r in zip(take, room)]; left -= sum(room)*share
    ss = [p["ssPia"]*12*FACTOR[p["claimAge"]] if p["age"] >= p["claimAge"] else 0 for p in h["people"]]
    pens = [p.get("pension", 0)*12 if p["age"] >= p.get("pensionAge", 65) and retired[i] else 0 for i, p in enumerate(h["people"])]
    wages = sum(p.get("income", 0) for i, p in enumerate(h["people"]) if not retired[i])
    deferred = sum(p.get("income", 0)*p.get("defPct", 0)/100 for i, p in enumerate(h["people"]) if not retired[i])
    taxable = sum(p.get("taxable", 0) for p in h["people"]) + h.get("joint", 0)
    stay = taxable - c["wX"]
    gains, interest = 0.25*c["wX"] + 0.015*stay, 0.005*stay
    ages = [p["age"] for p in h["people"]]
    fed = federal(k, wages - deferred + sum(pens) + c["wP"] + interest, gains, interest, sum(ss), ages)
    state = STATES[h["state"]](dict(k=k, fed=fed, ages=ages, ss=sum(ss), gains=gains, interest=interest, wages=wages,
        people=[dict(age=p["age"], ss=ss[i], pension=pens[i], draw=take[i]) for i, p in enumerate(h["people"])]))
    penalty = 0.10*sum(take[i] for i, p in enumerate(h["people"]) if p["age"] < 59.5)
    tier = sum(fed["agi"]/1.025**2 > t for t in IRMAA_AT[k])
    irmaa = (IRMAA_MO[tier-1]*12 if tier else 0) * sum(a >= 65 and retired[i] for i, a in enumerate(ages))
    fica = sum(min(p.get("income", 0), WAGE_BASE)*.062 + p.get("income", 0)*.0145 for i, p in enumerate(h["people"]) if not retired[i])
    cash = wages - deferred - fica + sum(ss) + sum(pens) + c["wP"] + c["wR"] + c["wX"] - fed["tax"] - c["stateTax"] - penalty
    return {"Social Security": (sum(ss), c["ss"]), "Pension": (sum(pens), c["pension"]), "Federal tax": (fed["tax"], c["fedTax"]),
            "State tax": (state, c["stateTax"]), "Early penalty": (penalty, c["penalty"]), "IRMAA": (irmaa, c["irmaa"]),
            "FICA": (fica, c["fica"]), "Cash covers spending": (cash, c["need"] + c["surplus"] - c["shortfall"])}

WHY = {
    ("PA", "State tax"): "Fundly treats withdrawals before 60 as taxable; the return taxes them before 59½ and only above what was already taxed.",
}

def main():
    hs = households()
    for h in hs:
        for p in h["people"]:
            p.setdefault("taxable", 0)
    cf = json.loads(subprocess.run(["node", str(pathlib.Path(__file__).with_name("households.mjs"))],
                    input=json.dumps(hs), capture_output=True, text=True, check=True).stdout)
    rows, diffs = [], []
    for h, c in zip(hs, cf):
        res = check(h, c)
        for name, (want, got) in res.items():
            if abs(got - want) > 2: diffs.append((h["id"], name, want, got, WHY.get((h["state"], name), "UNEXPLAINED")))
        rows.append((h, c, res))
    total = sum(len(r[2]) for r in rows)
    lines = [f"{len(hs)} households, {total} comparisons, {total-len(diffs)} within $2, {len(diffs)} different."]
    lines += ["", "## Households", "", "| ID | Household | Order | Spending | Balances (pre-tax / taxable) | Federal: expected / Fundly | State: expected / Fundly |", "|---|---|---|---|---|---|---|"]
    for h, c, res in rows:
        bal = f"{sum(p['preTax'] for p in h['people']):,} / {sum(p['taxable'] for p in h['people']):,}"
        fed, st = res["Federal tax"], res["State tax"]
        lines.append(f"| {h['id']} | {h['kind']} | {h.get('order','conv')} | {h['spend']:,} | {bal} | {fed[0]:,.0f} / {fed[1]:,.0f} | {st[0]:,.0f} / {st[1]:,.0f} |")
    lines += ["", "## Differences", "", "| ID | Item | Expected | Fundly | $ | % | Why |", "|---|---|---|---|---|---|---|"]
    for i, n, w, g, why in diffs:
        lines.append(f"| {i} | {n} | {w:,.0f} | {g:,.0f} | {g-w:+,.0f} | {(g-w)/w*100 if w else 0:+.1f}% | {why} |")
    print(lines[0]); print("\n".join(lines[-len(diffs):]) if diffs else "")
    if len(sys.argv) > 1:
        head = """# 30 households checked against a second calculator, Dec 24, 2026

`python3 scripts/households.py <this file>` rebuilds it. The second calculator is written from the 2027 federal
figures (Rev. Proc. 2026-35, CMS IRMAA, SSA) and 2026 state figures, and imports nothing from `src/`. Fundly supplies
how much it withdraws; the check is the tax, benefits and cash on those amounts, in the first year only. Both assume
the same gains share (25%), dividends (1.5%), interest (0.5%) and IRMAA lookback estimate. The same person wrote much
of Fundly and this check, so a CPA checking a few households would be the truly independent test.

"""
        pathlib.Path(sys.argv[1]).write_text(head + "\n".join(lines) + "\n")

main()
