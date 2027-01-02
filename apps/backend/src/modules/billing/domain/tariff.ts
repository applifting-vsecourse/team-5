import { APP_TIME_ZONE } from '@/modules/dog/domain/calendar-date';

// Trainer tariff (#392, PO feedback FB2): only the trainer pays, for the
// clients they actively worked with in a calendar month. The ceník (#394)
// must show the same numbers, so they live in one place.
const FREE_ACTIVE_CLIENTS = 3;
const PRICE_PER_ACTIVE_CLIENT_CZK = 49;
const MONTHLY_CAP_CZK = 1490;

export type TrainerTariff = {
  // Calendar month in the app time zone, "YYYY-MM".
  month: string;
  activeClients: number;
  amountCzk: number;
  freeActiveClients: number;
  pricePerActiveClientCzk: number;
  monthlyCapCzk: number;
};

export const monthlyAmountCzk = (activeClients: number): number =>
  Math.min(
    Math.max(activeClients - FREE_ACTIVE_CLIENTS, 0) *
      PRICE_PER_ACTIVE_CLIENT_CZK,
    MONTHLY_CAP_CZK,
  );

// The month a moment belongs to for the people using the app: work done at
// 00:30 on 1 February in Prague counts for February, although it is still
// January in UTC.
export const monthInAppZone = (now: Date = new Date()): string =>
  // en-CA formats as YYYY-MM.
  new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
  }).format(now);

// Public price list for the ceník (#394). The example trainer has 10 active
// clients (sprint 6 brief); its amount is computed, never written by hand.
const EXAMPLE_ACTIVE_CLIENTS = 10;

export type TariffPricing = {
  freeActiveClients: number;
  pricePerActiveClientCzk: number;
  monthlyCapCzk: number;
  example: { activeClients: number; amountCzk: number };
};

export const tariffPricing = (): TariffPricing => ({
  freeActiveClients: FREE_ACTIVE_CLIENTS,
  pricePerActiveClientCzk: PRICE_PER_ACTIVE_CLIENT_CZK,
  monthlyCapCzk: MONTHLY_CAP_CZK,
  example: {
    activeClients: EXAMPLE_ACTIVE_CLIENTS,
    amountCzk: monthlyAmountCzk(EXAMPLE_ACTIVE_CLIENTS),
  },
});

export const toTrainerTariff = (
  month: string,
  activeClients: number,
): TrainerTariff => ({
  month,
  activeClients,
  amountCzk: monthlyAmountCzk(activeClients),
  freeActiveClients: FREE_ACTIVE_CLIENTS,
  pricePerActiveClientCzk: PRICE_PER_ACTIVE_CLIENT_CZK,
  monthlyCapCzk: MONTHLY_CAP_CZK,
});

// The month before `month`: "2027-01" → "2026-12". A trainer pays for a
// month once it has ended (#393), like usage-based services bill in arrears.
export const previousMonth = (month: string): string => {
  const [year, monthNumber] = month.split('-').map(Number);
  return monthNumber === 1
    ? `${year - 1}-12`
    : `${year}-${String(monthNumber - 1).padStart(2, '0')}`;
};
