import { useState } from "react";
import { Pencil, Plus, Trash2, Check, X } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "../components/Avatar";
import { ProgressBar } from "../components/ProgressBar";
import { avatarColor, moduleProgress, useTrack } from "../store";

export function TeamPage({ onAddMember }: { onAddMember: () => void }) {
  const { state, deleteMember, updateMember } = useTrack();
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState<{ name: string; role: string }>({ name: "", role: "" });

  const startEdit = (id: number, name: string, role: string) => {
    setEditing(id);
    setDraft({ name, role });
  };
  const saveEdit = (id: number) => {
    const name = draft.name.trim();
    const role = draft.role.trim() || "Team Member";
    if (!name) { toast.error("Name required"); return; }
    updateMember(id, { name, role });
    setEditing(null);
    toast.success("Member updated");
  };
  const handleDelete = (id: number, name: string) => {
    if (!confirm(`Delete member "${name}"? Modules assigned to them will become Unassigned.`)) return;
    deleteMember(id);
    toast.success("Member deleted");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold">Team Members</div>
        <button onClick={onAddMember} className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary-2 transition-colors">
          <Plus className="w-3.5 h-3.5" /> Add Member
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {state.members.map((mem) => {
          const mm = state.modules.filter((m) => m.assignee === mem.name);
          const avg = mm.length ? Math.round(mm.reduce((s, m) => s + moduleProgress(m), 0) / mm.length) : 0;
          const tT = mm.reduce((s, m) => s + m.tasks.length, 0);
          const dT = mm.reduce((s, m) => s + m.tasks.filter((t) => t.done).length, 0);
          const col = avatarColor(mem.name);
          const isEditing = editing === mem.id;
          return (
            <div key={mem.id} className="bg-surface border border-border rounded-xl p-4">
              <div className="flex items-start gap-2.5 mb-3">
                <Avatar name={mem.name} size={40} />
                <div className="flex-1 min-w-0">
                  {isEditing ? (
                    <div className="space-y-1.5">
                      <input
                        value={draft.name}
                        onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                        className="w-full bg-surface-2 border border-primary rounded px-2 py-1 text-[13px] font-semibold outline-none"
                        placeholder="Name"
                      />
                      <input
                        value={draft.role}
                        onChange={(e) => setDraft((d) => ({ ...d, role: e.target.value }))}
                        className="w-full bg-surface-2 border border-border-strong rounded px-2 py-1 text-[11px] outline-none focus:border-primary"
                        placeholder="Role"
                      />
                    </div>
                  ) : (
                    <>
                      <div className="font-semibold text-[13px] truncate">{mem.name}</div>
                      <div className="text-[11px] text-muted-foreground-2 mt-0.5 truncate">{mem.role}</div>
                    </>
                  )}
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  {isEditing ? (
                    <>
                      <button onClick={() => saveEdit(mem.id)} className="w-6 h-6 rounded border border-success/30 bg-success/15 text-success flex items-center justify-center hover:bg-success/25"><Check className="w-3 h-3" /></button>
                      <button onClick={() => setEditing(null)} className="w-6 h-6 rounded border border-border text-muted-foreground-2 flex items-center justify-center hover:bg-surface-3"><X className="w-3 h-3" /></button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => startEdit(mem.id, mem.name, mem.role)} className="w-6 h-6 rounded border border-border text-muted-foreground-2 flex items-center justify-center hover:bg-surface-3 hover:text-foreground" title="Edit"><Pencil className="w-3 h-3" /></button>
                      <button onClick={() => handleDelete(mem.id, mem.name)} className="w-6 h-6 rounded border border-border text-muted-foreground-2 flex items-center justify-center hover:bg-danger/15 hover:text-danger hover:border-danger/30" title="Delete"><Trash2 className="w-3 h-3" /></button>
                    </>
                  )}
                </div>
              </div>
              <ProgressBar value={avg} color={col} height={4} />
              <div className="flex justify-between text-[11px] text-muted-foreground-2 font-mono-tabular mt-1.5">
                <span>{mm.length} module{mm.length !== 1 ? "s" : ""}</span>
                <span>{dT}/{tT} tasks · {avg}%</span>
              </div>
            </div>
          );
        })}
        {state.members.length === 0 && (
          <div className="col-span-full bg-surface border border-dashed border-border rounded-xl p-10 text-center text-muted-foreground text-sm">
            No team members yet.
          </div>
        )}
      </div>
    </div>
  );
}
