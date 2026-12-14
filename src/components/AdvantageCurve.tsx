interface AdvantageCurveProps {
  curve: number[]
}

export function AdvantageCurve({ curve }: AdvantageCurveProps) {
  const width = 460
  const height = 112
  const padX = 16
  const padY = 14
  const innerW = width - padX * 2
  const innerH = height - padY * 2

  const xAt = (step: number) => padX + (step / 20) * innerW
  const yAt = (val: number) => padY + ((100 - Math.max(0, Math.min(100, val))) / 100) * innerH

  const pts = curve.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ')
  const lastVal = curve[curve.length - 1] ?? 50
  const lastX = xAt(curve.length - 1)
  const lastY = yAt(lastVal)
  const lineColor = lastVal >= 50 ? '#00aeef' : '#f04e5e'

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height={height}
      role="img"
      aria-label="Draft Advantage Index trajectory across 20 ban and pick steps"
    >
      <rect x={padX} y={padY} width={innerW} height={innerH} rx={6} fill="#070b12" stroke="#1d2e47" />
      <line
        x1={padX}
        y1={yAt(50)}
        x2={width - padX}
        y2={yAt(50)}
        stroke="#2b4263"
        strokeDasharray="4 4"
        strokeWidth={1}
      />
      {[6, 12, 16].map((phaseStep) => (
        <line
          key={phaseStep}
          x1={xAt(phaseStep)}
          y1={padY}
          x2={xAt(phaseStep)}
          y2={height - padY}
          stroke="#16243a"
          strokeWidth={1}
        />
      ))}
      <polyline fill="none" stroke={lineColor} strokeWidth={2.2} points={pts} />
      <circle cx={lastX} cy={lastY} r={4} fill={lineColor} stroke="#070b12" strokeWidth={1.5} />
      <text x={padX + 6} y={padY + 12} fill="#00aeef" fontSize="9.5" fontWeight="600">
        Blue Index ↑
      </text>
      <text x={padX + 6} y={height - padY - 5} fill="#f04e5e" fontSize="9.5" fontWeight="600">
        Red Index ↓
      </text>
      <text x={width - padX - 6} y={padY + 12} textAnchor="end" fill="#8ea2bc" fontSize="9.5">
        Step {curve.length - 1}/20
      </text>
    </svg>
  )
}
