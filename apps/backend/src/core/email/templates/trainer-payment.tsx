import * as React from 'react';
import { Button, Heading, Hr, Section, Text } from 'react-email';
import { EMAIL_THEME, EmailLayout } from './components/email-layout';

// Confirmation of a simulated tariff payment (#393): sent for a successful
// attempt and for a declined one, so the trainer knows the month is unpaid.
export interface TrainerPaymentEmailProps {
  succeeded: boolean;
  recipientName: string;
  // "prosinec 2026"
  monthLabel: string;
  activeClients: number;
  // "294 Kč"
  amountLabel: string;
  accountUrl: string;
}

export const getTrainerPaymentSubject = ({
  succeeded,
  monthLabel,
}: Pick<TrainerPaymentEmailProps, 'succeeded' | 'monthLabel'>): string =>
  succeeded
    ? `Platba za ${monthLabel} proběhla`
    : `Platba za ${monthLabel} se nezdařila`;

const textStyle = {
  color: EMAIL_THEME.colors.foreground,
  fontSize: '16px',
  lineHeight: '24px',
  marginTop: '16px',
  marginBottom: 0,
};

const rowLabelStyle = {
  color: EMAIL_THEME.colors.mutedForeground,
  fontSize: '14px',
  lineHeight: '20px',
  margin: 0,
};

const rowValueStyle = {
  color: EMAIL_THEME.colors.foreground,
  fontSize: '16px',
  fontWeight: 700,
  lineHeight: '24px',
  margin: '0 0 12px 0',
};

export const TrainerPaymentEmail = ({
  succeeded = true,
  recipientName = 'Marek',
  monthLabel = 'prosinec 2026',
  activeClients = 9,
  amountLabel = '294 Kč',
  accountUrl = 'https://trainloop.app/account',
}: TrainerPaymentEmailProps): React.JSX.Element => (
  <EmailLayout preview={getTrainerPaymentSubject({ succeeded, monthLabel })}>
    <Heading
      style={{
        color: EMAIL_THEME.colors.foreground,
        fontSize: '24px',
        fontWeight: 700,
        letterSpacing: '-0.025em',
        margin: 0,
      }}
    >
      {succeeded ? 'Platba proběhla' : 'Platba se nezdařila'}
    </Heading>
    <Text style={textStyle}>
      Dobrý den, {recipientName},{' '}
      {succeeded
        ? `děkujeme, tarif za ${monthLabel} je zaplacený.`
        : `platbu za ${monthLabel} se nepodařilo provést. Měsíc zůstává nezaplacený, platbu můžete zopakovat v Účtu.`}
    </Text>
    <Section
      style={{
        backgroundColor: EMAIL_THEME.colors.muted,
        border: `1px solid ${EMAIL_THEME.colors.border}`,
        borderRadius: '8px',
        padding: '16px 16px 4px 16px',
        margin: '24px 0',
      }}
    >
      <Text style={rowLabelStyle}>Měsíc</Text>
      <Text style={rowValueStyle}>{monthLabel}</Text>
      <Text style={rowLabelStyle}>Aktivní klienti</Text>
      <Text style={rowValueStyle}>{activeClients}</Text>
      <Text style={rowLabelStyle}>Částka</Text>
      <Text style={rowValueStyle}>{amountLabel}</Text>
    </Section>
    {!succeeded && (
      <Section style={{ textAlign: 'center', margin: '24px 0' }}>
        <Button
          href={accountUrl}
          style={{
            backgroundColor: EMAIL_THEME.colors.primary,
            color: EMAIL_THEME.colors.primaryForeground,
            borderRadius: '8px',
            padding: '14px 24px',
            fontWeight: 600,
            textDecoration: 'none',
            display: 'inline-block',
            fontSize: '16px',
          }}
        >
          Zkusit zaplatit znovu
        </Button>
      </Section>
    )}
    <Hr style={{ borderColor: EMAIL_THEME.colors.border, margin: '24px 0' }} />
    <Text
      style={{
        color: EMAIL_THEME.colors.mutedForeground,
        fontSize: '12px',
        lineHeight: '20px',
        margin: 0,
      }}
    >
      Jde o ukázkovou platbu, žádné peníze se nestrhly.
    </Text>
  </EmailLayout>
);

export default TrainerPaymentEmail;
