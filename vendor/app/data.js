// xdrandom.me — tartalom. Minden itt szereplő dolog valódi és fut (vagy kész),
// nincs kitalált metrika és nincs kitalált ügyfél. A kártyák textúrái ebből készülnek.

export const FILTERS = [
  { id: 'kiemelt', label: 'Kiemelt' },
  { id: 'projekt', label: 'Projektek' },
  { id: 'homelab', label: 'Homelab' },
  { id: 'stack', label: 'Stack' },
  { id: 'eszkoz', label: 'Eszközök' },
];

// kind: a kártya rajzának típusa (textures.js), shape: p = álló, l = fekvő, s = négyzet
export const ITEMS = [
  // ---------------- PROJEKTEK ----------------
  {
    slug: 'l0calh0st', cat: 'projekt', featured: true, kind: 'terminal', shape: 'l',
    name: 'l0calh0st', sub: 'AI Bridge', area: 'Web · AI', status: 'Élesben', live: true,
    tags: ['FastAPI', 'WebAuthn', 'Supabase', 'RAG', 'LXC'],
    text: 'Saját webes AI terminál és gép-híd. Passkey (WebAuthn) belépés, Supabase OAuth, több-ágenses Agent Swarm kód- és biztonsági átvizsgáláshoz, SSRF-védett URL-olvasó és lokális RAG kereső.',
    links: [['l0calh0st.xdrandom.me', 'https://l0calh0st.xdrandom.me']],
    lines: [
      ['cmd', 'l0calh0st swarm --scan ./repo'],
      ['out', '› 4 ágens: coder · reviewer · security · rag'],
      ['out', '› passkey session ok · SSRF guard aktív'],
      ['ok', '✓ átvizsgálás kész, jelentés mentve'],
      ['cmd', 'l0calh0st read https://example.com'],
      ['out', '› URL ellenőrizve · privát címek tiltva'],
    ],
  },
  {
    slug: 'safeframe', cat: 'projekt', featured: true, kind: 'poster', shape: 'p',
    name: 'SafeFrame', sub: 'v2.10', area: 'Android · on-device AI', status: 'Élesben · v2.10', live: true,
    tags: ['Kotlin', 'Jetpack Compose', 'ONNX Runtime', 'X25519', 'ChaCha20-Poly1305'],
    text: 'Szülői felügyelet Androidra, ami nem kémkedik. A képernyőt a gyerek telefonján, offline elemzi egy YOLOv8 modell, és kitakarja a nem gyerekeknek való tartalmat. A kép soha nem hagyja el a telefont. A szülői párosítás végponttól végpontig titkosított, az app aláírt frissítéseket kap a saját reléről, és éles detekciós adatokon hangolt küszöbökkel dolgozik.',
    links: [['safeframe.csg.technology', 'https://safeframe.csg.technology']],
    steps: [
      ['ChangeDetector', '< 0,1 ms. Ha nem mozdul semmi, a modell el sem indul.'],
      ['NudeNet YOLOv8', 'ONNX Runtime, 320×320, fixen 2 szálon.'],
      ['MaskPlateView', 'Kitakarás az érintések megakasztása nélkül.'],
      ['Adaptív FPS', '2, 4 vagy 10 képkocka másodpercenként, a mozgástól függően.'],
    ],
  },
  {
    slug: 'xdrop', cat: 'projekt', featured: true, kind: 'upload', shape: 'l',
    name: 'xdrop', sub: 'fájlmegosztó', area: 'Web · self-hosted', status: 'Élesben · nyílt forrás', live: true,
    tags: ['FastAPI', 'SQLite', 'nginx', 'Vanilla JS', 'Docker'],
    text: 'Drag & drop fájlmegosztó méretkorlát nélkül. Darabolt, megszakítás után folytatható feltöltés, lejárati idős és jelszavas linkek, feltöltési link barátoknak, előnézet, zip letöltés és teljes fájlkezelő mappákkal. A fájlok a homelab HDD-jén vannak, a forráskód MIT licenccel GitHubon.',
    links: [['drop.xdrandom.me', 'https://drop.xdrandom.me'], ['github.com/xdrandomcool1/xdrop', 'https://github.com/xdrandomcool1/xdrop']],
    steps: [
      ['Adaptív chunk', '4–64 MB darabok, a Cloudflare 100 MB-os kéréslimitje alatt.'],
      ['Folytatható feltöltés', 'Megszakadt kapcsolat után onnan megy tovább, ahol abbamaradt.'],
      ['X-Accel-Redirect', 'A letöltést az nginx szolgálja ki, Range támogatással.'],
    ],
  },
  {
    slug: 'liquid-glass', cat: 'projekt', featured: true, kind: 'glass', shape: 'l',
    name: 'Liquid Glass', sub: 'dashboard', area: 'Web · homelab', status: 'Élesben', live: true,
    tags: ['WebGL', 'Python', 'Docker', 'ntfy'],
    text: 'Glance-stílusú homelab kezdőlap Apple Liquid Glass optikával. A fénytörést egy saját WebGL shader számolja minden üveg elemre, Safarin is. Proxmox, Uptime Kuma és speedtest adatok, ntfy push riasztás leállásnál.',
    links: [],
  },
  {
    slug: 'homelab-ios', cat: 'projekt', kind: 'phone', shape: 'p',
    name: 'Homelab', sub: 'iOS app', area: 'iOS · SwiftUI', status: 'Saját telefonon', live: false,
    tags: ['SwiftUI', 'WidgetKit', 'Swift Charts'],
    text: 'Natív SwiftUI app és widgetek ugyanabból az API-ból: Proxmox node-ok grafikonnal, vendéglista, monitorok, commitok és CI. Leállás- és helyreállás-értesítés. Mac nélkül épül, xtool-lal WSL-ben.',
    links: [],
  },
  {
    slug: 'cluster-control', cat: 'projekt', featured: true, kind: 'graph', shape: 'l',
    name: 'OTTHON', sub: 'Cluster Control', area: 'Web · Proxmox', status: 'Élesben', live: true,
    tags: ['FastAPI', 'Proxmox API', 'Python'],
    text: 'Valós idejű Proxmox VE dashboard, minden adat közvetlenül a Proxmox API-ról: node-ok, VM-ek és LXC-k, RRD trendek, indítás és leállítás, feladatnapló. HMAC-aláírt session, rate-limitelt belépés.',
    links: [],
  },
  {
    slug: 'kamerak', cat: 'projekt', kind: 'cams', shape: 's',
    name: 'Smart Home', sub: 'kamerák', area: 'Smart home', status: 'Élesben', live: true,
    tags: ['RTSP', 'go2rtc', 'WebRTC', 'Home Assistant'],
    text: 'IP kamerák RTSP-n át Home Assistantba és Apple Home-ba. A fő streamek go2rtc-n és WebRTC-n keresztül érkeznek, Scrypted híddal.',
    links: [],
  },
  {
    slug: 'geolens', cat: 'projekt', featured: true, kind: 'map', shape: 'p',
    name: 'GeoLens', sub: 'EXIF térkép', area: 'Asztali app', status: 'Publikus repó', live: false,
    tags: ['MapLibre', 'EXIF', 'JavaScript'],
    text: 'Asztali alkalmazás, ami a fotók EXIF GPS-adataiból interaktív térképre rakja a képeket. Hőtérképet rajzol a fotózási helyekről, és PDF úti naplót exportál.',
    links: [['github.com/xdrandomcool1/GeoLens', 'https://github.com/xdrandomcool1/GeoLens']],
  },
  {
    slug: 'homelab-diagram', cat: 'projekt', kind: 'topo', shape: 'l',
    name: 'Homelab', sub: 'diagram', area: 'Eszköz · SVG', status: 'Kész', live: false,
    tags: ['Python', 'YAML', 'SVG'],
    text: 'r/homelab-stílusú klaszter ábra YAML leltárból. Minden kábel, node, konténer és publikus hostnév egy helyen, a vonalvastagság a linksebesség. Posztolható, kitakart változat egy kapcsolóval.',
    links: [],
  },

  // ---------------- HOMELAB ----------------
  {
    slug: 'prxmox', cat: 'homelab', featured: true, kind: 'rack', shape: 'p',
    name: 'prxmox', sub: 'PVE 9 · LXC', area: 'Proxmox node · otthon', status: 'Élesben', live: true,
    tags: ['Proxmox VE 9', 'Debian LXC', 'nginx'],
    text: 'Az otthoni klaszter fő node-ja. Debian LXC konténerekben fut rajta ez az oldal, a gateway (Cloudflare Tunnel és Nginx Proxy Manager), a metrikák, a monitorozás és a SafeFrame relé.',
    links: [['status.xdrandom.me', 'https://status.xdrandom.me']],
    services: [['xdrandom.me', 'web'], ['gateway', 'tunnel · NPM'], ['Grafana + InfluxDB', 'metrikák'], ['Uptime Kuma', 'monitor'], ['Speedtest Tracker', 'sávszél'], ['Liquid Glass dashboard', 'kezdőlap'], ['SafeFrame relé', 'párosítás · frissítés'], ['Wake-on-LAN Hub', 'API']],
  },
  {
    slug: 'pve-laptop', cat: 'homelab', kind: 'rack', shape: 'p',
    name: 'pve-laptop', sub: 'PVE 9 · umbrelOS VM', area: 'Proxmox node · otthon', status: 'Élesben', live: true,
    tags: ['Proxmox VE 9', 'umbrelOS', 'Tailscale'],
    text: 'A második otthoni Proxmox node, egy umbrelOS VM-mel. Itt fut a smart home, a fotók, az asszisztens, az AI bridge és a fájlmegosztó.',
    links: [],
    services: [['Home Assistant', 'smart home'], ['Immich', 'fotók'], ['OpenClaw', 'asszisztens'], ['l0calh0st', 'AI bridge'], ['xdrop', 'fájlmegosztás'], ['Tailscale', 'exit node']],
  },
  {
    slug: 'gcp', cat: 'homelab', kind: 'rack', shape: 'p',
    name: 'gcp', sub: 'Frankfurt · Iowa', area: 'Google Cloud · 2 gép', status: 'Élesben', live: true,
    tags: ['Google Cloud', 'QNet', 'Tailscale'],
    text: 'Két Google Cloud gép Frankfurtban és Iowában. A klaszter quorumját egy QNet szavazó tartja, innen fut a külső státuszoldal, és ide érkeznek az esti mentések.',
    links: [],
    services: [['QNet', 'quorum'], ['Uptime Kuma', 'külső státusz'], ['Tailscale', 'subnet router'], ['vzdump → felhő', 'backup']],
  },
  {
    slug: 'cloudflare-tunnel', cat: 'homelab', featured: true, kind: 'tunnel', shape: 's',
    name: 'Tunnel', sub: '0 nyitott port', area: 'Hálózat · Cloudflare', status: 'Élesben', live: true,
    tags: ['Cloudflare Tunnel', 'Zero Trust', 'Tailscale'],
    text: 'Minden publikus szolgáltatás Cloudflare Tunnelen jön be, nyitott port nélkül. A gépek között Tailscale, otthon folytonos LAN. Ez az oldal is így érkezik: Cloudflare Tunnel, nginx, Debian LXC, Proxmox VE.',
    links: [['status.xdrandom.me', 'https://status.xdrandom.me']],
  },
  {
    slug: 'mentes', cat: 'homelab', featured: true, kind: 'backup', shape: 's',
    name: 'Mentés', sub: '7 / 4 / 1', area: 'Backup · vzdump', status: 'Minden este 21:00', live: true,
    tags: ['vzdump', 'zstd', 'snapshot'],
    text: 'Napi, heti és havi mentés (7/4/1), esténként 21:00-kor, snapshot módban, zstd tömörítéssel a felhőbe. A kártyán élő visszaszámláló a következő mentésig, budapesti idő szerint.',
    links: [],
  },
  {
    slug: 'statusz', cat: 'homelab', kind: 'status', shape: 'l',
    name: 'Élő státusz', sub: 'status.xdrandom.me', area: 'Monitorozás', status: 'Nyilvános', live: true,
    tags: ['Uptime Kuma', 'GCP', 'ntfy'],
    text: 'A nyilvános státuszoldal egy külső Google Cloud gépről figyeli a szolgáltatásokat, így akkor is mutatja a leállást, ha az otthoni hálózat esik ki.',
    links: [['status.xdrandom.me', 'https://status.xdrandom.me']],
  },

  // ---------------- STACK ----------------
  {
    slug: 'halozat', cat: 'stack', featured: true, kind: 'stack', shape: 'p', n: '01',
    name: 'Hálózat', sub: '', area: 'Fókusz', status: 'Fókusz',
    tags: ['802.1Q VLAN', 'MikroTik RouterOS', 'SC/APC fiber', 'Tailscale', 'Cloudflare Zero Trust'],
    text: 'VLAN-ok, MikroTik, AiMesh, 60 GHz-es wireless bridge, és egy saját kezűleg lefektetett 100 méteres single-mode optika. A következő lépés a 2.5 GbE gerinc.',
    links: [],
  },
  {
    slug: 'infra-devops', cat: 'stack', kind: 'stack', shape: 'p', n: '02',
    name: 'Infra', sub: '& DevOps', area: 'Fókusz', status: 'Fókusz',
    tags: ['Proxmox VE', 'Debian', 'Docker', 'nginx', 'Grafana', 'PowerShell'],
    text: 'Proxmox klaszter, Debian LXC-k, Docker Compose, systemd és kulcsalapú SSH mindenhova. Esti snapshot mentés zstd-vel a felhőbe.',
    links: [],
  },
  {
    slug: 'full-stack', cat: 'stack', kind: 'stack', shape: 'p', n: '03',
    name: 'Full-stack', sub: 'fejlesztés', area: 'Fókusz', status: 'Fókusz',
    tags: ['Python', 'FastAPI', 'TypeScript', 'JavaScript', 'Tailwind', 'Supabase', 'PostgreSQL'],
    text: 'Webes eszközök és API-k a saját infrastruktúrára: hitelesítés, valós idejű dashboardok, PWA-k.',
    links: [],
  },
  {
    slug: 'mobil', cat: 'stack', kind: 'stack', shape: 'p', n: '04',
    name: 'Mobil', sub: 'Android · iOS', area: 'Fókusz', status: 'Fókusz',
    tags: ['Kotlin', 'Jetpack Compose', 'ONNX Runtime', 'Swift', 'SwiftUI', 'WidgetKit'],
    text: 'Natív Android fejlesztés on-device gépi tanulással, végponttól végpontig titkosított párosítással. iOS-en SwiftUI app és widgetek Liquid Glass-szal, Mac nélkül buildelve.',
    links: [],
  },
  {
    slug: 'self-hosted-ai', cat: 'stack', featured: true, kind: 'stack', shape: 'p', n: '05',
    name: 'Self-hosted', sub: 'AI', area: 'Fókusz', status: 'Fókusz',
    tags: ['Ollama', 'LiteLLM', 'OpenClaw', 'OpenRouter', 'Gemini'],
    text: 'Lokális és felhős modellek, proxyk és több-ágenses rendszerek, a saját gépeken és a felhőben.',
    links: [],
  },
  {
    slug: 'hardver', cat: 'stack', kind: 'stack', shape: 'p', n: '06',
    name: 'Hardver', sub: 'PCB · RF', area: 'Fókusz', status: 'Fókusz',
    tags: ['KiCad', 'M5Stack', 'LilyGO', 'CC1101'],
    text: 'PCB tervezés KiCadben, M5Stack és LilyGO modulok, CC1101 RF és egy saját időjárásállomás.',
    links: [],
  },

  // ---------------- ESZKÖZÖK (self-hosted szolgáltatások) ----------------
  {
    slug: 'home-assistant', cat: 'eszkoz', featured: true, kind: 'tile', shape: 's', glyph: 'house',
    name: 'Home Assistant', sub: 'smart home', area: 'pve-laptop', status: 'Élesben', live: true,
    tags: ['Home Assistant', 'Apple Home', 'Scrypted'],
    text: 'A smart home központja a pve-laptop node-on: kamerák, érzékelők és automatizmusok, Apple Home felé Scrypted híddal.',
    links: [],
  },
  {
    slug: 'immich', cat: 'eszkoz', kind: 'tile', shape: 's', glyph: 'photo',
    name: 'Immich', sub: 'fotók', area: 'pve-laptop', status: 'Élesben', live: true,
    tags: ['Immich', 'Docker'],
    text: 'Saját fotókönyvtár a homelabon, felhős fotószolgáltatás helyett.',
    links: [],
  },
  {
    slug: 'grafana', cat: 'eszkoz', kind: 'tile', shape: 's', glyph: 'chart',
    name: 'Grafana', sub: '+ InfluxDB', area: 'prxmox', status: 'Élesben', live: true,
    tags: ['Grafana', 'InfluxDB'],
    text: 'Metrikák a klaszterről: a node-ok, konténerek és a hálózat idősorai InfluxDB-ben, Grafanán ábrázolva.',
    links: [],
  },
  {
    slug: 'uptime-kuma', cat: 'eszkoz', kind: 'tile', shape: 's', glyph: 'pulse',
    name: 'Uptime Kuma', sub: 'monitor', area: 'prxmox · gcp', status: 'Élesben', live: true,
    tags: ['Uptime Kuma', 'ntfy'],
    text: 'Belső és külső monitor: egy példány otthon, egy a Google Cloudban, leálláskor ntfy push értesítéssel.',
    links: [['status.xdrandom.me', 'https://status.xdrandom.me']],
  },
  {
    slug: 'tailscale', cat: 'eszkoz', kind: 'tile', shape: 's', glyph: 'mesh',
    name: 'Tailscale', sub: 'exit node · subnet', area: 'pve-laptop · gcp', status: 'Élesben', live: true,
    tags: ['Tailscale', 'WireGuard'],
    text: 'A gépek közti privát háló: otthon exit node, a felhőben subnet router.',
    links: [],
  },
  {
    slug: 'openclaw', cat: 'eszkoz', featured: false, kind: 'tile', shape: 's', glyph: 'claw',
    name: 'OpenClaw', sub: 'asszisztens', area: 'pve-laptop', status: 'Élesben', live: true,
    tags: ['OpenClaw', 'LiteLLM', 'Ollama'],
    text: 'Self-hosted AI asszisztens a pve-laptop node-on, lokális és felhős modellekkel.',
    links: [],
  },
];

export const ABOUT = {
  lines: [
    ['big', 'Kód. Hálózat. Homelab.'],
    ['big', 'Webes eszközöket és'],
    ['big', 'self-hosted AI-t fejlesztek,'],
    ['big', 'hálózatot építek, és mindezt'],
    ['big', 'egy saját Proxmox'],
    ['big', 'klaszteren üzemeltetem.'],
    ['grey', 'Ami itt szerepel,'],
    ['grey', 'az ténylegesen fut.'],
  ],
  facts: [
    ['Hol', 'Budapest (HU)'],
    ['Mit', 'Full-stack · hálózat · homelab'],
    ['Klaszter', '2 Proxmox node otthon, 2 Google Cloud gép'],
    ['Kívülről', '0 nyitott port, minden Cloudflare Tunnelen át'],
    ['Mentés', '7/4/1, esténként 21:00-kor'],
    ['Ez az oldal', 'Cloudflare Tunnel → nginx, Debian LXC, Proxmox VE'],
  ],
};

// a Stack panel két hulláma
export const WAVE_LEFT = [
  ['head', 'Hálózat'], '802.1Q VLAN', 'MikroTik RouterOS', 'AiMesh', '60 GHz bridge', 'SC/APC single-mode', 'Tailscale', 'Cloudflare Zero Trust',
  ['head', 'Infra & DevOps'], 'Proxmox VE', 'Debian LXC', 'Docker Compose', 'nginx', 'systemd', 'Grafana', 'PowerShell',
  ['head', 'Full-stack'], 'Python', 'FastAPI', 'TypeScript', 'JavaScript', 'Tailwind', 'Supabase', 'PostgreSQL',
  ['head', 'Mobil'], 'Kotlin', 'Jetpack Compose', 'ONNX Runtime', 'Swift', 'SwiftUI', 'WidgetKit',
  ['head', 'Self-hosted AI'], 'Ollama', 'LiteLLM', 'OpenClaw', 'OpenRouter', 'Gemini',
  ['head', 'Hardver'], 'KiCad', 'M5Stack', 'LilyGO', 'CC1101',
];
export const WAVE_RIGHT = [
  ['head', 'prxmox · PVE 9'], 'xdrandom.me', 'gateway', 'Grafana + InfluxDB', 'Uptime Kuma', 'Speedtest Tracker', 'Liquid Glass', 'SafeFrame relé', 'Wake-on-LAN Hub',
  ['head', 'pve-laptop · PVE 9'], 'Home Assistant', 'Immich', 'OpenClaw', 'l0calh0st', 'xdrop', 'Tailscale exit node',
  ['head', 'gcp · Frankfurt, Iowa'], 'QNet quorum', 'Uptime Kuma (külső)', 'Tailscale subnet router', 'vzdump → felhő',
  ['head', 'Kívülről'], 'Cloudflare Tunnel', '0 nyitott port',
];

// a bal oldali "Amire építek" sor: csak szöveges szómárkák, nem logók
export const BUILT_ON = ['Proxmox VE', 'Debian', 'Cloudflare', 'Tailscale', 'Docker', 'nginx', 'FastAPI', 'Kotlin', 'SwiftUI', 'Home Assistant', 'Grafana', 'ONNX'];

export const CONTACT = [
  { label: 'GitHub', text: 'github.com/xdrandomcool1', grey: 'github.com/', main: 'xdrandomcool1', href: 'https://github.com/xdrandomcool1' },
  { label: 'Élő státusz', text: 'status.xdrandom.me', grey: '.me', main: 'status.xdrandom', href: 'https://status.xdrandom.me', greyAfter: true },
];
