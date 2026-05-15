import { AlertTriangle, CalendarClock, Lock } from "lucide-react";
import { Avatar } from "../components/Avatar";
import { ProgressBar } from "../components/ProgressBar";
import { StatusPill } from "../components/StatusPill";
import { moduleColor, moduleProgress, progressColor, todayLabel, useTrack } from "../store";
import { getDueStatus, getDaysLabel } from "../types";
import type { PageKey } from "../components/Sidebar";

export function DashboardPage({ onNavigate }: { onNavigate: (p: PageKey) => void }) {
  const { modules, members, currentProject, canEditModule } = useTrack();
  const total = modules.length;
  const avg = total ? Math.round(modules.reduce((s, m) => s + moduleProgress(m), 0) / total) : 0;
  const complete = modules.filter((m) => moduleProgress(m) === 100).length;
  const totalT = modules.reduce((s, m) => s + m.tasks.length, 0);
  const doneT = modules.reduce((s, m) => s + m.tasks.filter((t) => t.done).length, 0);

  const overdueModules = modules.filter(m => getDueStatus(m.due_date, m.status) === "overdue");
  const dueSoonModules = modules.filter(m => getDueStatus(m.due_date, m.status) === "due-soon");

    const kpis = [
    { label: "Overall Progress", value: `${avg}%`, sub: `across ${total} modules`, color: "hsl(var(--primary))" },
    { label: "Tasks Done", value: `${doneT}`, sub: `of ${totalT} total tasks`, color: "hsl(var(--success))" },
    { label: "Modules Complete", value: `${complete}`, sub: `of ${total} modules`, color: "hsl(var(--warning))" },
    { label: "Team Members", value: `${members.length}`, sub: "in this project", color: "hsl(var(--purple))" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpis.map((k) => (
          <div key={k.label} className="relative bg-surface border border-border rounded-xl p-4 overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-0.5" style={{ background: k.color }} />
            <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground-2 mb-1.5">{k.label}</div>
            <div className="text-3xl font-semibold tracking-tight font-mono-tabular" style={{ color: k.color }}>{k.value}</div>
            <div className="text-[11px] text-muted-foreground mt-1">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Overdue / Due Soon Alert Banner */}
      {(overdueModules.length > 0 || dueSoonModules.length > 0) && (
        <div className="space-y-2">
          {overdueModules.length > 0 && (
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-danger/10 border border-danger/30">
              <AlertTriangle className="w-4 h-4 text-danger shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-[12px] font-semibold text-danger">
                  {overdueModules.length} module{overdueModules.length !== 1 ? "s are" : " is"} overdue
                </div>
                <div className="text-[11px] text-danger/70 truncate">
                  {overdueModules.map(m => m.name).join(", ")}
                </div>
              </div>
            </div>
          )}
          {dueSoonModules.length > 0 && (
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-warning/10 border border-warning/30">
              <CalendarClock className="w-4 h-4 text-warning shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-[12px] font-semibold text-warning">
                  {dueSoonModules.length} module{dueSoonModules.length !== 1 ? "s are" : " is"} due within 3 days
                </div>
                <div className="text-[11px] text-warning/70 truncate">
                  {dueSoonModules.map(m => m.name).join(", ")}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="bg-surface border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-3.5">
          <div>
            <div className="text-sm font-semibold">Overall Project Progress</div>
            <div className="text-xs text-muted-foreground mt-0.5">{currentProject?.name ?? "—"} · Updated {todayLabel()}</div>
          </div>
          <div className="text-3xl font-semibold tracking-tight text-primary font-mono-tabular">{avg}%</div>
        </div>
        <ProgressBar value={avg} gradient />
        <div className="flex justify-between text-[11px] text-muted-foreground-2 font-mono-tabular mt-2">
          <span>{avg}% complete</span>
          <span>{complete} / {total} modules done</span>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold flex items-center gap-2">
          Modules <span className="text-[11px] px-2 py-0.5 rounded-full bg-surface-3 text-muted-foreground font-mono-tabular">{total}</span>
        </div>
        <button onClick={() => onNavigate("modules")} className="text-xs px-3 py-1.5 rounded-lg bg-surface-2 border border-border-strong hover:bg-surface-3 transition-colors">
          Open modules →
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {modules.map((m, i) => {
          const p = moduleProgress(m);
          const col = moduleColor(i);
          const done = m.tasks.filter((t) => t.done).length;
          const totalTasks = m.tasks.length;
          const editable = canEditModule(m);
          return (
            <div key={m.id} className="bg-surface border border-border rounded-xl overflow-hidden hover:border-border-strong transition-colors">
              <div className="px-[18px] pt-4 pb-3 border-b border-border flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: col }} />
                    <div className="font-semibold text-[13px] truncate">{m.name}</div>
                    {!editable && <Lock className="w-3 h-3 text-muted-foreground-2 shrink-0" />}
                  </div>
                  <div className="text-[11px] text-muted-foreground-2 mt-0.5 flex items-center gap-1.5 flex-wrap">
                    <StatusPill status={m.status} size="sm" />
                    <span>·</span>
                    <span>{m.assignee_ids.length} assignee{m.assignee_ids.length !== 1 ? "s" : ""}</span>
                    {getDaysLabel(m.due_date, m.status) && (() => {
                      const ds = getDueStatus(m.due_date, m.status);
                      return (
                        <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded font-semibold
                          ${ds === "overdue" ? "bg-danger/15 text-danger" :
                            ds === "due-soon" ? "bg-warning/15 text-warning" :
                            "bg-success/10 text-success"}`}>
                          <CalendarClock className="w-2.5 h-2.5" />
                          {getDaysLabel(m.due_date, m.status)}
                        </span>
                      );
                    })()}
                  </div>
                </div>
                <div className="text-2xl font-semibold tracking-tight font-mono-tabular shrink-0" style={{ color: progressColor(p) }}>{p}%</div>
              </div>
              <div className="mx-[18px] my-3 h-1 bg-surface-3 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all" style={{ width: `${p}%`, background: col }} />
              </div>
              <div className="px-[18px] pb-3.5">
                <div className="text-[11px] text-muted-foreground-2 mb-2 flex justify-between">
                  <span>Tasks</span>
                  <span className="font-mono-tabular">{done} / {totalTasks} done</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {m.assignee_ids.length === 0 && <span className="text-[11px] text-muted-foreground-2">No one assigned</span>}
                  {m.assignee_ids.slice(0, 5).map((uid) => {
                    const mem = members.find((mm) => mm.user_id === uid);
                    return <Avatar key={uid} name={mem?.profile?.display_name || mem?.profile?.email || "?"} size={20} />;
                  })}
                </div>
              </div>
            </div>
          );
        })}
        {modules.length === 0 && (
          <div className="col-span-full bg-surface border border-dashed border-border rounded-xl p-10 text-center text-muted-foreground text-sm">
            No modules visible. {currentProject ? "Ask an admin to create or assign you to one." : "Select a project."}
          </div>
        )}
      </div>
    </div>
  );
}