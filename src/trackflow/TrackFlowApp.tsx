import { useState } from "react";
import { Download, PencilLine } from "lucide-react";
import { toast } from "sonner";
import { Sidebar, type PageKey } from "./components/Sidebar";
import { MobileNav } from "./components/MobileNav";
import { DashboardPage } from "./pages/Dashboard";
import { UpdatePage } from "./pages/Update";
import { ModulesPage } from "./pages/Modules";
import { TeamPage } from "./pages/Team";
import { LogList } from "./pages/Log";
import { AddMemberModal, AddModuleModal, ProjectModal } from "./components/Modals";
import { moduleProgress, statusLabel, todayISO, todayLabel, useTrack } from "./store";

const TITLES: Record<PageKey, string> = {
  dashboard: "Dashboard",
  update: "Daily Update",
  modules: "Modules & Tasks",
  team: "Team",
  log: "Activity Log",
};

export default function TrackFlowApp() {
  const { state } = useTrack();
  const [page, setPage] = useState<PageKey>("dashboard");
  const [projectOpen, setProjectOpen] = useState(false);
  const [addModOpen, setAddModOpen] = useState(false);
  const [addMemOpen, setAddMemOpen] = useState(false);

  const exportCSV = () => {
    const escape = (v: unknown) => `"${String(v ?? "").replace(/"/g, "'")}"`;
    let csv = "Module,Assignee,Status,Progress,Tasks Done,Total Tasks\n";
    state.modules.forEach((m) => {
      const p = moduleProgress(m);
      const done = m.tasks.filter((t) => t.done).length;
      csv += `${escape(m.name)},${escape(m.assignee)},${escape(statusLabel(m.status))},"${p}%",${escape(done)},${escape(m.tasks.length)}\n`;
    });
    csv += "\nActivity Log\nDate,Module,Member,Type,Progress,Note\n";
    state.log.forEach((e) => {
      csv += `${escape(e.date)},${escape(e.modName)},${escape(e.member)},${escape(e.type)},"${e.progress != null ? e.progress + "%" : ""}",${escape(e.note)}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${state.projectName.replace(/\s+/g, "-")}-${todayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("CSV exported");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Sidebar active={page} onNavigate={setPage} onEditProject={() => setProjectOpen(true)} />
      <main className="md:ml-60 min-h-screen pb-20 md:pb-0">
        <header className="sticky top-0 z-10 bg-surface border-b border-border px-4 md:px-8 py-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-base md:text-lg font-semibold tracking-tight truncate">{TITLES[page]}</h1>
            <p className="text-[11px] md:text-xs text-muted-foreground font-mono-tabular mt-0.5">Today · {todayLabel()}</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button onClick={exportCSV} className="hidden sm:inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-surface-2 border border-border-strong hover:bg-surface-3 transition-colors">
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button onClick={() => setPage("update")} className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary-2 transition-colors">
              <PencilLine className="w-3.5 h-3.5" /> Log Update
            </button>
          </div>
        </header>

        <div className="px-4 md:px-8 py-6">
          {page === "dashboard" && <DashboardPage onNavigate={setPage} />}
          {page === "update" && <UpdatePage />}
          {page === "modules" && <ModulesPage onAddModule={() => setAddModOpen(true)} />}
          {page === "team" && <TeamPage onAddMember={() => setAddMemOpen(true)} />}
          {page === "log" && <LogList />}
        </div>
      </main>

      <MobileNav active={page} onNavigate={setPage} />

      <ProjectModal open={projectOpen} onClose={() => setProjectOpen(false)} />
      <AddModuleModal open={addModOpen} onClose={() => setAddModOpen(false)} />
      <AddMemberModal open={addMemOpen} onClose={() => setAddMemOpen(false)} />
    </div>
  );
}
