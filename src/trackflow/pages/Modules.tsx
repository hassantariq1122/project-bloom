import { useState } from "react";
import { Check, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "../components/Avatar";
import { StatusPill } from "../components/StatusPill";
import { moduleColor, moduleProgress, progressColor, useTrack } from "../store";
import type { Module } from "../types";

interface Props { onAddModule: () => void }

export function ModulesPage({ onAddModule }: Props) {
  const { state } = useTrack();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold flex items-center gap-2">
          All Modules <span className="text-[11px] px-2 py-0.5 rounded-full bg-surface-3 text-muted-foreground font-mono-tabular">{state.modules.length}</span>
        </div>
        <button onClick={onAddModule} className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary-2 transition-colors">
          <Plus className="w-3.5 h-3.5" /> Add Module
        </button>
      </div>
      <div className="space-y-3.5">
        {state.modules.map((m, i) => <ModuleCard key={m.id} module={m} index={i} />)}
        {state.modules.length === 0 && (
          <div className="bg-surface border border-dashed border-border rounded-xl p-10 text-center text-muted-foreground text-sm">
            No modules yet. Click “Add Module” to start.
          </div>
        )}
      </div>
      <button onClick={onAddModule} className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary-2 transition-colors">
        <Plus className="w-3.5 h-3.5" /> Add Module
      </button>
    </div>
  );
}

function ModuleCard({ module: m, index }: { module: Module; index: number }) {
  const { state, toggleTask, deleteTask, addTask, deleteModule, cycleStatus, updateModule } = useTrack();
  const [taskInput, setTaskInput] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(m.name);

  const p = moduleProgress(m);
  const col = moduleColor(index);
  const done = m.tasks.filter((t) => t.done).length;
  const totalTasks = m.tasks.length;

  const submitName = () => {
    const v = nameDraft.trim();
    if (v && v !== m.name) updateModule(m.id, { name: v });
    setEditingName(false);
    setNameDraft(v || m.name);
  };
  const handleAddTask = () => {
    const v = taskInput.trim();
    if (!v) return;
    addTask(m.id, v);
    setTaskInput("");
    toast.success("Task added");
  };
  const handleDeleteModule = () => {
    if (!confirm(`Delete module "${m.name}" and all its tasks?`)) return;
    deleteModule(m.id);
    toast.success("Module deleted");
  };
  const handleDeleteTask = (id: number) => {
    deleteTask(m.id, id);
    toast.success("Task removed");
  };

  return (
    <div className="bg-surface border border-border rounded-xl overflow-hidden">
      <div className="px-[18px] pt-4 pb-3 border-b border-border flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: col }} />
            {editingName ? (
              <input
                autoFocus
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onBlur={submitName}
                onKeyDown={(e) => { if (e.key === "Enter") submitName(); if (e.key === "Escape") { setNameDraft(m.name); setEditingName(false); } }}
                className="bg-surface-3 border border-primary rounded px-2 py-0.5 text-[13px] font-semibold outline-none"
              />
            ) : (
              <button
                className="font-semibold text-[13px] hover:text-primary transition-colors text-left"
                onDoubleClick={() => setEditingName(true)}
                onClick={() => setEditingName(true)}
                title="Click to rename"
              >
                {m.name}
              </button>
            )}
            <StatusPill status={m.status} size="sm" onClick={() => cycleStatus(m.id)} />
          </div>
          <div className="text-[11px] text-muted-foreground-2 flex items-center gap-1.5 flex-wrap">
            <Avatar name={m.assignee} size={16} />
            <select
              value={m.assignee}
              onChange={(e) => updateModule(m.id, { assignee: e.target.value })}
              className="bg-transparent border-none text-muted-foreground text-[11px] outline-none cursor-pointer"
            >
              <option value="Unassigned">Unassigned</option>
              {state.members.map((mem) => (
                <option key={mem.id} value={mem.name}>{mem.name}</option>
              ))}
            </select>
            <span>·</span>
            <span className="font-mono-tabular text-[10px]">{done}/{totalTasks} tasks done</span>
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="text-2xl font-semibold tracking-tight font-mono-tabular" style={{ color: progressColor(p) }}>{p}%</div>
          <button
            onClick={handleDeleteModule}
            className="w-7 h-7 rounded-md border border-border text-muted-foreground-2 hover:bg-danger/15 hover:text-danger hover:border-danger/30 transition-colors flex items-center justify-center"
            title="Delete module"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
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
                onClick={() => toggleTask(m.id, t.id)}
                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${t.done ? "bg-success border-success text-white" : "border-border-strong hover:border-primary"}`}
              >
                {t.done && <Check className="w-2.5 h-2.5" />}
              </button>
              <span className={`text-xs flex-1 ${t.done ? "line-through text-muted-foreground-2" : ""}`}>{t.text}</span>
              {t.done && <span className="text-[10px] text-success shrink-0">done</span>}
              <button
                onClick={() => handleDeleteTask(t.id)}
                className="w-5 h-5 rounded text-muted-foreground-2 opacity-0 group-hover:opacity-100 hover:text-danger transition-all flex items-center justify-center shrink-0"
                title="Delete task"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
          {totalTasks === 0 && <div className="text-xs text-muted-foreground-2 px-2 py-1.5">No tasks yet. Add one below.</div>}
        </div>
        <div className="flex gap-1.5 mt-2">
          <input
            value={taskInput}
            onChange={(e) => setTaskInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleAddTask(); }}
            placeholder="Add a task… (press Enter)"
            className="flex-1 bg-surface-2 border border-border rounded-md text-xs px-2 py-1.5 outline-none focus:border-primary placeholder:text-muted-foreground-2"
          />
          <button
            onClick={handleAddTask}
            className="w-7 h-7 rounded-md border border-primary bg-primary/15 text-primary hover:bg-primary hover:text-primary-foreground transition-colors flex items-center justify-center shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
