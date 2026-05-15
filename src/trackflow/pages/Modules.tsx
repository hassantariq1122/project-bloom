import { useState } from "react";
import { CalendarClock, Check, Lock, Plus, Trash2, Users as UsersIcon, X } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "../components/Avatar";
import { StatusPill } from "../components/StatusPill";
import { ModuleAssigneesModal } from "../components/Modals";
import { moduleColor, moduleProgress, progressColor, useTrack } from "../store";
import type { Module } from "../types";
import { getDueStatus, getDaysLabel } from "../types";

interface Props { onAddModule: () => void }

export function ModulesPage({ onAddModule }: Props) {
  const { modules, canManageProject } = useTrack();
  const [assignFor, setAssignFor] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold flex items-center gap-2">
          Modules <span className="text-[11px] px-2 py-0.5 rounded-full bg-surface-3 text-muted-foreground font-mono-tabular">{modules.length}</span>
        </div>
        {canManageProject && (
          <button onClick={onAddModule} className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary-2 transition-colors">
            <Plus className="w-3.5 h-3.5" /> Add Module
          </button>
        )}
      </div>
      <div className="space-y-3.5">
        {modules.map((m, i) => <ModuleCard key={m.id} module={m} index={i} onAssign={() => setAssignFor(m.id)} />)}
        {modules.length === 0 && (
          <div className="bg-surface border border-dashed border-border rounded-xl p-10 text-center text-muted-foreground text-sm">
            No modules visible.
          </div>
        )}
      </div>
      <ModuleAssigneesModal open={!!assignFor} onClose={() => setAssignFor(null)} moduleId={assignFor} />
    </div>
  );
}

function ModuleCard({ module: m, index, onAssign }: { module: Module; index: number; onAssign: () => void }) {
  const { toggleTask, deleteTask, addTask, deleteModule, cycleStatus, updateModule, setModuleDueDate, canEditModule, canManageProject, members } = useTrack();
  const [taskInput, setTaskInput] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(m.name);

  const editable = canEditModule(m);
  const p = moduleProgress(m);
  const col = moduleColor(index);
  const done = m.tasks.filter((t) => t.done).length;
  const totalTasks = m.tasks.length;
  const dueStatus = getDueStatus(m.due_date, m.status);
  const daysLabel = getDaysLabel(m.due_date, m.status);
  const [editingDue, setEditingDue] = useState(false);

  const submitName = async () => {
    const v = nameDraft.trim();
    if (v && v !== m.name) updateModule(m.id, { name: v });
    setEditingName(false);
    setNameDraft(v || m.name);
  };
  const handleAddTask = async () => {
    const v = taskInput.trim();
    if (!v) return;
    try { addTask(m.id, v); setTaskInput(""); toast.success("Task added"); }
    catch (e: any) { toast.error(e.message ?? "Failed"); }
  };
  const handleDeleteModule = async () => {
    if (!confirm(`Delete module "${m.name}"?`)) return;
    try { deleteModule(m.id); toast.success("Module deleted"); }
    catch (e: any) { toast.error(e.message ?? "Failed"); }
  };

  return (
    <div className="bg-surface border border-border rounded-xl overflow-hidden">
      <div className="px-[18px] pt-4 pb-3 border-b border-border flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: col }} />
            {editingName && editable ? (
              <input
                autoFocus value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onBlur={submitName}
                onKeyDown={(e) => { if (e.key === "Enter") submitName(); if (e.key === "Escape") { setNameDraft(m.name); setEditingName(false); } }}
                className="bg-surface-3 border border-primary rounded px-2 py-0.5 text-[13px] font-semibold outline-none"
              />
            ) : (
              <button
                className="font-semibold text-[13px] hover:text-primary transition-colors text-left disabled:hover:text-current"
                disabled={!editable}
                onClick={() => editable && setEditingName(true)}
                title={editable ? "Click to rename" : "Read-only"}
              >{m.name}</button>
            )}
            <StatusPill status={m.status} size="sm" onClick={editable ? () => cycleStatus(m.id) : undefined} />
            {!editable && <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground-2"><Lock className="w-3 h-3" /> read-only</span>}
          </div>
          <div className="text-[11px] text-muted-foreground-2 flex items-center gap-1.5 flex-wrap">
            {m.assignee_ids.length === 0 && <span>No assignees</span>}
            {m.assignee_ids.map((uid) => {
              const mem = members.find((mm) => mm.user_id === uid);
              const label = mem?.profile?.display_name || mem?.profile?.email || "?";
              return (
                <span key={uid} className="inline-flex items-center gap-1">
                  <Avatar name={label} size={16} /> <span>{label}</span>
                </span>
              );
            })}
            <span>·</span>
            <span className="font-mono-tabular text-[10px]">{done}/{totalTasks} tasks done</span>
            {daysLabel && (
              <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded font-semibold
                ${dueStatus === "overdue" ? "bg-danger/15 text-danger" :
                  dueStatus === "due-soon" ? "bg-warning/15 text-warning" :
                  "bg-success/10 text-success"}`}>
                <CalendarClock className="w-2.5 h-2.5" />
                {daysLabel}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="text-2xl font-semibold tracking-tight font-mono-tabular" style={{ color: progressColor(p) }}>{p}%</div>
          {canManageProject && (
            <>
              <div className="relative">
                <button
                  onClick={() => setEditingDue(v => !v)}
                  className={`w-7 h-7 rounded-md border transition-colors flex items-center justify-center
                    ${dueStatus === "overdue" ? "border-danger/40 bg-danger/10 text-danger" :
                      dueStatus === "due-soon" ? "border-warning/40 bg-warning/10 text-warning" :
                      m.due_date ? "border-success/40 bg-success/10 text-success" :
                      "border-border text-muted-foreground-2 hover:bg-surface-3 hover:text-foreground"}`}
                  title={m.due_date ? `Due: ${m.due_date}` : "Set due date"}
                >
                  <CalendarClock className="w-3.5 h-3.5" />
                </button>
                {editingDue && (
                  <div className="absolute right-0 top-9 z-50 bg-surface border border-border-strong rounded-xl shadow-lg p-3 w-64">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground-2 mb-2">Set Due Date</div>
                    <input
                      type="date"
                      defaultValue={m.due_date ?? ""}
                      className="w-full bg-surface-2 border border-border-strong rounded-lg text-[12px] px-2 py-1.5 outline-none focus:border-primary mb-2"
                      onChange={(e) => {
                        setModuleDueDate(m.id, e.target.value || null);
                      }}
                    />
                    {m.due_date && (
                      <button
                        onClick={() => { setModuleDueDate(m.id, null); setEditingDue(false); }}
                        className="w-full text-[11px] py-1 rounded-lg bg-danger/10 text-danger hover:bg-danger/20 transition-colors"
                      >
                        Clear due date
                      </button>
                    )}
                    <button
                      onClick={() => setEditingDue(false)}
                      className="w-full mt-1.5 text-[11px] py-1 rounded-lg bg-surface-2 border border-border text-muted-foreground hover:bg-surface-3 transition-colors"
                    >
                      Done
                    </button>
                  </div>
                )}
              </div>
              <button onClick={onAssign} className="w-7 h-7 rounded-md border border-border text-muted-foreground-2 hover:bg-surface-3 hover:text-foreground transition-colors flex items-center justify-center" title="Manage assignees">
                <UsersIcon className="w-3.5 h-3.5" />
              </button>
              <button onClick={handleDeleteModule} className="w-7 h-7 rounded-md border border-border text-muted-foreground-2 hover:bg-danger/15 hover:text-danger hover:border-danger/30 transition-colors flex items-center justify-center" title="Delete module">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
      <div className="mx-[18px] my-3 h-1 bg-surface-3 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${p}%`, background: col }} />
      </div>
      <div className="px-[18px] pb-4">
        <div className="space-y-1">
          {m.tasks.map((t) => (
            <div key={t.id} className={`group flex items-center gap-2 px-2 py-1.5 rounded-md bg-surface-2 border border-transparent hover:border-border-strong transition-colors ${t.done ? "opacity-60" : ""}`}>
              <button
                disabled={!editable}
                onClick={() => toggleTask(m.id, t.id)}
                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${t.done ? "bg-success border-success text-white" : "border-border-strong hover:border-primary"} disabled:cursor-not-allowed`}
              >
                {t.done && <Check className="w-2.5 h-2.5" />}
              </button>
              <span className={`text-xs flex-1 ${t.done ? "line-through text-muted-foreground-2" : ""}`}>{t.text}</span>
              {t.done && <span className="text-[10px] text-success shrink-0">done</span>}
              {editable && (
                <button onClick={() => deleteTask(m.id, t.id)} className="w-5 h-5 rounded text-muted-foreground-2 opacity-0 group-hover:opacity-100 hover:text-danger transition-all flex items-center justify-center shrink-0" title="Delete task">
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
          {totalTasks === 0 && <div className="text-xs text-muted-foreground-2 px-2 py-1.5">No tasks yet.</div>}
        </div>
        {editable && (
          <div className="flex gap-1.5 mt-2">
            <input
              value={taskInput}
              onChange={(e) => setTaskInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleAddTask(); }}
              placeholder="Add a task… (press Enter)"
              className="flex-1 bg-surface-2 border border-border rounded-md text-xs px-2 py-1.5 outline-none focus:border-primary placeholder:text-muted-foreground-2"
            />
            <button onClick={handleAddTask} className="w-7 h-7 rounded-md border border-primary bg-primary/15 text-primary hover:bg-primary hover:text-primary-foreground transition-colors flex items-center justify-center shrink-0">
              <Plus className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}