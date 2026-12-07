// The hero picture: the plan you started with (dashed), the week life got in
// the way (the dip), and the replanned route that still reaches the goal.
// Decorative; the page text says the same thing in words.
export function TrailIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 300" fill="none" aria-hidden className={className}>
      {/* The original plan */}
      <path
        d="M30 250 C 130 230, 200 170, 280 150 S 420 90, 480 50"
        stroke="var(--muted-foreground)"
        strokeOpacity=".45"
        strokeWidth="2"
        strokeDasharray="5 7"
        strokeLinecap="round"
      />
      {/* What actually happened: a detour, then a new route to the same goal */}
      <path
        d="M30 250 C 110 238, 150 205, 190 200 C 230 196, 240 262, 290 250 C 340 238, 330 150, 390 118 S 460 70, 480 50"
        stroke="var(--primary)"
        strokeWidth="4"
        strokeLinecap="round"
        className="animate-draw"
        style={{ ["--path-length" as string]: 620 }}
      />
      {/* Milestones */}
      <circle cx="30" cy="250" r="7" fill="var(--foreground)" />
      <circle cx="190" cy="200" r="6" fill="var(--moss)" />
      <circle cx="290" cy="250" r="6" fill="var(--card)" stroke="var(--primary)" strokeWidth="3" />
      <circle cx="390" cy="118" r="6" fill="var(--moss)" />
      {/* Goal flag */}
      <path d="M480 50 V 14" stroke="var(--foreground)" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M480 14 L 506 22 L 480 30 Z" fill="var(--primary)" />
      <circle cx="480" cy="50" r="5" fill="var(--foreground)" />
      {/* Labels */}
      <g
        fill="var(--muted-foreground)"
        fontFamily="var(--font-geist-mono), monospace"
        fontSize="11"
        letterSpacing=".04em"
      >
        <text x="16" y="280">
          START
        </text>
        <text x="246" y="283">
          A HARD WEEK
        </text>
        <text x="300" y="102">
          REPLANNED
        </text>
        <text x="436" y="76">
          GOAL
        </text>
      </g>
    </svg>
  );
}
