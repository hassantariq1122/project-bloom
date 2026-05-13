import { LayoutDashboard, PencilLine, ListChecks, Users, ClipboardList, Timer } from "lucide-react";
import { useTrack } from "../store";
import type { PageKey } from "./Sidebar";

const NAV = [
  { key: "dashboard" as PageKey, label: "Home", icon: LayoutDashboard },
  { key: "mytasks" as PageKey, label: "My Tasks", icon: ClipboardList },
  { key: "timetracker" as PageKey, label: "Timer", icon: Timer },
  { key: "modules" as PageKey, label: "Modules", icon: ListChecks },
  { key: "team" as PageKey, label: "Team", icon: Users },
];

export function MobileNav({ active, onNavigate }: { active: PageKey; onNavigate: (p: PageKey) => void }) {
  const { activeTimer } = useTrack();
  return (
    <nav className="fixed bottom-0 inset-x-0 bg-surface border-t border-border md:hidden flex z-20">
      {NAV.map((n) => {
        const Icon = n.icon;
        const isActive = active === n.key;
        const isTimer = n.key === "timetracker";
        return (
          <button
            key={n.key}
            onClick={() => onNavigate(n.key)}
            className={`flex-1 flex flex-col items-center py-2.5 text-[10px] gap-1 transition-colors relative ${isActive ? "text-primary" : "text-muted-foreground"}`}
          >
            <Icon className="w-4 h-4" />
            <span>{n.label}</span>
            {isTimer && activeTimer && (
              <span className="absolute top-1.5 right-1/4 w-1.5 h-1.5 rounded-full bg-warning animate-pulse" />
            )}
          </button>
        );
      })}
    </nav>
  );
}
