import { Check } from "lucide-react";
import { Avatar } from "../components/Avatar";
import { ProgressBar } from "../components/ProgressBar";
import { StatusPill } from "../components/StatusPill";
import { moduleColor, moduleProgress, progressColor, todayLabel, useTrack } from "../store";
import type { PageKey } from "../components/Sidebar";

export function DashboardPage({ onNavigate }: { onNavigate: (p: PageKey) => void }) {
  const { state, toggleTask } = useTrack();
  const mods = state.modules;
  const total = mods.length;
  const avg = total ? Math.round(mods.reduce((s, m) => s + moduleProgress(m), 0) / total) : 0;
  const complete = mods.filter((m) => moduleProgress(m) === 100).length;
  const totalT = mods.reduce((s, m) => s + m.tasks.length, 0);
  const doneT = mods.reduce((s, m) => s + m.tasks.filter((t) => t.done).length, 0);

  const kpis = [
    { label: "Overall Progress", value: `${avg}%`, sub: `across ${total} modules`, color: "hsl(var(--primary))" },
    { label: "Tasks Done", value: `${doneT}`, sub: `of ${totalT} total tasks`, color: "hsl(var(--success))" },
    { label: "Modules Complete", value: `${complete}`, sub: `of ${total} modules`, color: "hsl(var(--warning))" },
    { label: "Team Members", value: `${state.members.length}`, sub: "active", color: "hsl(var(--purple))" },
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

      <div className="bg-surface border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-3.5">
          <div>
            <div className="text-sm font-semibold">Overall Project Progress</div>
            <div className="text-xs text-muted-foreground mt-0.5">{state.projectName} · Updated {todayLabel()}</div>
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
          Manage tasks →
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {mods.map((m, i) => {
          const p = moduleProgress(m);
          const col = moduleColor(i);
          const done = m.tasks.filter((t) => t.done).length;
          const totalTasks = m.tasks.length;
          return (
            <div key={m.id} className="bg-surface border border-border rounded-xl overflow-hidden hover:border-border-strong transition-colors">
              <div className="px-4.5 pt-4 pb-3 px-[18px] border-b border-border flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: col }} />
                    <div className="font-semibold text-[13px]">{m.name}</div>
                  </div>
                  <div className="text-[11px] text-muted-foreground-2 mt-0.5 flex items-center gap-1.5 flex-wrap">
                    <Avatar name={m.assignee} size={16} />
                    <span>{m.assignee}</span>
                    <span>·</span>
                    <StatusPill status={m.status} size="sm" />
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
                <div className="space-y-1 max-h-[140px] overflow-y-auto scrollbar-thin">
                  {m.tasks.slice(0, 5).map((t) => (
                    <div key={t.id} className={`flex items-center gap-2 px-2 py-1.5 rounded-md bg-surface-2 ${t.done ? "opacity-50" : ""}`}>
                      <button
                        onClick={() => toggleTask(m.id, t.id)}
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${t.done ? "bg-success border-success text-white" : "border-border-strong"}`}
                      >
                        {t.done && <Check className="w-2.5 h-2.5" />}
                      </button>
                      <span className={`text-xs flex-1 ${t.done ? "line-through text-muted-foreground-2" : ""}`}>{t.text}</span>
                    </div>
                  ))}
                  {totalTasks === 0 && <div className="text-xs text-muted-foreground-2 px-2 py-1">No tasks yet.</div>}
                  {totalTasks > 5 && <div className="text-[11px] text-muted-foreground-2 px-2 py-1">+{totalTasks - 5} more…</div>}
                </div>
              </div>
              <div className="px-[18px] py-2.5 border-t border-border flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground-2">{done}/{totalTasks} tasks done</span>
                <button onClick={() => onNavigate("update")} className="text-xs px-2.5 py-1 rounded-md bg-surface-2 border border-border-strong hover:bg-surface-3 transition-colors">
                  Log update →
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
