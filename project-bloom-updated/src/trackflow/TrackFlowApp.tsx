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
import { RisksPage } from "./pages/Risks";
import { MyTasksPage } from "./pages/MyTasks";
import { TimeTrackerPage } from "./pages/TimeTracker";
import { AddModuleModal, CreateProjectModal, InviteMemberModal } from "./components/Modals";
import { formatDuration, moduleProgress, statusLabel, todayISO, todayLabel, useTrack } from "./store";

const TITLES: Record<PageKey, string> = {
  dashboard: "Dashboard",
  update: "Daily Update",
  modules: "Modules & Tasks",
  risks: "Risks & Issues",
  team: "Team",
  log: "Activity Log",
  mytasks: "My Tasks",
  timetracker: "Time Tracker",
};

export default function TrackFlowApp() {
  const { modules, log, currentProject, isAdmin, canManageProject, activeTimer } = useTrack();
  const [page, setPage] = useState<PageKey>("dashboard");
  const [createProjOpen, setCreateProjOpen] = useState(false);
  const [addModOpen, setAddModOpen] = useState(false);
  const [addMemOpen, setAddMemOpen] = useState(false);

  const exportCSV = () => {
    const escape = (v: unknown) => `"${String(v ?? "").replace(/"/g, "'")}"`;
    let csv = "Module,Status,Progress,Tasks Done,Total Tasks\n";
    modules.forEach((m) => {
      const p = moduleProgress(m);
      const done = m.tasks.filter((t) => t.done).length;
      csv += `${escape(m.name)},${escape(statusLabel(m.status))},"${p}%",${escape(done)},${escape(m.tasks.length)}\n`;
    });
    csv += "\nActivity Log\nDate,Module,Member,Type,Progress,Note\n";
    log.forEach((e) => {
      csv += `${escape(new Date(e.created_at).toLocaleString())},${escape(e.modName)},${escape(e.memberName)},${escape(e.type)},"${e.progress != null ? e.progress + "%" : ""}",${escape(e.note)}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${(currentProject?.name ?? "project").replace(/\s+/g, "-")}-${todayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("CSV exported");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Sidebar active={page} onNavigate={setPage} onCreateProject={() => setCreateProjOpen(true)} />
      <main className="md:ml-60 min-h-screen pb-20 md:pb-0">
        <header className="sticky top-0 z-10 bg-surface border-b border-border px-4 md:px-8 py-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-base md:text-lg font-semibold tracking-tight truncate">{TITLES[page]}</h1>
            <p className="text-[11px] md:text-xs text-muted-foreground font-mono-tabular mt-0.5">
              {currentProject?.name ?? "No project"} · {todayLabel()}
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            {/* Active timer badge in header */}
            {activeTimer && (
              <button
                onClick={() => setPage("timetracker")}
                className="hidden sm:inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-warning/15 border border-warning/30 text-warning hover:bg-warning/25 transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-warning animate-pulse" />
                Timer Running
              </button>
            )}
            {canManageProject && (
              <button
                onClick={() => setCreateProjOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-surface-2 border border-border-strong hover:bg-surface-3 transition-colors"
              >
                + Project
              </button>
            )}
            <button
              onClick={exportCSV}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-surface-2 border border-border-strong hover:bg-surface-3 transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Export
            </button>
            <button
              onClick={() => setPage("update")}
              className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary-2 transition-colors"
            >
              <PencilLine className="w-3.5 h-3.5" /> Log Update
            </button>
          </div>
        </header>

        <div className="px-4 md:px-8 py-6">
          {!currentProject ? (
            <div className="bg-surface border border-dashed border-border rounded-xl p-12 text-center text-muted-foreground text-sm">
              {canManageProject ? (
                <>
                  <div className="mb-3">No project yet. Create your first one.</div>
                  <button
                    onClick={() => setCreateProjOpen(true)}
                    className="text-xs px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary-2 transition-colors"
                  >
                    Create Project
                  </button>
                </>
              ) : (
                "No projects assigned to you yet. Ask an admin to add you."
              )}
            </div>
          ) : (
            <>
              {page === "dashboard" && <DashboardPage onNavigate={setPage} />}
              {page === "mytasks" && <MyTasksPage />}
              {page === "update" && <UpdatePage />}
              {page === "modules" && <ModulesPage onAddModule={() => setAddModOpen(true)} />}
              {page === "timetracker" && <TimeTrackerPage />}
              {page === "risks" && <RisksPage />}
              {page === "team" && <TeamPage onAddMember={() => setAddMemOpen(true)} />}
              {page === "log" && <LogList />}
            </>
          )}
        </div>
      </main>

      <MobileNav active={page} onNavigate={setPage} />
      <CreateProjectModal open={createProjOpen} onClose={() => setCreateProjOpen(false)} />
      {canManageProject && <AddModuleModal open={addModOpen} onClose={() => setAddModOpen(false)} />}
      {canManageProject && <InviteMemberModal open={addMemOpen} onClose={() => setAddMemOpen(false)} />}
    </div>
  );
}
