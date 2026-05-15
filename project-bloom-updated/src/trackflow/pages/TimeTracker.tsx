import { useEffect, useRef, useState } from "react";
import { Bell, BellOff, Play, Square, Trash2, Timer, Clock } from "lucide-react";
import { toast } from "sonner";
import { formatDuration, moduleColor, todayISO, todayLabel, useTrack } from "../store";
import { Avatar } from "../components/Avatar";
import type { Module } from "../types";

export function TimeTrackerPage() {
  const {
    modules, activeTimer, startTimer, stopTimer, deleteTimeEntry,
    getTodayEntries, getTotalTimeForModule, user, canEditModule,
  } = useTrack();

  const [selectedModuleId, setSelectedModuleId] = useState<string>("");
  const [selectedTaskId, setSelectedTaskId] = useState<string>("");
  const [note, setNote] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>("default");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const myModules = modules.filter(m => canEditModule(m));
  const selectedModule = myModules.find(m => m.id === selectedModuleId);
  const todayEntries = getTodayEntries();

  // Check notification permission on mount
  useEffect(() => {
    if ("Notification" in window) setNotifPermission(Notification.permission);
  }, []);

  // Live elapsed timer
  useEffect(() => {
    if (activeTimer) {
      const update = () => {
        const secs = Math.floor((Date.now() - new Date(activeTimer.start_time).getTime()) / 1000);
        setElapsed(secs);
      };
      update();
      timerRef.current = setInterval(update, 1000);
    } else {
      setElapsed(0);
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [activeTimer]);

  // Auto-fill module/task from active timer
  useEffect(() => {
    if (activeTimer) {
      setSelectedModuleId(activeTimer.module_id);
      setSelectedTaskId(activeTimer.task_id ?? "");
    }
  }, [activeTimer]);

  const requestNotifPermission = async () => {
    if (!("Notification" in window)) { toast.error("Notifications not supported in this browser"); return; }
    const p = await Notification.requestPermission();
    setNotifPermission(p);
    if (p === "granted") toast.success("Desktop notifications enabled! You'll get reminders every 5 minutes if you forget to track.");
    else toast.error("Notification permission denied. Reminders won't work.");
  };

  const handleStart = () => {
    if (!selectedModuleId) { toast.error("Select a module first"); return; }
    try {
      startTimer(selectedModuleId, selectedTaskId || null, note);
      toast.success("Timer started!");
    } catch (e: any) { toast.error(e.message ?? "Failed"); }
  };

  const handleStop = () => {
    try {
      stopTimer();
      setNote("");
      toast.success(`Timer stopped · ${formatDuration(elapsed)} logged`);
    } catch (e: any) { toast.error(e.message ?? "Failed"); }
  };

  // Compute today's total
  const todayTotal = todayEntries.reduce((s, e) => {
    if (e.end_time) return s + e.duration_seconds;
    if (activeTimer?.entry_id === e.id) return s + elapsed;
    return s;
  }, 0);

  // Per-module today totals
  const moduleTimesToday = myModules.map(m => ({
    module: m,
    total: todayEntries.filter(e => e.module_id === m.id).reduce((s, e) => {
      if (e.end_time) return s + e.duration_seconds;
      if (activeTimer?.entry_id === e.id) return s + elapsed;
      return s;
    }, 0),
  })).filter(x => x.total > 0 || x.module.id === selectedModuleId);

  return (
    <div className="space-y-6">
      {/* Notification banner */}
      <div className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-sm
        ${notifPermission === "granted"
          ? "bg-success/10 border-success/30 text-success"
          : "bg-warning/10 border-warning/30 text-warning"}`}>
        <div className="flex items-center gap-2">
          {notifPermission === "granted" ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
          <span className="text-[12px] font-medium">
            {notifPermission === "granted"
              ? "Desktop reminders active — you'll be notified every 5 min if you forget to track"
              : notifPermission === "denied"
                ? "Notification permission denied. Enable in browser settings to get reminders."
                : "Enable desktop reminders to get notified every 5 min if you haven't started tracking"}
          </span>
        </div>
        {notifPermission !== "granted" && notifPermission !== "denied" && (
          <button
            onClick={requestNotifPermission}
            className="shrink-0 text-[11px] px-3 py-1.5 rounded-lg bg-warning/20 border border-warning/40 text-warning hover:bg-warning/30 transition-colors font-medium"
          >
            Enable Reminders
          </button>
        )}
      </div>

      {/* Today Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-surface border border-border rounded-xl p-4 text-center">
          <div className="text-2xl font-semibold tracking-tight text-primary font-mono-tabular">
            {formatDuration(todayTotal)}
          </div>
          <div className="text-[11px] text-muted-foreground-2 mt-1">Today's Total</div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4 text-center">
          <div className="text-2xl font-semibold tracking-tight text-success font-mono-tabular">
            {todayEntries.filter(e => e.end_time).length}
          </div>
          <div className="text-[11px] text-muted-foreground-2 mt-1">Sessions</div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4 text-center">
          <div className={`text-2xl font-semibold tracking-tight font-mono-tabular ${activeTimer ? "text-warning" : "text-muted-foreground"}`}>
            {activeTimer ? formatDuration(elapsed) : "—"}
          </div>
          <div className="text-[11px] text-muted-foreground-2 mt-1">Running</div>
        </div>
      </div>

      {/* Timer Control */}
      <div className="bg-surface border border-border rounded-xl overflow-hidden">
        <div className="px-5 pt-5 pb-4 border-b border-border">
          <div className="flex items-center gap-2 mb-1">
            <Timer className="w-4 h-4 text-primary" />
            <div className="text-sm font-semibold">Time Tracker</div>
          </div>
          <div className="text-[11px] text-muted-foreground-2">{todayLabel()}</div>
        </div>

        <div className="p-5 space-y-4">
          {/* Module picker */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground-2 mb-1.5">Module</label>
            <select
              value={selectedModuleId}
              onChange={e => { setSelectedModuleId(e.target.value); setSelectedTaskId(""); }}
              disabled={!!activeTimer}
              className="w-full bg-surface-2 border border-border-strong rounded-lg text-[13px] px-3 py-2 outline-none focus:border-primary disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <option value="">— Select module —</option>
              {myModules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            {myModules.length === 0 && (
              <div className="text-[11px] text-muted-foreground-2 mt-1">No modules assigned to you yet.</div>
            )}
          </div>

          {/* Task picker */}
          {selectedModule && (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground-2 mb-1.5">Task (optional)</label>
              <select
                value={selectedTaskId}
                onChange={e => setSelectedTaskId(e.target.value)}
                disabled={!!activeTimer}
                className="w-full bg-surface-2 border border-border-strong rounded-lg text-[13px] px-3 py-2 outline-none focus:border-primary disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <option value="">— No specific task —</option>
                {selectedModule.tasks.filter(t => !t.done).map(t => (
                  <option key={t.id} value={t.id}>{t.text}</option>
                ))}
              </select>
            </div>
          )}

          {/* Note */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground-2 mb-1.5">Note (optional)</label>
            <input
              value={note}
              onChange={e => setNote(e.target.value)}
              disabled={!!activeTimer}
              placeholder="What are you working on?"
              className="w-full bg-surface-2 border border-border-strong rounded-lg text-[13px] px-3 py-2 outline-none focus:border-primary placeholder:text-muted-foreground-2 disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>

          {/* Active timer display */}
          {activeTimer && (
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-warning/10 border border-warning/30">
              <div className="w-2.5 h-2.5 rounded-full bg-warning animate-pulse shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-[12px] font-semibold text-warning">Timer Running</div>
                <div className="text-[11px] text-warning/70">
                  {modules.find(m => m.id === activeTimer.module_id)?.name ?? "—"}
                  {activeTimer.task_id && ` · ${selectedModule?.tasks.find(t => t.id === activeTimer.task_id)?.text ?? ""}`}
                </div>
              </div>
              <div className="text-2xl font-semibold font-mono-tabular text-warning">{formatDuration(elapsed)}</div>
            </div>
          )}

          {/* Start/Stop button */}
          <div className="flex gap-2">
            {!activeTimer ? (
              <button
                onClick={handleStart}
                disabled={!selectedModuleId}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary-2 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-medium text-sm"
              >
                <Play className="w-4 h-4 fill-current" /> Start Timer
              </button>
            ) : (
              <button
                onClick={handleStop}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-warning/20 border border-warning/40 text-warning hover:bg-warning/30 transition-colors font-medium text-sm"
              >
                <Square className="w-4 h-4 fill-current" /> Stop Timer
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Per-module time today */}
      {moduleTimesToday.length > 0 && (
        <div className="bg-surface border border-border rounded-xl p-5">
          <div className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" /> Time by Module Today
          </div>
          <div className="space-y-2">
            {moduleTimesToday.map(({ module: m, total }, i) => {
              const isRunning = activeTimer?.module_id === m.id;
              const live = isRunning ? elapsed : total;
              const col = moduleColor(i);
              return (
                <div key={m.id} className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: col }} />
                  <span className="text-[12px] flex-1 truncate">{m.name}</span>
                  {isRunning && <span className="w-2 h-2 rounded-full bg-warning animate-pulse shrink-0" />}
                  <span className={`text-[12px] font-mono-tabular font-semibold ${isRunning ? "text-warning" : "text-foreground"}`}>
                    {formatDuration(live)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Today's log */}
      {todayEntries.length > 0 && (
        <div className="bg-surface border border-border rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-border text-sm font-semibold">Today's Sessions</div>
          <div className="max-h-80 overflow-y-auto scrollbar-thin">
            {todayEntries.map(e => {
              const isRunning = activeTimer?.entry_id === e.id;
              const dur = isRunning ? elapsed : e.duration_seconds;
              const mod = modules.find(m => m.id === e.module_id);
              const task = mod?.tasks.find(t => t.id === e.task_id);
              return (
                <div key={e.id} className="group flex items-center gap-3 px-5 py-3 border-b border-border last:border-b-0 hover:bg-surface-2 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {isRunning && <span className="w-1.5 h-1.5 rounded-full bg-warning animate-pulse shrink-0" />}
                      <span className="text-[12px] font-medium truncate">{mod?.name ?? "—"}</span>
                      {task && <span className="text-[10px] text-muted-foreground-2 truncate">· {task.text}</span>}
                    </div>
                    <div className="text-[10px] text-muted-foreground-2 font-mono-tabular mt-0.5">
                      {new Date(e.start_time).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                      {e.end_time && ` → ${new Date(e.end_time).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`}
                      {e.note && ` · ${e.note}`}
                    </div>
                  </div>
                  <span className={`text-[12px] font-semibold font-mono-tabular shrink-0 ${isRunning ? "text-warning" : "text-foreground"}`}>
                    {isRunning ? formatDuration(elapsed) : formatDuration(dur)}
                  </span>
                  <button
                    onClick={() => { if (confirm("Delete this time entry?")) deleteTimeEntry(e.id); }}
                    className="w-6 h-6 rounded border border-transparent text-muted-foreground-2 opacity-0 group-hover:opacity-100 hover:bg-danger/15 hover:text-danger transition-all flex items-center justify-center"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* All-time per module */}
      <AllTimeModuleBreakdown />
    </div>
  );
}

function AllTimeModuleBreakdown() {
  const { modules, getTotalTimeForModule, canEditModule } = useTrack();
  const myModules = modules.filter(m => canEditModule(m));
  const withTime = myModules.map((m, i) => ({ m, i, total: getTotalTimeForModule(m.id) })).filter(x => x.total > 0);
  if (withTime.length === 0) return null;

  return (
    <div className="bg-surface border border-border rounded-xl p-5">
      <div className="text-sm font-semibold mb-3">All-Time Module Totals</div>
      <div className="space-y-2">
        {withTime.map(({ m, i, total }) => (
          <div key={m.id} className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: moduleColor(i) }} />
            <span className="text-[12px] flex-1 truncate">{m.name}</span>
            <span className="text-[12px] font-mono-tabular text-muted-foreground">{formatDuration(total)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
