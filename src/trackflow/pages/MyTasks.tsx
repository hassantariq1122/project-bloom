import { useMemo } from "react";
import { CalendarClock, Check, Lock, Play, Square, X } from "lucide-react";
import { toast } from "sonner";
import { formatDuration, moduleColor, moduleProgress, progressColor, useTrack } from "../store";
import { getDueStatus, getDaysLabel } from "../types";
import { StatusPill } from "../components/StatusPill";
import { ProgressBar } from "../components/ProgressBar";

export function MyTasksPage() {
  const { modules, user, toggleTask, deleteTask, canEditModule, activeTimer, startTimer, stopTimer, getTotalTimeForTask } = useTrack();

  const myModules = useMemo(
    () => modules.filter((m) => user && m.assignee_ids.includes(user.id)),
    [modules, user]
  );

  const totalTasks = myModules.reduce((s, m) => s + m.tasks.length, 0);
  const doneTasks = myModules.reduce((s, m) => s + m.tasks.filter((t) => t.done).length, 0);
  const pendingTasks = totalTasks - doneTasks;

  if (myModules.length === 0) {
    return (
      <div className="space-y-4">
        <div className="text-sm font-semibold">My Tasks</div>
        <div className="bg-surface border border-dashed border-border rounded-xl p-12 text-center text-muted-foreground text-sm">
          <Lock className="w-8 h-8 mx-auto mb-3 opacity-30" />
          <div className="font-medium mb-1">No modules assigned to you</div>
          <div className="text-xs text-muted-foreground-2">Ask an admin or project owner to assign you to a module.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-surface border border-border rounded-xl p-4 text-center">
          <div className="text-2xl font-semibold tracking-tight text-primary font-mono-tabular">{myModules.length}</div>
          <div className="text-[11px] text-muted-foreground-2 mt-1">Modules</div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4 text-center">
          <div className="text-2xl font-semibold tracking-tight text-warning font-mono-tabular">{pendingTasks}</div>
          <div className="text-[11px] text-muted-foreground-2 mt-1">Pending</div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4 text-center">
          <div className="text-2xl font-semibold tracking-tight text-success font-mono-tabular">{doneTasks}</div>
          <div className="text-[11px] text-muted-foreground-2 mt-1">Done</div>
        </div>
      </div>

      {/* Per-module task lists */}
      <div className="space-y-4">
        {myModules.map((m, i) => {
          const p = moduleProgress(m);
          const col = moduleColor(i);
          const editable = canEditModule(m);
          const done = m.tasks.filter((t) => t.done).length;

          return (
            <div key={m.id} className="bg-surface border border-border rounded-xl overflow-hidden">
              {/* Module header */}
              <div className="px-5 pt-4 pb-3 border-b border-border">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: col }} />
                    <span className="font-semibold text-[13px] truncate">{m.name}</span>
                    <StatusPill status={m.status} size="sm" />
                  </div>
                  <div className="text-xl font-semibold tracking-tight font-mono-tabular shrink-0" style={{ color: progressColor(p) }}>
                    {p}%
                  </div>
                </div>
                <ProgressBar value={p} color={col} />
                <div className="text-[11px] text-muted-foreground-2 font-mono-tabular mt-1.5">
                  {done} / {m.tasks.length} tasks done
                </div>
              </div>

              {/* Task list */}
              <div className="px-5 py-3 space-y-1.5">
                {m.tasks.length === 0 && (
                  <div className="text-xs text-muted-foreground-2 py-2">No tasks in this module yet.</div>
                )}
                {m.tasks.map((t) => {
                  const isActiveOnThis = activeTimer?.task_id === t.id;
                  const isActiveOnModule = activeTimer?.module_id === m.id && !activeTimer?.task_id;
                  const taskTime = getTotalTimeForTask(t.id);

                  return (
                    <div
                      key={t.id}
                      className={`group flex items-center gap-2.5 px-3 py-2.5 rounded-lg border transition-colors
                        ${isActiveOnThis
                          ? "bg-warning/8 border-warning/30"
                          : t.done
                            ? "bg-success/5 border-success/20 opacity-70"
                            : "bg-surface-2 border-border hover:border-border-strong"}`}
                    >
                      <button
                        disabled={!editable}
                        onClick={async () => {
                          try { await toggleTask(m.id, t.id); }
                          catch (e: any) { toast.error(e.message ?? "Failed"); }
                        }}
                        className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors
                          ${t.done
                            ? "bg-success border-success text-white"
                            : "border-border-strong hover:border-primary"}
                          disabled:cursor-not-allowed`}
                      >
                        {t.done && <Check className="w-3 h-3" />}
                      </button>
                      <span className={`text-[13px] flex-1 ${t.done ? "line-through text-muted-foreground-2" : ""}`}>
                        {t.text}
                      </span>

                      {/* Time logged for this task */}
                      {taskTime > 0 && (
                        <span className={`text-[10px] font-mono-tabular shrink-0 ${isActiveOnThis ? "text-warning" : "text-muted-foreground-2"}`}>
                          {formatDuration(taskTime)}
                        </span>
                      )}

                      {t.done && <span className="text-[10px] text-success shrink-0 font-medium">done</span>}

                      {/* Timer button - only for pending tasks */}
                      {editable && !t.done && (
                        <>
                          {isActiveOnThis ? (
                            <button
                              onClick={() => { stopTimer(); toast.success("Timer stopped"); }}
                              className="w-6 h-6 rounded border border-warning/40 bg-warning/15 text-warning hover:bg-warning/25 flex items-center justify-center shrink-0 transition-colors"
                              title="Stop timer"
                            >
                              <Square className="w-3 h-3 fill-current" />
                            </button>
                          ) : (
                            <button
                              onClick={() => { startTimer(m.id, t.id); toast.success("Timer started for task"); }}
                              className="w-6 h-6 rounded border border-transparent bg-transparent text-muted-foreground-2 opacity-0 group-hover:opacity-100 hover:border-primary/40 hover:bg-primary/10 hover:text-primary flex items-center justify-center shrink-0 transition-all"
                              title="Start timer for this task"
                            >
                              <Play className="w-3 h-3 fill-current" />
                            </button>
                          )}
                          <button
                            onClick={async () => {
                              if (!confirm("Delete this task?")) return;
                              try { await deleteTask(m.id, t.id); toast.success("Task deleted"); }
                              catch (e: any) { toast.error(e.message ?? "Failed"); }
                            }}
                            className="w-5 h-5 rounded text-muted-foreground-2 opacity-0 group-hover:opacity-100 hover:text-danger transition-all flex items-center justify-center shrink-0"
                            title="Delete task"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
