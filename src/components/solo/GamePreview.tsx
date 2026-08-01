/**
 * Viñetas ilustrativas por juego para el catálogo Solo.
 * SVG inline puro (sin imágenes ni requests): cada tarjeta dibuja una
 * mini-escena del juego con la paleta del sitio.
 */

const WARM = "var(--hh-warm)";
const TEXT = "var(--hh-text)";
const MUTED = "var(--hh-muted)";
const SURFACE = "var(--hh-surface)";
const LINE = "rgba(255,255,255,0.14)";

type Props = { slug: string };

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 120 76"
      className="h-full w-full"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

function OptionRow({
  y,
  active,
  w = 84,
}: {
  y: number;
  active?: boolean;
  w?: number;
}) {
  return (
    <g>
      <rect
        x={18}
        y={y}
        rx={5}
        width={w}
        height={11}
        fill={active ? WARM : SURFACE}
        stroke={active ? "none" : LINE}
      />
      <circle cx={26} cy={y + 5.5} r={2.6} fill={active ? "#111" : MUTED} />
      <rect
        x={33}
        y={y + 3.6}
        rx={2}
        width={active ? 44 : 34}
        height={3.8}
        fill={active ? "#111" : MUTED}
        opacity={active ? 0.8 : 0.7}
      />
    </g>
  );
}

function TriviaPreview() {
  return (
    <Frame>
      <rect x={18} y={8} rx={2.5} width={70} height={5} fill={TEXT} opacity={0.85} />
      <rect x={18} y={16} rx={2} width={46} height={4} fill={MUTED} opacity={0.6} />
      <OptionRow y={27} />
      <OptionRow y={41} active />
      <OptionRow y={55} />
    </Frame>
  );
}

function EitherOrPreview() {
  return (
    <Frame>
      <rect x={14} y={14} rx={7} width={42} height={48} fill={WARM} />
      <text x={35} y={44} textAnchor="middle" fontSize={20} fontWeight={800} fill="#111">
        A
      </text>
      <rect x={64} y={14} rx={7} width={42} height={48} fill={SURFACE} stroke={LINE} />
      <text x={85} y={44} textAnchor="middle" fontSize={20} fontWeight={800} fill={MUTED}>
        B
      </text>
    </Frame>
  );
}

function ClubDnaPreview() {
  const dots: Array<[number, number, boolean]> = [
    [38, 20, false],
    [82, 20, false],
    [38, 56, false],
    [82, 56, true],
  ];
  return (
    <Frame>
      <line x1={38} y1={20} x2={82} y2={20} stroke={LINE} />
      <line x1={38} y1={20} x2={38} y2={56} stroke={LINE} />
      <line x1={82} y1={20} x2={82} y2={56} stroke={LINE} />
      <line x1={38} y1={56} x2={82} y2={56} stroke={LINE} />
      {dots.map(([cx, cy, out]) => (
        <g key={`${cx}-${cy}`}>
          <circle
            cx={cx}
            cy={cy}
            r={11}
            fill={out ? "transparent" : SURFACE}
            stroke={out ? WARM : LINE}
            strokeWidth={out ? 2 : 1}
            strokeDasharray={out ? "3 3" : undefined}
          />
          {out ? (
            <text x={cx} y={cy + 4.5} textAnchor="middle" fontSize={13} fontWeight={800} fill={WARM}>
              ?
            </text>
          ) : (
            <circle cx={cx} cy={cy} r={4} fill={MUTED} />
          )}
        </g>
      ))}
    </Frame>
  );
}

function MitoVerdadPreview() {
  return (
    <Frame>
      <rect x={16} y={12} rx={2.5} width={88} height={5} fill={TEXT} opacity={0.85} />
      <rect x={16} y={21} rx={2} width={62} height={4} fill={MUTED} opacity={0.6} />
      <rect x={16} y={38} rx={6} width={40} height={24} fill={SURFACE} stroke={LINE} />
      <path d="M31 45 l10 10 M41 45 l-10 10" stroke="var(--hh-danger)" strokeWidth={3} strokeLinecap="round" />
      <rect x={64} y={38} rx={6} width={40} height={24} fill={WARM} />
      <path d="M77 50 l5 5 l9 -11" stroke="#111" strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}

function DetectivePreview() {
  return (
    <Frame>
      <rect x={14} y={14} rx={4} width={60} height={9} fill={SURFACE} stroke={LINE} />
      <rect x={14} y={29} rx={4} width={60} height={9} fill={WARM} />
      <rect x={14} y={44} rx={4} width={60} height={9} fill={SURFACE} stroke={LINE} />
      <text x={20} y={21.5} fontSize={7} fontWeight={700} fill={MUTED}>1930</text>
      <text x={20} y={36.5} fontSize={7} fontWeight={800} fill="#111">1950</text>
      <text x={20} y={51.5} fontSize={7} fontWeight={700} fill={MUTED}>1970</text>
      <circle cx={90} cy={36} r={14} fill="none" stroke={TEXT} strokeWidth={3.5} />
      <line x1={100} y1={47} x2={109} y2={57} stroke={TEXT} strokeWidth={4.5} strokeLinecap="round" />
    </Frame>
  );
}

function AnagramaPreview() {
  const tiles: Array<[string, number, number, number]> = [
    ["S", 16, 24, -8],
    ["I", 38, 18, 5],
    ["S", 58, 26, -4],
    ["E", 78, 17, 7],
    ["M", 98, 25, -6],
  ];
  return (
    <Frame>
      {tiles.map(([ch, x, y, rot]) => (
        <g key={`${ch}-${x}`} transform={`rotate(${rot} ${x} ${y + 9})`}>
          <rect x={x - 9} y={y} rx={4} width={18} height={18} fill={SURFACE} stroke={LINE} />
          <text x={x} y={y + 13} textAnchor="middle" fontSize={11} fontWeight={800} fill={WARM}>
            {ch}
          </text>
        </g>
      ))}
      <rect x={26} y={54} rx={4.5} width={68} height={12} fill={SURFACE} stroke={WARM} strokeDasharray="4 3" />
      <text x={60} y={63} textAnchor="middle" fontSize={8} fontWeight={700} fill={MUTED}>
        _ _ _ _ _
      </text>
    </Frame>
  );
}

function ApodosPreview() {
  return (
    <Frame>
      <path
        d="M18 14 h58 a7 7 0 0 1 7 7 v14 a7 7 0 0 1 -7 7 h-38 l-10 9 v-9 h-10 a7 7 0 0 1 -7 -7 v-14 a7 7 0 0 1 7 -7 z"
        fill={SURFACE}
        stroke={LINE}
      />
      <text x={48} y={31.5} textAnchor="middle" fontSize={8.5} fontWeight={800} fill={WARM}>
        “La Celeste”
      </text>
      <path
        d="M97 34 l11 4 v9 c0 7 -5 12 -11 14 c-6 -2 -11 -7 -11 -14 v-9 z"
        fill={WARM}
      />
      <text x={97} y={51} textAnchor="middle" fontSize={9} fontWeight={800} fill="#111">
        ?
      </text>
    </Frame>
  );
}

function DoblePreview() {
  return (
    <Frame>
      <circle cx={48} cy={38} r={24} fill="none" stroke={MUTED} strokeWidth={2} opacity={0.7} />
      <circle cx={72} cy={38} r={24} fill="none" stroke={MUTED} strokeWidth={2} opacity={0.7} />
      <path
        d="M60 17.4 a24 24 0 0 1 0 41.2 a24 24 0 0 1 0 -41.2 z"
        fill={WARM}
        opacity={0.9}
      />
      <text x={60} y={43} textAnchor="middle" fontSize={13} fontWeight={800} fill="#111">
        ★
      </text>
    </Frame>
  );
}

function MasMenosPreview() {
  return (
    <Frame>
      <text x={60} y={26} textAnchor="middle" fontSize={19} fontWeight={800} fill={WARM}>
        90
      </text>
      <rect x={20} y={44} rx={3} width={80} height={6} fill={SURFACE} stroke={LINE} />
      <rect x={20} y={44} rx={3} width={48} height={6} fill={WARM} />
      <circle cx={68} cy={47} r={7} fill={TEXT} />
      <text x={16} y={66} fontSize={8} fontWeight={700} fill={MUTED}>−</text>
      <text x={98} y={66} fontSize={8} fontWeight={700} fill={MUTED}>+</text>
    </Frame>
  );
}

function MemoriaPreview() {
  const cards: Array<[number, number, boolean]> = [
    [22, 14, false],
    [50, 14, false],
    [78, 14, false],
    [36, 42, false],
    [64, 42, true],
  ];
  return (
    <Frame>
      {cards.map(([x, y, flip]) => (
        <g key={`${x}-${y}`}>
          <rect
            x={x}
            y={y}
            rx={4.5}
            width={22}
            height={20}
            fill={flip ? WARM : SURFACE}
            stroke={flip ? "none" : LINE}
          />
          {flip ? (
            <text x={x + 11} y={y + 14.5} textAnchor="middle" fontSize={12} fontWeight={800} fill="#111">
              ?
            </text>
          ) : (
            <rect x={x + 5} y={y + 8} rx={1.8} width={12} height={3.6} fill={MUTED} opacity={0.7} />
          )}
        </g>
      ))}
    </Frame>
  );
}

function QuienSoyPreview() {
  return (
    <Frame>
      <circle cx={38} cy={28} r={11} fill={SURFACE} stroke={LINE} />
      <path d="M20 62 a18 14 0 0 1 36 0 z" fill={SURFACE} stroke={LINE} />
      <text x={38} y={33} textAnchor="middle" fontSize={13} fontWeight={800} fill={WARM}>
        ?
      </text>
      <rect x={64} y={20} rx={2.5} width={42} height={5} fill={WARM} opacity={0.95} />
      <rect x={64} y={32} rx={2.5} width={42} height={5} fill={MUTED} opacity={0.55} />
      <rect x={64} y={44} rx={2.5} width={42} height={5} fill={MUTED} opacity={0.3} />
      <text x={64} y={60} fontSize={7} fontWeight={700} fill={MUTED}>
        pista 1/3
      </text>
    </Frame>
  );
}

function CadenaPreview() {
  const links: Array<[number, boolean]> = [
    [22, false],
    [52, true],
    [82, false],
  ];
  return (
    <Frame>
      <rect x={18} y={12} rx={2.5} width={70} height={5} fill={TEXT} opacity={0.85} />
      {links.map(([x, missing], i) => (
        <g key={x}>
          {i > 0 ? (
            <path
              d={`M${x - 8} 44 l6 0`}
              stroke={MUTED}
              strokeWidth={2}
              strokeLinecap="round"
            />
          ) : null}
          <rect
            x={x}
            y={32}
            rx={5}
            width={22}
            height={22}
            fill={missing ? "transparent" : SURFACE}
            stroke={missing ? WARM : LINE}
            strokeWidth={missing ? 2 : 1}
            strokeDasharray={missing ? "3 3" : undefined}
          />
          {missing ? (
            <text x={x + 11} y={47.5} textAnchor="middle" fontSize={13} fontWeight={800} fill={WARM}>
              ?
            </text>
          ) : (
            <rect x={x + 5} y={41} rx={1.8} width={12} height={4} fill={MUTED} opacity={0.7} />
          )}
        </g>
      ))}
      <rect x={26} y={62} rx={4} width={68} height={9} fill={SURFACE} stroke={LINE} />
    </Frame>
  );
}

function CamisetaPreview() {
  return (
    <Frame>
      <path
        d="M45 16 L53 12 C55 16 65 16 67 12 L75 16 L88 27 L80 37 L77 33 L77 62 Q60 66 43 62 L43 33 L40 37 L32 27 Z"
        fill={SURFACE}
        stroke={LINE}
      />
      <rect x={49} y={14} width={6} height={50} fill={WARM} />
      <rect x={61} y={14} width={6} height={50} fill={WARM} />
      <text x={102} y={46} textAnchor="middle" fontSize={15} fontWeight={800} fill={WARM}>
        ?
      </text>
    </Frame>
  );
}

function CambioDtPreview() {
  return (
    <Frame>
      <rect x={14} y={10} rx={5} width={44} height={56} fill="rgba(46,125,50,0.25)" stroke={LINE} />
      <circle cx={36} cy={58} r={3} fill={MUTED} />
      <circle cx={24} cy={42} r={3.2} fill={WARM} />
      <circle cx={36} cy={42} r={3.2} fill={WARM} />
      <circle cx={48} cy={42} r={3.2} fill={WARM} />
      <circle cx={30} cy={28} r={3.2} fill={WARM} />
      <circle cx={42} cy={28} r={3.2} fill={WARM} />
      <rect x={66} y={16} rx={3} width={40} height={8} fill={SURFACE} stroke={LINE} />
      <rect x={66} y={30} rx={3} width={40} height={8} fill={WARM} />
      <rect x={66} y={44} rx={3} width={40} height={8} fill={SURFACE} stroke={LINE} />
      <text x={86} y={66} textAnchor="middle" fontSize={8} fontWeight={800} fill={MUTED}>
        DT
      </text>
    </Frame>
  );
}

function RankeaPreview() {
  const bars: Array<[number, number, boolean]> = [
    [14, 76, false],
    [30, 56, true],
    [46, 40, false],
    [62, 26, false],
  ];
  return (
    <Frame>
      {bars.map(([y, w, active]) => (
        <g key={y}>
          <rect
            x={22}
            y={y}
            rx={4}
            width={w}
            height={11}
            fill={active ? WARM : SURFACE}
            stroke={active ? "none" : LINE}
          />
          <rect
            x={28}
            y={y + 3.6}
            rx={1.8}
            width={w - 14}
            height={3.8}
            fill={active ? "#111" : MUTED}
            opacity={0.7}
          />
        </g>
      ))}
      <path
        d="M106 22 v32 m0 -32 l-4 6 m4 -6 l4 6 m-4 26 l-4 -6 m4 6 l4 -6"
        stroke={MUTED}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
      />
    </Frame>
  );
}

function DecadaPreview() {
  return (
    <Frame>
      <text x={60} y={28} textAnchor="middle" fontSize={16} fontWeight={800} fill={WARM}>
        ’86
      </text>
      <rect x={16} y={40} rx={4} width={40} height={12} fill={SURFACE} stroke={LINE} />
      <rect x={64} y={40} rx={4} width={40} height={12} fill={WARM} />
      <rect x={16} y={56} rx={4} width={40} height={12} fill={SURFACE} stroke={LINE} />
      <rect x={64} y={56} rx={4} width={40} height={12} fill={SURFACE} stroke={LINE} />
    </Frame>
  );
}

function VarPreview() {
  return (
    <Frame>
      <rect x={18} y={14} rx={2.5} width={84} height={5} fill={TEXT} opacity={0.85} />
      <rect x={18} y={23} rx={2} width={56} height={4} fill={MUTED} opacity={0.6} />
      <rect x={16} y={40} rx={6} width={40} height={24} fill={WARM} />
      <text x={36} y={56} textAnchor="middle" fontSize={9} fontWeight={800} fill="#111">
        VÁLIDO
      </text>
      <rect x={64} y={40} rx={6} width={40} height={24} fill={SURFACE} stroke={LINE} />
      <text x={84} y={56} textAnchor="middle" fontSize={8} fontWeight={800} fill={MUTED}>
        ANULA
      </text>
    </Frame>
  );
}

function JuezPreview() {
  return (
    <Frame>
      <rect x={20} y={10} rx={5} width={80} height={56} fill="rgba(46,125,50,0.25)" stroke={LINE} />
      <line x1={70} y1={14} x2={70} y2={62} stroke={WARM} strokeWidth={1.5} strokeDasharray="3 2" />
      <circle cx={48} cy={40} r={4} fill={TEXT} />
      <circle cx={78} cy={36} r={5.5} fill={WARM} />
      <circle cx={66} cy={44} r={5.5} fill={MUTED} />
    </Frame>
  );
}

function AtajaPreview() {
  return (
    <Frame>
      <rect x={30} y={10} width={60} height={44} fill="rgba(255,255,255,0.06)" />
      <path d="M28 10 H92 V54" fill="none" stroke={TEXT} strokeWidth={3} />
      <rect x={50} y={12} width={18} height={18} fill={WARM} opacity={0.85} />
      <circle cx={59} cy={21} r={5} fill="#111" opacity={0.35} />
      <circle cx={60} cy={66} r={5} fill={TEXT} />
      <text x={96} y={40} fontSize={11} fontWeight={800} fill={WARM}>
        ¡
      </text>
    </Frame>
  );
}

function GolazoPreview() {
  return (
    <Frame>
      <rect x={16} y={32} rx={4} width={88} height={10} fill={SURFACE} stroke={LINE} />
      <rect x={50} y={32} rx={4} width={22} height={10} fill={WARM} opacity={0.85} />
      <rect x={68} y={28} width={4} height={18} rx={1} fill={TEXT} />
      <text x={60} y={60} textAnchor="middle" fontSize={10} fontWeight={800} fill={MUTED}>
        ¡FRENAR!
      </text>
    </Frame>
  );
}

const PREVIEWS: Record<string, () => React.ReactElement> = {
  trivia_speed: TriviaPreview,
  either_or: EitherOrPreview,
  club_dna: ClubDnaPreview,
  mito_verdad: MitoVerdadPreview,
  detective_cifras: DetectivePreview,
  fut_anagrama: AnagramaPreview,
  apodos_cruzados: ApodosPreview,
  doble_condicion: DoblePreview,
  mas_menos: MasMenosPreview,
  memoria_flash: MemoriaPreview,
  quien_soy: QuienSoyPreview,
  cadena_tactica: CadenaPreview,
  camiseta_codigo: CamisetaPreview,
  cambio_dt: CambioDtPreview,
  rankea_racha: RankeaPreview,
  decada_loca: DecadaPreview,
  var_mental: VarPreview,
  juez_linea: JuezPreview,
  ataja_penal: AtajaPreview,
  golazo_exacto: GolazoPreview,
};

export function GamePreview({ slug }: Props) {
  const Preview = PREVIEWS[slug] ?? TriviaPreview;
  return <Preview />;
}
