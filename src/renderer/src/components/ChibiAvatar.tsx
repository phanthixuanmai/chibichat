import { getExpression, type EyeKind, type MouthKind } from '../../../modules/avatar/expressions'
import type { Emotion } from '../../../shared/emotions'
import type { AvatarAnimation } from '../../../modules/avatar/animation'
import type { LayerType } from '../../../modules/avatar/layer-manifest'

const INK = '#2b2540'
const SKIN = '#ffe3d1'
const HAIR = '#7b5ea7'
const MOUTH_FILL = '#c0475a'

function Eye({ cx, kind }: { cx: number; kind: EyeKind }): React.JSX.Element {
  const cy = 118
  switch (kind) {
    case 'arc':
      return (
        <path
          d={`M${cx - 10} ${cy + 4} Q${cx} ${cy - 12} ${cx + 10} ${cy + 4}`}
          stroke={INK}
          strokeWidth={3.5}
          fill="none"
          strokeLinecap="round"
        />
      )
    case 'wide':
      return (
        <g>
          <ellipse cx={cx} cy={cy} rx={12} ry={15} fill="#fff" stroke={INK} strokeWidth={2.5} />
          <circle cx={cx} cy={cy} r={4} fill={INK} />
        </g>
      )
    case 'half':
      return (
        <g>
          <ellipse cx={cx} cy={cy + 3} rx={9} ry={5} fill={INK} />
          <path
            d={`M${cx - 11} ${cy - 1} L${cx + 11} ${cy - 1}`}
            stroke={INK}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </g>
      )
    case 'sparkle':
      return (
        <g>
          <ellipse cx={cx} cy={cy} rx={11} ry={14} fill={INK} />
          <circle cx={cx + 4} cy={cy - 5} r={4.5} fill="#fff" />
          <circle cx={cx - 4} cy={cy + 5} r={2.2} fill="#fff" />
        </g>
      )
    case 'angry':
      return (
        <g>
          <ellipse cx={cx} cy={cy + 1} rx={8} ry={9} fill={INK} />
          <circle cx={cx + 3} cy={cy - 2} r={2.5} fill="#fff" />
        </g>
      )
    case 'shy':
      return (
        <g>
          <ellipse cx={cx} cy={cy + 2} rx={8} ry={10} fill={INK} />
          <circle cx={cx - 2} cy={cy - 1} r={3} fill="#fff" />
        </g>
      )
    case 'sad':
      return (
        <g>
          <ellipse cx={cx} cy={cy + 1} rx={9} ry={12} fill={INK} />
          <circle cx={cx + 3} cy={cy - 3} r={4.5} fill="#fff" />
          <circle cx={cx - 3} cy={cy + 4} r={2} fill="#fff" />
        </g>
      )
    default:
      return (
        <g>
          <ellipse cx={cx} cy={cy} rx={9} ry={12} fill={INK} />
          <circle cx={cx + 3} cy={cy - 4} r={3.5} fill="#fff" />
        </g>
      )
  }
}

// side = +1 cho mắt trái (đầu mày trong nằm bên phải), -1 cho mắt phải
function Brow({ cx, side, kind }: { cx: number; side: 1 | -1; kind: string }): React.JSX.Element {
  const outer = cx - side * 10
  const inner = cx + side * 10
  let yo = 97
  let yi = 97
  if (kind === 'up') {
    yo = 90
    yi = 90
  }
  if (kind === 'worried') {
    yo = 99
    yi = 92
  }
  if (kind === 'angry') {
    yo = 92
    yi = 99
  }
  return (
    <path
      d={`M${outer} ${yo} L${inner} ${yi}`}
      stroke={INK}
      strokeWidth={3}
      strokeLinecap="round"
    />
  )
}

function Mouth({ kind, k }: { kind: MouthKind; k: number }): React.JSX.Element {
  const y = 152
  switch (kind) {
    case 'smile':
      return (
        <path
          d={`M88 ${y - 2} Q100 ${y - 2 + 10 * k} 112 ${y - 2}`}
          stroke={INK}
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
        />
      )
    case 'open-smile':
      return (
        <path
          d={`M86 ${y - 4} Q100 ${y - 4 + 24 * k} 114 ${y - 4} Z`}
          fill={MOUTH_FILL}
          stroke={INK}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      )
    case 'frown':
      return (
        <path
          d={`M90 ${y + 4} Q100 ${y + 4 - 10 * k} 110 ${y + 4}`}
          stroke={INK}
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
        />
      )
    case 'o':
      return (
        <ellipse
          cx={100}
          cy={y + 2}
          rx={5 * k + 1}
          ry={7 * k + 1}
          fill={MOUTH_FILL}
          stroke={INK}
          strokeWidth={2}
        />
      )
    case 'wavy':
      return (
        <path
          d={`M88 ${y} Q94 ${y - 6} 100 ${y} T112 ${y}`}
          stroke={INK}
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
        />
      )
    case 'small':
      return <ellipse cx={100} cy={y} rx={4} ry={3} fill={MOUTH_FILL} />
    default:
      return <path d={`M92 ${y} L108 ${y}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />
  }
}

interface Props {
  emotion: Emotion
  intensity: number
  size?: number
  wardrobe?: Partial<Record<LayerType, string>>
  colors?: Record<string, string>
  animation?: AvatarAnimation
}

export function ChibiAvatar({ emotion, intensity, size = 220, colors = {}, animation = 'idle' }: Props): React.JSX.Element {
  const s = getExpression(emotion, intensity)
  const hair = colors['hair-front-purple'] ?? HAIR
  const shirt = colors['shirt-pink'] ?? '#f7a8c4'
  return (
    <svg
      key={emotion}
      className={`avatar animation-${animation}`}
      viewBox="0 0 200 250"
      width={size}
      height={size * 1.25}
      role="img"
      aria-label={`Biểu cảm: ${emotion}`}
    >
      <ellipse cx="100" cy="105" rx="78" ry="82" fill={hair} />
      <path d="M60 205 Q100 184 140 205 L148 248 L52 248 Z" fill={shirt} />
      <ellipse cx="100" cy="122" rx="62" ry="58" fill={SKIN} />
      <path
        d="M38 118 Q36 44 100 40 Q164 44 162 118 Q146 78 126 72 Q110 90 94 72 Q64 78 38 118 Z"
        fill={hair}
      />

      <ellipse cx="58" cy="142" rx="11" ry="6" fill="#ff7a9c" opacity={s.blush * 0.7} />
      <ellipse cx="142" cy="142" rx="11" ry="6" fill="#ff7a9c" opacity={s.blush * 0.7} />

      <Brow cx={75} side={1} kind={s.brows} />
      <Brow cx={125} side={-1} kind={s.brows} />
      <Eye cx={75} kind={s.eyes} />
      <Eye cx={125} kind={s.eyes} />
      <Mouth kind={s.mouth} k={s.mouthScale} />

      {s.extras.includes('tear') && (
        <path d="M66 132 Q61 140 66 144 Q71 140 66 132 Z" fill="#7ec8ff" />
      )}
      {s.extras.includes('sweat') && (
        <path d="M152 84 Q146 94 152 98 Q158 94 152 84 Z" fill="#7ec8ff" />
      )}
      {s.extras.includes('zzz') && (
        <g fill="#6b6b8a" fontWeight="bold">
          <text x="142" y="72" fontSize="22">
            z
          </text>
          <text x="160" y="54" fontSize="16">
            z
          </text>
        </g>
      )}
      {s.extras.includes('anger') && (
        <path
          d="M148 64 l9 9 m0 -9 l-9 9"
          stroke="#e03c3c"
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      )}
      {s.extras.includes('sparkle') && (
        <g fill="#ffd24a" fontSize="20">
          <text x="38" y="88">
            ✦
          </text>
          <text x="150" y="80">
            ✦
          </text>
        </g>
      )}
      {animation === 'shy-cover' && <g fill={SKIN} stroke={INK} strokeWidth="3"><ellipse cx="70" cy="153" rx="17" ry="22" /><ellipse cx="130" cy="153" rx="17" ry="22" /></g>}
      {animation === 'wave' && <path d="M154 205 Q184 172 173 142" stroke={SKIN} strokeWidth="15" fill="none" strokeLinecap="round" />}
    </svg>
  )
}
