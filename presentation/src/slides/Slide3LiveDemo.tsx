import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Laptop,
  Monitor,
  QrCode,
  RotateCw,
  Smartphone,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useRef, useState } from 'react';
import {
  DEMO_CREDENTIALS,
  DEMO_ROUTES,
  ENVIRONMENTS,
  INVITE_CODE,
  WALKTHROUGH_STEPS,
  type EnvId,
} from '../data/deckData';

const MOBILE_W = 390;
const MOBILE_H = 844;
const DESKTOP_W = 1180;
const DESKTOP_H = 740;

export function Slide3LiveDemo({
  step = 0,
  printMode = false,
  onSelectStep,
}: {
  step?: number;
  printMode?: boolean;
  onSelectStep?: (nextStep: number) => void;
}) {
  const activeStep =
    WALKTHROUGH_STEPS[Math.min(step, WALKTHROUGH_STEPS.length - 1)];

  const initialEnv: EnvId = (() => {
    if (typeof window === 'undefined') return 'staging';
    const param = new URLSearchParams(window.location.search).get('env');
    if (param === 'local' || param === 'staging') return param;
    return 'staging';
  })();

  const [env, setEnv] = useState<EnvId>(initialEnv);
  const [viewport, setViewport] = useState<'mobile' | 'desktop'>(
    activeStep.recommendedViewport,
  );
  const [route, setRoute] = useState<string>(activeStep.route);
  const [reloadKey, setReloadKey] = useState(0);
  const [qrOpen, setQrOpen] = useState<boolean>(Boolean(activeStep.showQr));
  const [qrTargetEnv, setQrTargetEnv] = useState<EnvId>('staging');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Sync route, recommended viewport & default QR visibility when presenter advances clicker step
  useEffect(() => {
    setRoute(activeStep.route);
    setViewport(activeStep.recommendedViewport);
    setQrOpen(Boolean(activeStep.showQr));
  }, [
    activeStep.id,
    activeStep.route,
    activeStep.recommendedViewport,
    activeStep.showQr,
  ]);

  // Measure preview stage so both 390×844 phone & 1180×740 desktop fit perfectly
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ w: 760, h: 540 });

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const currentBase = ENVIRONMENTS[env].baseUrl;
  const fullUrl = `${currentBase}${route}`;
  const qrInviteUrl = `${ENVIRONMENTS[qrTargetEnv].baseUrl}/invite?code=${INVITE_CODE}`;

  const showQrPanel = qrOpen;

  // Compute clean scale factor without any clipping
  const mobileAvailH = Math.max(260, stageSize.h - 46);
  const mobileAvailW = Math.max(
    180,
    showQrPanel ? stageSize.w - 320 : stageSize.w - 60,
  );
  const mobileScale = Math.min(
    mobileAvailH / MOBILE_H,
    mobileAvailW / MOBILE_W,
    0.7,
  );
  const scaledMobileW = Math.round(MOBILE_W * mobileScale);
  const scaledMobileH = Math.round(MOBILE_H * mobileScale);

  const desktopAvailW = Math.max(
    320,
    showQrPanel ? stageSize.w - 320 : stageSize.w - 28,
  );
  const desktopAvailH = Math.max(220, stageSize.h - 60);
  const desktopScale = Math.min(
    desktopAvailW / DESKTOP_W,
    desktopAvailH / DESKTOP_H,
    0.82,
  );
  const scaledDesktopW = Math.round(DESKTOP_W * desktopScale);
  const scaledDesktopH = Math.round(DESKTOP_H * desktopScale);

  function copyValue(id: string, value: string) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === id ? null : cur));
    }, 1600);
  }

  return (
    <div className="slide-body">
      <div className="studio-grid">
        {/* LEFT / CENTER: LIVE EMBEDDED APPLICATION STAGE */}
        <div className="studio-left">
          {/* Top Studio Control Bar */}
          <div className="studio-toolbar">
            <div
              className="studio-btn-group"
              role="group"
              aria-label="Přepínač prostředí"
            >
              <button
                type="button"
                className={`studio-pill-btn ${env === 'local' ? 'is-active' : ''}`}
                onClick={() => setEnv('local')}
                title={ENVIRONMENTS.local.note}
              >
                <Laptop size={13} /> Lokální (:3050)
              </button>
              <button
                type="button"
                className={`studio-pill-btn ${env === 'staging' ? 'is-active' : ''}`}
                onClick={() => setEnv('staging')}
                title={ENVIRONMENTS.staging.note}
              >
                <Globe size={13} /> Staging
              </button>
            </div>

            <div
              className="studio-btn-group"
              role="group"
              aria-label="Velikost obrazovky"
            >
              <button
                type="button"
                className={`studio-pill-btn ${viewport === 'mobile' ? 'is-active' : ''}`}
                onClick={() => setViewport('mobile')}
              >
                <Smartphone size={13} /> Mobil 390×844
              </button>
              <button
                type="button"
                className={`studio-pill-btn ${viewport === 'desktop' ? 'is-active' : ''}`}
                onClick={() => setViewport('desktop')}
              >
                <Monitor size={13} /> Desktop
              </button>
            </div>

            <div className="studio-actions">
              <button
                type="button"
                className={`studio-pill-btn ${qrOpen ? 'is-active' : ''}`}
                style={{
                  border: qrOpen ? 'none' : '1px solid var(--tl-border)',
                  padding: '5px 8px',
                }}
                onClick={() => setQrOpen((v) => !v)}
                title="Zobrazit / skrýt QR kód pro publikum"
              >
                <QrCode size={13} /> QR
              </button>
              <button
                type="button"
                className="studio-icon-btn"
                onClick={() => setReloadKey((k) => k + 1)}
                title="Znovu načíst iframe"
                aria-label="Znovu načíst iframe"
              >
                <RotateCw size={13} />
              </button>
              <a
                className="studio-ext-link"
                href={fullUrl}
                target="_blank"
                rel="noreferrer"
              >
                Nové okno <ExternalLink size={12} />
              </a>
            </div>
          </div>

          {/* Quick Route Jump Bar */}
          <div className="route-bar" role="navigation" aria-label="Rychlé trasy">
            {DEMO_ROUTES.map((item) => (
              <button
                key={item.path}
                type="button"
                className={`route-chip ${route === item.path ? 'is-active' : ''}`}
                onClick={() => setRoute(item.path)}
                title={item.path}
              >
                <span>{item.label}</span>
                <code>{item.shortPath}</code>
              </button>
            ))}
          </div>

          {/* Embedded Live Preview Canvas */}
          <div className="preview-stage" ref={stageRef}>
            {viewport === 'mobile' ? (
              <div className="phone-bezel">
                <div className="phone-notch" aria-hidden="true" />
                <div
                  className="phone-screen-clip"
                  style={{ width: scaledMobileW, height: scaledMobileH }}
                >
                  {printMode ? (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 18,
                        textAlign: 'center',
                        gap: 8,
                        background: '#faf8f5',
                      }}
                    >
                      <Smartphone size={28} color="#1b5e4a" />
                      <strong style={{ fontSize: 13 }}>
                        Živý náhled aplikace
                      </strong>
                      <span
                        className="mono"
                        style={{ fontSize: 10.5, color: '#5d6a70' }}
                      >
                        {fullUrl}
                      </span>
                    </div>
                  ) : (
                    <iframe
                      key={`${fullUrl}-${reloadKey}-m`}
                      src={fullUrl}
                      title="TrainLoop živá aplikace (mobil)"
                      style={{
                        width: MOBILE_W,
                        height: MOBILE_H,
                        border: 'none',
                        transform: `scale(${mobileScale})`,
                        transformOrigin: 'top left',
                        background: '#faf8f5',
                      }}
                      allow="clipboard-read; clipboard-write"
                    />
                  )}
                </div>
                <div className="phone-home-bar" aria-hidden="true" />
              </div>
            ) : (
              <div className="desktop-browser-frame">
                <div className="desktop-browser-bar">
                  <div className="browser-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="browser-url-bar">{fullUrl}</div>
                </div>
                <div
                  className="desktop-screen-clip"
                  style={{ width: scaledDesktopW, height: scaledDesktopH }}
                >
                  {printMode ? (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        background: '#faf8f5',
                      }}
                    >
                      <Monitor size={32} color="#1b5e4a" />
                      <strong>Živý desktop náhled TrainLoop</strong>
                      <span className="mono" style={{ fontSize: 12, color: '#5d6a70' }}>
                        {fullUrl}
                      </span>
                    </div>
                  ) : (
                    <iframe
                      key={`${fullUrl}-${reloadKey}-d`}
                      src={fullUrl}
                      title="TrainLoop živá aplikace (desktop)"
                      style={{
                        width: DESKTOP_W,
                        height: DESKTOP_H,
                        border: 'none',
                        transform: `scale(${desktopScale})`,
                        transformOrigin: 'top left',
                        background: '#faf8f5',
                      }}
                      allow="clipboard-read; clipboard-write"
                    />
                  )}
                </div>
              </div>
            )}

            {/* Big Scannable QR Code Card for Audience Moment (Step 2) */}
            {showQrPanel && (
              <div className="audience-qr-card">
                <div className="audience-qr-badge">
                  <QrCode size={13} /> Vyzkoušejte na mobilu
                </div>
                <div className="audience-qr-box">
                  <QRCodeSVG
                    value={qrInviteUrl}
                    size={168}
                    bgColor="#ffffff"
                    fgColor="#142621"
                    level="M"
                  />
                </div>
                <div className="audience-qr-code-pill">{INVITE_CODE}</div>
                <p
                  style={{
                    fontSize: 11.8,
                    color: 'var(--tl-ink)',
                    lineHeight: 1.38,
                    fontWeight: 600,
                  }}
                >
                  Otevře pozvánku s profilem trenéra (bez soukromého kontaktu) a
                  registrací psovoda.
                </p>
                <div
                  className="studio-btn-group"
                  role="group"
                  aria-label="Cíl QR kódu"
                >
                  <button
                    type="button"
                    className={`studio-pill-btn ${qrTargetEnv === 'staging' ? 'is-active' : ''}`}
                    onClick={() => setQrTargetEnv('staging')}
                  >
                    QR: Staging (HTTPS)
                  </button>
                  <button
                    type="button"
                    className={`studio-pill-btn ${qrTargetEnv === 'local' ? 'is-active' : ''}`}
                    onClick={() => setQrTargetEnv('local')}
                  >
                    QR: Lokální
                  </button>
                </div>
                <div className="audience-qr-url">
                  <div>
                    {qrTargetEnv === 'staging'
                      ? 'team-5.vsepractical.applifting.dev'
                      : 'localhost:3050'}
                  </div>
                  <div style={{ color: 'var(--tl-pine-deep)', fontWeight: 700 }}>
                    /invite?code={INVITE_CODE}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="preview-env-footer">
            {env === 'local'
              ? 'Lokální :3050 — doporučeno pro přihlášené flow v iframe (SameSite=Lax cookies) · Staging pro veřejné stránky & QR'
              : 'Staging (HTTPS) — veřejné stránky & pozvánky živě v iframe · pro přihlášení přepněte na Lokální (:3050) nebo Otevřít ↗'}
          </div>
        </div>

        {/* RIGHT: INTERACTIVE PRESENTER JOURNEY GUIDE + CREDENTIALS */}
        <aside className="studio-right" aria-label="Průvodce živým demem">
          <div className="guide-header">
            <h2 className="guide-title">Spolupráce živě (7:30)</h2>
            <span className="chrome-time-pill">
              Krok {activeStep.id + 1} / {WALKTHROUGH_STEPS.length}
            </span>
          </div>

          <div className="guide-steps">
            {WALKTHROUGH_STEPS.map((item) => {
              const isActive = item.id === activeStep.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`guide-step-card ${isActive ? 'is-active' : ''}`}
                  onClick={() => {
                    onSelectStep?.(item.id);
                    setRoute(item.route);
                    setViewport(item.recommendedViewport);
                    setQrOpen(Boolean(item.showQr));
                  }}
                >
                  <div className="guide-step-top">
                    <span className="guide-step-num">{item.id + 1}</span>
                    <span className="guide-step-title">{item.title}</span>
                    <span className="guide-step-time">{item.time}</span>
                  </div>
                  {isActive && (
                    <div className="guide-step-detail">
                      <p className="guide-step-summary">{item.summary}</p>
                      <ul className="guide-step-bullets">
                        {item.bullets.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* 1-Click Copy Demo Credentials Bar */}
          <div className="creds-box">
            <div className="creds-header">
              <span>Demo účty (1 klik = kopírovat)</span>
              <button
                type="button"
                className={`copy-btn ${copiedId === 'invite' ? 'is-copied' : ''}`}
                onClick={() => copyValue('invite', INVITE_CODE)}
              >
                {copiedId === 'invite' ? (
                  <>
                    <Check size={11} /> Zkopírováno ✓
                  </>
                ) : (
                  <>
                    <Copy size={11} /> Kód: {INVITE_CODE}
                  </>
                )}
              </button>
            </div>

            {DEMO_CREDENTIALS.map((cred) => {
              const emailKey = `${cred.id}-email`;
              const passKey = `${cred.id}-pass`;
              return (
                <div key={cred.id} className="creds-row">
                  <span className="creds-role">{cred.role}</span>
                  <button
                    type="button"
                    className={`copy-btn ${copiedId === emailKey ? 'is-copied' : ''}`}
                    style={{ flex: 1, justifyContent: 'space-between' }}
                    onClick={() => copyValue(emailKey, cred.email)}
                  >
                    <span>
                      {copiedId === emailKey ? 'Zkopírováno ✓' : cred.email}
                    </span>
                    {copiedId === emailKey ? (
                      <Check size={11} />
                    ) : (
                      <Copy size={11} />
                    )}
                  </button>
                  <button
                    type="button"
                    className={`copy-btn ${copiedId === passKey ? 'is-copied' : ''}`}
                    onClick={() => copyValue(passKey, cred.password)}
                  >
                    {copiedId === passKey ? (
                      <>
                        <Check size={11} /> ✓
                      </>
                    ) : (
                      <>
                        <Copy size={11} /> {cred.password}
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
