export function AccuracyTrendChart({ data }: { data: { label: string; accuracy: number }[] }) {
  if (data.length < 2) {
    return (
      <p className="text-[12.5px] text-ink-400 py-8 text-center">
        Complete a few more quizzes to see your accuracy trend.
      </p>
    );
  }

  const width = 560;
  const height = 130;
  const padding = 18;
  const max = 100;
  const stepX = (width - padding * 2) / (data.length - 1);

  const points = data.map((d, i) => {
    const x = padding + i * stepX;
    const y = height - padding - (d.accuracy / max) * (height - padding * 2);
    return { x, y, ...d };
  });

  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-32" preserveAspectRatio="none">
      <path d={path} fill="none" stroke="#5B6B47" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="2.5" fill="#5B6B47" />
      ))}
    </svg>
  );
}
