interface BlueRangeSliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  ariaLabel: string;
}

export function BlueRangeSlider({
  value,
  min,
  max,
  step = 1,
  onChange,
  ariaLabel,
}: BlueRangeSliderProps) {
  const clamped = Math.min(max, Math.max(min, value));
  const pct = ((clamped - min) / (max - min)) * 100;

  return (
    <div dir="ltr" className="relative flex items-center w-full h-6 select-none">
      {/* Track background with crisp border matching uploaded slider */}
      <div className="w-full h-2.5 rounded-full bg-slate-700/90 border border-slate-500/70 overflow-hidden">
        <div
          className="h-full bg-blue-500 rounded-full transition-[width] duration-75"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Circular Blue Thumb */}
      <div
        className="absolute w-4 h-4 rounded-full bg-blue-500 shadow-md ring-2 ring-blue-400/40 pointer-events-none -translate-x-1/2"
        style={{ left: `${pct}%` }}
      />

      {/* Native Accessible Range Input overlaid */}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={clamped}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={ariaLabel}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
    </div>
  );
}
