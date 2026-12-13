// The illustrated cover of The Duchess Affair, the one made-up book in the landing page's app screens. It is artwork, so it keeps its own colours.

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
