import { ArrowRight, Compass, Users } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { COVER_KPIS } from '../data/deckData';

const DOG_COLORS = [
  'var(--dog-1)',
  'var(--dog-2)',
  'var(--dog-3)',
  'var(--dog-4)',
  'var(--dog-5)',
  'var(--dog-6)',
];

export function Slide1Cover({
  step = 0,
  printMode = false,
}: {
  step?: number;
  printMode?: boolean;
}) {
  const showKpis = printMode || step >= 1;

  return (
    <div className="cover-layout">
      {/* Subtle organic field contour backdrop */}
      <svg
        aria-hidden="true"
        viewBox="0 0 900 540"
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          width: 720,
          height: 500,
          opacity: 0.09,
          pointerEvents: 'none',
          zIndex: -1,
        }}
      >
        <path
          d="M120 480 C 260 360, 420 430, 560 280 C 680 150, 780 180, 880 60"
          fill="none"
          stroke="#86efac"
          strokeWidth="2"
        />
        <path
          d="M60 440 C 220 300, 380 390, 540 220 C 660 95, 760 130, 880 20"
          fill="none"
          stroke="#86efac"
          strokeWidth="1.5"
          strokeDasharray="6 8"
        />
        <circle cx="560" cy="280" r="8" fill="#86efac" />
        <circle cx="320" cy="390" r="6" fill="#86efac" />
        <circle cx="760" cy="145" r="6" fill="#86efac" />
      </svg>

      {/* Top row */}
      <div className="cover-top">
        <BrandMark size={34} darkSurface />
        <div className="cover-meta-pills">
          <span className="hero-pill">Tým 5 · Finální prezentace MVP</span>
          <span className="hero-pill hero-pill--emerald mono">12:00</span>
        </div>
      </div>

      {/* Main statement + right loop diagram */}
      <div className="cover-center">
        <div>
          <div className="cover-eyebrow">
            <Compass size={14} />
            TrainingPeaks pro psí sporty
          </div>
          <h1 className="cover-h1">
            Deník psa, do kterého
            <br />
            <span className="cover-h1-accent">píše i trenér.</span>
          </h1>
          <p className="cover-lead">
            Klienti si z ústního zadání na lekci zapamatují jen část a videa i
            rady mizí ve WhatsAppu. TrainLoop spojuje trenéra a psovoda kolem
            jednoho psa: plán krok po kroku, průchod na cvičáku a zpětná vazba
            přímo u tréninku.
          </p>
        </div>

        <aside className="cover-loop-card" aria-label="Dvě strany produktu">
          <div className="cover-loop-title">Smyčka mezi lekcemi</div>
          <div className="cover-loop-row">
            <span
              className="cover-loop-dot"
              style={{ background: 'var(--dog-2)' }}
            />
            <div>
              <strong>Psovod na cvičáku (zdarma)</strong>
              <span>
                Vidí dnešní plán, aktuální krok, stopky i kritérium. Zapíše
                výsledek a pošle video přímo k tréninku.
              </span>
            </div>
          </div>
          <div className="cover-loop-row">
            <span
              className="cover-loop-dot"
              style={{ background: 'var(--tl-hero-positive)' }}
            />
            <div>
              <strong>Trenér mezi lekcemi</strong>
              <span>
                Rozepíše cíl na kroky s kritériem, naplánuje týden a reaguje ve
                vlákně u konkrétního záznamu místo chaosu ve WhatsAppu.
              </span>
            </div>
          </div>
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 11,
                color: 'var(--tl-hero-muted)',
                marginBottom: 6,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Users size={12} /> Identita 6 barev psů v celé aplikaci
              </span>
              <span className="mono">PWA · Mobile-first</span>
            </div>
            <div className="cover-dog-strip">
              {DOG_COLORS.map((c) => (
                <span
                  key={c}
                  className="cover-dog-chip"
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom KPI reveal (Step 0 subtle preview -> Step 1 sharp reveal) */}
      <div>
        {!showKpis && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 10,
              fontSize: 12,
              color: 'var(--tl-hero-positive)',
              fontWeight: 700,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ArrowRight size={14} /> Stiskněte → pro odhalení klíčových čísel
            </span>
          </div>
        )}
        <div
          className={`cover-kpis ${showKpis ? '' : 'cover-kpis--hidden'}`}
          aria-label="Klíčové metriky produktu"
        >
          {COVER_KPIS.map((kpi) => (
            <div
              key={kpi.eyebrow}
              className={`cover-kpi-card ${kpi.featured ? 'cover-kpi-card--featured' : ''}`}
            >
              <div className="cover-kpi-eyebrow">{kpi.eyebrow}</div>
              <div className="cover-kpi-val-row">
                <span
                  className={`cover-kpi-val ${kpi.compactValue ? 'cover-kpi-val--compact' : ''}`}
                  style={{ color: kpi.accentColor }}
                >
                  {kpi.value}
                </span>
                <span className="cover-kpi-unit">{kpi.unit}</span>
              </div>
              <p className="cover-kpi-desc">{kpi.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
