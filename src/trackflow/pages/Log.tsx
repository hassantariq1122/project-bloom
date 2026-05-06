import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { progressColor, useTrack } from "../store";
import type { LogEntry } from "../types";

export function LogList() {
  const { log, deleteLog, isAdmin, user } = useTrack();
  return (
    <div className="bg-surface border border-border rounded-xl overflow-hidden">
      <div className="hidden md:grid grid-cols-[140px_160px_120px_90px_70px_1fr_36px] gap-2 px-[18px] py-2 bg-surface-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground-2">
        <span>Date</span><span>Module</span><span>Member</span><span>Type</span><span>Progress</span><span>Note</span><span></span>
      </div>
      <div className="max-h-[480px] overflow-y-auto scrollbar-thin">
        {log.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground-2 text-sm">No activity yet.</div>
        ) : (
          log.map((e) => (
            <LogRow key={e.id} entry={e} canDelete={isAdmin || e.user_id === user?.id}
              onDelete={async () => { try { await deleteLog(e.id); toast.success("Removed"); } catch (er: any) { toast.error(er.message ?? "Failed"); } }} />
          ))
        )}
      </div>
    </div>
  );
}

function LogRow({ entry: e, onDelete, canDelete }: { entry: LogEntry; onDelete: () => void; canDelete: boolean }) {
  const date = new Date(e.created_at).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <div className="group grid grid-cols-2 md:grid-cols-[140px_160px_120px_90px_70px_1fr_36px] gap-2 px-[18px] py-2.5 border-b border-border last:border-b-0 hover:bg-white/[0.02] transition-colors text-xs">
      <span className="text-[11px] text-muted-foreground-2 font-mono-tabular">{date}</span>
      <span className="font-medium">{e.modName}</span>
      <span className="text-muted-foreground">{e.memberName || "—"}</span>
      <span className="text-[11px] text-muted-foreground-2">{e.type || "update"}</span>
      <span className="font-mono-tabular font-semibold" style={{ color: progressColor(e.progress ?? 0) }}>
        {e.progress != null ? `${e.progress}%` : "—"}
      </span>
      <span className="text-[11px] text-muted-foreground leading-relaxed">{e.note || "—"}</span>
      {canDelete && (
        <button onClick={onDelete} className="w-6 h-6 rounded border border-transparent text-muted-foreground-2 hover:bg-danger/15 hover:text-danger hover:border-danger/30 transition-colors flex items-center justify-center md:opacity-0 group-hover:opacity-100 justify-self-end" title="Delete">
          <Trash2 className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}