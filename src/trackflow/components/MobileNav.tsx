import { LayoutDashboard, PencilLine, ListChecks, Users, ClipboardList } from "lucide-react";
import type { PageKey } from "./Sidebar";

const NAV = [
  { key: "dashboard" as PageKey, label: "Home", icon: LayoutDashboard },
  { key: "mytasks" as PageKey, label: "My Tasks", icon: ClipboardList },
  { key: "update" as PageKey, label: "Update", icon: PencilLine },
  { key: "modules" as PageKey, label: "Modules", icon: ListChecks },
  { key: "team" as PageKey, label: "Team", icon: Users },
];

export function MobileNav({ active, onNavigate }: { active: PageKey; onNavigate: (p: PageKey) => void }) {
  return (
    <nav className="fixed bottom-0 inset-x-0 bg-surface border-t border-border md:hidden flex z-20">
      {NAV.map((n) => {
        const Icon = n.icon;
        const isActive = active === n.key;
        return (
          <button
            key={n.key}
            onClick={() => onNavigate(n.key)}
            className={`flex-1 flex flex-col items-center py-2.5 text-[10px] gap-1 transition-colors ${isActive ? "text-primary" : "text-muted-foreground"}`}
          >
            <Icon className="w-4 h-4" />
            <span>{n.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
