import { useEffect, useMemo, useState } from "react";
import { Check, PencilLine } from "lucide-react";
import { toast } from "sonner";
import { moduleProgress, todayLabel, useTrack } from "../store";
import type { Status, UpdateType } from "../types";
import { LogList } from "./Log";

export function UpdatePage() {
  const { state, addLog, addTask, toggleTask, updateModule } = useTrack();
  const [moduleId, setModuleId] = useState<number | "">("");
  const [member, setMember] = useState("");
  const [type, setType] = useState<UpdateType>("task");
  const [note, setNote] = useState("");
  const [statusChange, setStatusChange] = useState<Status | "">("");
  const [progress, setProgress] = useState(0);
  const [quickTask, setQuickTask] = useState("");

  const mod = useMemo(() => state.modules.find((m) => m.id === moduleId), [state.modules, moduleId]);

  useEffect(() => {
    if (mod) setProgress(moduleProgress(mod));
  }, [mod]);

  const tasks = mod?.tasks ?? [];
  const doneCount = tasks.filter((t) => t.done).length;

  const reset = () => {
    setModuleId(""); setMember(""); setType("task"); setNote(""); setStatusChange(""); setProgress(0); setQuickTask("");
  };

  const handleQuickAdd = () => {
    const text = quickTask.trim();
    if (!text) { toast.error("Type a task name"); return; }
    if (!mod) { toast.error("Select a module first"); return; }
    addTask(mod.id, text, true);
    setQuickTask("");
    toast.success(`"${text}" added & marked done`);
  };

  const handleSubmit = () => {
    if (!mod) { toast.error("Select a module"); return; }
    let prog = moduleProgress(mod);
    if (type === "progress") {
      updateModule(mod.id, { _manualProgress: progress });
      prog = progress;
    }
    let status = mod.status;
    if (statusChange) status = statusChange;
    else if (prog === 100) status = "complete";
    else if (prog > 0 && mod.status === "not-started") status = "in-progress";
    if (status !== mod.status) updateModule(mod.id, { status });

    const doneTexts = (mod.tasks ?? []).filter((t) => t.done).map((t) => t.text);
    const autoNote = note.trim() || (doneTexts.length ? `Completed: ${doneTexts.slice(-3).join(", ")}${doneTexts.length > 3 ? "…" : ""}` : "");

    addLog({
      date: todayLabel(),
      modName: mod.name,
      member: member || "—",
      type,
      progress: prog,
      note: autoNote,
    });
    toast.success(`Update logged for ${mod.name}`);
    setNote(""); setStatusChange("");
  };

  return (
    <div className="space-y-6">
      <div className="relative bg-surface border border-primary/30 rounded-xl p-6">
        <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-progress rounded-t-xl" />
        <div className="text-[15px] font-semibold mb-5 flex items-center gap-2">
          <PencilLine className="w-4 h-4 text-primary" /> Log Today's Update
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
          <Field label="Module">
            <select value={moduleId} onChange={(e) => setModuleId(e.target.value ? Number(e.target.value) : "")} className={selectCls}>
              <option value="">— Select module —</option>
              {state.modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </Field>
          <Field label="Reported by">
            <select value={member} onChange={(e) => setMember(e.target.value)} className={selectCls}>
              <option value="">— Select member —</option>
              {state.members.map((m) => <option key={m.id} value={m.name}>{m.name}</option>)}
            </select>
          </Field>
          <Field label="Update type">
            <select value={type} onChange={(e) => setType(e.target.value as UpdateType)} className={selectCls}>
              <option value="task">Mark tasks done</option>
              <option value="progress">Set progress % manually</option>
              <option value="note">Note only</option>
            </select>
          </Field>
        </div>

        {type === "task" && (
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <div className={labelCls}>Tasks — click to mark done / undone</div>
              <span className="text-[11px] text-muted-foreground-2 font-mono-tabular">{doneCount} / {tasks.length} done</span>
            </div>
            <div className="max-h-[260px] overflow-y-auto scrollbar-thin space-y-1.5 mb-3">
              {!mod && <div className="text-xs text-muted-foreground-2 py-2">Select a module above to see its tasks.</div>}
              {mod && tasks.length === 0 && <div className="text-xs text-muted-foreground-2 py-2">No tasks yet. Use quick-add below.</div>}
              {mod && tasks.map((t) => (
                <button
                  key={t.id}
                  onClick={() => toggleTask(mod.id, t.id)}
                  className={`w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-lg bg-surface-2 border transition-colors ${t.done ? "border-success/30 bg-success/5" : "border-border hover:border-border-strong"}`}
                >
                  <span className={`w-[18px] h-[18px] rounded border flex items-center justify-center shrink-0 ${t.done ? "bg-success border-success text-white" : "border-border-strong"}`}>
                    {t.done && <Check className="w-3 h-3" />}
                  </span>
                  <span className={`text-[13px] flex-1 ${t.done ? "line-through text-muted-foreground-2" : ""}`}>{t.text}</span>
                  <span className={`text-[10px] ml-auto ${t.done ? "text-success" : "text-muted-foreground-2"}`}>{t.done ? "✓ done" : "pending"}</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2 mb-1">
              <input
                value={quickTask}
                onChange={(e) => setQuickTask(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleQuickAdd(); }}
                placeholder="Quick-add a task and mark it done now…"
                className={inputCls + " flex-1 text-xs"}
              />
              <button onClick={handleQuickAdd} className="text-xs px-3 py-2 rounded-lg bg-success/15 border border-success/30 text-success hover:bg-success/25 transition-colors">+ Add &amp; Done</button>
            </div>
            <div className="text-[11px] text-muted-foreground-2">Type a completed task name and press Enter to add it as done.</div>
          </div>
        )}

        {type === "progress" && (
          <div className="mb-4">
            <div className={labelCls + " mb-2"}>
              Set progress to: <span className="text-primary font-mono-tabular font-semibold">{progress}%</span>
            </div>
            <input
              type="range" min={0} max={100} step={1} value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full accent-primary"
            />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
          <Field label={<>Note / Comment <span className="font-normal text-muted-foreground-2">(optional)</span></>}>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What was accomplished? Any blockers? What's next?"
              className={inputCls + " min-h-[72px] resize-y text-xs leading-relaxed"}
            />
          </Field>
          <Field label={<>Change status <span className="font-normal text-muted-foreground-2">(optional)</span></>}>
            <select value={statusChange} onChange={(e) => setStatusChange(e.target.value as Status | "")} className={selectCls}>
              <option value="">— No change —</option>
              <option value="not-started">Not started</option>
              <option value="in-progress">In progress</option>
              <option value="at-risk">At risk</option>
              <option value="complete">Complete</option>
            </select>
            <div className="text-[11px] text-muted-foreground-2 mt-1.5">Status auto-updates when all tasks are done.</div>
          </Field>
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <button onClick={reset} className="text-xs px-3 py-2 rounded-lg bg-surface-2 border border-border-strong hover:bg-surface-3 transition-colors">Clear form</button>
          <button onClick={handleSubmit} className="text-xs px-3 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary-2 transition-colors">Submit Update</button>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="text-sm font-semibold">Today's entries</div>
        </div>
        <LogList todayOnly />
      </div>
    </div>
  );
}

const inputCls = "w-full bg-surface-2 border border-border-strong rounded-lg text-[13px] px-3 py-2 outline-none focus:border-primary placeholder:text-muted-foreground-2 transition-colors";
const selectCls = inputCls + " cursor-pointer";
const labelCls = "text-[11px] font-semibold uppercase tracking-wider text-muted-foreground-2";

function Field({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className={labelCls}>{label}</label>
      {children}
    </div>
  );
}
