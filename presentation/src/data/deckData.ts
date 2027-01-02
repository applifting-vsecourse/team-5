export const ENVIRONMENTS = {
  local: {
    id: 'local',
    label: 'Lokální demo',
    baseUrl: 'http://localhost:3050',
    note: 'Doporučeno pro přihlášené flow v iframe (SameSite=Lax cookies)',
  },
  staging: {
    id: 'staging',
    label: 'Staging',
    baseUrl: 'https://team-5.vsepractical.applifting.dev',
    note: 'Veřejný staging server — ideální pro landing a QR kód pro publikum',
  },
} as const;

export type EnvId = keyof typeof ENVIRONMENTS;

export interface DemoRouteShortcut {
  label: string;
  path: string;
  shortPath: string;
}

export const DEMO_ROUTES: DemoRouteShortcut[] = [
  { label: 'Landing', path: '/', shortPath: '/' },
  { label: 'Pozvánka', path: '/invite?code=K7M2PQ', shortPath: 'K7M2PQ' },
  { label: 'Klienti', path: '/clients', shortPath: '/clients' },
  { label: 'Dnes', path: '/today', shortPath: '/today' },
  { label: 'Týden', path: '/week', shortPath: '/week' },
  { label: 'Historie', path: '/history', shortPath: '/history' },
  { label: 'Účet', path: '/account', shortPath: '/account' },
];

export interface WalkthroughStep {
  id: number;
  time: string;
  title: string;
  route: string;
  recommendedViewport: 'mobile' | 'desktop';
  roleBadge: string;
  summary: string;
  bullets: string[];
  showQr?: boolean;
}

export const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    id: 0,
    time: '~1:00',
    title: 'Úvod & Propojení (QR + Pozvánka)',
    route: '/invite?code=K7M2PQ',
    recommendedViewport: 'mobile',
    roleBadge: 'Landing & QR',
    summary:
      'Krátký pohled na landing page + živý QR kód K7M2PQ — publikum na mobilu vidí profil trenéra bez kontaktu a onboarding psovoda.',
    bullets: [
      'Jedním klikem přepneme na Landing / nebo necháme publikum naskenovat QR.',
      'Pozvánka propojí psovoda s trenérem bez složitého nastavování.',
    ],
    showQr: true,
  },
  {
    id: 1,
    time: '~2:00',
    title: 'Trenér plánuje trénink klienta',
    route: '/clients',
    recommendedViewport: 'desktop',
    roleBadge: 'Trenér · /clients',
    summary:
      'Jádro aplikace: přehled klientů s heatmapou aktivity, detail Rexe, rozpad cíle na kroky a naplánování tréninku do týdne.',
    bullets: [
      'Editor kroků: princip cíle, instrukce, kritérium zvládnutí, délka i vzory cílů.',
      'Trenér naplánuje trénink přímo do sdíleného týdne klienta.',
    ],
  },
  {
    id: 2,
    time: '~2:00',
    title: 'Psovod cvičí na place (mobil)',
    route: '/today',
    recommendedViewport: 'mobile',
    roleBadge: 'Psovod · /today & /week',
    summary:
      'Mobilní pohled 390×844 jednou rukou — dnešní trénink, týdenní plán a průchod krok po kroku až po uložení záznamu.',
    bullets: [
      'Týden (/week): upozornění na zanedbanou disciplínu i štítek změny plánu.',
      'Průchod tréninkem: stopky, kritérium, hodnocení, poznámka/video → záznam.',
    ],
  },
  {
    id: 3,
    time: '~1:15',
    title: 'Asynchronní zpětná vazba ve vlákně',
    route: '/history',
    recommendedViewport: 'desktop',
    roleBadge: 'Vlákno · /history',
    summary:
      'Trenér reaguje na záznam klienta (Baryk — slalom / Rex — přivolání) ve frontě Čeká na reakci a označí Vyřízeno.',
    bullets: [
      'Zpětná vazba zůstává u psa a konkrétního tréninku místo chaosu ve WhatsAppu.',
      'Psovod ihned vidí štítek Nová odpověď a může přímo navázat.',
    ],
  },
  {
    id: 4,
    time: '~1:15',
    title: 'Sprint 6: Moment konverze & Platba',
    route: '/account',
    recommendedViewport: 'mobile',
    roleBadge: 'Tarif · /account',
    summary:
      'Až když je jasná hodnota spolupráce: Marek má >3 aktivní klienty (6 klientů = 147 Kč), otevře Tarif/Ceník a projde platbu.',
    bullets: [
      'Průběžný stav („zatím“) vs. uplynulý měsíc k úhradě — jen za aktivní klienty.',
      'Simulovaná platba: zamítnutá (+ e-mail & opakovat) → úspěšná (+ potvrzení).',
    ],
  },
];

export interface CredentialRow {
  id: string;
  role: string;
  name: string;
  email: string;
  password: string;
  dogColor: string;
}

export const DEMO_CREDENTIALS: CredentialRow[] = [
  {
    id: 'trainer',
    role: 'Trenér',
    name: 'Marek',
    email: 'trener@trainloop.cz',
    password: 'password1',
    dogColor: 'var(--tl-pine)',
  },
  {
    id: 'handler',
    role: 'Psovod',
    name: 'Jan Novák',
    email: 'jan.novak@seznam.cz',
    password: 'password1',
    dogColor: 'var(--dog-1)',
  },
];

export const INVITE_CODE = 'K7M2PQ';

export const COVER_KPIS = [
  {
    eyebrow: 'Problém z praxe',
    value: '~40',
    unit: 'klientů / měs.',
    label:
      'Trenérka předává zadání ústně a odpovídá přes WhatsApp — klienti doma ztrácejí kontext a videa.',
    featured: true,
    accentColor: '#86efac',
    compactValue: false,
  },
  {
    eyebrow: 'Spolupráce 1:1 u psa',
    value: 'Plán → Záznam',
    unit: '→ Odpověď',
    label:
      'Trenér rozepíše kroky a kritérium, psovod cvičí jednou rukou na place a řeší dotazy ve vlákně u psa.',
    featured: false,
    accentColor: '#ffffff',
    compactValue: true,
  },
  {
    eyebrow: 'Férový model (Sprint 6)',
    value: '0 Kč / 49 Kč',
    unit: 'psovod · klient',
    label:
      'Psovod má deník navždy zdarma; trenér platí 49 Kč za aktivního klienta (3 zdarma, strop 1 490 Kč).',
    featured: false,
    accentColor: '#86efac',
    compactValue: true,
  },
];

export const TIMING_PLAN = [
  {
    slot: '0:00 – 1:00',
    duration: '1:00',
    slide: 'Slide 1 · Hook & Spolupráce',
    detail:
      'Deník psa, do kterého píše i trenér — smyčka plán → záznam → odpověď + validace z rozhovoru.',
  },
  {
    slot: '1:00 – 3:00',
    duration: '2:00',
    slide: 'Slide 2 · Lean Canvas & Discovery',
    detail:
      'Lean Canvas, vývoj strategie po rozhovoru, ekonomika a pravidla monetizace.',
  },
  {
    slot: '3:00 – 4:00',
    duration: '1:00',
    slide: 'Slide 3 · Krok 1: Úvod & QR pozvánka',
    detail:
      'Krátký pohled na landing + QR K7M2PQ (profil trenéra bez kontaktu a onboarding psovoda).',
  },
  {
    slot: '4:00 – 6:00',
    duration: '2:00',
    slide: 'Slide 3 · Krok 2: Trenér plánuje trénink',
    detail:
      'Klienti & heatmapa aktivity → Rex → editor kroků (princip, instrukce, kritérium, vzory) → plán.',
  },
  {
    slot: '6:00 – 8:00',
    duration: '2:00',
    slide: 'Slide 3 · Krok 3: Psovod cvičí na place',
    detail:
      'Mobil 390×844: Dnes, Týden (zanedbaná disciplína + štítek změny), průchod se stopkami a zápis.',
  },
  {
    slot: '8:00 – 9:15',
    duration: '1:15',
    slide: 'Slide 3 · Krok 4: Zpětná vazba ve vlákně',
    detail:
      'Historie & Čeká na reakci (Baryk / Rex) → odpověď trenéra + Vyřízeno → Nová odpověď u psovoda.',
  },
  {
    slot: '9:15 – 10:30',
    duration: '1:15',
    slide: 'Slide 3 · Krok 5: Sprint 6 Tarif & Platba',
    detail:
      'Marek >3 aktivní klienti (6 = 147 Kč), Tarif & Ceník, simulovaná platba (zamítnutá → úspěšná).',
  },
  {
    slot: '10:30 – 12:00',
    duration: '1:30',
    slide: 'Slide 4 · Sprint 6, MVP & Lessons Learned',
    detail:
      'Dodaný přírůstek, připravenost na pilot 3–5 trenérů a hlavní poučení z vývoje.',
  },
];
