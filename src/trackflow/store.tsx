import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Session, User } from "@supabase/supabase-js";
import type { LogEntry, Module, Profile, Project, ProjectMember, RiskIssue, Status, Task } from "./types";

// ---------- helpers exported for components ----------
export function todayLabel(d = new Date()) {
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}
export function todayISO(d = new Date()) {
  return d.toISOString().split("T")[0];
}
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

// ---------- context ----------
interface Ctx {
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  signOut: () => Promise<void>;

  projects: Project[];
  currentProjectId: string | null;
  setCurrentProjectId: (id: string | null) => void;
  currentProject: Project | null;
  isProjectOwner: boolean;
  canManageProject: boolean; // admin or owner

  members: ProjectMember[]; // members of current project
  modules: Module[];        // visible modules of current project
  log: LogEntry[];          // log of current project
  allProfiles: Profile[];   // for inviting (admin/owner)
  risks: RiskIssue[];       // risks & issues of current project

  refresh: () => Promise<void>;

  // project ops
  createProject: (name: string) => Promise<void>;
  renameProject: (id: string, name: string) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;

  // member ops
  addMemberByEmail: (email: string) => Promise<void>;
  removeMember: (memberId: string) => Promise<void>;

  // module ops
  addModule: (name: string, status: Status, assigneeIds: string[]) => Promise<void>;
  updateModule: (id: string, patch: { name?: string; status?: Status; manual_progress?: number | null }) => Promise<void>;
  setModuleAssignees: (id: string, userIds: string[]) => Promise<void>;
  deleteModule: (id: string) => Promise<void>;
  cycleStatus: (id: string) => Promise<void>;

  // task ops
  addTask: (moduleId: string, text: string, done?: boolean) => Promise<void>;
  toggleTask: (moduleId: string, taskId: string) => Promise<void>;
  deleteTask: (moduleId: string, taskId: string) => Promise<void>;

  // log
  addLog: (e: { module_id: string | null; type: string; progress: number | null; note: string }) => Promise<void>;
  deleteLog: (id: string) => Promise<void>;

  // risks & issues
  addRisk: (r: { kind: RiskIssue["kind"]; title: string; description: string; impact: RiskIssue["impact"]; likelihood: RiskIssue["likelihood"]; module_id: string | null; owner_id: string | null }) => Promise<void>;
  updateRisk: (id: string, patch: Partial<Pick<RiskIssue, "kind" | "title" | "description" | "impact" | "likelihood" | "status" | "module_id" | "owner_id">>) => Promise<void>;
  deleteRisk: (id: string) => Promise<void>;

  // permissions
  canEditModule: (m: Module) => boolean;
}

const TrackCtx = createContext<Ctx | null>(null);

const CURRENT_PROJECT_KEY = "trackflow_current_project";

export function TrackProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProjectId, _setCurrentProjectId] = useState<string | null>(
    () => (typeof window !== "undefined" ? localStorage.getItem(CURRENT_PROJECT_KEY) : null),
  );

  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
  const [risks, setRisks] = useState<RiskIssue[]>([]);

  const setCurrentProjectId = useCallback((id: string | null) => {
    _setCurrentProjectId(id);
    if (id) localStorage.setItem(CURRENT_PROJECT_KEY, id);
    else localStorage.removeItem(CURRENT_PROJECT_KEY);
  }, []);

  // --- Auth bootstrap ---
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, sess) => {
      setSession(sess);
      setUser(sess?.user ?? null);
      if (!sess) {
        setProfile(null); setIsAdmin(false); setProjects([]); setMembers([]); setModules([]); setLog([]);
      }
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // --- Load profile + admin role + projects when user changes ---
  const loadUserContext = useCallback(async (uid: string) => {
    const [{ data: prof }, { data: roles }, { data: projs }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", uid),
      supabase.from("projects").select("*").order("created_at", { ascending: true }),
    ]);
    setProfile(prof ?? null);
    setIsAdmin(!!roles?.some((r) => r.role === "admin"));
    setProjects(projs ?? []);
    if (projs && projs.length && !projs.find((p) => p.id === currentProjectId)) {
      setCurrentProjectId(projs[0].id);
    } else if (!projs || projs.length === 0) {
      setCurrentProjectId(null);
    }
  }, [currentProjectId, setCurrentProjectId]);

  useEffect(() => {
    if (user) loadUserContext(user.id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // --- Load project data when currentProject changes ---
  const loadProjectData = useCallback(async (projectId: string) => {
    const [{ data: pmRows }, { data: modRows }, { data: assigneeRows }, { data: taskRows }, { data: logRows }, { data: riskRows }] = await Promise.all([
      supabase.from("project_members").select("*").eq("project_id", projectId),
      supabase.from("modules").select("*").eq("project_id", projectId).order("position", { ascending: true }).order("created_at", { ascending: true }),
      supabase.from("module_assignees").select("*"),
      supabase.from("tasks").select("*").order("position", { ascending: true }).order("created_at", { ascending: true }),
      supabase.from("log_entries").select("*").eq("project_id", projectId).order("created_at", { ascending: false }).limit(500),
      supabase.from("risks_issues").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
    ]);

    const memberUserIds = (pmRows ?? []).map((r) => r.user_id);
    const profileIds = Array.from(new Set([
      ...memberUserIds,
      ...((logRows ?? []).map((l) => l.user_id)),
      ...((riskRows ?? []).flatMap((r) => [r.created_by, r.owner_id].filter(Boolean) as string[])),
    ]));
    let profileMap = new Map<string, Profile>();
    if (profileIds.length) {
      const { data: profs } = await supabase.from("profiles").select("*").in("id", profileIds);
      profileMap = new Map((profs ?? []).map((p) => [p.id, p as Profile]));
    }

    const enrichedMembers: ProjectMember[] = (pmRows ?? []).map((m) => ({
      ...m, profile: profileMap.get(m.user_id),
    }));

    const moduleIds = new Set((modRows ?? []).map((m) => m.id));
    const assigneesByMod = new Map<string, string[]>();
    (assigneeRows ?? []).forEach((a) => {
      if (!moduleIds.has(a.module_id)) return;
      const arr = assigneesByMod.get(a.module_id) ?? [];
      arr.push(a.user_id);
      assigneesByMod.set(a.module_id, arr);
    });
    const tasksByMod = new Map<string, Task[]>();
    (taskRows ?? []).forEach((t) => {
      if (!moduleIds.has(t.module_id)) return;
      const arr = tasksByMod.get(t.module_id) ?? [];
      arr.push(t as Task);
      tasksByMod.set(t.module_id, arr);
    });

    const enrichedModules: Module[] = (modRows ?? []).map((m) => ({
      ...m,
      status: m.status as Status,
      tasks: tasksByMod.get(m.id) ?? [],
      assignee_ids: assigneesByMod.get(m.id) ?? [],
    }));

    const modNameMap = new Map(enrichedModules.map((m) => [m.id, m.name]));
    const enrichedLog: LogEntry[] = (logRows ?? []).map((l) => ({
      ...l,
      modName: l.module_id ? (modNameMap.get(l.module_id) ?? "—") : "—",
      memberName: profileMap.get(l.user_id)?.display_name ?? profileMap.get(l.user_id)?.email ?? "—",
    }));

    const enrichedRisks: RiskIssue[] = (riskRows ?? []).map((r) => ({
      ...(r as RiskIssue),
      modName: r.module_id ? (modNameMap.get(r.module_id) ?? "—") : "—",
      ownerName: r.owner_id ? (profileMap.get(r.owner_id)?.display_name ?? profileMap.get(r.owner_id)?.email ?? "—") : "—",
      creatorName: profileMap.get(r.created_by)?.display_name ?? profileMap.get(r.created_by)?.email ?? "—",
    }));

    setMembers(enrichedMembers);
    setModules(enrichedModules);
    setLog(enrichedLog);
    setRisks(enrichedRisks);
  }, []);

  useEffect(() => {
    if (user && currentProjectId) loadProjectData(currentProjectId);
    else { setMembers([]); setModules([]); setLog([]); setRisks([]); }
  }, [user, currentProjectId, loadProjectData]);

  // load all profiles when admin/owner viewing (for invite picker)
  useEffect(() => {
    if (!user) return;
    if (!isAdmin && !projects.find((p) => p.id === currentProjectId)?.owner_id) return;
    supabase.from("profiles").select("*").then(({ data }) => setAllProfiles((data ?? []) as Profile[]));
  }, [user, isAdmin, projects, currentProjectId]);

  const refresh = useCallback(async () => {
    if (user) await loadUserContext(user.id);
    if (currentProjectId) await loadProjectData(currentProjectId);
  }, [user, currentProjectId, loadUserContext, loadProjectData]);

  const currentProject = useMemo(() => projects.find((p) => p.id === currentProjectId) ?? null, [projects, currentProjectId]);
  const isProjectOwner = !!(currentProject && user && currentProject.owner_id === user.id);
  const canManageProject = isAdmin || isProjectOwner;

  const signOut = async () => { await supabase.auth.signOut(); };

  const canEditModule = useCallback((m: Module) => {
    if (!user) return false;
    if (isAdmin || isProjectOwner) return true;
    return m.assignee_ids.includes(user.id);
  }, [user, isAdmin, isProjectOwner]);

  // ---- Project ops ----
  const createProject = useCallback(async (name: string) => {
    if (!user) return;
    const { data, error } = await supabase.from("projects").insert({ name, owner_id: user.id }).select().single();
    if (error) throw error;
    // Auto-add owner as project member
    await supabase.from("project_members").insert({ project_id: data.id, user_id: user.id, role: "owner" });
    await loadUserContext(user.id);
    setCurrentProjectId(data.id);
  }, [user, loadUserContext, setCurrentProjectId]);

  const renameProject = useCallback(async (id: string, name: string) => {
    const { error } = await supabase.from("projects").update({ name }).eq("id", id);
    if (error) throw error;
    setProjects((ps) => ps.map((p) => (p.id === id ? { ...p, name } : p)));
  }, []);

  const deleteProject = useCallback(async (id: string) => {
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) throw error;
    setProjects((ps) => ps.filter((p) => p.id !== id));
    if (currentProjectId === id) setCurrentProjectId(null);
  }, [currentProjectId, setCurrentProjectId]);

  // ---- Member ops ----
  const addMemberByEmail = useCallback(async (email: string) => {
    if (!currentProjectId) throw new Error("No project selected");
    const { data: prof } = await supabase.from("profiles").select("*").ilike("email", email.trim()).maybeSingle();
    if (!prof) throw new Error("No user found with that email. They must sign up first.");
    const { error } = await supabase.from("project_members").insert({ project_id: currentProjectId, user_id: prof.id, role: "member" });
    if (error) throw error;
    await loadProjectData(currentProjectId);
  }, [currentProjectId, loadProjectData]);

  const removeMember = useCallback(async (memberId: string) => {
    const { error } = await supabase.from("project_members").delete().eq("id", memberId);
    if (error) throw error;
    if (currentProjectId) await loadProjectData(currentProjectId);
  }, [currentProjectId, loadProjectData]);

  // ---- Module ops ----
  const addModule = useCallback(async (name: string, status: Status, assigneeIds: string[]) => {
    if (!currentProjectId) return;
    const { data, error } = await supabase.from("modules").insert({
      project_id: currentProjectId, name, status, position: modules.length,
    }).select().single();
    if (error) throw error;
    if (assigneeIds.length) {
      await supabase.from("module_assignees").insert(assigneeIds.map((uid) => ({ module_id: data.id, user_id: uid })));
    }
    await loadProjectData(currentProjectId);
  }, [currentProjectId, modules.length, loadProjectData]);

  const updateModule: Ctx["updateModule"] = useCallback(async (id, patch) => {
    const { error } = await supabase.from("modules").update(patch).eq("id", id);
    if (error) throw error;
    setModules((ms) => ms.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }, []);

  const setModuleAssignees = useCallback(async (id: string, userIds: string[]) => {
    await supabase.from("module_assignees").delete().eq("module_id", id);
    if (userIds.length) {
      const { error } = await supabase.from("module_assignees").insert(userIds.map((uid) => ({ module_id: id, user_id: uid })));
      if (error) throw error;
    }
    setModules((ms) => ms.map((m) => (m.id === id ? { ...m, assignee_ids: userIds } : m)));
  }, []);

  const deleteModule = useCallback(async (id: string) => {
    const { error } = await supabase.from("modules").delete().eq("id", id);
    if (error) throw error;
    setModules((ms) => ms.filter((m) => m.id !== id));
  }, []);

  const cycleStatus = useCallback(async (id: string) => {
    const order: Status[] = ["not-started", "in-progress", "at-risk", "complete"];
    const m = modules.find((x) => x.id === id);
    if (!m) return;
    const next = order[(order.indexOf(m.status) + 1) % order.length];
    await updateModule(id, { status: next });
  }, [modules, updateModule]);

  // ---- Task ops ----
  const addTask = useCallback(async (moduleId: string, text: string, done = false) => {
    const m = modules.find((x) => x.id === moduleId);
    const { data, error } = await supabase.from("tasks").insert({
      module_id: moduleId, text, done, position: m?.tasks.length ?? 0,
    }).select().single();
    if (error) throw error;
    setModules((ms) => ms.map((mm) => mm.id === moduleId ? { ...mm, tasks: [...mm.tasks, data as Task] } : mm));
  }, [modules]);

  const toggleTask = useCallback(async (moduleId: string, taskId: string) => {
    const mod = modules.find((m) => m.id === moduleId);
    const t = mod?.tasks.find((x) => x.id === taskId);
    if (!t) return;
    const { error } = await supabase.from("tasks").update({ done: !t.done }).eq("id", taskId);
    if (error) throw error;
    setModules((ms) => ms.map((mm) => mm.id === moduleId ? { ...mm, tasks: mm.tasks.map((tt) => tt.id === taskId ? { ...tt, done: !tt.done } : tt) } : mm));
  }, [modules]);

  const deleteTask = useCallback(async (moduleId: string, taskId: string) => {
    const { error } = await supabase.from("tasks").delete().eq("id", taskId);
    if (error) throw error;
    setModules((ms) => ms.map((mm) => mm.id === moduleId ? { ...mm, tasks: mm.tasks.filter((t) => t.id !== taskId) } : mm));
  }, []);

  // ---- Log ops ----
  const addLog = useCallback(async (e: { module_id: string | null; type: string; progress: number | null; note: string }) => {
    if (!user || !currentProjectId) return;
    const { error } = await supabase.from("log_entries").insert({
      project_id: currentProjectId, user_id: user.id, ...e,
    });
    if (error) throw error;
    await loadProjectData(currentProjectId);
  }, [user, currentProjectId, loadProjectData]);

  const deleteLog = useCallback(async (id: string) => {
    const { error } = await supabase.from("log_entries").delete().eq("id", id);
    if (error) throw error;
    setLog((l) => l.filter((e) => e.id !== id));
  }, []);

  // ---- Risks & Issues ops ----
  const addRisk: Ctx["addRisk"] = useCallback(async (r) => {
    if (!user || !currentProjectId) return;
    const { error } = await supabase.from("risks_issues").insert({
      project_id: currentProjectId,
      created_by: user.id,
      kind: r.kind,
      title: r.title,
      description: r.description,
      impact: r.impact,
      likelihood: r.likelihood,
      module_id: r.module_id,
      owner_id: r.owner_id,
    });
    if (error) throw error;
    await loadProjectData(currentProjectId);
  }, [user, currentProjectId, loadProjectData]);

  const updateRisk: Ctx["updateRisk"] = useCallback(async (id, patch) => {
    const { error } = await supabase.from("risks_issues").update(patch).eq("id", id);
    if (error) throw error;
    if (currentProjectId) await loadProjectData(currentProjectId);
  }, [currentProjectId, loadProjectData]);

  const deleteRisk = useCallback(async (id: string) => {
    const { error } = await supabase.from("risks_issues").delete().eq("id", id);
    if (error) throw error;
    setRisks((rs) => rs.filter((r) => r.id !== id));
  }, []);

  const value: Ctx = {
    loading, session, user, profile, isAdmin, signOut,
    projects, currentProjectId, setCurrentProjectId, currentProject, isProjectOwner, canManageProject,
    members, modules, log, allProfiles, risks, refresh,
    createProject, renameProject, deleteProject,
    addMemberByEmail, removeMember,
    addModule, updateModule, setModuleAssignees, deleteModule, cycleStatus,
    addTask, toggleTask, deleteTask,
    addLog, deleteLog,
    addRisk, updateRisk, deleteRisk,
    canEditModule,
  };

  return <TrackCtx.Provider value={value}>{children}</TrackCtx.Provider>;
}

export function useTrack() {
  const ctx = useContext(TrackCtx);
  if (!ctx) throw new Error("useTrack must be used inside TrackProvider");
  return ctx;
}