export function ProgressBar({ value, color, height = 10, gradient = false }: { value: number; color?: string; height?: number; gradient?: boolean }) {
  return (
    <div className="w-full bg-surface-3 rounded-full overflow-hidden" style={{ height }}>
      <div
        className="h-full rounded-full transition-[width] duration-500 ease-out"
        style={{
          width: `${value}%`,
          background: gradient ? "var(--gradient-progress)" : color || "hsl(var(--primary))",
        }}
      />
    </div>
  );
}
