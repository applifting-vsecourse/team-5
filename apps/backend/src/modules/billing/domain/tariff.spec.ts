import {
  monthInAppZone,
  monthlyAmountCzk,
  previousMonth,
  tariffPricing,
  toTrainerTariff,
} from '@/modules/billing/domain/tariff';

describe('trainer tariff (#392)', () => {
  it.each([
    [0, 0],
    [3, 0],
    [4, 49],
    [10, 343],
    [33, 1470],
    [34, 1490],
    [50, 1490],
  ])('%i active clients cost %i Kč a month', (activeClients, amount) => {
    expect(monthlyAmountCzk(activeClients)).toBe(amount);
  });

  it('returns the rules alongside the amount so every screen shows the same numbers', () => {
    expect(toTrainerTariff('2027-01', 10)).toEqual({
      month: '2027-01',
      activeClients: 10,
      amountCzk: 343,
      freeActiveClients: 3,
      pricePerActiveClientCzk: 49,
      monthlyCapCzk: 1490,
    });
  });

  it('publishes the price list with the 10-client example for the ceník (#394)', () => {
    expect(tariffPricing()).toEqual({
      freeActiveClients: 3,
      pricePerActiveClientCzk: 49,
      monthlyCapCzk: 1490,
      example: { activeClients: 10, amountCzk: 343 },
    });
  });

  it('puts a moment into the month it is in Prague, not in UTC', () => {
    // 00:30 on 1 February in Prague is still 31 January in UTC.
    expect(monthInAppZone(new Date('2027-01-31T23:30:00Z'))).toBe('2027-02');
    expect(monthInAppZone(new Date('2027-01-31T22:30:00Z'))).toBe('2027-01');
    // Summer time: UTC+2.
    expect(monthInAppZone(new Date('2027-06-30T22:30:00Z'))).toBe('2027-07');
  });

  it('finds the month before, across a year boundary', () => {
    expect(previousMonth('2027-01')).toBe('2026-12');
    expect(previousMonth('2027-03')).toBe('2027-02');
    expect(previousMonth('2027-11')).toBe('2027-10');
  });
});
