import { LayoutDashboard, PencilLine, ListChecks, Users, ScrollText, AlertTriangle } from "lucide-react";
import type { PageKey } from "./Sidebar";

const NAV: { key: PageKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "dashboard", label: "Home", icon: LayoutDashboard },
  { key: "update", label: "Update", icon: PencilLine },
  { key: "modules", label: "Modules", icon: ListChecks },
  { key: "risks", label: "Risks", icon: AlertTriangle },
  { key: "team", label: "Team", icon: Users },
  { key: "log", label: "Log", icon: ScrollText },
];

export function MobileNav({ active, onNavigate }: { active: PageKey; onNavigate: (p: PageKey) => void }) {
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 bg-surface border-t border-border flex z-30">
      {NAV.map((n) => {
        const Icon = n.icon;
        const isActive = active === n.key;
        return (
          <button
            key={n.key}
            onClick={() => onNavigate(n.key)}
            className={`flex-1 flex flex-col items-center gap-1 py-2.5 text-[10px] ${isActive ? "text-primary" : "text-muted-foreground"}`}
          >
            <Icon className="w-4 h-4" />
            <span>{n.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
