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
  roleHint?: string;
}

export const DEMO_ROUTES: DemoRouteShortcut[] = [
  { label: 'Landing', path: '/', roleHint: 'Veřejné' },
  { label: 'Registrace', path: '/signup', roleHint: 'Veřejné' },
  { label: 'Přihlášení', path: '/login', roleHint: 'Auth' },
  { label: 'Pozvánka', path: '/invite?code=K7M2PQ', roleHint: 'QR' },
  { label: 'Klienti', path: '/clients', roleHint: 'Trenér' },
  { label: 'Účet & Tarif', path: '/account', roleHint: 'Platba' },
];

export interface WalkthroughStep {
  id: number;
  time: string;
  title: string;
  route: string;
  recommendedViewport: 'mobile' | 'desktop';
  roleBadge: string;
  roleTone: 'public' | 'trainer' | 'handler' | 'billing';
  summary: string;
  bullets: string[];
  showQr?: boolean;
}

export const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    id: 0,
    time: '~1:30',
    title: 'Návštěvník & Ceník',
    route: '/',
    recommendedViewport: 'desktop',
    roleBadge: 'Veřejný web',
    roleTone: 'public',
    summary:
      'Průchod landing page: jasná hodnota pro psovoda i trenéra, nulová bariéra a transparentní ceník.',
    bullets: [
      'Psovod neplatí nic (0 Kč) — deník psa funguje i bez trenéra.',
      'Příklad přímo v ceníku: 10 aktivních klientů = 343 Kč / měsíc.',
    ],
  },
  {
    id: 1,
    time: '~1:30',
    title: 'Hodnota v praxi: plán & reakce',
    route: '/clients',
    recommendedViewport: 'desktop',
    roleBadge: 'Trenér → Psovod',
    roleTone: 'trainer',
    summary:
      'Trenér Marek otevře Rexe, upraví krok plánu a psovod Jan na place vidí přesně co cvičit.',
    bullets: [
      'Princip + konkrétní krok s kritériem zvládnutí místo ztracených poznámek.',
      'Psovod odešle záznam s videem/poznámkou, trenér odpoví ve vlákně u tréninku.',
    ],
  },
  {
    id: 2,
    time: '~1:30',
    title: 'Publikum živě: QR & Pozvánka',
    route: '/invite?code=K7M2PQ',
    recommendedViewport: 'mobile',
    roleBadge: 'Interaktivní QR',
    roleTone: 'handler',
    summary:
      'Publikum si na mobilu naskenuje pozvánku K7M2PQ a projde si reálný onboarding psovoda.',
    bullets: [
      'Pozvánka zobrazí veřejný profil trenéra (bez zveřejnění soukromého kontaktu).',
      'Jeden kód spojí psovoda s trenérem bez složitého nastavování.',
    ],
    showQr: true,
  },
  {
    id: 3,
    time: '~2:00',
    title: 'Moment konverze & Tarif trenéra',
    route: '/account',
    recommendedViewport: 'mobile',
    roleBadge: 'Tarif',
    roleTone: 'billing',
    summary:
      'Marek má v aktuálním měsíci >3 aktivní klienty — ukážeme živý přehled vs. uplynulý měsíc.',
    bullets: [
      'Průběžný měsíc („zatím“) roste jen s aktivními klienty, ne za neaktivní psy.',
      'Uplynulý měsíc k úhradě + přímý proklik na detailní ceník v Účtu.',
    ],
  },
  {
    id: 4,
    time: '~1:00',
    title: 'Simulovaná platba (Zamítnutá → Úspěšná)',
    route: '/account',
    recommendedViewport: 'mobile',
    roleBadge: 'Platba & E-maily',
    roleTone: 'billing',
    summary:
      'Bez zadávání reálné karty ověříme oba reálné stavy platební brány včetně e-mailů.',
    bullets: [
      'Zamítnutá platba → jasné upozornění, odeslaný e-mail a tlačítko Opakovat.',
      'Úspěšná platba → měsíc označen jako zaplacený + potvrzovací e-mail.',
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
    eyebrow: 'Validace z rozhovoru',
    value: '~40',
    unit: 'klientů / měs.',
    label:
      'Trenérka vede desítky klientů s lekcí 1× měsíčně — ústní zadání a WhatsApp nestačí.',
    featured: true,
    accentColor: '#86efac',
  },
  {
    eyebrow: 'Nulová bariéra',
    value: '0 Kč',
    unit: 'pro psovoda',
    label:
      'Deník psa, plán krok po kroku i historie navždy zdarma — s trenérem i bez něj.',
    featured: false,
    accentColor: '#ffffff',
  },
  {
    eyebrow: 'Férový ceník trenéra',
    value: '49 Kč',
    unit: '/ aktivní klient',
    label:
      'První 3 aktivní klienti zdarma, strop 1 490 Kč / měs. (od 34. klienta nic navíc).',
    featured: false,
    accentColor: '#86efac',
  },
];

export const TIMING_PLAN = [
  {
    slot: '0:00 – 1:00',
    duration: '1:00',
    slide: 'Slide 1 · Hook & KPI',
    detail: 'Deník psa, do kterého píše i trenér + 3 validovaná čísla.',
  },
  {
    slot: '1:00 – 3:00',
    duration: '2:00',
    slide: 'Slide 2 · Lean Canvas & Discovery',
    detail:
      'Lean Canvas, posun strategie po rozhovoru, ekonomika a pravidla monetizace.',
  },
  {
    slot: '3:00 – 4:30',
    duration: '1:30',
    slide: 'Slide 3 · Krok 1: Návštěvník & Ceník',
    detail: 'Landing page, 0 Kč pro psovoda, výpočet 10 klientů = 343 Kč.',
  },
  {
    slot: '4:30 – 6:00',
    duration: '1:30',
    slide: 'Slide 3 · Krok 2: Hodnota v praxi',
    detail:
      'Trenér upraví krok u Rexe, psovod cvičí na place a odešle záznam/video.',
  },
  {
    slot: '6:00 – 7:30',
    duration: '1:30',
    slide: 'Slide 3 · Krok 3: QR pozvánka pro publikum',
    detail: 'Publikum skenuje QR K7M2PQ → profil trenéra a onboarding psovoda.',
  },
  {
    slot: '7:30 – 9:30',
    duration: '2:00',
    slide: 'Slide 3 · Krok 4: Konverze & Tarif',
    detail:
      'Marek >3 aktivní klienti, průběžný stav („zatím“) vs. minulý měsíc k úhradě.',
  },
  {
    slot: '9:30 – 10:30',
    duration: '1:00',
    slide: 'Slide 3 · Krok 5: Simulovaná platba',
    detail:
      'Zamítnutá platba (+ e-mail, opakovat) → úspěšná platba (+ potvrzení).',
  },
  {
    slot: '10:30 – 12:00',
    duration: '1:30',
    slide: 'Slide 4 · Sprint 6, MVP & Lessons Learned',
    detail:
      'Dodaný přírůstek, připravenost na pilot 3–5 trenérů a hlavní poučení.',
  },
];
