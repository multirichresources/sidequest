// Transparent pricing estimate. Pure. All inputs come from the user; nothing here is a market rate.
// Money is computed in integer sen (cents) to avoid floating-point drift, returned in RM (2 dp).
//
//   timeValue       = hoursPerJob × hourlyRate
//   directCosts     = sum of per-job expenses
//   overheadPerJob  = sum of monthly expenses ÷ jobsPerMonth
//   expensesPerJob  = directCosts + overheadPerJob            (cash you spend)
//   baseCost        = timeValue + expensesPerJob              (cost incl. paying yourself)
//   proposedPrice   = baseCost ÷ (1 − targetMargin)           (margin is a share of the price)
//   netReturnPerJob = price − expensesPerJob                  (what you keep, incl. your time)
//   effectiveHourly = netReturnPerJob ÷ hoursPerJob
//   monthlyNet      = netReturnPerJob × jobsPerMonth
export const EXPENSE_CATEGORIES = ['material', 'travel', 'equipment', 'software', 'other'];
const c = (rm) => Math.round(Number(rm) * 100);
const rm = (sen) => sen / 100;

export function calculatePricing(input) {
  const hours = Number(input.hoursPerJob), rate = Number(input.hourlyRate), jobs = Number(input.jobsPerMonth);
  const marginPct = Number(input.targetMarginPct);
  const expenses = input.expenses || [];
  const timeValueC = Math.round(hours * rate * 100);
  const directC = expenses.filter((e) => e.kind === 'per-job').reduce((a, e) => a + c(e.amount), 0);
  const monthlyC = expenses.filter((e) => e.kind === 'monthly').reduce((a, e) => a + c(e.amount), 0);
  const overheadC = Math.round(monthlyC / jobs);
  const expensesC = directC + overheadC;
  const baseC = timeValueC + expensesC;
  const proposedC = Math.round((baseC * 100) / (100 - marginPct));
  const hasChosen = input.chosenPrice !== '' && input.chosenPrice != null && Number.isFinite(Number(input.chosenPrice));
  const finalC = hasChosen ? c(input.chosenPrice) : proposedC;
  const netC = finalC - expensesC;
  const warnings = [];
  if (finalC < expensesC) warnings.push('belowExpenses');
  else if (finalC < baseC) warnings.push('belowTimeValue');
  const money = (v) => rm(v);
  // Where the price goes: your time, each kind of direct cost, the shared monthly costs, and what is left as profit.
  // For a price at or above base cost the parts add up exactly to the price; below base cost there is no profit
  // and `shortfall` says by how much the price misses the base cost.
  const byCategory = Object.fromEntries(EXPENSE_CATEGORIES.map((k) => [k, expenses.filter((e) => e.kind === 'per-job' && (EXPENSE_CATEGORIES.includes(e.category) ? e.category : 'other') === k).reduce((a, e) => a + c(e.amount), 0)]));
  const composition = [
    { key: 'timeValue', value: money(timeValueC) },
    ...EXPENSE_CATEGORIES.map((k) => ({ key: k, value: money(byCategory[k]) })),
    { key: 'overhead', value: money(overheadC) },
    { key: 'profit', value: money(Math.max(0, finalC - baseC)) },
  ].filter((x) => x.value > 0);
  return {
    composition, shortfall: money(Math.max(0, baseC - finalC)),
    timeValue: money(timeValueC), directCosts: money(directC), overheadPerJob: money(overheadC), expensesPerJob: money(expensesC),
    baseCost: money(baseC), proposedPrice: money(proposedC), finalPrice: money(finalC), usingChosenPrice: hasChosen,
    netReturnPerJob: money(netC), effectiveHourly: hours > 0 ? Math.round(netC / hours) / 100 : 0, monthlyNet: money(netC * jobs),
    breakEvenPrice: money(expensesC), warnings,
    steps: [
      { key: 'timeValue', params: { hours, rate }, value: money(timeValueC) },
      { key: 'directCosts', params: {}, value: money(directC) },
      { key: 'overhead', params: { monthly: money(monthlyC), jobs }, value: money(overheadC) },
      { key: 'expenses', params: { direct: money(directC), overhead: money(overheadC) }, value: money(expensesC) },
      { key: 'baseCost', params: { timeValue: money(timeValueC), expenses: money(expensesC) }, value: money(baseC) },
      { key: 'proposed', params: { base: money(baseC), margin: Number(input.targetMarginPct) }, value: money(proposedC) },
      { key: 'net', params: { price: money(finalC), expenses: money(expensesC) }, value: money(netC) },
      { key: 'effective', params: { net: money(netC), hours }, value: hours > 0 ? Math.round(netC / hours) / 100 : 0 },
      { key: 'monthly', params: { net: money(netC), jobs }, value: money(netC * jobs) },
    ],
  };
}

// Hourly value of the user's OWN time from their salary: monthly salary ÷ hours worked a month.
// Both numbers come from the user; this is not a market rate. Returns null when either is missing/invalid.
export function hourlyFromSalary(monthlySalary, monthlyHours) {
  const sal = Number(monthlySalary); const hrs = Number(monthlyHours);
  if (monthlySalary === '' || monthlyHours === '' || !Number.isFinite(sal) || !Number.isFinite(hrs) || sal <= 0 || hrs <= 0 || hrs > 744) return null;
  return Math.round((sal / hrs) * 100) / 100;
}
