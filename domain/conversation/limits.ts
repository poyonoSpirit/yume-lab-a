export const limits = {
  input: 2000,
  history: 12000,
  turns: 6,
  outputTokens: 1024,
  timeoutMs: 30_000,
  ipMinute: 10,
  siteMinute: 20,
  siteHour: 60,
  budgetOnlyHour: 75,
  siteDay: 50,
  siteMonth: 500,
} as const;

// Integer microyen at the planning rate of 160 JPY/USD.
export const budget = {
  model: "gemini-3.1-flash-lite",
  monthly: 800_000_000,
  inputRate: 40,
  outputRate: 240,
  maxInput: 1_048_576,
} as const;

export const hold = budget.maxInput * budget.inputRate + limits.outputTokens * budget.outputRate;
