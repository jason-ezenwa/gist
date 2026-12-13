// Small illustrated covers for the books in the landing page's app screens. They are artwork, so they keep their own colours.

export function LanternKeeperCover() {
  return (
    <svg viewBox="0 0 120 180" className="block aspect-2/3 w-full">
      <rect width="120" height="180" fill="#1E2A44" />
      <circle cx="60" cy="110" r="46" fill="#2C3B5C" />
      <circle cx="60" cy="110" r="30" fill="#3F4E6E" />
      <circle cx="60" cy="112" r="14" fill="#F2B84B" />
      <path d="M48 92h24M50 92v36h20V92M56 84h8v8h-8z" fill="none" stroke="#0F1626" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M60 78v6" stroke="#0F1626" strokeWidth="2.5" />
      <path d="M0 160 Q30 148 60 156 T120 150 V180 H0z" fill="#0F1626" />
      <circle cx="20" cy="70" r="1.2" fill="#F2E3B8" />
      <circle cx="100" cy="58" r="1.5" fill="#F2E3B8" />
      <circle cx="88" cy="80" r="1" fill="#F2E3B8" />
      <text x="60" y="30" textAnchor="middle" fontSize="9" fontWeight="700" letterSpacing="2" fill="#F2E3B8">
        THE LANTERN
      </text>
      <text x="60" y="44" textAnchor="middle" fontSize="13" fontWeight="700" letterSpacing="2" fill="#F2B84B">
        KEEPER
      </text>
    </svg>
  )
}

export function SmallFiresCover() {
  return (
    <svg viewBox="0 0 120 180" className="block aspect-2/3 w-full">
      <rect width="120" height="180" fill="#F1E4D2" />
      <circle cx="60" cy="104" r="34" fill="#E9D3B6" />
      <path d="M60 72c10 14 20 22 20 38a20 20 0 0 1-40 0c0-10 6-16 10-22 1 8 4 12 8 12-4-10-2-20 2-28z" fill="#E2552C" />
      <path d="M60 98c5 6 9 10 9 17a9 9 0 0 1-18 0c0-6 5-10 9-17z" fill="#F4A23A" />
      <rect x="34" y="138" width="52" height="4" rx="2" fill="#6B3E26" />
      <text x="60" y="34" textAnchor="middle" fontSize="14" fontWeight="700" letterSpacing="1" fill="#2B1A12">
        SMALL
      </text>
      <text x="60" y="50" textAnchor="middle" fontSize="14" fontWeight="700" letterSpacing="1" fill="#2B1A12">
        FIRES
      </text>
    </svg>
  )
}

export function DuchessAffairCover() {
  return (
    <svg viewBox="0 0 120 180" className="block aspect-2/3 w-full">
      <rect width="120" height="180" fill="#7A2E3B" />
      <path d="M24 180V78a36 36 0 0 1 72 0v102z" fill="#8F3A49" />
      <path d="M34 180V82a26 26 0 0 1 52 0v98z" fill="#A34A59" />
      <g transform="rotate(-8 60 112)">
        <rect x="30" y="92" width="60" height="40" rx="2" fill="#F3E6D8" />
        <path d="M30 92l30 22 30-22" fill="none" stroke="#C9B49E" strokeWidth="1.5" />
        <circle cx="60" cy="114" r="7" fill="#C9A227" />
      </g>
      <text x="60" y="42" textAnchor="middle" fontSize="14" fontWeight="600" fill="#F3E6D8">
        Duchess
      </text>
      <text x="60" y="58" textAnchor="middle" fontSize="14" fontWeight="600" fill="#F3E6D8">
        Affair
      </text>
    </svg>
  )
}
