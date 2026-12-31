export const limits = {
  input: 2000,
  history: 12000,
  turns: 6,
  outputTokens: 1024,
  timeoutMs: 30_000,
  userMinute: 3,
  userDay: 10,
  siteDay: 50,
  siteMonth: 500,
} as const;
