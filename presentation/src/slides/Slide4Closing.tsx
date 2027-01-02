import { Lightbulb, PackageCheck, Rocket } from 'lucide-react';
import { ENVIRONMENTS } from '../data/deckData';

export function Slide4Closing({
  step = 0,
  printMode = false,
}: {
  step?: number;
  printMode?: boolean;
}) {
  const showBanner = printMode || step >= 1;

  return (
    <div className="slide-body">
      <div>
        <h1 className="slide-h1">
          Sprint 6 přírůstek, připravenost na pilot & Lessons Learned
        </h1>
        <p className="slide-subtitle">
          End-to-end MVP s kompletní monetizací, otestovanými platebními toky a
          produkční disciplínou v CI.
        </p>
      </div>

      <div className="s4-grid">
        {/* Column 1: Sprint 6 Deliverables */}
        <section className="s4-col">
          <div className="s4-col-head">
            <span
              className="s4-col-icon"
              style={{ background: 'var(--tl-pine)' }}
            >
              <PackageCheck size={17} />
            </span>
            <div>
              <h2 className="s4-col-title">Co jsme dodali ve Sprintu 6</h2>
            </div>
          </div>
          <ul className="s4-list">
            <li>
              <span
                className="s4-bullet-dot"
                style={{ background: 'var(--tl-pine)' }}
              />
              <span>
                <strong>Tarif trenéra:</strong> automatické počítání aktivních
                klientů v měsíci (3 zdarma, 49 Kč/klient, strop 1 490 Kč).
              </span>
            </li>
            <li>
              <span
                className="s4-bullet-dot"
                style={{ background: 'var(--tl-pine)' }}
              />
              <span>
                <strong>Ceník napříč cestou:</strong> transparentní příklady na
                landing page, při registraci i v sekci Účet.
              </span>
            </li>
            <li>
              <span
                className="s4-bullet-dot"
                style={{ background: 'var(--tl-pine)' }}
              />
              <span>
                <strong>Simulovaná platba + e-maily:</strong> stav zamítnuté i
                úspěšné platby bez reálné karty vč. notifikací.
              </span>
            </li>
            <li>
              <span
                className="s4-bullet-dot"
                style={{ background: 'var(--tl-pine)' }}
              />
              <span>
                <strong>Monetizace & rozhodnutí týmu:</strong> bez časového
                trialu; při neplacení 14 dní grace → read-only nad 3 klienty.
              </span>
            </li>
            <li>
              <span
                className="s4-bullet-dot"
                style={{ background: 'var(--tl-pine)' }}
              />
              <span>
                <strong>Profil trenéra & zanedbaná disciplína:</strong>{' '}
                důvěryhodná pozvánka + jemné upozornění v profilu psa.
              </span>
            </li>
            <li>
              <span
                className="s4-bullet-dot"
                style={{ background: 'var(--tl-pine)' }}
              />
              <span>
                <strong>Code Review #2 kvalita:</strong> strojové error kódy, FK
                indexy, MSW testy, HTTP/DB cross-user testy, refaktoring.
              </span>
            </li>
          </ul>
          <div className="s4-col-foot">
            Kompletní monetizace + kvalitní testovací pokrytí v CI
          </div>
        </section>

        {/* Column 2: MVP Status & Market Opportunity */}
        <section className="s4-col">
          <div className="s4-col-head">
            <span
              className="s4-col-icon"
              style={{ background: 'var(--dog-2)' }}
            >
              <Rocket size={17} />
            </span>
            <div>
              <h2 className="s4-col-title">Stav MVP & šance na trhu</h2>
            </div>
          </div>
          <ul className="s4-list">
            <li>
              <span
                className="s4-bullet-dot"
                style={{ background: 'var(--dog-2)' }}
              />
              <span>
                <strong>Hotové end-to-end MVP:</strong> nasazené na stagingu a
                připravené pro reálný <strong>pilot 3–5 trenérů</strong>.
              </span>
            </li>
            <li>
              <span
                className="s4-bullet-dot"
                style={{ background: 'var(--dog-2)' }}
              />
              <span>
                <strong>Přirozený virální kanál:</strong> 1 trenér jedním QR
                kódem přivede <strong>15–40 psovodů</strong> bez placené reklamy.
              </span>
            </li>
            <li>
              <span
                className="s4-bullet-dot"
                style={{ background: 'var(--dog-2)' }}
              />
              <span>
                <strong>Zdravá ekonomika akvizice:</strong> CAC ≤ 1 500 Kč se
                vrátí do <strong>3 měsíců</strong> (588 Kč/měs. při 15 klientech).
              </span>
            </li>
            <li>
              <span
                className="s4-bullet-dot"
                style={{ background: 'var(--dog-2)' }}
              />
              <span>
                <strong>Jasné kritérium po pilotu:</strong> ověřit ochotu platit
                za podporu mezi lekcemi a konverzi ≥ 40 % trenérů na 4.+ klienta.
              </span>
            </li>
          </ul>
          <div className="s4-col-foot s4-col-foot--pine">
            Další krok: pilot 3–5 trenérů → rozhodnutí podle dat
          </div>
        </section>

        {/* Column 3: Lessons Learned */}
        <section className="s4-col">
          <div className="s4-col-head">
            <span
              className="s4-col-icon"
              style={{ background: 'var(--dog-1)' }}
            >
              <Lightbulb size={17} />
            </span>
            <div>
              <h2 className="s4-col-title">Lessons Learned</h2>
            </div>
          </div>
          <ul className="s4-list">
            <li>
              <span
                className="s4-bullet-dot"
                style={{ background: 'var(--dog-1)' }}
              />
              <span>
                <strong>Discovery vyškrtlo zbytečné funkce:</strong> 1 poctivý
                rozhovor zrušil „hlídání“ psovodů, složité tabulky disciplín i
                limit do 15 psů.
              </span>
            </li>
            <li>
              <span
                className="s4-bullet-dot"
                style={{ background: 'var(--dog-1)' }}
              />
              <span>
                <strong>Mobile-first na place vyhrál:</strong> na cvičáku s psem
                na vodítku rozhoduje 1 hlavní akce a 44–56 px tlačítka, ne husté
                dashboardy.
              </span>
            </li>
            <li>
              <span
                className="s4-bullet-dot"
                style={{ background: 'var(--dog-1)' }}
              />
              <span>
                <strong>Kvalita kódu & review pravidla:</strong> přísný design
                kontrakt, <span className="mono">knip</span>, security audit a
                automatické testy v CI šetří čas v každém dalším sprintu.
              </span>
            </li>
          </ul>
          <div className="s4-col-foot">
            Méně funkcí, vyšší kvalita — každý krok ověřen uživatelem
          </div>
        </section>
      </div>

      {/* Bottom Closing Callout */}
      <div
        className={`s4-closing-banner ${showBanner ? '' : 's4-closing-banner--muted'}`}
      >
        <div>
          <div className="s4-closing-lead">
            Děkujeme za pozornost — prostor pro vaše dotazy.
          </div>
          <div className="s4-closing-sub">
            TrainLoop · Tým 5 · Připraveno pro pilotní nasazení u prvních 3–5
            trenérů
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="hero-pill mono">{ENVIRONMENTS.staging.baseUrl}</span>
          <span className="hero-pill hero-pill--emerald mono">Kód: K7M2PQ</span>
        </div>
      </div>
    </div>
  );
}
