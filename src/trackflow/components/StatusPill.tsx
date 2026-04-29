import { statusLabel, statusPillClass } from "../store";
import type { Status } from "../types";

export function StatusPill({ status, onClick, size = "md" }: { status: Status; onClick?: () => void; size?: "sm" | "md" }) {
  const cls = statusPillClass(status);
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`inline-flex items-center gap-1 rounded-full font-medium font-mono-tabular ${cls} ${size === "sm" ? "text-[10px] px-1.5 py-0.5" : "text-[11px] px-2 py-0.5"} ${onClick ? "cursor-pointer" : "cursor-default"}`}
      title={onClick ? "Click to cycle status" : undefined}
    >
      {statusLabel(status)}
    </button>
  );
}
