import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { progressColor, todayLabel, useTrack } from "../store";
import type { LogEntry } from "../types";

interface Props { todayOnly?: boolean }

export function LogList({ todayOnly = false }: Props) {
  const { state, deleteLog, clearLog } = useTrack();
  const today = todayLabel();
  const entries = todayOnly ? state.log.filter((e) => e.date === today) : state.log;

  return (
    <div className="bg-surface border border-border rounded-xl overflow-hidden">
      <div className="hidden md:grid grid-cols-[110px_150px_110px_90px_70px_1fr_36px] gap-2 px-[18px] py-2 bg-surface-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground-2">
        <span>Date</span><span>Module</span><span>Member</span><span>Type</span><span>Progress</span><span>Note</span><span></span>
      </div>
      <div className="max-h-[480px] overflow-y-auto scrollbar-thin">
        {entries.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground-2 text-sm">{todayOnly ? "No updates logged today yet." : "No activity yet."}</div>
        ) : (
          entries.map((e) => <LogRow key={e.id} entry={e} onDelete={() => { deleteLog(e.id); toast.success("Entry removed"); }} />)
        )}
      </div>
      {!todayOnly && state.log.length > 0 && (
        <div className="px-[18px] py-2.5 border-t border-border flex justify-end">
          <button
            onClick={() => { if (confirm("Clear all log entries?")) { clearLog(); toast.success("Log cleared"); } }}
            className="text-xs px-3 py-1.5 rounded-lg bg-danger/15 border border-danger/30 text-danger hover:bg-danger/25 transition-colors"
          >
            Clear All
          </button>
        </div>
      )}
    </div>
  );
}

function LogRow({ entry: e, onDelete }: { entry: LogEntry; onDelete: () => void }) {
  return (
    <div className="group grid grid-cols-2 md:grid-cols-[110px_150px_110px_90px_70px_1fr_36px] gap-2 px-[18px] py-2.5 border-b border-border last:border-b-0 hover:bg-white/[0.02] transition-colors text-xs">
      <span className="text-[11px] text-muted-foreground-2 font-mono-tabular">{e.date}</span>
      <span className="font-medium">{e.modName}</span>
      <span className="text-muted-foreground">{e.member || "—"}</span>
      <span className="text-[11px] text-muted-foreground-2">{e.type || "update"}</span>
      <span className="font-mono-tabular font-semibold" style={{ color: progressColor(e.progress ?? 0) }}>
        {e.progress != null ? `${e.progress}%` : "—"}
      </span>
      <span className="text-[11px] text-muted-foreground leading-relaxed">{e.note || "—"}</span>
      <button
        onClick={onDelete}
        className="w-6 h-6 rounded border border-transparent text-muted-foreground-2 hover:bg-danger/15 hover:text-danger hover:border-danger/30 transition-colors flex items-center justify-center md:opacity-0 group-hover:opacity-100 justify-self-end"
        title="Delete entry"
      >
        <Trash2 className="w-3 h-3" />
      </button>
    </div>
  );
}
