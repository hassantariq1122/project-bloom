import { useState } from "react";
import { LayoutDashboard, PencilLine, ListChecks, Users, ScrollText, ChevronDown, LogOut, Plus, FolderKanban, AlertTriangle, Trash2, ClipboardList, Timer } from "lucide-react";
import { toast } from "sonner";
import { useTrack, formatDuration } from "../store";

export type PageKey = "dashboard" | "update" | "modules" | "risks" | "team" | "log" | "mytasks" | "timetracker";

const NAV: { key: PageKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "mytasks", label: "My Tasks", icon: ClipboardList },
  { key: "update", label: "Daily Update", icon: PencilLine },
  { key: "modules", label: "Modules & Tasks", icon: ListChecks },
  { key: "timetracker", label: "Time Tracker", icon: Timer },
  { key: "risks", label: "Risks & Issues", icon: AlertTriangle },
  { key: "team", label: "Team", icon: Users },
  { key: "log", label: "Activity Log", icon: ScrollText },
];

interface Props {
  active: PageKey;
  onNavigate: (page: PageKey) => void;
  onCreateProject: () => void;
}

export function Sidebar({ active, onNavigate, onCreateProject }: Props) {
  const { projects, currentProject, setCurrentProjectId, profile, isAdmin, canManageProject, deleteProject, signOut, activeTimer } = useTrack();
  const [open, setOpen] = useState(false);

  const handleDeleteProject = async (e: React.MouseEvent, id: string, name: string) => {
    e.stopPropagation();
    if (!confirm(`Delete project "${name}"? This will permanently remove all modules, tasks, and logs.`)) return;
    try {
      deleteProject(id);
      toast.success("Project deleted");
    } catch (err: any) {
      toast.error(err.message ?? "Failed to delete project");
    }
    setOpen(false);
  };

  return (
    <aside className="hidden md:flex w-60 shrink-0 fixed inset-y-0 left-0 bg-surface border-r border-border flex-col py-7 z-20">
      <div className="px-5 pb-6 mb-4 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-semibold">TF</div>
          <div>
            <div className="text-[15px] font-semibold tracking-tight">TrackFlow</div>
            <div className="text-[11px] text-muted-foreground-2 font-mono-tabular mt-0.5">v3.1</div>
          </div>
        </div>
      </div>

      <div className="px-5 pb-3">
        <div className="text-[10px] font-semibold uppercase tracking-[1px] text-muted-foreground-2 mb-1.5">Project</div>
        <div className="relative">
          <button
            onClick={() => setOpen((o) => !o)}
            className="w-full bg-surface-2 border border-border rounded-lg p-2.5 flex items-center justify-between text-left hover:border-border-strong transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <FolderKanban className="w-3.5 h-3.5 text-muted-foreground-2 shrink-0" />
              <div className="text-[12px] font-medium truncate">{currentProject?.name ?? "No project"}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground-2" />
          </button>
          {open && (
            <div className="absolute left-0 right-0 mt-1 bg-surface-2 border border-border-strong rounded-lg shadow-lg z-30 max-h-72 overflow-y-auto">
              {projects.length === 0 && <div className="px-3 py-2 text-[11px] text-muted-foreground-2">No projects yet</div>}
              {projects.map((p) => (
                <div key={p.id} className={`group flex items-center hover:bg-surface-3 ${p.id === currentProject?.id ? "bg-primary/5" : ""}`}>
                  <button
                    onClick={() => { setCurrentProjectId(p.id); setOpen(false); }}
                    className={`flex-1 text-left px-3 py-2 text-[12px] ${p.id === currentProject?.id ? "text-primary font-medium" : ""}`}
                  >
                    {p.name}
                  </button>
                  {canManageProject && (
                    <button
                      onClick={(e) => handleDeleteProject(e, p.id, p.name)}
                      className="w-6 h-6 mr-1.5 rounded flex items-center justify-center text-muted-foreground-2 opacity-0 group-hover:opacity-100 hover:text-danger hover:bg-danger/10 transition-all"
                      title="Delete project"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
              {canManageProject && (
                <button
                  onClick={() => { setOpen(false); onCreateProject(); }}
                  className="w-full text-left px-3 py-2 text-[12px] text-primary border-t border-border flex items-center gap-1.5 hover:bg-surface-3"
                >
                  <Plus className="w-3 h-3" /> New project
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Active timer pill in sidebar */}
      {activeTimer && (
        <div
          className="mx-5 mb-3 px-3 py-2 rounded-lg bg-warning/10 border border-warning/30 flex items-center gap-2 cursor-pointer hover:bg-warning/15 transition-colors"
          onClick={() => onNavigate("timetracker")}
        >
          <div className="w-2 h-2 rounded-full bg-warning animate-pulse shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-[10px] text-warning font-semibold">Timer running</div>
          </div>
          <Timer className="w-3 h-3 text-warning shrink-0" />
        </div>
      )}

      <div className="text-[10px] font-semibold uppercase tracking-[1px] text-muted-foreground-2 px-5 pb-2">Navigation</div>
      <nav className="flex flex-col">
        {NAV.map((n) => {
          const Icon = n.icon;
          const isActive = active === n.key;
          const isTimer = n.key === "timetracker";
          return (
            <button
              key={n.key}
              onClick={() => onNavigate(n.key)}
              className={[
                "flex items-center gap-2.5 px-5 py-2.5 text-[13px] border-l-2 transition-colors text-left",
                isActive ? "text-primary bg-primary/10 border-primary font-medium" : "text-muted-foreground border-transparent hover:text-foreground hover:bg-surface-2",
              ].join(" ")}
            >
              <Icon className="w-4 h-4" />
              <span className="flex-1">{n.label}</span>
              {isTimer && activeTimer && (
                <span className="w-2 h-2 rounded-full bg-warning animate-pulse shrink-0" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto px-5 pt-4 border-t border-border">
        <div className="text-[11px] text-foreground font-medium truncate">{profile?.display_name || profile?.email || "User"}</div>
        <div className="text-[10px] text-muted-foreground-2 mt-0.5">{isAdmin ? "Admin" : "Member"}</div>
        <button onClick={signOut} className="mt-2 w-full inline-flex items-center justify-center gap-1.5 text-[11px] px-2 py-1.5 rounded-md bg-surface-2 border border-border hover:bg-surface-3 transition-colors">
          <LogOut className="w-3 h-3" /> Sign out
        </button>
      </div>
    </aside>
  );
}
