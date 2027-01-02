import { PaymentController } from '@/modules/billing/controllers/payment.controller';

describe('PaymentController (#393)', () => {
  it('limits payment attempts to 5 a minute, since each one can send an email', () => {
    expect(
      Reflect.getMetadata(
        'THROTTLER:LIMITdefault',
        PaymentController.prototype.pay,
      ),
    ).toBe(5);
    expect(
      Reflect.getMetadata(
        'THROTTLER:TTLdefault',
        PaymentController.prototype.pay,
      ),
    ).toBe(60_000);
  });
});
