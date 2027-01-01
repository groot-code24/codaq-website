/**
 * The puppy in the waitlist popup, wearing the planned collar. "sit" waits; "thanks" puts its paws
 * together, barks and bows. The moves are in globals.css, timed to public/clips/bark.mp3.
 */
export function Puppy({ pose, className = "" }: { pose: "sit" | "thanks"; className?: string }) {
  const coat = "#e8b45c";
  const shade = "#c98d35";
  const ear = "#8f5423";
  const cream = "var(--color-cream)";
  const navy = "var(--color-navy)";
  const coral = "var(--color-coral)";
  const thanks = pose === "thanks";

  return (
    <svg viewBox="0 0 400 420" className={`puppy overflow-visible ${className}`} data-pose={pose} aria-hidden="true">
      <ellipse cx="200" cy="404" rx="150" ry="12" fill={navy} opacity=".28" />
      <g className="puppy-tail">
        <path d="M276 352c40 2 70-26 66-78-1-15-22-17-27-3-8 25-25 34-51 36z" fill={shade} />
        <path d="M342 276c0-17-22-20-27-5-3 9-7 16-12 21 15 6 30 2 38-5z" fill={cream} />
      </g>

      <g className="puppy-body">
        <path d="M200 196c-62 0-92 74-98 138-4 44 34 68 98 68s102-24 98-68c-6-64-36-138-98-138z" fill={coat} />
        <path d="M200 232c-36 0-54 48-54 92s20 70 54 70 54-26 54-70-18-92-54-92z" fill={cream} />
        {/* Back legs */}
        <path d="M100 340c-16 20-14 50 4 58h62c12-22-4-64-34-70-12-2-24 2-32 12zM300 340c16 20 14 50-4 58h-62c-12-22 4-64 34-70 12-2 24 2 32 12z" fill={shade} />
        <path d="M96 392c0-15 16-24 36-24s38 9 38 24c0 9-8 12-18 12h-38c-10 0-18-3-18-12zM304 392c0-15-16-24-36-24s-38 9-38 24c0 9 8 12 18 12h38c10 0 18-3 18-12z" fill={cream} />
        <path d="M120 390v10M140 388v12M260 388v12M280 390v10" stroke={shade} strokeWidth="4" strokeLinecap="round" />
      </g>

      {!thanks && (
        <g>
          <path d="M150 300c0-16 10-24 22-24s20 8 20 24l-2 90h-42zM250 300c0-16-10-24-22-24s-20 8-20 24l2 90h42z" fill={coat} />
          <path d="M142 390c0-16 12-24 28-24s28 8 28 24c0 10-8 14-18 14h-20c-10 0-18-4-18-14zM258 390c0-16-12-24-28-24s-28 8-28 24c0 10 8 14 18 14h20c10 0 18-4 18-14z" fill={cream} />
          <path d="M161 390v12M178 390v12M222 390v12M239 390v12" stroke={shade} strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      <g className="puppy-head">
        {/* The collar, a part of the head so that it follows the bow */}
        <path d="M138 214c20 26 104 26 124 0l4 20c-22 32-110 32-132 0z" fill={navy} />
        <rect x="172" y="226" width="56" height="27" rx="8" fill="#dfe3ee" />
        <rect x="172" y="226" width="56" height="27" rx="8" fill="none" stroke="#9aa3c4" strokeWidth="2.5" />
        <circle cx="215" cy="239.500" r="4.500" fill="var(--color-signal)" />
        <path d="M182 239.500h3l3-6 5 12 4-9 2 3h5" fill="none" stroke={navy} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        <path d="M200 44c-64 0-104 38-104 94 0 58 44 92 104 92s104-34 104-92c0-56-40-94-104-94z" fill={coat} />
        {/* Blaze and one light cheek */}
        <path d="M200 46c-13 0-21 24-22 50-1 24-34 40-34 76 0 34 24 56 56 56s56-22 56-56c0-36-33-52-34-76-1-26-9-50-22-50z" fill={cream} />

        <g className="puppy-ear-left">
          <path d="M128 62c-32-16-62 8-72 52-9 40-3 78 18 84 24 6 38-26 46-60 6-28 14-52 8-76z" fill={ear} />
        </g>
        <g className="puppy-ear-right">
          <path d="M272 62c32-16 62 8 72 52 9 40 3 78-18 84-24 6-38-26-46-60-6-28-14-52-8-76z" fill={ear} />
        </g>

        <g className="puppy-eyes">
          <ellipse cx="152" cy="134" rx="14" ry="16" fill={navy} />
          <ellipse cx="248" cy="134" rx="14" ry="16" fill={navy} />
          <circle cx="157" cy="128" r="5" fill={cream} />
          <circle cx="253" cy="128" r="5" fill={cream} />
          <circle cx="148" cy="140" r="2.500" fill={cream} />
          <circle cx="244" cy="140" r="2.500" fill={cream} />
        </g>
        <g className="puppy-eyes-closed" fill="none" stroke={navy} strokeWidth="6" strokeLinecap="round">
          <path d="M136 138c6-13 26-13 32 0M232 138c6-13 26-13 32 0" />
        </g>
        <path d="M138 106c5-7 14-9 21-6M262 106c-5-7-14-9-21-6" fill="none" stroke={ear} strokeWidth="6" strokeLinecap="round" />
        <ellipse cx="128" cy="166" rx="13" ry="8" fill={coral} opacity=".3" />
        <ellipse cx="272" cy="166" rx="13" ry="8" fill={coral} opacity=".3" />

        <g className="puppy-mouth-open">
          <path d="M172 184c14 8 42 8 56 0 4 22-8 38-28 38s-32-16-28-38z" fill={navy} />
          <path d="M182 207c8-9 28-9 36 0-3 9-9 15-18 15s-15-6-18-15z" fill={coral} />
        </g>
        <path d="M200 172v10c-3 13-26 14-32 1M200 182c3 13 26 14 32 1" fill="none" stroke={navy} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M176 156c0-10 12-14 24-14s24 4 24 14-14 20-24 20-24-10-24-20z" fill={navy} />
        <ellipse cx="191" cy="150" rx="7" ry="3.500" fill={cream} opacity=".55" />
      </g>

      {thanks && (
        <>
          <g className="puppy-paws" transform="translate(0 10)">
            {/* Arms up, paws pressed together */}
            <path d="M118 300c6-26 30-34 50-26l32 22-8 30c-30 14-82 12-74-26zM282 300c-6-26-30-34-50-26l-32 22 8 30c30 14 82 12 74-26z" fill={shade} />
            <path d="M199 318c-20 4-34-6-32-26 2-24 12-44 24-44 7 0 9 8 8 20zM201 318c20 4 34-6 32-26-2-24-12-44-24-44-7 0-9 8-8 20z" fill={cream} />
            <path d="M200 258v58M180 272c2-6 4-10 7-13M220 272c-2-6-4-10-7-13" stroke={shade} strokeWidth="4" strokeLinecap="round" />
          </g>
          <g className="puppy-sound" fill="none" stroke={cream} strokeWidth="9" strokeLinecap="round">
            <path d="M44 214c-12 18-12 42 0 60M18 200c-20 28-20 60 0 88" />
            <path d="M356 214c12 18 12 42 0 60M382 200c20 28 20 60 0 88" />
          </g>
        </>
      )}
    </svg>
  );
}
