import { LayoutDashboard, PencilLine, ListChecks, Users, ScrollText, Pencil } from "lucide-react";
import { useTrack } from "../store";

export type PageKey = "dashboard" | "update" | "modules" | "team" | "log";

const NAV: { key: PageKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "update", label: "Daily Update", icon: PencilLine },
  { key: "modules", label: "Modules & Tasks", icon: ListChecks },
  { key: "team", label: "Team", icon: Users },
  { key: "log", label: "Activity Log", icon: ScrollText },
];

interface Props {
  active: PageKey;
  onNavigate: (page: PageKey) => void;
  onEditProject: () => void;
}

export function Sidebar({ active, onNavigate, onEditProject }: Props) {
  const { state } = useTrack();
  return (
    <aside className="hidden md:flex w-60 shrink-0 fixed inset-y-0 left-0 bg-surface border-r border-border flex-col py-7 z-20">
      <div className="px-5 pb-6 mb-4 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-semibold">TF</div>
          <div>
            <div className="text-[15px] font-semibold tracking-tight">TrackFlow</div>
            <div className="text-[11px] text-muted-foreground-2 font-mono-tabular mt-0.5">v2.0</div>
          </div>
        </div>
      </div>
      <div className="text-[10px] font-semibold uppercase tracking-[1px] text-muted-foreground-2 px-5 pb-2">Navigation</div>
      <nav className="flex flex-col">
        {NAV.map((n) => {
          const Icon = n.icon;
          const isActive = active === n.key;
          return (
            <button
              key={n.key}
              onClick={() => onNavigate(n.key)}
              className={[
                "flex items-center gap-2.5 px-5 py-2.5 text-[13px] border-l-2 transition-colors text-left",
                isActive
                  ? "text-primary bg-primary/10 border-primary font-medium"
                  : "text-muted-foreground border-transparent hover:text-foreground hover:bg-surface-2",
              ].join(" ")}
            >
              <Icon className="w-4 h-4" />
              <span>{n.label}</span>
            </button>
          );
        })}
      </nav>
      <div className="mt-auto px-5 pt-4 border-t border-border">
        <button
          onClick={onEditProject}
          className="w-full bg-surface-2 border border-border rounded-lg p-3 flex items-center justify-between text-left hover:border-border-strong transition-colors"
        >
          <div>
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground-2">Project</div>
            <div className="text-[13px] font-medium text-foreground mt-0.5">{state.projectName}</div>
          </div>
          <Pencil className="w-3.5 h-3.5 text-muted-foreground-2" />
        </button>
      </div>
    </aside>
  );
}
