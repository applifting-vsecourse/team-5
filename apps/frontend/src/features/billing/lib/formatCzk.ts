/** "1490" → "1 490 Kč", with the Czech thousands separator. */
export const formatCzk = (amount: number) => `${amount.toLocaleString("cs-CZ")} Kč`
