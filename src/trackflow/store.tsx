import { createContext, useCallback, useContext, useEffect, useState, useMemo, type ReactNode } from "react";
import type { LogEntry, Module, Profile, Project, ProjectMember, RiskIssue, Status, Task } from "./types";

// ---------- helpers ----------
export function todayLabel(d = new Date()) {
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}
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
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return palette[Math.abs(h) % palette.length];
}
export function moduleColor(i: number) {
  const palette = ["#4f7cff", "#22c984", "#f5a623", "#a78bfa", "#2dd4bf", "#f5485e", "#fb923c", "#e879f9"];
  return palette[i % palette.length];
}
export function initials(n: string) {
  return (n || "?").split(" ").map((w) => w[0] || "").join("").toUpperCase().slice(0, 2);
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

// ---------- UUID helper ----------
function uuid() { return crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36); }
function now() { return new Date().toISOString(); }

// ---------- localStorage helpers ----------
const LS_KEY = "trackflow_data";
interface AppData {
  currentUser: Profile;
  projects: Project[];
  members: Record<string, ProjectMember[]>;   // project_id -> members
  modules: Record<string, Module[]>;          // project_id -> modules
  log: Record<string, LogEntry[]>;            // project_id -> log
  risks: Record<string, RiskIssue[]>;         // project_id -> risks
}

const DEMO_USER: Profile = { id: "user-1", email: "you@trackflow.app", display_name: "You (Owner)" };
const DEMO_PROJECT_ID = "proj-demo";
const DEMO_MOD1 = "mod-1";
const DEMO_MOD2 = "mod-2";

function defaultData(): AppData {
  return {
    currentUser: DEMO_USER,
    projects: [{ id: DEMO_PROJECT_ID, name: "Demo Project", owner_id: DEMO_USER.id, created_at: now() }],
    members: {
      [DEMO_PROJECT_ID]: [
        { id: "mem-1", project_id: DEMO_PROJECT_ID, user_id: DEMO_USER.id, role: "owner", profile: DEMO_USER },
        { id: "mem-2", project_id: DEMO_PROJECT_ID, user_id: "user-2", role: "member", profile: { id: "user-2", email: "alice@example.com", display_name: "Alice" } },
        { id: "mem-3", project_id: DEMO_PROJECT_ID, user_id: "user-3", role: "member", profile: { id: "user-3", email: "bob@example.com", display_name: "Bob" } },
      ],
    },
    modules: {
      [DEMO_PROJECT_ID]: [
        {
          id: DEMO_MOD1, project_id: DEMO_PROJECT_ID, name: "Backend API", status: "in-progress",
          manual_progress: null, position: 0, created_at: now(),
          assignee_ids: [DEMO_USER.id, "user-2"],
          tasks: [
            { id: "t1", module_id: DEMO_MOD1, text: "Set up REST endpoints", done: true, position: 0, created_at: now() },
            { id: "t2", module_id: DEMO_MOD1, text: "Auth middleware", done: true, position: 1, created_at: now() },
            { id: "t3", module_id: DEMO_MOD1, text: "Database schema", done: false, position: 2, created_at: now() },
            { id: "t4", module_id: DEMO_MOD1, text: "Write API docs", done: false, position: 3, created_at: now() },
          ],
        },
        {
          id: DEMO_MOD2, project_id: DEMO_PROJECT_ID, name: "Frontend UI", status: "in-progress",
          manual_progress: null, position: 1, created_at: now(),
          assignee_ids: ["user-3"],
          tasks: [
            { id: "t5", module_id: DEMO_MOD2, text: "Component library setup", done: true, position: 0, created_at: now() },
            { id: "t6", module_id: DEMO_MOD2, text: "Dashboard page", done: false, position: 1, created_at: now() },
            { id: "t7", module_id: DEMO_MOD2, text: "Mobile responsive pass", done: false, position: 2, created_at: now() },
          ],
        },
      ],
    },
    log: { [DEMO_PROJECT_ID]: [] },
    risks: { [DEMO_PROJECT_ID]: [] },
  };
}

function loadData(): AppData {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw) as AppData;
  } catch {}
  return defaultData();
}

function saveData(d: AppData) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(d)); } catch {}
}

// ---------- context ----------
interface Ctx {
  loading: boolean;
  user: Profile | null;
  profile: Profile | null;
  isAdmin: boolean;
  signOut: () => void;

  projects: Project[];
  currentProjectId: string | null;
  setCurrentProjectId: (id: string | null) => void;
  currentProject: Project | null;
  isProjectOwner: boolean;
  canManageProject: boolean;

  members: ProjectMember[];
  modules: Module[];
  log: LogEntry[];
  allProfiles: Profile[];
  risks: RiskIssue[];

  refresh: () => void;

  createProject: (name: string) => void;
  renameProject: (id: string, name: string) => void;
  deleteProject: (id: string) => void;

  addMemberByEmail: (email: string) => void;
  removeMember: (memberId: string) => void;

  addModule: (name: string, status: Status, assigneeIds: string[]) => void;
  updateModule: (id: string, patch: { name?: string; status?: Status; manual_progress?: number | null }) => void;
  setModuleAssignees: (id: string, userIds: string[]) => void;
  deleteModule: (id: string) => void;
  cycleStatus: (id: string) => void;

  addTask: (moduleId: string, text: string, done?: boolean) => void;
  toggleTask: (moduleId: string, taskId: string) => void;
  deleteTask: (moduleId: string, taskId: string) => void;

  addLog: (e: { module_id: string | null; type: string; progress: number | null; note: string }) => void;
  deleteLog: (id: string) => void;

  addRisk: (r: { kind: RiskIssue["kind"]; title: string; description: string; impact: RiskIssue["impact"]; likelihood: RiskIssue["likelihood"]; module_id: string | null; owner_id: string | null }) => void;
  updateRisk: (id: string, patch: Partial<Pick<RiskIssue, "kind" | "title" | "description" | "impact" | "likelihood" | "status" | "module_id" | "owner_id">>) => void;
  deleteRisk: (id: string) => void;

  canEditModule: (m: Module) => boolean;

  // login simulation
  loginAs: (userId: string) => void;
  allUsers: Profile[];
}

const TrackCtx = createContext<Ctx | null>(null);

export function TrackProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => loadData());
  const [currentProjectId, setCurrentProjectIdState] = useState<string | null>(
    () => data.projects[0]?.id ?? null
  );

  // Persist on every change
  useEffect(() => { saveData(data); }, [data]);

  const user = data.currentUser;
  const profile = data.currentUser;
  const projects = data.projects;

  const setCurrentProjectId = (id: string | null) => setCurrentProjectIdState(id);

  const currentProject = useMemo(() => projects.find((p) => p.id === currentProjectId) ?? null, [projects, currentProjectId]);
  const isProjectOwner = !!(currentProject && currentProject.owner_id === user.id);
  const isAdmin = isProjectOwner;
  const canManageProject = isAdmin || isProjectOwner;

  const members = useMemo(() => (currentProjectId ? data.members[currentProjectId] ?? [] : []), [data, currentProjectId]);
  const modules = useMemo(() => (currentProjectId ? data.modules[currentProjectId] ?? [] : []), [data, currentProjectId]);
  const log = useMemo(() => (currentProjectId ? data.log[currentProjectId] ?? [] : []), [data, currentProjectId]);
  const risks = useMemo(() => (currentProjectId ? data.risks[currentProjectId] ?? [] : []), [data, currentProjectId]);

  // Collect all known profiles
  const allUsers = useMemo(() => {
    const map = new Map<string, Profile>();
    Object.values(data.members).flat().forEach((m) => { if (m.profile) map.set(m.user_id, m.profile); });
    return Array.from(map.values());
  }, [data]);
  const allProfiles = allUsers;

  const canEditModule = useCallback((m: Module) => {
    if (!user) return false;
    if (isAdmin || isProjectOwner) return true;
    return m.assignee_ids.includes(user.id);
  }, [user, isAdmin, isProjectOwner]);

  const refresh = () => setData(loadData());

  const signOut = () => {
    setData((d) => ({ ...d, currentUser: DEMO_USER }));
  };

  const loginAs = (userId: string) => {
    const profile = allUsers.find((u) => u.id === userId);
    if (profile) setData((d) => ({ ...d, currentUser: profile }));
  };

  // ---- Project ops ----
  const createProject = (name: string) => {
    const id = uuid();
    const proj: Project = { id, name, owner_id: user.id, created_at: now() };
    const ownerMember: ProjectMember = { id: uuid(), project_id: id, user_id: user.id, role: "owner", profile: user };
    setData((d) => ({
      ...d,
      projects: [...d.projects, proj],
      members: { ...d.members, [id]: [ownerMember] },
      modules: { ...d.modules, [id]: [] },
      log: { ...d.log, [id]: [] },
      risks: { ...d.risks, [id]: [] },
    }));
    setCurrentProjectIdState(id);
  };

  const renameProject = (id: string, name: string) => {
    setData((d) => ({ ...d, projects: d.projects.map((p) => p.id === id ? { ...p, name } : p) }));
  };

  const deleteProject = (id: string) => {
    setData((d) => {
      const { [id]: _m, ...members } = d.members;
      const { [id]: _mo, ...modules } = d.modules;
      const { [id]: _l, ...log } = d.log;
      const { [id]: _r, ...risks } = d.risks;
      return { ...d, projects: d.projects.filter((p) => p.id !== id), members, modules, log, risks };
    });
    if (currentProjectId === id) {
      setCurrentProjectIdState((prev) => {
        const remaining = data.projects.filter((p) => p.id !== id);
        return remaining[0]?.id ?? null;
      });
    }
  };

  // ---- Member ops ----
  const addMemberByEmail = (email: string) => {
    if (!currentProjectId) throw new Error("No project selected");
    const trimmed = email.trim().toLowerCase();
    // Check if already a member
    const existing = members.find((m) => m.profile?.email?.toLowerCase() === trimmed);
    if (existing) throw new Error("This person is already a member of this project.");
    // Create or find profile
    let profile = allUsers.find((u) => u.email?.toLowerCase() === trimmed);
    if (!profile) {
      profile = { id: uuid(), email: trimmed, display_name: trimmed.split("@")[0] };
    }
    const member: ProjectMember = { id: uuid(), project_id: currentProjectId, user_id: profile.id, role: "member", profile };
    setData((d) => ({
      ...d,
      members: { ...d.members, [currentProjectId]: [...(d.members[currentProjectId] ?? []), member] },
    }));
  };

  const removeMember = (memberId: string) => {
    if (!currentProjectId) return;
    setData((d) => ({
      ...d,
      members: { ...d.members, [currentProjectId]: (d.members[currentProjectId] ?? []).filter((m) => m.id !== memberId) },
    }));
  };

  // ---- Module ops ----
  const addModule = (name: string, status: Status, assigneeIds: string[]) => {
    if (!currentProjectId) return;
    const mod: Module = {
      id: uuid(), project_id: currentProjectId, name, status,
      manual_progress: null, position: modules.length, created_at: now(),
      tasks: [], assignee_ids: assigneeIds,
    };
    setData((d) => ({
      ...d,
      modules: { ...d.modules, [currentProjectId]: [...(d.modules[currentProjectId] ?? []), mod] },
    }));
  };

  const updateModule = (id: string, patch: { name?: string; status?: Status; manual_progress?: number | null }) => {
    if (!currentProjectId) return;
    setData((d) => ({
      ...d,
      modules: {
        ...d.modules,
        [currentProjectId]: (d.modules[currentProjectId] ?? []).map((m) => m.id === id ? { ...m, ...patch } : m),
      },
    }));
  };

  const setModuleAssignees = (id: string, userIds: string[]) => {
    if (!currentProjectId) return;
    setData((d) => ({
      ...d,
      modules: {
        ...d.modules,
        [currentProjectId]: (d.modules[currentProjectId] ?? []).map((m) => m.id === id ? { ...m, assignee_ids: userIds } : m),
      },
    }));
  };

  const deleteModule = (id: string) => {
    if (!currentProjectId) return;
    setData((d) => ({
      ...d,
      modules: { ...d.modules, [currentProjectId]: (d.modules[currentProjectId] ?? []).filter((m) => m.id !== id) },
    }));
  };

  const cycleStatus = (id: string) => {
    const order: Status[] = ["not-started", "in-progress", "at-risk", "complete"];
    const m = modules.find((x) => x.id === id);
    if (!m) return;
    const next = order[(order.indexOf(m.status) + 1) % order.length];
    updateModule(id, { status: next });
  };

  // ---- Task ops ----
  const addTask = (moduleId: string, text: string, done = false) => {
    if (!currentProjectId) return;
    const task: Task = { id: uuid(), module_id: moduleId, text, done, position: 0, created_at: now() };
    setData((d) => ({
      ...d,
      modules: {
        ...d.modules,
        [currentProjectId]: (d.modules[currentProjectId] ?? []).map((m) =>
          m.id === moduleId ? { ...m, tasks: [...m.tasks, task] } : m
        ),
      },
    }));
  };

  const toggleTask = (moduleId: string, taskId: string) => {
    if (!currentProjectId) return;
    setData((d) => ({
      ...d,
      modules: {
        ...d.modules,
        [currentProjectId]: (d.modules[currentProjectId] ?? []).map((m) =>
          m.id === moduleId ? { ...m, tasks: m.tasks.map((t) => t.id === taskId ? { ...t, done: !t.done } : t) } : m
        ),
      },
    }));
  };

  const deleteTask = (moduleId: string, taskId: string) => {
    if (!currentProjectId) return;
    setData((d) => ({
      ...d,
      modules: {
        ...d.modules,
        [currentProjectId]: (d.modules[currentProjectId] ?? []).map((m) =>
          m.id === moduleId ? { ...m, tasks: m.tasks.filter((t) => t.id !== taskId) } : m
        ),
      },
    }));
  };

  // ---- Log ops ----
  const addLog = (e: { module_id: string | null; type: string; progress: number | null; note: string }) => {
    if (!currentProjectId) return;
    const mod = e.module_id ? modules.find((m) => m.id === e.module_id) : null;
    const entry: LogEntry = {
      id: uuid(), project_id: currentProjectId, user_id: user.id,
      module_id: e.module_id, type: e.type, progress: e.progress, note: e.note,
      created_at: now(),
      modName: mod?.name ?? "—",
      memberName: user.display_name ?? user.email ?? "—",
    };
    setData((d) => ({
      ...d,
      log: { ...d.log, [currentProjectId]: [entry, ...(d.log[currentProjectId] ?? [])] },
    }));
  };

  const deleteLog = (id: string) => {
    if (!currentProjectId) return;
    setData((d) => ({
      ...d,
      log: { ...d.log, [currentProjectId]: (d.log[currentProjectId] ?? []).filter((e) => e.id !== id) },
    }));
  };

  // ---- Risks ops ----
  const addRisk = (r: { kind: RiskIssue["kind"]; title: string; description: string; impact: RiskIssue["impact"]; likelihood: RiskIssue["likelihood"]; module_id: string | null; owner_id: string | null }) => {
    if (!currentProjectId) return;
    const mod = r.module_id ? modules.find((m) => m.id === r.module_id) : null;
    const owner = r.owner_id ? members.find((m) => m.user_id === r.owner_id) : null;
    const risk: RiskIssue = {
      id: uuid(), project_id: currentProjectId, created_by: user.id,
      status: "open", updated_at: now(), created_at: now(),
      ...r,
      modName: mod?.name ?? "—",
      ownerName: owner?.profile?.display_name ?? owner?.profile?.email ?? "—",
      creatorName: user.display_name ?? user.email ?? "—",
    };
    setData((d) => ({
      ...d,
      risks: { ...d.risks, [currentProjectId]: [risk, ...(d.risks[currentProjectId] ?? [])] },
    }));
  };

  const updateRisk = (id: string, patch: Partial<Pick<RiskIssue, "kind" | "title" | "description" | "impact" | "likelihood" | "status" | "module_id" | "owner_id">>) => {
    if (!currentProjectId) return;
    setData((d) => ({
      ...d,
      risks: {
        ...d.risks,
        [currentProjectId]: (d.risks[currentProjectId] ?? []).map((r) => r.id === id ? { ...r, ...patch, updated_at: now() } : r),
      },
    }));
  };

  const deleteRisk = (id: string) => {
    if (!currentProjectId) return;
    setData((d) => ({
      ...d,
      risks: { ...d.risks, [currentProjectId]: (d.risks[currentProjectId] ?? []).filter((r) => r.id !== id) },
    }));
  };

  const value: Ctx = {
    loading: false, user, profile, isAdmin, signOut,
    projects, currentProjectId, setCurrentProjectId, currentProject, isProjectOwner, canManageProject,
    members, modules, log, allProfiles, risks, refresh,
    createProject, renameProject, deleteProject,
    addMemberByEmail, removeMember,
    addModule, updateModule, setModuleAssignees, deleteModule, cycleStatus,
    addTask, toggleTask, deleteTask,
    addLog, deleteLog,
    addRisk, updateRisk, deleteRisk,
    canEditModule,
    loginAs, allUsers,
  };

  return <TrackCtx.Provider value={value}>{children}</TrackCtx.Provider>;
}

export function useTrack() {
  const ctx = useContext(TrackCtx);
  if (!ctx) throw new Error("useTrack must be used inside TrackProvider");
  return ctx;
}
