import { PricingController } from '@/modules/billing/controllers/pricing.controller';
import { toTrainerTariff } from '@/modules/billing/domain/tariff';

describe('PricingController (#394)', () => {
  it('serves the same rules the trainer’s tariff in Účet uses', () => {
    const pricing = new PricingController().getPricing();
    const tariff = toTrainerTariff('2027-01', pricing.example.activeClients);

    expect(pricing).toEqual({
      freeActiveClients: tariff.freeActiveClients,
      pricePerActiveClientCzk: tariff.pricePerActiveClientCzk,
      monthlyCapCzk: tariff.monthlyCapCzk,
      example: { activeClients: 10, amountCzk: tariff.amountCzk },
    });
    expect(pricing.example.amountCzk).toBe(343);
  });
});
