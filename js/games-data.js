window.GAMES_CATALOG = [
  {
    id: 'eggy-car',
    title: 'Eggy Car',
    category: 'hyper-casual',
    categoryLabel: 'Hyper-Casual',
    rating: 9.4,
    popularity: 100,
    isNew: false,
    badge: 'Popular',
    controls: 'A / D or Left / Right Arrows (or on-screen pedals) to drive & balance the egg!',
    desc: 'Drive across bumpy hills with a fragile egg on your roof. Collect coins and go as far as you can without dropping it!',
    thumbSvg: `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sky1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#bae6fd"/></linearGradient>
      </defs>
      <rect width="320" height="200" fill="url(#sky1)"/>
      <circle cx="265" cy="42" r="24" fill="#fde047" opacity="0.9"/>
      <path d="M0 155 Q80 115 160 148 T320 132 L320 200 L0 200 Z" fill="#22c55e"/>
      <path d="M0 168 Q90 132 175 160 T320 146 L320 200 L0 200 Z" fill="#16a34a"/>
      <g transform="translate(115, 96) rotate(-7)">
        <rect x="0" y="20" width="84" height="26" rx="8" fill="#ef4444"/>
        <path d="M16 20 L28 4 L58 4 L70 20 Z" fill="#fca5a5" opacity="0.85"/>
        <ellipse cx="43" cy="-2" rx="11" ry="14" fill="#fef3c7" stroke="#f59e0b" stroke-width="2"/>
        <circle cx="18" cy="48" r="12" fill="#1e293b"/><circle cx="18" cy="48" r="5" fill="#94a3b8"/>
        <circle cx="66" cy="48" r="12" fill="#1e293b"/><circle cx="66" cy="48" r="5" fill="#94a3b8"/>
      </g>
      <circle cx="238" cy="108" r="11" fill="#fbbf24" stroke="#f59e0b" stroke-width="2"/>
      <text x="238" y="112" text-anchor="middle" font-size="11" font-weight="900" fill="#78350f">$</text>
    </svg>`
  },
  {
    id: 'tiny-fishing',
    title: 'Tiny Fishing',
    category: 'hyper-casual',
    categoryLabel: 'Hyper-Casual',
    rating: 9.3,
    popularity: 96,
    isNew: false,
    badge: 'Hit',
    controls: 'Click / Space to cast! Move mouse or A / D while reeling up to catch fish.',
    desc: 'Cast your line deep into the ocean, hook rare golden fish, and upgrade your depth & hook capacity.',
    thumbSvg: `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sea1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0284c7"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
      </defs>
      <rect width="320" height="58" fill="#7dd3fc"/>
      <rect y="58" width="320" height="142" fill="url(#sea1)"/>
      <path d="M85 48 L145 48 L135 64 L95 64 Z" fill="#b45309"/>
      <circle cx="115" cy="36" r="9" fill="#fde68a"/>
      <path d="M124 38 Q165 18 190 52" stroke="#78350f" stroke-width="3" fill="none"/>
      <line x1="190" y1="52" x2="190" y2="146" stroke="#e2e8f0" stroke-width="2" stroke-dasharray="3 2"/>
      <path d="M190 146 C190 158 178 158 180 148" stroke="#f8fafc" stroke-width="3" fill="none"/>
      <g transform="translate(80, 118)"><ellipse rx="18" ry="10" fill="#fb923c"/><polygon points="-16,0 -27,-8 -27,8" fill="#ea580c"/><circle cx="9" cy="-2" r="2.2" fill="#0f172a"/></g>
      <g transform="translate(242, 138)"><ellipse rx="21" ry="11" fill="#facc15"/><polygon points="18,0 30,-9 30,9" fill="#eab308"/><circle cx="-10" cy="-2" r="2.4" fill="#0f172a"/></g>
      <g transform="translate(135, 168)"><ellipse rx="14" ry="8" fill="#f472b6"/><polygon points="-13,0 -22,-6 -22,6" fill="#db2777"/></g>
    </svg>`
  },
  {
    id: 'slice-master',
    title: 'Slice Master',
    category: 'hyper-casual',
    categoryLabel: 'Hyper-Casual',
    rating: 9.1,
    popularity: 92,
    isNew: true,
    badge: 'New',
    controls: 'Click or press Space to flip the knife forward and slice targets!',
    desc: 'Flip your blade through the air, slice blocks & fruits for combos, dodge red spikes, and hit the x10 target!',
    thumbSvg: `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bgSlice" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#311042"/><stop offset="100%" stop-color="#130921"/></linearGradient>
      </defs>
      <rect width="320" height="200" fill="url(#bgSlice)"/>
      <rect x="62" y="102" width="46" height="46" rx="8" fill="#f43f5e" transform="rotate(-14 85 125)"/>
      <rect x="195" y="74" width="44" height="44" rx="8" fill="#22d3ee" transform="rotate(18 217 96)"/>
      <g transform="translate(152, 86) rotate(-32)">
        <rect x="-6" y="-42" width="12" height="52" rx="3" fill="#e2e8f0"/>
        <rect x="-5" y="10" width="10" height="24" rx="3" fill="#7b4dff"/>
      </g>
      <line x1="115" y1="55" x2="195" y2="135" stroke="#fde047" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
      <rect x="255" y="128" width="48" height="62" rx="6" fill="#10b981"/>
      <text x="279" y="164" text-anchor="middle" font-size="16" font-weight="900" fill="#fff">x10</text>
    </svg>`
  },
  {
    id: 'mini-battles',
    title: 'MiniBattles',
    category: '2-player',
    categoryLabel: '2-Player & Battle',
    rating: 9.5,
    popularity: 98,
    isNew: false,
    badge: '2 Player',
    controls: 'P1: W key | P2: Up Arrow (or toggle 1P vs AI!). One-button chaos!',
    desc: '3 classic 1-button party battles in one arena: Tank Duel, Soccer Clash, and Archery!',
    thumbSvg: `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="200" fill="#1e1b4b"/>
      <rect x="0" y="152" width="320" height="48" fill="#312e81"/>
      <g transform="translate(68, 122)">
        <rect x="-22" y="-10" width="44" height="22" rx="6" fill="#3b82f6"/>
        <rect x="10" y="-6" width="24" height="7" rx="3" fill="#93c5fd"/>
        <circle cx="-12" cy="14" r="7" fill="#0f172a"/><circle cx="12" cy="14" r="7" fill="#0f172a"/>
      </g>
      <g transform="translate(252, 122)">
        <rect x="-22" y="-10" width="44" height="22" rx="6" fill="#ef4444"/>
        <rect x="-34" y="-6" width="24" height="7" rx="3" fill="#fca5a5"/>
        <circle cx="-12" cy="14" r="7" fill="#0f172a"/><circle cx="12" cy="14" r="7" fill="#0f172a"/>
      </g>
      <circle cx="160" cy="72" r="24" fill="#7b4dff" opacity="0.25"/>
      <text x="160" y="79" text-anchor="middle" font-size="22" font-weight="900" fill="#fbbf24">VS</text>
      <circle cx="160" cy="118" r="5" fill="#fde047"/>
    </svg>`
  },
  {
    id: 'obby-mini',
    title: 'Obby: Mini-Games',
    category: 'obby',
    categoryLabel: 'Obby & Survival',
    rating: 9.2,
    popularity: 95,
    isNew: true,
    badge: 'Trending',
    controls: 'WASD or Arrow Keys to move, Space to jump. Survive each rotating round!',
    desc: 'Survive rapid-fire Obby micro-challenges: Falling Tiles, Savage Hammers, and Math Spikes!',
    thumbSvg: `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="200" fill="#172554"/>
      <rect x="44" y="132" width="52" height="18" rx="4" fill="#22c55e"/>
      <rect x="106" y="132" width="52" height="18" rx="4" fill="#ef4444"/>
      <rect x="168" y="132" width="52" height="18" rx="4" fill="#22c55e"/>
      <rect x="230" y="132" width="52" height="18" rx="4" fill="#f59e0b"/>
      <g transform="translate(182, 90)">
        <rect x="0" y="18" width="22" height="24" rx="4" fill="#38bdf8"/>
        <rect x="3" y="0" width="16" height="16" rx="4" fill="#fde047"/>
        <circle cx="8" cy="7" r="2" fill="#0f172a"/><circle cx="14" cy="7" r="2" fill="#0f172a"/>
      </g>
      <g transform="translate(110, 48) rotate(-25)">
        <rect x="-4" y="-36" width="8" height="44" fill="#cbd5e1"/>
        <rect x="-20" y="6" width="40" height="20" rx="4" fill="#f43f5e"/>
      </g>
    </svg>`
  },
  {
    id: 'asmr-fidget',
    title: 'ASMR Relaxing Mini Games',
    category: 'relaxing',
    categoryLabel: 'Relaxing & ASMR',
    rating: 8.9,
    popularity: 85,
    isNew: false,
    badge: 'Chill',
    controls: 'Click, drag, or tap keys! Switch between Pop It, Soap Cutting & Mech Keys.',
    desc: 'Unwind with tactile sensory toys: rainbow Pop It bubbles, layered soap slicing, and RGB mechanical keys.',
    thumbSvg: `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="200" fill="#1a1625"/>
      <rect x="70" y="34" width="180" height="132" rx="22" fill="#2e2640" stroke="#4c3f6e" stroke-width="3"/>
      <circle cx="110" cy="68" r="16" fill="#f43f5e"/><circle cx="160" cy="68" r="16" fill="#fb923c"/><circle cx="210" cy="68" r="16" fill="#facc15"/>
      <circle cx="110" cy="108" r="16" fill="#4ade80"/><circle cx="160" cy="108" r="16" fill="#38bdf8"/><circle cx="210" cy="108" r="16" fill="#a855f7"/>
      <circle cx="110" cy="144" r="11" fill="#f472b6"/><circle cx="160" cy="144" r="11" fill="#2dd4bf"/><circle cx="210" cy="144" r="11" fill="#818cf8"/>
    </svg>`
  },
  {
    id: 'mini-quiz',
    title: 'Mini Games Quiz',
    category: 'quiz',
    categoryLabel: 'Brain & Quiz',
    rating: 9.0,
    popularity: 88,
    isNew: false,
    badge: 'Brain',
    controls: 'Click an answer or press 1-4 before the timer runs out!',
    desc: 'Beat the clock across rapid-fire Color Traps, Quick Math, Odd-One-Out, and Sequence puzzles.',
    thumbSvg: `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="200" fill="#131629"/>
      <circle cx="160" cy="76" r="38" fill="#7b4dff"/>
      <text x="160" y="92" text-anchor="middle" font-size="44" font-weight="900" fill="#fff">?</text>
      <rect x="46" y="134" width="106" height="24" rx="8" fill="#22c55e"/>
      <rect x="168" y="134" width="106" height="24" rx="8" fill="#ef4444"/>
      <rect x="46" y="164" width="106" height="24" rx="8" fill="#3b82f6"/>
      <rect x="168" y="164" width="106" height="24" rx="8" fill="#f59e0b"/>
    </svg>`
  },
  {
    id: 'falling-tiles',
    title: 'Falling Tiles Arena',
    category: 'obby',
    categoryLabel: 'Obby & Survival',
    rating: 9.1,
    popularity: 90,
    isNew: true,
    badge: 'Survival',
    controls: 'WASD or Arrow Keys to run, Space to jump. Every tile you touch crumbles!',
    desc: 'Endless hexagon-style survival! Keep moving as tiles crack and vanish beneath your feet.',
    thumbSvg: `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="200" fill="#1f1129"/>
      <polygon points="90,85 125,65 160,85 160,120 125,140 90,120" fill="#8b5cf6" stroke="#c4b5fd" stroke-width="2"/>
      <polygon points="162,85 197,65 232,85 232,120 197,140 162,120" fill="#ec4899" stroke="#fbcfe8" stroke-width="2"/>
      <polygon points="126,122 161,102 196,122 196,157 161,177 126,157" fill="#ef4444" opacity="0.55"/>
      <circle cx="160" cy="88" r="14" fill="#fde047"/>
      <circle cx="155" cy="85" r="2.5" fill="#111827"/><circle cx="165" cy="85" r="2.5" fill="#111827"/>
    </svg>`
  },
  {
    id: 'mini-golf',
    title: 'Mini Golf Club',
    category: 'hyper-casual',
    categoryLabel: 'Hyper-Casual',
    rating: 9.3,
    popularity: 94,
    isNew: true,
    badge: 'Sports',
    controls: 'Click & drag from the golf ball to aim and putt into the cup!',
    desc: 'Master tricky 5-hole putting courses with sand traps, walls, and moving blockers.',
    thumbSvg: `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="200" fill="#0f172a"/>
      <rect x="28" y="28" width="264" height="144" rx="16" fill="#15803d" stroke="#92400e" stroke-width="8"/>
      <circle cx="240" cy="100" r="14" fill="#090d16"/>
      <line x1="240" y1="100" x2="240" y2="48" stroke="#ef4444" stroke-width="3"/>
      <polygon points="241,48 265,57 241,66" fill="#ef4444"/>
      <circle cx="85" cy="100" r="9" fill="#f8fafc"/>
      <line x1="94" y1="100" x2="175" y2="100" stroke="#fff" stroke-width="2.5" stroke-dasharray="5 5"/>
    </svg>`
  },
  {
    id: 'mini-caps',
    title: 'Mini-Caps Arena',
    category: '2-player',
    categoryLabel: '2-Player & Battle',
    rating: 9.2,
    popularity: 91,
    isNew: true,
    badge: 'Arena',
    controls: 'WASD / Arrows to move, Space to drop bombs & blast rival Mini-Caps!',
    desc: 'Drop timed bombs, blow up crates, and outsmart rival Mini-Caps in a classic grid arena.',
    thumbSvg: `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="200" fill="#13162b"/>
      <rect x="44" y="40" width="44" height="44" rx="6" fill="#475569"/>
      <rect x="232" y="116" width="44" height="44" rx="6" fill="#b45309"/>
      <circle cx="110" cy="120" r="20" fill="#38bdf8"/>
      <circle cx="210" cy="80" r="20" fill="#ef4444"/>
      <circle cx="160" cy="105" r="15" fill="#0f172a" stroke="#ef4444" stroke-width="3"/>
      <circle cx="166" cy="90" r="5" fill="#fde047"/>
    </svg>`
  },
  {
    id: 'mini-mine',
    title: 'Mini Mine',
    category: 'obby',
    categoryLabel: 'Obby & Survival',
    rating: 9.0,
    popularity: 89,
    isNew: true,
    badge: 'Adventure',
    controls: 'WASD / Arrows to dig & move, Space to swing your pickaxe at slimes!',
    desc: 'Dig through dirt and rock, mine gold & diamonds, fight slimes, and reach the portal.',
    thumbSvg: `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="200" fill="#0d0b14"/>
      <rect x="30" y="96" width="52" height="52" rx="6" fill="#78350f"/>
      <rect x="88" y="96" width="52" height="52" rx="6" fill="#475569"/>
      <rect x="146" y="96" width="52" height="52" rx="6" fill="#78350f"/>
      <circle cx="172" cy="122" r="10" fill="#facc15"/>
      <rect x="204" y="96" width="52" height="52" rx="6" fill="#334155"/>
      <circle cx="230" cy="122" r="10" fill="#38bdf8"/>
      <circle cx="114" cy="64" r="18" fill="#38bdf8"/>
      <path d="M98 56 Q114 38 130 56 Z" fill="#fbbf24"/>
      <circle cx="268" cy="156" r="16" fill="#a855f7" stroke="#e9d5ff" stroke-width="3"/>
    </svg>`
  }
];
