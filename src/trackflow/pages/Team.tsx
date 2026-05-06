import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "../components/Avatar";
import { moduleProgress, useTrack } from "../store";

export function TeamPage({ onAddMember }: { onAddMember: () => void }) {
  const { members, modules, removeMember, canManageProject, currentProject } = useTrack();
  const handleRemove = async (id: string, name: string) => {
    if (!confirm(`Remove "${name}" from this project?`)) return;
    try { await removeMember(id); toast.success("Member removed"); }
    catch (e: any) { toast.error(e.message ?? "Failed"); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold">Project Members</div>
        {canManageProject && (
          <button onClick={onAddMember} className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary-2 transition-colors">
            <Plus className="w-3.5 h-3.5" /> Add Member
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {members.map((mem) => {
          const assigned = modules.filter((m) => m.assignee_ids.includes(mem.user_id));
          const avg = assigned.length ? Math.round(assigned.reduce((s, m) => s + moduleProgress(m), 0) / assigned.length) : 0;
          const tT = assigned.reduce((s, m) => s + m.tasks.length, 0);
          const dT = assigned.reduce((s, m) => s + m.tasks.filter((t) => t.done).length, 0);
          const name = mem.profile?.display_name || mem.profile?.email || "Unknown";
          const isOwner = currentProject?.owner_id === mem.user_id;
          return (
            <div key={mem.id} className="bg-surface border border-border rounded-xl p-4">
              <div className="flex items-start gap-2.5 mb-3">
                <Avatar name={name} size={40} />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-[13px] truncate">{name}</div>
                  <div className="text-[11px] text-muted-foreground-2 mt-0.5 truncate">{mem.profile?.email}</div>
                  <div className="text-[10px] mt-0.5 text-muted-foreground">{isOwner ? "Owner" : mem.role}</div>
                </div>
                {canManageProject && !isOwner && (
                  <button onClick={() => handleRemove(mem.id, name)} className="w-6 h-6 rounded border border-border text-muted-foreground-2 hover:bg-danger/15 hover:text-danger hover:border-danger/30 flex items-center justify-center" title="Remove">
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
              <div className="flex justify-between text-[11px] text-muted-foreground-2 font-mono-tabular">
                <span>{assigned.length} module{assigned.length !== 1 ? "s" : ""}</span>
                <span>{dT}/{tT} tasks · {avg}%</span>
              </div>
            </div>
          );
        })}
        {members.length === 0 && (
          <div className="col-span-full bg-surface border border-dashed border-border rounded-xl p-10 text-center text-muted-foreground text-sm">
            No members yet.{canManageProject && " Click \"Add Member\" to invite."}
          </div>
        )}
      </div>
    </div>
  );
}