import { axes } from '../engine'

interface RadarChartProps {
  blue: number[]
  red: number[]
}

export function RadarChart({ blue, red }: RadarChartProps) {
  const size = 250
  const cx = size / 2
  const cy = size / 2
  const radius = 84
  const count = axes.length

  const point = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2
    const r = (Math.max(0, Math.min(100, value)) / 100) * radius
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r] as const
  }

  const polygon = (values: number[]) =>
    values.map((v, i) => point(i, v).join(',')).join(' ')

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width="100%"
      height={size}
      role="img"
      aria-label="Six-axis tactical coverage radar comparing Blue and Red compositions"
    >
      {[25, 50, 75, 100].map((ring) => (
        <polygon
          key={ring}
          points={axes.map((_, i) => point(i, ring).join(',')).join(' ')}
          fill="none"
          stroke="#1d2e47"
          strokeWidth={ring === 100 ? 1.2 : 0.8}
        />
      ))}

      {axes.map((label, i) => {
        const [x2, y2] = point(i, 100)
        const [lx, ly] = point(i, 122)
        return (
          <g key={label}>
            <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#1d2e47" strokeWidth={0.8} />
            <text
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#8ea2bc"
              fontSize="10.5"
              fontWeight="600"
            >
              {label}
            </text>
          </g>
        )
      })}

      <polygon
        points={polygon(red)}
        fill="rgba(240, 78, 94, 0.22)"
        stroke="#f04e5e"
        strokeWidth={2}
      />
      <polygon
        points={polygon(blue)}
        fill="rgba(0, 174, 239, 0.24)"
        stroke="#00aeef"
        strokeWidth={2}
      />
    </svg>
  )
}
