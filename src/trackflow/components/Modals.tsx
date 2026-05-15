import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { useTrack } from "../store";
import { Avatar } from "./Avatar";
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
      <div className="bg-surface border border-border-strong rounded-xl p-6 w-full max-w-[500px] max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="text-base font-semibold mb-5">{title}</div>
        {children}
      </div>
    </div>
  );
}

const inputCls = "w-full bg-surface-2 border border-border-strong rounded-lg text-[13px] px-3 py-2 outline-none focus:border-primary placeholder:text-muted-foreground-2 transition-colors";
const labelCls = "block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground-2 mb-1.5";

// ─── Create Project ───────────────────────────────────────────────────────────
export function CreateProjectModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { createProject } = useTrack();
  const [name, setName] = useState("");
  useEffect(() => { if (open) setName(""); }, [open]);

  const save = async () => {
    const v = name.trim();
    if (!v) { toast.error("Project name required"); return; }
    try { await createProject(v); onClose(); toast.success(`Project "${v}" created`); }
    catch (e: any) { toast.error(e.message ?? "Failed"); }
  };

  return (
    <Overlay open={open} onClose={onClose} title="Create New Project">
      <div className="mb-4">
        <label className={labelCls}>Project Name</label>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && save()}
          placeholder="e.g. Product Launch Q3…"
          className={inputCls}
        />
      </div>
      <Footer onClose={onClose} onSave={save} saveLabel="Create Project" />
    </Overlay>
  );
}

// ─── Add Module ───────────────────────────────────────────────────────────────
export function AddModuleModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addModule, members } = useTrack();
  const [name, setName] = useState("");
  const [status, setStatus] = useState<Status>("not-started");
  const [assignees, setAssignees] = useState<string[]>([]);
  const [dueDate, setDueDate] = useState("");
  useEffect(() => { if (open) { setName(""); setStatus("not-started"); setAssignees([]); setDueDate(""); } }, [open]);

  const toggle = (uid: string) => setAssignees((a) => a.includes(uid) ? a.filter((x) => x !== uid) : [...a, uid]);

  const save = async () => {
    const v = name.trim();
    if (!v) { toast.error("Module name required"); return; }
    try { await addModule(v, status, assignees, dueDate || null); onClose(); toast.success("Module added"); }
    catch (e: any) { toast.error(e.message ?? "Failed"); }
  };

  return (
    <Overlay open={open} onClose={onClose} title="Add New Module">
      <div className="mb-3.5">
        <label className={labelCls}>Module Name</label>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Backend API…" className={inputCls} />
      </div>
      <div className="mb-3.5">
        <label className={labelCls}>Initial Status</label>
        <select value={status} onChange={(e) => setStatus(e.target.value as Status)} className={inputCls + " cursor-pointer"}>
          <option value="not-started">Not started</option>
          <option value="in-progress">In progress</option>
          <option value="at-risk">At risk</option>
          <option value="complete">Complete</option>
        </select>
      </div>
      <div className="mb-3.5">
        <label className={labelCls}>Due Date <span className="font-normal text-muted-foreground-2">(optional)</span></label>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          min={new Date().toISOString().split("T")[0]}
          className={inputCls + " cursor-pointer"}
        />
      </div>
      <div className="mb-3.5">
        <label className={labelCls}>Assign Members</label>
        <div className="text-[10px] text-muted-foreground-2 mb-2">
          Only assigned members can edit this module. Admins & owners always have full access.
        </div>
        {members.length === 0 ? (
          <div className="text-[11px] text-muted-foreground-2 px-3 py-2 bg-surface-2 rounded-lg">
            No project members yet — invite some from the Team page first.
          </div>
        ) : (
          <div className="space-y-1 max-h-48 overflow-y-auto">
            {members.map((m) => {
              const name = m.profile?.display_name || m.profile?.email || "?";
              const isChecked = assignees.includes(m.user_id);
              return (
                <label key={m.id} className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border cursor-pointer transition-colors
                  ${isChecked ? "bg-primary/8 border-primary/30" : "bg-surface-2 border-border hover:border-border-strong"}`}>
                  <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors
                    ${isChecked ? "bg-primary border-primary text-white" : "border-border-strong"}`}>
                    {isChecked && <Check className="w-2.5 h-2.5" />}
                  </div>
                  <input type="checkbox" checked={isChecked} onChange={() => toggle(m.user_id)} className="sr-only" />
                  <Avatar name={name} size={20} />
                  <span className="text-[12px]">{name}</span>
                </label>
              );
            })}
          </div>
        )}
        {assignees.length > 0 && (
          <div className="text-[10px] text-primary mt-1.5 font-medium">{assignees.length} member{assignees.length !== 1 ? "s" : ""} selected</div>
        )}
      </div>
      <Footer onClose={onClose} onSave={save} saveLabel="Add Module" />
    </Overlay>
  );
}

// ─── Invite Member ────────────────────────────────────────────────────────────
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
        <label className={labelCls}>Member Email</label>
        <input
          autoFocus type="email" value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && save()}
          placeholder="user@example.com"
          className={inputCls}
        />
        <div className="text-[10px] text-muted-foreground-2 mt-1.5">
          The user must have already signed up. After adding, assign them to modules from the Team page.
        </div>
      </div>
      <Footer onClose={onClose} onSave={save} saveLabel="Add Member" />
    </Overlay>
  );
}

// ─── Module Assignees (used from Modules page) ────────────────────────────────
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
    <Overlay open={open} onClose={onClose} title={`Assign Members · ${m.name}`}>
      <div className="text-[10px] text-muted-foreground-2 mb-3">
        Only selected members can edit this module. Admins & owners always retain full access.
      </div>
      <div className="space-y-1 max-h-72 overflow-y-auto mb-4">
        {members.length === 0 && <div className="text-[11px] text-muted-foreground-2">No project members yet.</div>}
        {members.map((mem) => {
          const name = mem.profile?.display_name || mem.profile?.email || "?";
          const isChecked = picked.includes(mem.user_id);
          return (
            <label key={mem.id} className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border cursor-pointer transition-colors
              ${isChecked ? "bg-primary/8 border-primary/30" : "bg-surface-2 border-border hover:border-border-strong"}`}>
              <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors
                ${isChecked ? "bg-primary border-primary text-white" : "border-border-strong"}`}>
                {isChecked && <Check className="w-2.5 h-2.5" />}
              </div>
              <input type="checkbox" checked={isChecked} onChange={() => toggle(mem.user_id)} className="sr-only" />
              <Avatar name={name} size={20} />
              <span className="text-[12px]">{name}</span>
            </label>
          );
        })}
      </div>
      {picked.length > 0 && (
        <div className="text-[10px] text-primary mb-3 font-medium">{picked.length} member{picked.length !== 1 ? "s" : ""} selected</div>
      )}
      <Footer onClose={onClose} onSave={save} saveLabel="Save Assignees" />
    </Overlay>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────
function Footer({ onClose, onSave, saveLabel }: { onClose: () => void; onSave: () => void; saveLabel: string }) {
  return (
    <div className="flex justify-end gap-2 mt-5">
      <button onClick={onClose} className="text-xs px-3 py-2 rounded-lg bg-surface-2 border border-border-strong hover:bg-surface-3 transition-colors">Cancel</button>
      <button onClick={onSave} className="text-xs px-3 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary-2 transition-colors">{saveLabel}</button>
    </div>
  );
}
