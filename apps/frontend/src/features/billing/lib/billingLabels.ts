// "2027-01" → "leden 2027"
export const monthLabel = (month: string) =>
  new Date(`${month}-01T12:00:00Z`).toLocaleDateString("cs-CZ", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })

export const activeClientsLabel = (count: number) =>
  count === 1
    ? "1 aktivní klient"
    : count >= 2 && count <= 4
      ? `${count} aktivní klienti`
      : `${count} aktivních klientů`

// 2027-01-02T09:15Z → "2. 1. 2027"
export const dateLabel = (date: Date) =>
  date.toLocaleDateString("cs-CZ", { timeZone: "Europe/Prague" })
