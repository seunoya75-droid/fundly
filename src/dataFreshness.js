// When the hand-maintained tables were last refreshed, and when they stop being trustworthy.
// The annual data-refresh task bumps these together with the numbers (see "Data refresh" in CLAUDE.md).
// A test fails once the calendar passes the last year the tables cover, so a missed refresh is loud.

// Tax-year tables (brackets, deductions, SS bend points, IRMAA, limits) are the announced 2027 figures.
export const RETIREMENT_DATA_YEAR = 2027;
// College Board "Trends in College Pricing" cost-of-attendance for the 2026-27 school year.
export const COLLEGE_DATA_YEAR = 2026;
// State 529 deduction/credit rules (Tax Foundation & savingforcollege.com) are calendar-year 2026 figures.
export const STATE_TAX_DATA_YEAR = 2026;

// Retirement figures are for tax year RETIREMENT_DATA_YEAR, so they go stale when the next year begins.
// College costs are for the school year starting in COLLEGE_DATA_YEAR; the next College Board release arrives
// each fall, so they go stale from the January after the following school year starts.
// State 529 rules index on January 1, so they go stale once STATE_TAX_DATA_YEAR passes.
export const retirementStale = (now = new Date()) => now.getFullYear() > RETIREMENT_DATA_YEAR;
export const collegeStale = (now = new Date()) => now.getFullYear() > COLLEGE_DATA_YEAR + 1;
export const stateTaxStale = (now = new Date()) => now.getFullYear() > STATE_TAX_DATA_YEAR;
