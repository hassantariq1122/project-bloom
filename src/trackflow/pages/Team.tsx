import { useState } from "react";
import { Plus, Trash2, Shield, User, ChevronDown, ChevronUp, Check } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "../components/Avatar";
import { moduleColor, moduleProgress, useTrack } from "../store";

export function TeamPage({ onAddMember }: { onAddMember: () => void }) {
  const { members, modules, removeMember, setModuleAssignees, canManageProject, currentProject, user } = useTrack();
  const [expandedMember, setExpandedMember] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleRemove = async (id: string, name: string) => {
    if (!confirm(`Remove "${name}" from this project? They will lose access to all modules.`)) return;
    try {
      await removeMember(id);
      toast.success("Member removed");
    } catch (e: any) {
      toast.error(e.message ?? "Failed");
    }
  };

  const toggleModuleForMember = async (userId: string, moduleId: string, currentAssignees: string[]) => {
    setSaving(true);
    const next = currentAssignees.includes(userId)
      ? currentAssignees.filter((id) => id !== userId)
      : [...currentAssignees, userId];
    try {
      await setModuleAssignees(moduleId, next);
      toast.success("Module assignment updated");
    } catch (e: any) {
      toast.error(e.message ?? "Failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold">
          Project Members
          <span className="ml-2 text-[11px] px-2 py-0.5 rounded-full bg-surface-3 text-muted-foreground font-mono-tabular">
            {members.length}
          </span>
        </div>
        {canManageProject && (
          <button
            onClick={onAddMember}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary-2 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Member
          </button>
        )}
      </div>

      <div className="space-y-3">
        {members.map((mem) => {
          const assigned = modules.filter((m) => m.assignee_ids.includes(mem.user_id));
          const avg = assigned.length
            ? Math.round(assigned.reduce((s, m) => s + moduleProgress(m), 0) / assigned.length)
            : 0;
          const tT = assigned.reduce((s, m) => s + m.tasks.length, 0);
          const dT = assigned.reduce((s, m) => s + m.tasks.filter((t) => t.done).length, 0);
          const name = mem.profile?.display_name || mem.profile?.email || "Unknown";
          const isOwner = currentProject?.owner_id === mem.user_id;
          const isMe = mem.user_id === user?.id;
          const isExpanded = expandedMember === mem.id;

          return (
            <div key={mem.id} className="bg-surface border border-border rounded-xl overflow-hidden">
              {/* Member row */}
              <div className="p-4 flex items-start gap-3">
                <Avatar name={name} size={40} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-[13px] truncate">{name}</span>
                    {isMe && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium">You</span>
                    )}
                    {isOwner ? (
                      <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-warning/10 text-warning font-medium">
                        <Shield className="w-2.5 h-2.5" /> Owner
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-surface-3 text-muted-foreground font-medium">
                        <User className="w-2.5 h-2.5" /> {mem.role}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-muted-foreground-2 mt-0.5 truncate">{mem.profile?.email}</div>
                  <div className="text-[11px] text-muted-foreground-2 font-mono-tabular mt-1">
                    {assigned.length} module{assigned.length !== 1 ? "s" : ""} · {dT}/{tT} tasks · {avg}%
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {canManageProject && modules.length > 0 && (
                    <button
                      onClick={() => setExpandedMember(isExpanded ? null : mem.id)}
                      className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-surface-2 border border-border hover:bg-surface-3 transition-colors"
                      title="Manage module access"
                    >
                      Modules {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                  )}
                  {canManageProject && !isOwner && (
                    <button
                      onClick={() => handleRemove(mem.id, name)}
                      className="w-7 h-7 rounded border border-border text-muted-foreground-2 hover:bg-danger/15 hover:text-danger hover:border-danger/30 flex items-center justify-center transition-colors"
                      title="Remove member"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Module assignment panel */}
              {isExpanded && canManageProject && (
                <div className="border-t border-border px-4 py-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground-2 mb-2">
                    Module Access — only assigned members can edit
                  </div>
                  {modules.length === 0 ? (
                    <div className="text-xs text-muted-foreground-2">No modules in this project yet.</div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {modules.map((mod, i) => {
                        const isAssigned = mod.assignee_ids.includes(mem.user_id);
                        const col = moduleColor(i);
                        return (
                          <button
                            key={mod.id}
                            disabled={saving}
                            onClick={() => toggleModuleForMember(mem.user_id, mod.id, mod.assignee_ids)}
                            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-left transition-colors
                              ${isAssigned
                                ? "bg-primary/8 border-primary/30 text-foreground"
                                : "bg-surface-2 border-border text-muted-foreground hover:border-border-strong"}`}
                          >
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: col }} />
                            <span className="text-[12px] flex-1 truncate">{mod.name}</span>
                            <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors
                              ${isAssigned ? "bg-primary border-primary text-white" : "border-border-strong"}`}>
                              {isAssigned && <Check className="w-2.5 h-2.5" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {members.length === 0 && (
          <div className="bg-surface border border-dashed border-border rounded-xl p-10 text-center text-muted-foreground text-sm">
            No members yet.{canManageProject && " Click \"Add Member\" to invite."}
          </div>
        )}
      </div>
    </div>
  );
}
