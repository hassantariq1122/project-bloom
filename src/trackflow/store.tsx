import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { LogEntry, Member, Module, State, Status, Task, UpdateType } from "./types";

const STORAGE_KEY = "trackflow_v3";

const INITIAL: State = {
  projectName: "My Project",
  members: [
    { id: 1, name: "Alice", role: "Frontend Dev" },
    { id: 2, name: "Bob", role: "Backend Dev" },
    { id: 3, name: "Carol", role: "UI/UX Designer" },
    { id: 4, name: "David", role: "QA Engineer" },
  ],
  modules: [
    { id: 1, name: "Frontend UI", assignee: "Alice", status: "in-progress", tasks: [
      { id: 101, text: "Setup React project", done: true },
      { id: 102, text: "Design component library", done: true },
      { id: 103, text: "Build login screen", done: false },
      { id: 104, text: "Build dashboard page", done: false },
      { id: 105, text: "Responsive testing", done: false },
    ]},
    { id: 2, name: "Backend API", assignee: "Bob", status: "in-progress", tasks: [
      { id: 201, text: "Setup Node.js + Express", done: true },
      { id: 202, text: "Auth endpoints", done: true },
      { id: 203, text: "User CRUD APIs", done: true },
      { id: 204, text: "Payment gateway integration", done: false },
      { id: 205, text: "API documentation", done: false },
    ]},
    { id: 3, name: "Database Setup", assignee: "Bob", status: "in-progress", tasks: [
      { id: 301, text: "Schema design", done: true },
      { id: 302, text: "MongoDB setup", done: true },
      { id: 303, text: "Seed data", done: false },
      { id: 304, text: "Indexing & optimization", done: false },
    ]},
    { id: 4, name: "UI/UX Design", assignee: "Carol", status: "complete", tasks: [
      { id: 401, text: "Wireframes", done: true },
      { id: 402, text: "High-fidelity mockups", done: true },
      { id: 403, text: "Design system", done: true },
      { id: 404, text: "Prototype & handoff", done: true },
    ]},
    { id: 5, name: "Testing & QA", assignee: "David", status: "not-started", tasks: [
      { id: 501, text: "Test plan", done: false },
      { id: 502, text: "Unit tests", done: false },
      { id: 503, text: "Integration tests", done: false },
      { id: 504, text: "UAT sign-off", done: false },
    ]},
    { id: 6, name: "Deployment", assignee: "Unassigned", status: "not-started", tasks: [
      { id: 601, text: "CI/CD pipeline", done: false },
      { id: 602, text: "Staging environment", done: false },
      { id: 603, text: "Production deployment", done: false },
    ]},
  ],
  log: [],
  nextModId: 7,
  nextMemId: 5,
  nextTaskId: 700,
  nextLogId: 1,
};

function load(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL;
    const parsed = JSON.parse(raw) as Partial<State>;
    return { ...INITIAL, ...parsed, nextLogId: parsed.nextLogId ?? (parsed.log?.length ? parsed.log.length + 1 : 1) };
  } catch {
    return INITIAL;
  }
}

export function todayLabel(d = new Date()) {
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}
export function todayISO(d = new Date()) {
  return d.toISOString().split("T")[0];
}

export function moduleProgress(m: Module): number {
  if (!m.tasks || m.tasks.length === 0) return m._manualProgress ?? 0;
  return Math.round((m.tasks.filter((t) => t.done).length / m.tasks.length) * 100);
}

export function statusLabel(s: Status) {
  return ({ "not-started": "Not started", "in-progress": "In progress", complete: "Complete", "at-risk": "At risk" } as const)[s];
}

interface Ctx {
  state: State;
  setProjectName: (name: string) => void;
  // modules
  addModule: (m: Omit<Module, "id" | "tasks">) => void;
  updateModule: (id: number, patch: Partial<Module>) => void;
  deleteModule: (id: number) => void;
  cycleStatus: (id: number) => void;
  // tasks
  addTask: (modId: number, text: string, done?: boolean) => Task | undefined;
  toggleTask: (modId: number, taskId: number) => void;
  updateTask: (modId: number, taskId: number, patch: Partial<Task>) => void;
  deleteTask: (modId: number, taskId: number) => void;
  // members
  addMember: (m: Omit<Member, "id">) => void;
  updateMember: (id: number, patch: Partial<Member>) => void;
  deleteMember: (id: number) => void;
  // log
  addLog: (e: Omit<LogEntry, "id">) => void;
  deleteLog: (id: number) => void;
  clearLog: () => void;
  // utility
  resetAll: () => void;
}

const TrackCtx = createContext<Ctx | null>(null);

export function TrackProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => load());

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
  }, [state]);

  const setProjectName = useCallback((name: string) => setState((s) => ({ ...s, projectName: name })), []);

  const addModule: Ctx["addModule"] = useCallback((m) => setState((s) => ({
    ...s, modules: [...s.modules, { ...m, id: s.nextModId, tasks: [] }], nextModId: s.nextModId + 1,
  })), []);

  const updateModule: Ctx["updateModule"] = useCallback((id, patch) => setState((s) => ({
    ...s, modules: s.modules.map((m) => (m.id === id ? { ...m, ...patch } : m)),
  })), []);

  const deleteModule: Ctx["deleteModule"] = useCallback((id) => setState((s) => ({
    ...s, modules: s.modules.filter((m) => m.id !== id),
  })), []);

  const cycleStatus: Ctx["cycleStatus"] = useCallback((id) => {
    const order: Status[] = ["not-started", "in-progress", "at-risk", "complete"];
    setState((s) => ({
      ...s,
      modules: s.modules.map((m) => m.id === id ? { ...m, status: order[(order.indexOf(m.status) + 1) % order.length] } : m),
    }));
  }, []);

  const addTask: Ctx["addTask"] = useCallback((modId, text, done = false) => {
    let created: Task | undefined;
    setState((s) => {
      const id = s.nextTaskId;
      created = { id, text, done };
      return {
        ...s,
        nextTaskId: s.nextTaskId + 1,
        modules: s.modules.map((m) => m.id === modId ? { ...m, tasks: [...m.tasks, created!] } : m),
      };
    });
    return created;
  }, []);

  const toggleTask: Ctx["toggleTask"] = useCallback((modId, taskId) => setState((s) => ({
    ...s,
    modules: s.modules.map((m) => m.id === modId ? { ...m, tasks: m.tasks.map((t) => t.id === taskId ? { ...t, done: !t.done } : t) } : m),
  })), []);

  const updateTask: Ctx["updateTask"] = useCallback((modId, taskId, patch) => setState((s) => ({
    ...s,
    modules: s.modules.map((m) => m.id === modId ? { ...m, tasks: m.tasks.map((t) => t.id === taskId ? { ...t, ...patch } : t) } : m),
  })), []);

  const deleteTask: Ctx["deleteTask"] = useCallback((modId, taskId) => setState((s) => ({
    ...s,
    modules: s.modules.map((m) => m.id === modId ? { ...m, tasks: m.tasks.filter((t) => t.id !== taskId) } : m),
  })), []);

  const addMember: Ctx["addMember"] = useCallback((m) => setState((s) => ({
    ...s, members: [...s.members, { ...m, id: s.nextMemId }], nextMemId: s.nextMemId + 1,
  })), []);

  const updateMember: Ctx["updateMember"] = useCallback((id, patch) => setState((s) => {
    const prev = s.members.find((x) => x.id === id);
    const newMembers = s.members.map((m) => m.id === id ? { ...m, ...patch } : m);
    let modules = s.modules;
    if (patch.name && prev && prev.name !== patch.name) {
      modules = s.modules.map((m) => m.assignee === prev.name ? { ...m, assignee: patch.name! } : m);
    }
    return { ...s, members: newMembers, modules };
  }), []);

  const deleteMember: Ctx["deleteMember"] = useCallback((id) => setState((s) => {
    const target = s.members.find((m) => m.id === id);
    if (!target) return s;
    return {
      ...s,
      members: s.members.filter((m) => m.id !== id),
      modules: s.modules.map((m) => m.assignee === target.name ? { ...m, assignee: "Unassigned" } : m),
    };
  }), []);

  const addLog: Ctx["addLog"] = useCallback((e) => setState((s) => ({
    ...s, log: [{ ...e, id: s.nextLogId }, ...s.log], nextLogId: s.nextLogId + 1,
  })), []);

  const deleteLog: Ctx["deleteLog"] = useCallback((id) => setState((s) => ({
    ...s, log: s.log.filter((e) => e.id !== id),
  })), []);

  const clearLog = useCallback(() => setState((s) => ({ ...s, log: [] })), []);

  const resetAll = useCallback(() => setState(INITIAL), []);

  const value = useMemo<Ctx>(() => ({
    state, setProjectName,
    addModule, updateModule, deleteModule, cycleStatus,
    addTask, toggleTask, updateTask, deleteTask,
    addMember, updateMember, deleteMember,
    addLog, deleteLog, clearLog, resetAll,
  }), [state, setProjectName, addModule, updateModule, deleteModule, cycleStatus, addTask, toggleTask, updateTask, deleteTask, addMember, updateMember, deleteMember, addLog, deleteLog, clearLog, resetAll]);

  return <TrackCtx.Provider value={value}>{children}</TrackCtx.Provider>;
}

export function useTrack() {
  const ctx = useContext(TrackCtx);
  if (!ctx) throw new Error("useTrack must be used inside TrackProvider");
  return ctx;
}

// Helpers
export function avatarColor(name: string) {
  const palette = ["#4f7cff", "#22c984", "#f5a623", "#a78bfa", "#f5485e", "#2dd4bf", "#fb923c"];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return palette[Math.abs(h) % palette.length];
}
export function moduleColor(i: number) {
  const palette = ["#4f7cff", "#22c984", "#f5a623", "#a78bfa", "#2dd4bf", "#f5485e", "#fb923c", "#e879f9"];
  return palette[i % palette.length];
}
export function initials(n: string) {
  return n.split(" ").map((w) => w[0] || "").join("").toUpperCase().slice(0, 2);
}
export function progressColor(p: number) {
  if (p >= 80) return "hsl(var(--success))";
  if (p >= 40) return "hsl(var(--primary))";
  if (p > 0) return "hsl(var(--warning))";
  return "hsl(var(--muted-foreground-2))";
}
export function statusPillClass(s: Status) {
  switch (s) {
    case "complete": return "bg-success/15 text-success";
    case "in-progress": return "bg-primary/15 text-primary";
    case "at-risk": return "bg-warning/15 text-warning";
    default: return "bg-surface-3 text-muted-foreground";
  }
}

export type { UpdateType };
