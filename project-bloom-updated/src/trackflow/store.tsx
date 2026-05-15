import { createContext, useCallback, useContext, useEffect, useState, useMemo, type ReactNode } from "react";
import type { ActiveTimer, LogEntry, Module, Profile, Project, ProjectMember, RiskIssue, Status, Task, TimeEntry } from "./types";

export function todayLabel(d = new Date()) { return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }); }
export function todayISO(d = new Date()) { return d.toISOString().split("T")[0]; }
export function moduleProgress(m: Module): number {
  if (!m.tasks || m.tasks.length === 0) return m.manual_progress ?? 0;
  return Math.round((m.tasks.filter((t) => t.done).length / m.tasks.length) * 100);
}
export function statusLabel(s: Status) {
  return ({ "not-started": "Not started", "in-progress": "In progress", complete: "Complete", "at-risk": "At risk" } as const)[s];
}
export function avatarColor(name: string) {
  const palette = ["#4f7cff", "#22c984", "#f5a623", "#a78bfa", "#f5485e", "#2dd4bf", "#fb923c"];
  let h = 0; for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return palette[Math.abs(h) % palette.length];
}
export function moduleColor(i: number) {
  return ["#4f7cff","#22c984","#f5a623","#a78bfa","#2dd4bf","#f5485e","#fb923c","#e879f9"][i % 8];
}
export function initials(n: string) { return (n||"?").split(" ").map((w)=>w[0]||"").join("").toUpperCase().slice(0,2); }
export function progressColor(p: number) {
  if (p >= 80) return "hsl(var(--success))"; if (p >= 40) return "hsl(var(--primary))";
  if (p > 0) return "hsl(var(--warning))"; return "hsl(var(--muted-foreground-2))";
}
export function statusPillClass(s: Status) {
  switch (s) {
    case "complete": return "bg-success/15 text-success";
    case "in-progress": return "bg-primary/15 text-primary";
    case "at-risk": return "bg-warning/15 text-warning";
    default: return "bg-surface-3 text-muted-foreground";
  }
}
export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function uid() { return crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2)+Date.now().toString(36); }
function now() { return new Date().toISOString(); }

const LS_KEY = "trackflow_v3";
const OWNER: Profile = { id: "user-1", email: "owner@trackflow.app", display_name: "You (Owner)" };
const P1 = "proj-1", M1 = "mod-1", M2 = "mod-2";

interface AppData {
  currentUserId: string;
  projects: Project[];
  members: Record<string, ProjectMember[]>;
  modules: Record<string, Module[]>;
  log: Record<string, LogEntry[]>;
  risks: Record<string, RiskIssue[]>;
  profiles: Record<string, Profile>;
  timeEntries: Record<string, TimeEntry[]>; // keyed by project_id
  activeTimer: ActiveTimer | null;
}

function seed(): AppData {
  const alice: Profile = { id: "user-2", email: "alice@example.com", display_name: "Alice" };
  const bob: Profile = { id: "user-3", email: "bob@example.com", display_name: "Bob" };
  return {
    currentUserId: OWNER.id,
    profiles: { [OWNER.id]: OWNER, [alice.id]: alice, [bob.id]: bob },
    projects: [{ id: P1, name: "Demo Project", owner_id: OWNER.id, created_at: now() }],
    members: { [P1]: [
      { id: "m1", project_id: P1, user_id: OWNER.id, role: "owner", profile: OWNER },
      { id: "m2", project_id: P1, user_id: alice.id, role: "member", profile: alice },
      { id: "m3", project_id: P1, user_id: bob.id, role: "member", profile: bob },
    ]},
    modules: { [P1]: [
      { id: M1, project_id: P1, name: "Backend API", status: "in-progress", manual_progress: null, position: 0, created_at: now(), assignee_ids: [OWNER.id, "user-2"], due_date: new Date(Date.now() + 5*86400000).toISOString().split("T")[0],
        tasks: [
          { id: "t1", module_id: M1, text: "Set up REST endpoints", done: true, position: 0, created_at: now() },
          { id: "t2", module_id: M1, text: "Auth middleware", done: true, position: 1, created_at: now() },
          { id: "t3", module_id: M1, text: "Database schema", done: false, position: 2, created_at: now() },
          { id: "t4", module_id: M1, text: "Write API docs", done: false, position: 3, created_at: now() },
        ]},
      { id: M2, project_id: P1, name: "Frontend UI", status: "in-progress", manual_progress: null, position: 1, created_at: now(), assignee_ids: ["user-3"], due_date: new Date(Date.now() - 2*86400000).toISOString().split("T")[0],
        tasks: [
          { id: "t5", module_id: M2, text: "Component library", done: true, position: 0, created_at: now() },
          { id: "t6", module_id: M2, text: "Dashboard page", done: false, position: 1, created_at: now() },
          { id: "t7", module_id: M2, text: "Mobile responsive", done: false, position: 2, created_at: now() },
        ]},
    ]},
    log: { [P1]: [] },
    risks: { [P1]: [] },
    timeEntries: { [P1]: [] },
    activeTimer: null,
  };
}

function load(): AppData {
  try {
    const r = localStorage.getItem(LS_KEY);
    if (r) {
      const parsed = JSON.parse(r);
      // Migrate old data that doesn't have timeEntries
      if (!parsed.timeEntries) parsed.timeEntries = {};
      if (parsed.activeTimer === undefined) parsed.activeTimer = null;
      // Migrate: add due_date to any modules that don't have it
      if (parsed.modules) {
        Object.keys(parsed.modules).forEach(pid => {
          parsed.modules[pid] = (parsed.modules[pid] ?? []).map((m: any) => ({
            due_date: null,
            ...m,
          }));
        });
      }
      return parsed;
    }
  } catch {}
  return seed();
}
function save(d: AppData) { try { localStorage.setItem(LS_KEY, JSON.stringify(d)); } catch {} }

interface Ctx {
  loading: boolean; user: Profile; profile: Profile; isAdmin: boolean; signOut: () => void;
  projects: Project[]; currentProjectId: string | null; setCurrentProjectId: (id: string|null) => void;
  currentProject: Project | null; isProjectOwner: boolean; canManageProject: boolean;
  members: ProjectMember[]; modules: Module[]; log: LogEntry[]; allProfiles: Profile[]; risks: RiskIssue[];
  refresh: () => void;
  createProject: (name: string) => void; renameProject: (id: string, name: string) => void; deleteProject: (id: string) => void;
  addMemberByEmail: (email: string) => void; removeMember: (memberId: string) => void;
  addModule: (name: string, status: Status, assigneeIds: string[], dueDate?: string | null) => void;
  updateModule: (id: string, patch: { name?: string; status?: Status; manual_progress?: number|null; due_date?: string|null }) => void;
  setModuleAssignees: (id: string, userIds: string[]) => void;
  setModuleDueDate: (id: string, dueDate: string | null) => void;
  deleteModule: (id: string) => void; cycleStatus: (id: string) => void;
  addTask: (moduleId: string, text: string, done?: boolean) => void;
  toggleTask: (moduleId: string, taskId: string) => void; deleteTask: (moduleId: string, taskId: string) => void;
  addLog: (e: { module_id: string|null; type: string; progress: number|null; note: string }) => void;
  deleteLog: (id: string) => void;
  addRisk: (r: { kind: RiskIssue["kind"]; title: string; description: string; impact: RiskIssue["impact"]; likelihood: RiskIssue["likelihood"]; module_id: string|null; owner_id: string|null }) => void;
  updateRisk: (id: string, patch: Partial<Pick<RiskIssue,"kind"|"title"|"description"|"impact"|"likelihood"|"status"|"module_id"|"owner_id">>) => void;
  deleteRisk: (id: string) => void;
  canEditModule: (m: Module) => boolean;
  loginAs: (userId: string) => void; allUsers: Profile[];
  // Time Tracker
  timeEntries: TimeEntry[];
  activeTimer: ActiveTimer | null;
  startTimer: (moduleId: string, taskId: string | null, note?: string) => void;
  stopTimer: () => void;
  deleteTimeEntry: (id: string) => void;
  getTodayEntries: () => TimeEntry[];
  getTotalTimeForModule: (moduleId: string) => number;
  getTotalTimeForTask: (taskId: string) => number;
}

const TrackCtx = createContext<Ctx|null>(null);

export function TrackProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => load());
  const [currentProjectId, setCurrentProjectIdState] = useState<string|null>(() => load().projects[0]?.id ?? null);
  const [tick, setTick] = useState(0);

  // Tick every second to update running timer display
  useEffect(() => {
    const interval = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => { save(data); }, [data]);

  // Desktop notification reminder: every 5 minutes, if user has pending tasks and no active timer
  useEffect(() => {
    const checkReminder = () => {
      if (data.activeTimer) return; // Already tracking, no reminder needed
      const userId = data.currentUserId;
      const allModules = currentProjectId ? (data.modules[currentProjectId] ?? []) : [];
      const myModules = allModules.filter(m => m.assignee_ids.includes(userId));
      const pendingTasks = myModules.reduce((s, m) => s + m.tasks.filter(t => !t.done).length, 0);
      if (pendingTasks === 0) return;

      // Count overdue modules for current user
      const today = new Date(); today.setHours(0,0,0,0);
      const overdueModules = myModules.filter(m => {
        if (!m.due_date || m.status === "complete") return false;
        const due = new Date(m.due_date); due.setHours(0,0,0,0);
        return due < today;
      });

      if (Notification.permission === "granted") {
        const overdueText = overdueModules.length > 0
          ? ` ⚠️ ${overdueModules.length} module${overdueModules.length !== 1 ? "s are" : " is"} overdue!`
          : "";
        const n = new Notification("TrackFlow Reminder", {
          body: `You have ${pendingTasks} pending task${pendingTasks !== 1 ? "s" : ""}. Don't forget to start your time tracker!${overdueText}`,
          icon: "/favicon.ico",
          tag: "trackflow-reminder",
          requireInteraction: false,
        });
        setTimeout(() => n.close(), 8000);
      }
    };

    const interval = setInterval(checkReminder, 5 * 60 * 1000); // every 5 minutes
    return () => clearInterval(interval);
  }, [data.activeTimer, data.currentUserId, data.modules, currentProjectId]);

  const setData2 = (fn: (d: AppData) => AppData) => setData(prev => { const next = fn(prev); save(next); return next; });

  const user = data.profiles[data.currentUserId] ?? OWNER;
  const projects = data.projects;
  const currentProject = useMemo(() => projects.find(p => p.id === currentProjectId) ?? null, [projects, currentProjectId]);
  const isProjectOwner = !!(currentProject && currentProject.owner_id === user.id);
  const isAdmin = isProjectOwner;
  const canManageProject = isAdmin || isProjectOwner;
  const members = useMemo(() => currentProjectId ? (data.members[currentProjectId] ?? []) : [], [data, currentProjectId]);
  const modules = useMemo(() => currentProjectId ? (data.modules[currentProjectId] ?? []) : [], [data, currentProjectId]);
  const log = useMemo(() => currentProjectId ? (data.log[currentProjectId] ?? []) : [], [data, currentProjectId]);
  const risks = useMemo(() => currentProjectId ? (data.risks[currentProjectId] ?? []) : [], [data, currentProjectId]);
  const timeEntries = useMemo(() => currentProjectId ? (data.timeEntries[currentProjectId] ?? []) : [], [data, currentProjectId, tick]);
  const allUsers = useMemo(() => Object.values(data.profiles), [data.profiles]);
  const allProfiles = allUsers;

  const canEditModule = useCallback((m: Module) => {
    if (!user) return false;
    if (isAdmin || isProjectOwner) return true;
    return m.assignee_ids.includes(user.id);
  }, [user, isAdmin, isProjectOwner]);

  const setCurrentProjectId = (id: string|null) => setCurrentProjectIdState(id);
  const refresh = () => setData(load());
  const signOut = () => {};
  const loginAs = (userId: string) => setData2(d => ({ ...d, currentUserId: userId }));

  const createProject = (name: string) => {
    const id = uid();
    const proj: Project = { id, name, owner_id: user.id, created_at: now() };
    const mem: ProjectMember = { id: uid(), project_id: id, user_id: user.id, role: "owner", profile: user };
    setData2(d => ({ ...d, projects: [...d.projects, proj], members: { ...d.members, [id]: [mem] }, modules: { ...d.modules, [id]: [] }, log: { ...d.log, [id]: [] }, risks: { ...d.risks, [id]: [] }, timeEntries: { ...d.timeEntries, [id]: [] } }));
    setCurrentProjectIdState(id);
  };

  const renameProject = (id: string, name: string) => setData2(d => ({ ...d, projects: d.projects.map(p => p.id === id ? { ...p, name } : p) }));

  const deleteProject = (id: string) => {
    setData2(d => {
      const { [id]: _m, ...members } = d.members; const { [id]: _mo, ...modules } = d.modules;
      const { [id]: _l, ...log } = d.log; const { [id]: _r, ...risks } = d.risks;
      const { [id]: _t, ...timeEntries } = d.timeEntries;
      return { ...d, projects: d.projects.filter(p => p.id !== id), members, modules, log, risks, timeEntries };
    });
    setCurrentProjectIdState(prev => { const rem = data.projects.filter(p => p.id !== id); return rem[0]?.id ?? null; });
  };

  const addMemberByEmail = (email: string) => {
    if (!currentProjectId) throw new Error("No project selected");
    const trimmed = email.trim().toLowerCase();
    if (members.find(m => m.profile?.email?.toLowerCase() === trimmed)) throw new Error("Already a member");
    let profile = allUsers.find(u => u.email?.toLowerCase() === trimmed);
    if (!profile) profile = { id: uid(), email: trimmed, display_name: trimmed.split("@")[0] };
    const mem: ProjectMember = { id: uid(), project_id: currentProjectId, user_id: profile.id, role: "member", profile };
    setData2(d => ({ ...d, profiles: { ...d.profiles, [profile!.id]: profile! }, members: { ...d.members, [currentProjectId]: [...(d.members[currentProjectId] ?? []), mem] } }));
  };

  const removeMember = (memberId: string) => {
    if (!currentProjectId) return;
    setData2(d => ({ ...d, members: { ...d.members, [currentProjectId]: (d.members[currentProjectId] ?? []).filter(m => m.id !== memberId) } }));
  };

  const addModule = (name: string, status: Status, assigneeIds: string[], dueDate: string | null = null) => {
    if (!currentProjectId) return;
    const mod: Module = { id: uid(), project_id: currentProjectId, name, status, manual_progress: null, position: modules.length, created_at: now(), tasks: [], assignee_ids: assigneeIds, due_date: dueDate };
    setData2(d => ({ ...d, modules: { ...d.modules, [currentProjectId]: [...(d.modules[currentProjectId] ?? []), mod] } }));
  };

  const updateModule = (id: string, patch: { name?: string; status?: Status; manual_progress?: number|null }) => {
    if (!currentProjectId) return;
    setData2(d => ({ ...d, modules: { ...d.modules, [currentProjectId]: (d.modules[currentProjectId] ?? []).map(m => m.id === id ? { ...m, ...patch } : m) } }));
  };

  const setModuleAssignees = (id: string, userIds: string[]) => {
    if (!currentProjectId) return;
    setData2(d => ({ ...d, modules: { ...d.modules, [currentProjectId]: (d.modules[currentProjectId] ?? []).map(m => m.id === id ? { ...m, assignee_ids: userIds } : m) } }));
  };

  const setModuleDueDate = (id: string, dueDate: string | null) => {
    if (!currentProjectId) return;
    setData2(d => ({ ...d, modules: { ...d.modules, [currentProjectId]: (d.modules[currentProjectId] ?? []).map(m => m.id === id ? { ...m, due_date: dueDate } : m) } }));
  };

  const deleteModule = (id: string) => {
    if (!currentProjectId) return;
    setData2(d => ({ ...d, modules: { ...d.modules, [currentProjectId]: (d.modules[currentProjectId] ?? []).filter(m => m.id !== id) } }));
  };

  const cycleStatus = (id: string) => {
    const order: Status[] = ["not-started","in-progress","at-risk","complete"];
    const m = modules.find(x => x.id === id); if (!m) return;
    updateModule(id, { status: order[(order.indexOf(m.status)+1) % order.length] });
  };

  const addTask = (moduleId: string, text: string, done = false) => {
    if (!currentProjectId) return;
    const task: Task = { id: uid(), module_id: moduleId, text, done, position: 0, created_at: now() };
    setData2(d => ({ ...d, modules: { ...d.modules, [currentProjectId]: (d.modules[currentProjectId] ?? []).map(m => m.id === moduleId ? { ...m, tasks: [...m.tasks, task] } : m) } }));
  };

  const toggleTask = (moduleId: string, taskId: string) => {
    if (!currentProjectId) return;
    setData2(d => ({ ...d, modules: { ...d.modules, [currentProjectId]: (d.modules[currentProjectId] ?? []).map(m => m.id === moduleId ? { ...m, tasks: m.tasks.map(t => t.id === taskId ? { ...t, done: !t.done } : t) } : m) } }));
  };

  const deleteTask = (moduleId: string, taskId: string) => {
    if (!currentProjectId) return;
    setData2(d => ({ ...d, modules: { ...d.modules, [currentProjectId]: (d.modules[currentProjectId] ?? []).map(m => m.id === moduleId ? { ...m, tasks: m.tasks.filter(t => t.id !== taskId) } : m) } }));
  };

  const addLog = (e: { module_id: string|null; type: string; progress: number|null; note: string }) => {
    if (!currentProjectId) return;
    const mod = e.module_id ? modules.find(m => m.id === e.module_id) : null;
    const entry: LogEntry = { id: uid(), project_id: currentProjectId, user_id: user.id, module_id: e.module_id, type: e.type, progress: e.progress, note: e.note, created_at: now(), modName: mod?.name ?? "—", memberName: user.display_name ?? user.email ?? "—" };
    setData2(d => ({ ...d, log: { ...d.log, [currentProjectId]: [entry, ...(d.log[currentProjectId] ?? [])] } }));
  };

  const deleteLog = (id: string) => {
    if (!currentProjectId) return;
    setData2(d => ({ ...d, log: { ...d.log, [currentProjectId]: (d.log[currentProjectId] ?? []).filter(e => e.id !== id) } }));
  };

  const addRisk = (r: { kind: RiskIssue["kind"]; title: string; description: string; impact: RiskIssue["impact"]; likelihood: RiskIssue["likelihood"]; module_id: string|null; owner_id: string|null }) => {
    if (!currentProjectId) return;
    const mod = r.module_id ? modules.find(m => m.id === r.module_id) : null;
    const owner = r.owner_id ? members.find(m => m.user_id === r.owner_id) : null;
    const risk: RiskIssue = { id: uid(), project_id: currentProjectId, created_by: user.id, status: "open", updated_at: now(), created_at: now(), ...r, modName: mod?.name ?? "—", ownerName: owner?.profile?.display_name ?? "—", creatorName: user.display_name ?? user.email ?? "—" };
    setData2(d => ({ ...d, risks: { ...d.risks, [currentProjectId]: [risk, ...(d.risks[currentProjectId] ?? [])] } }));
  };

  const updateRisk = (id: string, patch: Partial<Pick<RiskIssue,"kind"|"title"|"description"|"impact"|"likelihood"|"status"|"module_id"|"owner_id">>) => {
    if (!currentProjectId) return;
    setData2(d => ({ ...d, risks: { ...d.risks, [currentProjectId]: (d.risks[currentProjectId] ?? []).map(r => r.id === id ? { ...r, ...patch, updated_at: now() } : r) } }));
  };

  const deleteRisk = (id: string) => {
    if (!currentProjectId) return;
    setData2(d => ({ ...d, risks: { ...d.risks, [currentProjectId]: (d.risks[currentProjectId] ?? []).filter(r => r.id !== id) } }));
  };

  // ─── Time Tracker ────────────────────────────────────────────────────────────
  const startTimer = (moduleId: string, taskId: string | null, note = "") => {
    if (!currentProjectId) return;
    // Stop existing timer first if running
    let updatedData = data;
    if (data.activeTimer) {
      const entryId = data.activeTimer.entry_id;
      const startMs = new Date(data.activeTimer.start_time).getTime();
      const duration = Math.floor((Date.now() - startMs) / 1000);
      updatedData = {
        ...updatedData,
        timeEntries: {
          ...updatedData.timeEntries,
          [currentProjectId]: (updatedData.timeEntries[currentProjectId] ?? []).map(e =>
            e.id === entryId ? { ...e, end_time: now(), duration_seconds: duration } : e
          ),
        },
        activeTimer: null,
      };
    }

    const mod = modules.find(m => m.id === moduleId);
    const task = mod?.tasks.find(t => t.id === taskId);
    const entryId = uid();
    const entry: TimeEntry = {
      id: entryId,
      project_id: currentProjectId,
      module_id: moduleId,
      task_id: taskId,
      user_id: user.id,
      start_time: now(),
      end_time: null,
      duration_seconds: 0,
      note,
      date: todayISO(),
      modName: mod?.name ?? "—",
      taskText: task?.text ?? undefined,
    };
    const newActive: ActiveTimer = { entry_id: entryId, module_id: moduleId, task_id: taskId, start_time: entry.start_time };

    setData2(() => ({
      ...updatedData,
      timeEntries: { ...updatedData.timeEntries, [currentProjectId]: [entry, ...(updatedData.timeEntries[currentProjectId] ?? [])] },
      activeTimer: newActive,
    }));
  };

  const stopTimer = () => {
    if (!data.activeTimer || !currentProjectId) return;
    const entryId = data.activeTimer.entry_id;
    const startMs = new Date(data.activeTimer.start_time).getTime();
    const duration = Math.floor((Date.now() - startMs) / 1000);
    setData2(d => ({
      ...d,
      timeEntries: {
        ...d.timeEntries,
        [currentProjectId]: (d.timeEntries[currentProjectId] ?? []).map(e =>
          e.id === entryId ? { ...e, end_time: now(), duration_seconds: duration } : e
        ),
      },
      activeTimer: null,
    }));
  };

  const deleteTimeEntry = (id: string) => {
    if (!currentProjectId) return;
    const isActive = data.activeTimer?.entry_id === id;
    setData2(d => ({
      ...d,
      timeEntries: { ...d.timeEntries, [currentProjectId]: (d.timeEntries[currentProjectId] ?? []).filter(e => e.id !== id) },
      activeTimer: isActive ? null : d.activeTimer,
    }));
  };

  const getTodayEntries = (): TimeEntry[] => {
    const today = todayISO();
    return timeEntries.filter(e => e.date === today && e.user_id === user.id);
  };

  const getTotalTimeForModule = (moduleId: string): number => {
    return timeEntries
      .filter(e => e.module_id === moduleId && e.user_id === user.id)
      .reduce((s, e) => {
        if (e.end_time) return s + e.duration_seconds;
        if (data.activeTimer?.entry_id === e.id) {
          return s + Math.floor((Date.now() - new Date(e.start_time).getTime()) / 1000);
        }
        return s;
      }, 0);
  };

  const getTotalTimeForTask = (taskId: string): number => {
    return timeEntries
      .filter(e => e.task_id === taskId && e.user_id === user.id)
      .reduce((s, e) => {
        if (e.end_time) return s + e.duration_seconds;
        if (data.activeTimer?.entry_id === e.id) {
          return s + Math.floor((Date.now() - new Date(e.start_time).getTime()) / 1000);
        }
        return s;
      }, 0);
  };

  const value: Ctx = {
    loading: false, user, profile: user, isAdmin, signOut,
    projects, currentProjectId, setCurrentProjectId, currentProject, isProjectOwner, canManageProject,
    members, modules, log, allProfiles, risks, refresh,
    createProject, renameProject, deleteProject,
    addMemberByEmail, removeMember,
    addModule, updateModule, setModuleAssignees, setModuleDueDate, deleteModule, cycleStatus,
    addTask, toggleTask, deleteTask,
    addLog, deleteLog, addRisk, updateRisk, deleteRisk,
    canEditModule, loginAs, allUsers,
    timeEntries, activeTimer: data.activeTimer,
    startTimer, stopTimer, deleteTimeEntry,
    getTodayEntries, getTotalTimeForModule, getTotalTimeForTask,
  };

  return <TrackCtx.Provider value={value}>{children}</TrackCtx.Provider>;
}

export function useTrack() {
  const ctx = useContext(TrackCtx);
  if (!ctx) throw new Error("useTrack must be inside TrackProvider");
  return ctx;
}
