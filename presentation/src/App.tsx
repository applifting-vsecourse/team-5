import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { BrandMark } from './components/BrandMark';
import { Slide1Cover } from './slides/Slide1Cover';
import { Slide2Product } from './slides/Slide2Product';
import { Slide3LiveDemo } from './slides/Slide3LiveDemo';
import { Slide4Closing } from './slides/Slide4Closing';
import { SlideAppendix } from './slides/SlideAppendix';

interface SlideMeta {
  id: string;
  tag: string;
  timeBudget: string;
  surface: 'hero' | 'light';
  hideChrome?: boolean;
  maxStep: number;
  render: (
    printMode: boolean,
    step: number,
    onSelectStep: (s: number) => void,
  ) => ReactElement;
}

const SLIDES: SlideMeta[] = [
  {
    id: 'cover',
    tag: 'Úvod & Hook',
    timeBudget: '~1:00',
    surface: 'hero',
    hideChrome: true,
    maxStep: 1,
    render: (p, s) => <Slide1Cover printMode={p} step={s} />,
  },
  {
    id: 'product',
    tag: 'Produkt & Discovery',
    timeBudget: '~2:00',
    surface: 'light',
    maxStep: 1,
    render: (_p, s, setStep) => (
      <Slide2Product step={s} onSelectStep={setStep} />
    ),
  },
  {
    id: 'live-demo',
    tag: 'Živé demo aplikace',
    timeBudget: '~7:30',
    surface: 'light',
    maxStep: 4,
    render: (p, s, setStep) => (
      <Slide3LiveDemo printMode={p} step={s} onSelectStep={setStep} />
    ),
  },
  {
    id: 'closing',
    tag: 'Sprint 6 & Závěr',
    timeBudget: '~1:30',
    surface: 'light',
    maxStep: 1,
    render: (p, s) => <Slide4Closing printMode={p} step={s} />,
  },
];

const APPENDIX_SLIDE: SlideMeta = {
  id: 'appendix',
  tag: 'Příloha · Tahák & Časový plán',
  timeBudget: '12:00',
  surface: 'light',
  maxStep: 0,
  render: () => <SlideAppendix />,
};

interface PrintEntry {
  key: string;
  meta: SlideMeta;
  step: number;
  indexLabel: string;
}

const PRINT_ENTRIES: PrintEntry[] = [
  { key: 'cover', meta: SLIDES[0], step: 1, indexLabel: '01 / 04' },
  { key: 'product-lc', meta: SLIDES[1], step: 0, indexLabel: '02a / 04' },
  { key: 'product-disc', meta: SLIDES[1], step: 1, indexLabel: '02b / 04' },
  { key: 'live-demo', meta: SLIDES[2], step: 2, indexLabel: '03 / 04' },
  { key: 'closing', meta: SLIDES[3], step: 1, indexLabel: '04 / 04' },
  { key: 'appendix', meta: APPENDIX_SLIDE, step: 0, indexLabel: 'PŘÍLOHA' },
];

function SlideFrame({
  meta,
  step,
  indexLabel,
  printMode,
  onSelectStep,
}: {
  meta: SlideMeta;
  step: number;
  indexLabel: string;
  printMode: boolean;
  onSelectStep: (s: number) => void;
}) {
  return (
    <section className={`slide-stage slide-stage--${meta.surface}`}>
      <div className="stage-glow" aria-hidden="true" />
      <div className="stage-top-rule" aria-hidden="true" />
      {!meta.hideChrome && (
        <header className="slide-chrome">
          <div className="slide-chrome-left">
            <BrandMark size={24} />
            <span className="chrome-sep" aria-hidden="true" />
            <span className="chrome-tag">{meta.tag}</span>
          </div>
          <div className="slide-chrome-right">
            <span className="chrome-time-pill">{meta.timeBudget}</span>
            <span className="chrome-counter">{indexLabel}</span>
          </div>
        </header>
      )}
      {meta.render(printMode, step, onSelectStep)}
    </section>
  );
}

function getInitialPos(): { idx: number; step: number; appendix: boolean } {
  if (typeof window === 'undefined') {
    return { idx: 0, step: 0, appendix: false };
  }
  const params = new URLSearchParams(window.location.search);
  if (params.get('appendix') === '1') {
    return { idx: 0, step: 0, appendix: true };
  }
  const slideParam = Number(params.get('slide'));
  const stepParam = Number(params.get('step'));
  const idx =
    Number.isFinite(slideParam) && slideParam >= 1 && slideParam <= SLIDES.length
      ? slideParam - 1
      : 0;
  const maxS = SLIDES[idx].maxStep;
  const step =
    Number.isFinite(stepParam) && stepParam >= 0 && stepParam <= maxS
      ? stepParam
      : 0;
  return { idx, step, appendix: false };
}

export default function App() {
  const isPrint =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('print') === '1';

  const [pos, setPos] = useState(getInitialPos);
  const { idx, step, appendix } = pos;

  const goSlide = useCallback((nextIdx: number, nextStep = 0) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, nextIdx));
    const maxS = SLIDES[clamped].maxStep;
    setPos({
      idx: clamped,
      step: Math.max(0, Math.min(maxS, nextStep)),
      appendix: false,
    });
  }, []);

  const setStep = useCallback((nextStep: number) => {
    setPos((cur) => {
      const maxS = SLIDES[cur.idx].maxStep;
      return {
        ...cur,
        appendix: false,
        step: Math.max(0, Math.min(maxS, nextStep)),
      };
    });
  }, []);

  const toggleAppendix = useCallback(() => {
    setPos((cur) => ({ ...cur, appendix: !cur.appendix }));
  }, []);

  const next = useCallback(() => {
    setPos((cur) => {
      if (cur.appendix) return { ...cur, appendix: false };
      const maxS = SLIDES[cur.idx].maxStep;
      if (cur.step < maxS) return { ...cur, step: cur.step + 1 };
      if (cur.idx < SLIDES.length - 1) {
        return { idx: cur.idx + 1, step: 0, appendix: false };
      }
      return cur;
    });
  }, []);

  const prev = useCallback(() => {
    setPos((cur) => {
      if (cur.appendix) return { ...cur, appendix: false };
      if (cur.step > 0) return { ...cur, step: cur.step - 1 };
      if (cur.idx > 0) {
        const prevIdx = cur.idx - 1;
        return {
          idx: prevIdx,
          step: SLIDES[prevIdx].maxStep,
          appendix: false,
        };
      }
      return cur;
    });
  }, []);

  useEffect(() => {
    if (isPrint) return;
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) {
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        if (target?.tagName === 'BUTTON' && e.key === ' ') return;
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        prev();
      } else if (e.key === 'Home') {
        goSlide(0);
      } else if (e.key === 'End') {
        goSlide(SLIDES.length - 1, SLIDES[SLIDES.length - 1].maxStep);
      } else if (e.key >= '1' && e.key <= String(SLIDES.length)) {
        goSlide(Number(e.key) - 1);
      } else if (e.key.toLowerCase() === 'a') {
        toggleAppendix();
      } else if (e.key.toLowerCase() === 'f') {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPrint, next, prev, goSlide, toggleAppendix]);

  if (isPrint) {
    return (
      <div className="print-deck">
        <div className="print-toolbar no-print">
          <button
            type="button"
            className="print-btn"
            onClick={() => window.print()}
          >
            Uložit jako PDF ({PRINT_ENTRIES.length} slidů vč. přílohy)
          </button>
          <a className="print-btn print-btn--ghost" href="/">
            Zpět na prezentaci
          </a>
        </div>
        {PRINT_ENTRIES.map((entry) => (
          <SlideFrame
            key={entry.key}
            meta={entry.meta}
            step={entry.step}
            indexLabel={entry.indexLabel}
            printMode
            onSelectStep={() => {}}
          />
        ))}
      </div>
    );
  }

  const activeMeta = appendix ? APPENDIX_SLIDE : SLIDES[idx];
  const activeStep = appendix ? 0 : step;
  const indexLabel = appendix
    ? 'PŘÍLOHA'
    : `${String(idx + 1).padStart(2, '0')} / ${String(SLIDES.length).padStart(2, '0')}`;
  const atStart = !appendix && idx === 0 && step === 0;
  const atEnd = !appendix && idx === SLIDES.length - 1 && step === SLIDES[idx].maxStep;

  return (
    <div className="deck-viewport">
      <SlideFrame
        meta={activeMeta}
        step={activeStep}
        indexLabel={indexLabel}
        printMode={false}
        onSelectStep={setStep}
      />

      <nav className="deck-hud" aria-label="Navigace prezentace">
        <button
          type="button"
          className="hud-btn"
          onClick={prev}
          disabled={atStart}
          title="Předchozí krok / slide (←)"
        >
          ←
        </button>

        <div className="hud-dots">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={`hud-dot ${!appendix && i === idx ? 'active' : ''}`}
              onClick={() => goSlide(i)}
              title={`${i + 1}. ${s.tag} (${s.timeBudget})`}
              aria-label={`Slide ${i + 1}: ${s.tag}`}
            />
          ))}
        </div>

        <div className="hud-meta">
          <span>{activeMeta.tag}</span>
          {!appendix && activeMeta.maxStep > 0 && (
            <span className="hud-step-badge">
              {step + 1}/{activeMeta.maxStep + 1}
            </span>
          )}
        </div>

        <button
          type="button"
          className="hud-btn"
          onClick={next}
          disabled={atEnd}
          title="Další krok / slide (→)"
        >
          →
        </button>

        <button
          type="button"
          className={`hud-btn ${appendix ? 'is-active' : ''}`}
          onClick={toggleAppendix}
          title="Příloha: časový plán & demo tahák (klávesa A)"
        >
          Příloha (A)
        </button>

        <button
          type="button"
          className="hud-btn"
          title="Celá obrazovka (F)"
          onClick={() => {
            if (!document.fullscreenElement) {
              document.documentElement.requestFullscreen?.().catch(() => {});
            } else {
              document.exitFullscreen?.().catch(() => {});
            }
          }}
        >
          FS
        </button>

        <a
          className="hud-btn"
          href="?print=1"
          title={`PDF export (${PRINT_ENTRIES.length} slidů vč. přílohy)`}
        >
          PDF
        </a>
      </nav>
    </div>
  );
}
