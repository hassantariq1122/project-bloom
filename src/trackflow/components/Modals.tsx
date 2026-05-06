import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useTrack } from "../store";
import type { Status } from "../types";

function Overlay({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: React.ReactNode; title: string }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/65 z-[100] flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-surface border border-border-strong rounded-xl p-6 w-full max-w-[480px] max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="text-base font-semibold mb-5">{title}</div>
        {children}
      </div>
    </div>
  );
}

const inputCls = "w-full bg-surface-2 border border-border-strong rounded-lg text-[13px] px-3 py-2 outline-none focus:border-primary placeholder:text-muted-foreground-2";
const labelCls = "block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground-2 mb-1.5";

export function CreateProjectModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { createProject } = useTrack();
  const [name, setName] = useState("");
  useEffect(() => { if (open) setName(""); }, [open]);
  const save = async () => {
    const v = name.trim();
    if (!v) { toast.error("Project name required"); return; }
    try { await createProject(v); onClose(); toast.success("Project created"); }
    catch (e: any) { toast.error(e.message ?? "Failed"); }
  };
  return (
    <Overlay open={open} onClose={onClose} title="Create New Project">
      <div className="mb-4">
        <label className={labelCls}>Project Name</label>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} className={inputCls} />
      </div>
      <Footer onClose={onClose} onSave={save} saveLabel="Create" />
    </Overlay>
  );
}

export function AddModuleModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addModule, members } = useTrack();
  const [name, setName] = useState("");
  const [status, setStatus] = useState<Status>("not-started");
  const [assignees, setAssignees] = useState<string[]>([]);
  useEffect(() => { if (open) { setName(""); setStatus("not-started"); setAssignees([]); } }, [open]);
  const toggle = (uid: string) => setAssignees((a) => a.includes(uid) ? a.filter((x) => x !== uid) : [...a, uid]);
  const save = async () => {
    const v = name.trim();
    if (!v) { toast.error("Module name required"); return; }
    try { await addModule(v, status, assignees); onClose(); toast.success("Module added"); }
    catch (e: any) { toast.error(e.message ?? "Failed"); }
  };
  return (
    <Overlay open={open} onClose={onClose} title="Add New Module">
      <div className="mb-3.5">
        <label className={labelCls}>Module Name</label>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Backend API…" className={inputCls} />
      </div>
      <div className="mb-3.5">
        <label className={labelCls}>Status</label>
        <select value={status} onChange={(e) => setStatus(e.target.value as Status)} className={inputCls + " cursor-pointer"}>
          <option value="not-started">Not started</option>
          <option value="in-progress">In progress</option>
          <option value="at-risk">At risk</option>
          <option value="complete">Complete</option>
        </select>
      </div>
      <div className="mb-3.5">
        <label className={labelCls}>Assign to</label>
        {members.length === 0 ? (
          <div className="text-[11px] text-muted-foreground-2">No project members yet. Invite some first.</div>
        ) : (
          <div className="space-y-1 max-h-44 overflow-y-auto">
            {members.map((m) => (
              <label key={m.id} className="flex items-center gap-2 px-2 py-1.5 rounded-md bg-surface-2 cursor-pointer">
                <input type="checkbox" checked={assignees.includes(m.user_id)} onChange={() => toggle(m.user_id)} />
                <span className="text-[12px]">{m.profile?.display_name || m.profile?.email}</span>
              </label>
            ))}
          </div>
        )}
        <div className="text-[10px] text-muted-foreground-2 mt-1">Only assigned members can edit this module.</div>
      </div>
      <Footer onClose={onClose} onSave={save} saveLabel="Add Module" />
    </Overlay>
  );
}

export function InviteMemberModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addMemberByEmail } = useTrack();
  const [email, setEmail] = useState("");
  useEffect(() => { if (open) setEmail(""); }, [open]);
  const save = async () => {
    if (!email.trim()) { toast.error("Email required"); return; }
    try { await addMemberByEmail(email); onClose(); toast.success("Member added"); }
    catch (e: any) { toast.error(e.message ?? "Failed"); }
  };
  return (
    <Overlay open={open} onClose={onClose} title="Add Team Member">
      <div className="mb-3.5">
        <label className={labelCls}>Member email</label>
        <input autoFocus type="email" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} placeholder="user@example.com" className={inputCls} />
        <div className="text-[10px] text-muted-foreground-2 mt-1">The user must have signed up first.</div>
      </div>
      <Footer onClose={onClose} onSave={save} saveLabel="Add" />
    </Overlay>
  );
}

export function ModuleAssigneesModal({ open, onClose, moduleId }: { open: boolean; onClose: () => void; moduleId: string | null }) {
  const { modules, members, setModuleAssignees } = useTrack();
  const m = modules.find((x) => x.id === moduleId);
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => { if (open && m) setPicked(m.assignee_ids); }, [open, m]);
  if (!m) return null;
  const toggle = (uid: string) => setPicked((a) => a.includes(uid) ? a.filter((x) => x !== uid) : [...a, uid]);
  const save = async () => {
    try { await setModuleAssignees(m.id, picked); onClose(); toast.success("Assignees updated"); }
    catch (e: any) { toast.error(e.message ?? "Failed"); }
  };
  return (
    <Overlay open={open} onClose={onClose} title={`Assign · ${m.name}`}>
      <div className="space-y-1 max-h-72 overflow-y-auto mb-4">
        {members.length === 0 && <div className="text-[11px] text-muted-foreground-2">No project members yet.</div>}
        {members.map((mem) => (
          <label key={mem.id} className="flex items-center gap-2 px-2 py-1.5 rounded-md bg-surface-2 cursor-pointer">
            <input type="checkbox" checked={picked.includes(mem.user_id)} onChange={() => toggle(mem.user_id)} />
            <span className="text-[12px]">{mem.profile?.display_name || mem.profile?.email}</span>
          </label>
        ))}
      </div>
      <Footer onClose={onClose} onSave={save} saveLabel="Save assignees" />
    </Overlay>
  );
}

function Footer({ onClose, onSave, saveLabel }: { onClose: () => void; onSave: () => void; saveLabel: string }) {
  return (
    <div className="flex justify-end gap-2 mt-5">
      <button onClick={onClose} className="text-xs px-3 py-2 rounded-lg bg-surface-2 border border-border-strong hover:bg-surface-3 transition-colors">Cancel</button>
      <button onClick={onSave} className="text-xs px-3 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary-2 transition-colors">{saveLabel}</button>
    </div>
  );
}