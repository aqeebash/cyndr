interface SpeedMeterProps {
  rank: number;
}

/** Four horizontal dots: a compact, non-benchmark indicator of typical speed. */
export function SpeedMeter({ rank }: SpeedMeterProps) {
  const filled = rank <= 1 ? 4 : rank === 2 ? 3 : rank === 3 ? 2 : 1;
  const label =
    rank <= 1 ? 'Typical speed: fastest' : rank === 2 ? 'Typical speed: fast' : rank === 3 ? 'Typical speed: moderate' : 'Typical speed: slower';

  return (
    <span role="img" aria-label={label} className="inline-flex shrink-0 items-center gap-1">
      {[0, 1, 2, 3].map((dot) => (
        <span
          key={dot}
          aria-hidden="true"
          className={`h-[5px] w-[5px] rounded-full ${dot < filled ? 'bg-accent' : 'bg-line'}`}
        />
      ))}
    </span>
  );
}
