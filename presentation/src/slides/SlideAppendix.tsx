import { Clock, KeyRound, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  DEMO_CREDENTIALS,
  ENVIRONMENTS,
  INVITE_CODE,
  TIMING_PLAN,
} from '../data/deckData';

export function SlideAppendix() {
  const stagingInviteUrl = `${ENVIRONMENTS.staging.baseUrl}/invite?code=${INVITE_CODE}`;

  return (
    <div className="slide-body">
      <div>
        <h1 className="slide-h1">
          Příloha — Časový plán (12:00), demo účty & záložní tahák
        </h1>
        <p className="slide-subtitle">
          Přepínatelné klávesou <span className="mono">A</span> během Q&A ·
          automaticky zahrnuto v PDF exportu (<span className="mono">?print=1</span>).
        </p>
      </div>

      <div className="appendix-grid">
        {/* Left: Exact 12:00 Timing Sheet */}
        <div className="s4-col" style={{ padding: '14px 16px', gap: 8 }}>
          <div className="s4-col-head" style={{ paddingBottom: 8 }}>
            <span
              className="s4-col-icon"
              style={{ background: 'var(--tl-pine)', width: 28, height: 28 }}
            >
              <Clock size={15} />
            </span>
            <h2 className="s4-col-title" style={{ fontSize: 15 }}>
              Přesný rozpis 12:00
            </h2>
          </div>

          <table className="timing-table">
            <thead>
              <tr>
                <th style={{ width: 118 }}>Čas</th>
                <th style={{ width: 54 }}>Délka</th>
                <th style={{ width: 215 }}>Blok</th>
                <th>Co zazní / ukážeme</th>
              </tr>
            </thead>
            <tbody>
              {TIMING_PLAN.map((row) => (
                <tr key={row.slot}>
                  <td
                    className="mono"
                    style={{
                      fontWeight: 700,
                      color: 'var(--tl-pine-deep)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {row.slot}
                  </td>
                  <td className="mono" style={{ color: 'var(--tl-muted)' }}>
                    {row.duration}
                  </td>
                  <td style={{ fontWeight: 700 }}>{row.slide}</td>
                  <td style={{ color: 'var(--tl-muted)' }}>{row.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Right: Accounts, URLs & Backup QR */}
        <div className="appendix-side">
          <div className="s4-col" style={{ padding: '14px 16px', gap: 9 }}>
            <div className="s4-col-head" style={{ paddingBottom: 8 }}>
              <span
                className="s4-col-icon"
                style={{ background: 'var(--dog-1)', width: 28, height: 28 }}
              >
                <KeyRound size={15} />
              </span>
              <h2 className="s4-col-title" style={{ fontSize: 15 }}>
                Demo účty & prostředí
              </h2>
            </div>

            {DEMO_CREDENTIALS.map((c) => (
              <div
                key={c.id}
                style={{
                  background: 'var(--tl-secondary)',
                  borderRadius: 10,
                  padding: '8px 10px',
                  fontSize: 12,
                }}
              >
                <div style={{ fontWeight: 800, marginBottom: 2 }}>
                  {c.role} ({c.name})
                </div>
                <div className="mono" style={{ fontSize: 11.5, color: 'var(--tl-pine-deep)' }}>
                  {c.email} / {c.password}
                </div>
              </div>
            ))}

            <div
              style={{
                background: 'var(--tl-accent)',
                border: '1px solid var(--tl-accent-border)',
                borderRadius: 10,
                padding: '8px 10px',
                fontSize: 11.8,
              }}
            >
              <div>
                <strong>Staging:</strong>{' '}
                <span className="mono">{ENVIRONMENTS.staging.baseUrl}</span>
              </div>
              <div>
                <strong>Lokální:</strong>{' '}
                <span className="mono">{ENVIRONMENTS.local.baseUrl}</span>
              </div>
              <div>
                <strong>Pozvánka:</strong>{' '}
                <span className="mono">/invite?code={INVITE_CODE}</span>
              </div>
            </div>
          </div>

          <div
            className="s4-col"
            style={{
              padding: '14px 16px',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              background: 'var(--tl-hero)',
              color: '#ffffff',
              borderColor: '#214037',
            }}
          >
            <div
              style={{
                background: '#ffffff',
                padding: 8,
                borderRadius: 10,
                flexShrink: 0,
              }}
            >
              <QRCodeSVG
                value={stagingInviteUrl}
                size={112}
                bgColor="#ffffff"
                fgColor="#142621"
                level="M"
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 11,
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  color: 'var(--tl-hero-positive)',
                }}
              >
                <ShieldCheck size={13} /> Záložní plán & QR
              </div>
              <div style={{ fontSize: 12.5, lineHeight: 1.4, color: '#dceae5' }}>
                Kdyby lokální síť blokovala iframe, použijte{' '}
                <strong>Otevřít v novém okně ↗</strong> nebo tento QR kód na
                veřejný staging.
              </div>
              <div
                className="mono"
                style={{ fontSize: 11, color: 'var(--tl-hero-positive)' }}
              >
                0 Kč (1–3) · 343 Kč (10) · 588 Kč (15) · 1 490 Kč (34+)
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
