/* Art for the three impact cards. Each panel is a light grey box with mint,
   black and white only, matching the rest of the site. Text is ours. */

const PANEL = "relative aspect-[5/4] w-full overflow-hidden rounded-[8px] bg-[#f2f2f0]";
const FLOAT = "absolute rounded-[8px] border border-black/10 bg-white p-[14px] shadow-[0_12px_32px_rgba(0,0,0,0.06)]";
const MINT = "#20e7b7";

/* Network: nodes on a loose grid, a few lit in mint, and two floating cards. */
const NODES: [number, number][] = [
  [60, 70],
  [140, 40],
  [230, 92],
  [330, 52],
  [440, 116],
  [90, 190],
  [200, 206],
  [300, 166],
  [410, 236],
  [140, 324],
  [262, 300],
  [372, 332],
];
const HOT_NODES = new Set([1, 6, 10, 11]);
/* [from, to, lit]: lit edges are dashed mint, the rest are hairlines. */
const EDGES: [number, number, boolean?][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [1, 6, true],
  [2, 7],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [6, 10, true],
  [10, 11, true],
  [7, 11],
  [8, 11],
  [9, 10],
  [4, 8],
];

export function NetworkArt() {
  return (
    <div className={PANEL} aria-hidden="true">
      <svg viewBox="0 0 500 400" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        {EDGES.map(([from, to, lit]) => (
          <line
            key={`${from}-${to}`}
            x1={NODES[from][0]}
            y1={NODES[from][1]}
            x2={NODES[to][0]}
            y2={NODES[to][1]}
            stroke={lit ? MINT : "rgba(0,0,0,0.12)"}
            strokeWidth={lit ? 1.5 : 1}
            strokeDasharray={lit ? "5 6" : undefined}
          />
        ))}
        {NODES.map(([x, y], index) => (
          <circle
            key={index}
            cx={x}
            cy={y}
            r={HOT_NODES.has(index) ? 5 : 3}
            fill={HOT_NODES.has(index) ? MINT : "rgba(0,0,0,0.3)"}
          />
        ))}
      </svg>

      <div className={`${FLOAT} top-[6%] right-[5%] w-[70%] sm:max-lg:top-[12%] xl:top-[12%] xl:right-[8%] xl:w-[60%]`}>
        <p className="text-[11px] leading-none tracking-[0.14em] text-black/60 uppercase lg:text-[9px] lg:text-black/50">Visitor</p>
        <p className="mt-[8px] text-[13px] leading-[18px] text-black">“Save does nothing.”</p>
        <span className="mt-[10px] inline-flex rounded-full bg-accent-muted px-2 py-[4px] text-[11px] lg:text-[9px] leading-none font-bold tracking-[0.08em] text-black uppercase">
          Report sent
        </span>
      </div>

      <div className={`${FLOAT} bottom-[6%] left-[5%] w-[74%] sm:max-lg:bottom-[12%] xl:bottom-[12%] xl:left-[12%] xl:w-[64%]`}>
        <div className="flex items-center justify-between gap-3">
          <div className="whitespace-nowrap">
            <p className="text-[13px] leading-[18px] font-medium text-black">Fix prompt</p>
            <p className="text-[12px] leading-[16px] text-black/60 lg:text-[11px] lg:text-black/50">Ready to paste</p>
          </div>
          <span className="inline-flex shrink-0 items-center rounded-full bg-black px-3 py-[7px] text-[11px] leading-none font-medium text-white">
            Copy
          </span>
        </div>
      </div>
    </div>
  );
}

/* Results: a white card with a growth curve and three figures. */
const RESULT_ROWS: [string, string][] = [
  ["Free reports", "10"],
  ["Pro, per month", "$9"],
  ["Reports on Pro", "500"],
];

export function ResultsArt() {
  return (
    <div className={PANEL} aria-hidden="true">
      <div className={`${FLOAT} inset-[6%] flex flex-col p-[14px] xl:inset-[10%] xl:p-[18px]`}>
        <p className="text-[11px] leading-none tracking-[0.14em] text-black/60 uppercase lg:text-[9px] lg:text-black/50">Plan limits</p>

        <svg viewBox="0 0 300 100" preserveAspectRatio="none" className="mt-[10px] min-h-0 w-full flex-1 overflow-visible">
          <defs>
            <linearGradient id="impact-results-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={MINT} stopOpacity="0.28" />
              <stop offset="1" stopColor={MINT} stopOpacity="0" />
            </linearGradient>
          </defs>
          <line x1="0" x2="300" y1="84" y2="84" stroke="rgba(0,0,0,0.25)" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
          <path
            d="M0 84 C110 84 150 80 190 56 S270 12 300 10 L300 100 L0 100 Z"
            fill="url(#impact-results-fill)"
          />
          <path
            d="M0 84 C110 84 150 80 190 56 S270 12 300 10"
            fill="none"
            stroke={MINT}
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <ul className="mt-[8px] border-t xl:mt-[12px] border-black/10">
          {RESULT_ROWS.map(([label, value]) => (
            <li
              key={label}
              className="flex items-center justify-between gap-3 border-b border-black/10 py-[6px] text-[13px] xl:py-[10px] leading-[18px] text-black last:border-b-0"
            >
              <span className="flex items-center gap-2">
                <span className="size-[6px] rounded-full bg-accent-muted" />
                {label}
              </span>
              <span className="text-[18px] leading-none tabular-nums">{value}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* Teams: concentric rings, with the team's roles on each ring. */
export function TeamsArt() {
  return (
    <div className={PANEL} aria-hidden="true">
      <svg viewBox="0 0 500 400" className="absolute inset-0 size-full">
        <circle cx="250" cy="200" r="180" fill="rgba(32,231,183,0.05)" stroke="rgba(0,0,0,0.1)" />
        <circle cx="250" cy="200" r="125" fill="rgba(32,231,183,0.12)" stroke="rgba(0,0,0,0.1)" />
        <circle cx="250" cy="200" r="72" fill={MINT} />

        {/* The drawing shrinks with the card, so its words are drawn bigger on small screens. */}
        <g fill="rgba(0,0,0,0.6)" letterSpacing="1.6" textAnchor="middle" className="text-[20px] xl:text-[11px]">
          <text x="250" y="52">VISITOR</text>
          <text x="250" y="104">REPORT</text>
          <text x="250" y="300">EVIDENCE</text>
          <text x="250" y="356">BUILDER</text>
        </g>
        <text x="250" y="250" fill="#000" textAnchor="middle" className="text-[16px] xl:text-[11px] xl:tracking-[1.6px]">
          YOUR APP
        </text>
      </svg>
      <img
        src="/logos/bugbutton-mark.svg"
        alt=""
        className="pointer-events-none absolute top-1/2 left-1/2 w-auto max-w-none"
        style={{ height: "22%", transform: "translate(-50%, -63%)" }}
      />
    </div>
  );
}
