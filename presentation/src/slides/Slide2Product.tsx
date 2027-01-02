import { CheckCircle2, Compass, Layers, MinusCircle } from 'lucide-react';

export function Slide2Product({
  step = 0,
  onSelectStep,
}: {
  step?: number;
  onSelectStep?: (nextStep: number) => void;
}) {
  const showDiscovery = step >= 1;

  return (
    <div className="slide-body">
      <div className="s2-header">
        <div>
          <h1 className="slide-h1">
            {showDiscovery
              ? 'Vývoj strategie po Discovery & rozhodnutí týmu'
              : 'Lean Canvas & ekonomika TrainLoop'}
          </h1>
          <p className="slide-subtitle">
            {showDiscovery
              ? 'Hloubkový rozhovor s trenérkou (~40 klientů/měs.) přepsal produkt i monetizaci ještě před vývojem MVP.'
              : 'Dvoustranný model: psovod má deník navždy zdarma, platí jen trenér podle skutečně aktivních klientů.'}
          </p>
        </div>

        <div className="segmented-toggle" role="tablist" aria-label="Přepínač pohledu">
          <button
            type="button"
            role="tab"
            aria-selected={!showDiscovery}
            className={`segmented-btn ${!showDiscovery ? 'is-active' : ''}`}
            onClick={() => onSelectStep?.(0)}
          >
            <Layers size={14} /> Lean Canvas
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={showDiscovery}
            className={`segmented-btn ${showDiscovery ? 'is-active' : ''}`}
            onClick={() => onSelectStep?.(1)}
          >
            <Compass size={14} /> Discovery → MVP & Pravidla
          </button>
        </div>
      </div>

      {!showDiscovery ? (
        <div className="lc-shell">
          <div className="lc-top-grid">
            {/* 1. Problem */}
            <div className="lc-card">
              <div className="lc-card-head">
                <span className="lc-card-title">Problém</span>
                <span className="lc-card-num">01</span>
              </div>
              <ul className="lc-list">
                <li>
                  Klienti si z <strong>ústního zadání</strong> zapamatují jen
                  část a doma chybují.
                </li>
                <li>
                  Zpětná vazba ve <strong>WhatsAppu</strong> je odtržená od
                  plánu a videa se ztrácejí.
                </li>
                <li>
                  Trenér opakuje totéž; ze seminářů zůstane jen to, co si psovod
                  stihl zapsat.
                </li>
              </ul>
              <div className="lc-sub-box">
                <strong>Alternativy dnes:</strong> ústní zadání, WhatsApp,
                papírový deník, Excel, paměť trenéra.
              </div>
            </div>

            {/* 2. Solution + Key Metrics */}
            <div className="lc-col-split">
              <div className="lc-card">
                <div className="lc-card-head">
                  <span className="lc-card-title">Řešení (PWA)</span>
                  <span className="lc-card-num">02</span>
                </div>
                <ul className="lc-list">
                  <li>
                    <strong>Deník psa:</strong> poznámky z lekcí a plán krok po
                    kroku (i bez trenéra).
                  </li>
                  <li>
                    <strong>Zadání od trenéra:</strong> princip + cviky s
                    instrukcí a kritériem.
                  </li>
                  <li>
                    Týdenní plán, záznam s videem a <strong>vlákno Q&A</strong>{' '}
                    přímo u tréninku.
                  </li>
                </ul>
              </div>

              <div className="lc-card">
                <div className="lc-card-head">
                  <span className="lc-card-title">Klíčové metriky</span>
                  <span className="lc-card-num">06</span>
                </div>
                <ul className="lc-list">
                  <li>
                    <strong>≥ 40 %</strong> trenérů z pilotu začne platit do 3
                    měs. (4. klient).
                  </li>
                  <li>
                    <strong>≥ 15</strong> aktivních klientů / trenér (588 Kč),
                    churn <strong>≤ 3 %</strong>.
                  </li>
                  <li>
                    CAC <strong>≤ 1 500 Kč</strong> (návratnost 3 měs.) ·
                    otevření plánu ≥ 1×/týden.
                  </li>
                </ul>
              </div>
            </div>

            {/* 3. UVP */}
            <div className="lc-card lc-card--uvp">
              <div className="lc-card-head">
                <span className="lc-card-title">Unikátní hodnota (UVP)</span>
                <span className="lc-card-num">03</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 9,
                  fontSize: 12.4,
                  lineHeight: 1.42,
                }}
              >
                <div>
                  <strong style={{ color: 'var(--tl-pine-deep)' }}>
                    Pro psovoda:
                  </strong>
                  <div>
                    Co ti trenér řekl, máš u psa. Krok po kroku, přehledně i
                    jednou rukou na place.
                  </div>
                </div>
                <div>
                  <strong style={{ color: 'var(--tl-pine-deep)' }}>
                    Pro trenéra:
                  </strong>
                  <div>
                    Klienti doma vědí, co cvičit. Podporu mezi lekcemi, kterou
                    dnes dáváte zdarma přes WhatsApp, můžete prodávat.
                  </div>
                </div>
              </div>
              <div
                className="lc-sub-box"
                style={{
                  background: 'var(--tl-accent)',
                  color: 'var(--tl-pine-deep)',
                }}
              >
                <strong>Koncept:</strong> Deník psa, do kterého píše i trenér
                (TrainingPeaks pro psí sporty).
              </div>
            </div>

            {/* 4. Unfair Advantage + Channels */}
            <div className="lc-col-split">
              <div className="lc-card">
                <div className="lc-card-head">
                  <span className="lc-card-title">Neférová výhoda</span>
                  <span className="lc-card-num">04</span>
                </div>
                <ul className="lc-list">
                  <li>
                    Přímý přístup k pilotním trenérům a psím školám přes síť PO.
                  </li>
                  <li>
                    Přirozená viralita: <strong>1 trenér → 15–40 psovodů</strong>{' '}
                    jedním kódem.
                  </li>
                </ul>
                <div className="lc-sub-box">
                  Poctivě bez fiktivní „moat“ — náskok buduje distribuce a UX
                  pro terén.
                </div>
              </div>

              <div className="lc-card">
                <div className="lc-card-head">
                  <span className="lc-card-title">Kanály</span>
                  <span className="lc-card-num">07</span>
                </div>
                <ul className="lc-list">
                  <li>Osobní oslovení trenérů a psích škol + psí akce.</li>
                  <li>Trenér pozve klienty QR kódem / odkazem.</li>
                  <li>
                    Psovod s deníkem zdarma přivede trenéra („pošli mi to sem“).
                  </li>
                </ul>
              </div>
            </div>

            {/* 5. Customer Segments */}
            <div className="lc-card">
              <div className="lc-card-head">
                <span className="lc-card-title">Zákaznické segmenty</span>
                <span className="lc-card-num">05</span>
              </div>
              <div className="lc-segment-pill lc-segment-pill--paying">
                <span
                  className="lc-segment-tag"
                  style={{ color: 'var(--tl-pine-deep)' }}
                >
                  Platící zákazník
                </span>
                <div>
                  <strong>Trenéři a psí školy</strong> s 15–40+ klienty (lekce
                  cca 1×/měs.). Prodávají podporu mezi lekcemi.
                </div>
              </div>
              <div className="lc-segment-pill lc-segment-pill--free">
                <span
                  className="lc-segment-tag"
                  style={{ color: 'var(--dog-1)' }}
                >
                  Uživatel zdarma (0 Kč)
                </span>
                <div>
                  <strong>Psovodi</strong> na lekcích a seminářích — s trenérem
                  i samostatně s více psy.
                </div>
              </div>
              <div className="lc-sub-box">
                <strong>Early adopters:</strong> trenéři z okolí PO, kteří dnes
                řeší zpětnou vazbu přes WhatsApp.
              </div>
            </div>
          </div>

          {/* Bottom Cost & Revenue */}
          <div className="lc-bottom-grid">
            <div className="lc-bottom-card">
              <div className="lc-card-head">
                <span className="lc-card-title">Náklady & Bod zvratu</span>
                <span className="lc-card-num">08</span>
              </div>
              <div className="lc-metric-strip">
                <span className="lc-chip">Vývoj MVP: 320 h (192 tis. Kč)</span>
                <span className="lc-chip">Provoz + podpora: ~11,6 tis. Kč/měs.</span>
                <span
                  className="lc-chip"
                  style={{
                    background: 'var(--tl-accent)',
                    color: 'var(--tl-pine-deep)',
                  }}
                >
                  Break-even: ~34 trenérů (měsíc 15)
                </span>
              </div>
            </div>

            <div className="lc-bottom-card lc-bottom-card--rev">
              <div className="lc-card-head">
                <span
                  className="lc-card-title"
                  style={{ color: 'var(--tl-hero-positive)' }}
                >
                  Příjmy & Ceník (platba za aktivního klienta)
                </span>
                <span
                  className="lc-card-num"
                  style={{
                    background: 'rgba(255,255,255,0.12)',
                    color: '#ffffff',
                  }}
                >
                  09
                </span>
              </div>
              <div className="lc-metric-strip">
                <span className="lc-chip lc-chip--dark">1–3 klienti: 0 Kč</span>
                <span className="lc-chip lc-chip--emerald">
                  10 klientů = 343 Kč / měs.
                </span>
                <span className="lc-chip lc-chip--dark">
                  15 klientů = 588 Kč
                </span>
                <span className="lc-chip lc-chip--dark">
                  Strop: 1 490 Kč (34+)
                </span>
                <span className="lc-chip lc-chip--dark">Psovod: 0 Kč</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="discovery-shell">
          <div className="discovery-compare">
            <div className="disc-panel disc-panel--confirmed">
              <div className="disc-panel-title">
                <span>Potvrzeno rozhovorem & v MVP</span>
                <span className="disc-badge disc-badge--ok">Z1–Z5, Z9</span>
              </div>
              <div className="disc-items">
                <div className="disc-item">
                  <CheckCircle2
                    size={18}
                    color="var(--tl-pine)"
                    style={{ marginTop: 1 }}
                  />
                  <div>
                    <strong>Klienti zapomínají ústní zadání z lekce:</strong>{' '}
                    <span>
                      hlavní problém v MVP — cíl má princip, instrukci kroku i
                      kritérium zvládnutí.
                    </span>
                  </div>
                </div>
                <div className="disc-item">
                  <CheckCircle2
                    size={18}
                    color="var(--tl-pine)"
                    style={{ marginTop: 1 }}
                  />
                  <div>
                    <strong>Rozpad na dílčí kroky a návrat při chybě:</strong>{' '}
                    <span>
                      pokud pes chybuje („tunel“), posun řídí člověk (zvládnuto
                      / zpět / přeskočit).
                    </span>
                  </div>
                </div>
                <div className="disc-item">
                  <CheckCircle2
                    size={18}
                    color="var(--tl-pine)"
                    style={{ marginTop: 1 }}
                  />
                  <div>
                    <strong>Asynchronní Q&A vlákna s videem u záznamu:</strong>{' '}
                    <span>
                      kontext i odpovědi drží pohromadě u psa místo rozpadlého
                      WhatsApp chatu.
                    </span>
                  </div>
                </div>
                <div className="disc-item">
                  <CheckCircle2
                    size={18}
                    color="var(--tl-pine)"
                    style={{ marginTop: 1 }}
                  />
                  <div>
                    <strong>Platba za aktivního klienta se stropem:</strong>{' '}
                    <span>
                      ~40 klientů/měs. zničilo původní tarif „do 15 psů“ →
                      49 Kč/klient, strop 1 490 Kč.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="disc-panel disc-panel--weakened">
              <div className="disc-panel-title">
                <span>Oslabené hypotézy / odloženo</span>
                <span className="disc-badge disc-badge--warn">H1, H5, H8</span>
              </div>
              <div className="disc-items">
                <div className="disc-item">
                  <MinusCircle
                    size={18}
                    color="#b4772c"
                    style={{ marginTop: 1 }}
                  />
                  <div>
                    <strong>Přehlcení více disciplínami (H1):</strong>{' '}
                    <span>
                      nepotvrdilo se jako bolest. Vyškrtli jsme složité matice —
                      zůstalo jen jemné upozornění na zanedbanou disciplínu.
                    </span>
                  </div>
                </div>
                <div className="disc-item">
                  <MinusCircle
                    size={18}
                    color="#b4772c"
                    style={{ marginTop: 1 }}
                  />
                  <div>
                    <strong>„Hlídání“ a kontrola psovodů (H8):</strong>{' '}
                    <span>
                      trenérka pokrok pozná na lekci. Místo dohledu má frontu{' '}
                      <em>Čeká na reakci</em> jen pro dotazy klientů.
                    </span>
                  </div>
                </div>
                <div className="disc-item">
                  <MinusCircle
                    size={18}
                    color="#b4772c"
                    style={{ marginTop: 1 }}
                  />
                  <div>
                    <strong>Pouhá % úspěšnost nestačí (H5):</strong>{' '}
                    <span>
                      doplněno rychlé kvalitativní hodnocení (soustředění,
                      chyby, poznámka) místo grafů jako hlavní funkce.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Team Monetization & Policy Decisions */}
          <div className="decisions-grid">
            <div className="decision-card decision-card--dark">
              <div>
                <div className="decision-kicker">Ekonomika & Break-even</div>
                <div className="decision-headline">
                  10 klientů = 343 Kč / měs.
                </div>
                <p className="decision-text">
                  15 klientů = 588 Kč · strop 1 490 Kč od 34. klienta. Měsíční
                  bod zvratu <strong>~34 platících trenérů (měsíc 15)</strong>.
                </p>
              </div>
              <div className="decision-foot decision-foot--dark mono">
                1–3 zdarma · 49 Kč / aktivní klient
              </div>
            </div>

            <div className="decision-card">
              <div>
                <div className="decision-kicker">Rozhodnutí #1 · Bez trialu</div>
                <div className="decision-headline">
                  Trvale 3 klienti zdarma
                </div>
                <p className="decision-text">
                  Místo 14denního odpočtu má trenér trvalý free tier pro 3
                  aktivní klienty. Platit začne přirozeně až v momentě, kdy mu
                  aplikace přináší reálný byznys.
                </p>
              </div>
              <div className="decision-foot">
                Nulové tření při adopci · bez platební karty
              </div>
            </div>

            <div className="decision-card">
              <div>
                <div className="decision-kicker">
                  Rozhodnutí #2 · Neplacení
                </div>
                <div className="decision-headline">
                  14 dní grace → read-only
                </div>
                <p className="decision-text">
                  Po 14denní ochranné lhůtě přejde účet trenéra nad 3 klienty do
                  režimu čtení.{' '}
                  <strong>Data psovoda zůstávají vždy 100 % nedotčena.</strong>
                </p>
              </div>
              <div className="decision-foot">
                Žádné mazání · bezpečí pro psovoda i psa
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
