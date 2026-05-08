import { useState } from "react";
import { Plus, Trash2, AlertTriangle, AlertOctagon, Pencil } from "lucide-react";
import { toast } from "sonner";
import { useTrack } from "../store";
import type { RiskImpact, RiskIssue, RiskKind, RiskLikelihood, RiskStatus } from "../types";

const IMPACT_BADGE: Record<RiskImpact, string> = {
  low: "bg-success/15 text-success",
  medium: "bg-primary/15 text-primary",
  high: "bg-warning/15 text-warning",
  critical: "bg-destructive/15 text-destructive",
};
const STATUS_BADGE: Record<RiskStatus, string> = {
  open: "bg-warning/15 text-warning",
  mitigated: "bg-primary/15 text-primary",
  resolved: "bg-success/15 text-success",
  closed: "bg-surface-3 text-muted-foreground",
};

const SCORE: Record<RiskImpact, number> = { low: 1, medium: 2, high: 3, critical: 4 };
const LSCORE: Record<RiskLikelihood, number> = { low: 1, medium: 2, high: 3 };

export function RisksPage() {
  const { risks, modules, members, user, isAdmin, isProjectOwner, addRisk, updateRisk, deleteRisk } = useTrack();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<RiskIssue | null>(null);
  const [filter, setFilter] = useState<"all" | RiskKind>("all");

  const list = risks.filter((r) => filter === "all" || r.kind === filter)
    .sort((a, b) => (SCORE[b.impact as RiskImpact] * LSCORE[b.likelihood as RiskLikelihood]) - (SCORE[a.impact as RiskImpact] * LSCORE[a.likelihood as RiskLikelihood]));

  const canEdit = (r: RiskIssue) => isAdmin || isProjectOwner || r.created_by === user?.id;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <div className="flex gap-1 bg-surface-2 p-1 rounded-lg border border-border">
          {(["all", "risk", "issue"] as const).map((k) => (
            <button key={k} onClick={() => setFilter(k)} className={`px-3 py-1.5 text-[11px] rounded-md capitalize ${filter === k ? "bg-surface-3 text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              {k === "all" ? "All" : k + "s"}
            </button>
          ))}
        </div>
        <button onClick={() => { setEditing(null); setOpen(true); }} className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary-2 transition-colors">
          <Plus className="w-3.5 h-3.5" /> Add Risk / Issue
        </button>
      </div>

      {list.length === 0 ? (
        <div className="bg-surface border border-dashed border-border rounded-xl p-12 text-center text-muted-foreground text-sm">
          No risks or issues logged yet.
        </div>
      ) : (
        <div className="grid gap-3">
          {list.map((r) => (
            <div key={r.id} className="bg-surface border border-border rounded-xl p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    {r.kind === "risk" ? <AlertTriangle className="w-4 h-4 text-warning" /> : <AlertOctagon className="w-4 h-4 text-destructive" />}
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground-2 font-semibold">{r.kind}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${IMPACT_BADGE[r.impact as RiskImpact]}`}>Impact: {r.impact}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-3 text-muted-foreground">Likelihood: {r.likelihood}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${STATUS_BADGE[r.status as RiskStatus]}`}>{r.status}</span>
                  </div>
                  <div className="text-[14px] font-medium text-foreground">{r.title}</div>
                  {r.description && <div className="text-[12px] text-muted-foreground mt-1 whitespace-pre-wrap">{r.description}</div>}
                  <div className="text-[10px] text-muted-foreground-2 font-mono-tabular mt-2">
                    {r.modName !== "—" && <>Module: {r.modName} · </>}
                    Owner: {r.ownerName} · Reported by {r.creatorName} · {new Date(r.created_at).toLocaleDateString()}
                  </div>
                </div>
                {canEdit(r) && (
                  <div className="flex gap-1 shrink-0">
                    <button onClick={() => { setEditing(r); setOpen(true); }} className="p-1.5 rounded-md hover:bg-surface-2 text-muted-foreground hover:text-foreground">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => { if (confirm("Delete this entry?")) deleteRisk(r.id).catch((e) => toast.error(e.message)); }} className="p-1.5 rounded-md hover:bg-destructive/15 text-muted-foreground hover:text-destructive">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <RiskModal
        open={open}
        onClose={() => setOpen(false)}
        existing={editing}
        modules={modules}
        members={members}
        onSave={async (data) => {
          try {
            if (editing) await updateRisk(editing.id, data);
            else await addRisk(data as Parameters<typeof addRisk>[0]);
            toast.success(editing ? "Updated" : "Added");
            setOpen(false);
          } catch (e: any) { toast.error(e.message ?? "Failed"); }
        }}
      />
    </div>
  );
}

const inputCls = "w-full bg-surface-2 border border-border-strong rounded-lg text-[13px] px-3 py-2 outline-none focus:border-primary placeholder:text-muted-foreground-2";
const labelCls = "block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground-2 mb-1.5";

function RiskModal({ open, onClose, existing, modules, members, onSave }: {
  open: boolean; onClose: () => void; existing: RiskIssue | null;
  modules: ReturnType<typeof useTrack>["modules"];
  members: ReturnType<typeof useTrack>["members"];
  onSave: (d: any) => void;
}) {
  const [kind, setKind] = useState<RiskKind>("risk");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [impact, setImpact] = useState<RiskImpact>("medium");
  const [likelihood, setLikelihood] = useState<RiskLikelihood>("medium");
  const [status, setStatus] = useState<RiskStatus>("open");
  const [moduleId, setModuleId] = useState<string>("");
  const [ownerId, setOwnerId] = useState<string>("");

  // reset on open
  useState(() => 0);
  if (open) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
  }

  // simple sync
  const init = () => {
    setKind((existing?.kind as RiskKind) ?? "risk");
    setTitle(existing?.title ?? "");
    setDescription(existing?.description ?? "");
    setImpact((existing?.impact as RiskImpact) ?? "medium");
    setLikelihood((existing?.likelihood as RiskLikelihood) ?? "medium");
    setStatus((existing?.status as RiskStatus) ?? "open");
    setModuleId(existing?.module_id ?? "");
    setOwnerId(existing?.owner_id ?? "");
  };

  // run when opening or switching record
  // (small effect via key prop trick handled by parent unmount on open=false)
  if (open && (kindRef.current !== existing?.id)) {
    init();
    kindRef.current = existing?.id ?? "__new__";
  }
  if (!open) {
    kindRef.current = null;
    return null;
  }

  const submit = () => {
    if (!title.trim()) { toast.error("Title required"); return; }
    const payload: any = {
      kind, title: title.trim(), description: description.trim(),
      impact, likelihood,
      module_id: moduleId || null,
      owner_id: ownerId || null,
    };
    if (existing) payload.status = status;
    onSave(payload);
  };

  return (
    <div className="fixed inset-0 bg-black/65 z-[100] flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-surface border border-border-strong rounded-xl p-6 w-full max-w-[520px] max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="text-base font-semibold mb-5">{existing ? "Edit" : "Add"} Risk / Issue</div>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <label className={labelCls}>Type</label>
            <select value={kind} onChange={(e) => setKind(e.target.value as RiskKind)} className={inputCls}>
              <option value="risk">Risk</option>
              <option value="issue">Issue</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as RiskStatus)} className={inputCls} disabled={!existing}>
              <option value="open">Open</option>
              <option value="mitigated">Mitigated</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </div>
        <div className="mb-3">
          <label className={labelCls}>Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} placeholder="Brief summary" />
        </div>
        <div className="mb-3">
          <label className={labelCls}>Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={inputCls} placeholder="Details, mitigation plan…" />
        </div>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <label className={labelCls}>Impact</label>
            <select value={impact} onChange={(e) => setImpact(e.target.value as RiskImpact)} className={inputCls}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Likelihood</label>
            <select value={likelihood} onChange={(e) => setLikelihood(e.target.value as RiskLikelihood)} className={inputCls}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div>
            <label className={labelCls}>Related module</label>
            <select value={moduleId} onChange={(e) => setModuleId(e.target.value)} className={inputCls}>
              <option value="">— None —</option>
              {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Owner</label>
            <select value={ownerId} onChange={(e) => setOwnerId(e.target.value)} className={inputCls}>
              <option value="">— Unassigned —</option>
              {members.map((m) => <option key={m.id} value={m.user_id}>{m.profile?.display_name || m.profile?.email}</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="text-xs px-3 py-2 rounded-lg bg-surface-2 border border-border-strong hover:bg-surface-3 transition-colors">Cancel</button>
          <button onClick={submit} className="text-xs px-3 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary-2 transition-colors">{existing ? "Save" : "Add"}</button>
        </div>
      </div>
    </div>
  );
}

// module-scoped ref to control init without useEffect deps complications
const kindRef: { current: string | null } = { current: null };