export const billingKeys = {
  all: () => ["billing"] as const,
  tariff: () => [...billingKeys.all(), "tariff"] as const,
  statement: () => [...billingKeys.all(), "statement"] as const,
  pricing: () => [...billingKeys.all(), "pricing"] as const,
}
