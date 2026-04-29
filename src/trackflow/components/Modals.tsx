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

export function ProjectModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, setProjectName } = useTrack();
  const [name, setName] = useState(state.projectName);
  useEffect(() => { if (open) setName(state.projectName); }, [open, state.projectName]);
  const save = () => {
    const v = name.trim();
    if (!v) { toast.error("Project name required"); return; }
    setProjectName(v);
    onClose();
    toast.success("Project saved");
  };
  return (
    <Overlay open={open} onClose={onClose} title="Project Settings">
      <div className="mb-4">
        <label className={labelCls}>Project Name</label>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} className={inputCls} />
      </div>
      <Footer onClose={onClose} onSave={save} saveLabel="Save" />
    </Overlay>
  );
}

export function AddModuleModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, addModule } = useTrack();
  const [name, setName] = useState("");
  const [assignee, setAssignee] = useState("Unassigned");
  const [status, setStatus] = useState<Status>("not-started");
  useEffect(() => { if (open) { setName(""); setAssignee("Unassigned"); setStatus("not-started"); } }, [open]);
  const save = () => {
    const v = name.trim();
    if (!v) { toast.error("Module name required"); return; }
    addModule({ name: v, assignee, status });
    onClose();
    toast.success("Module added");
  };
  return (
    <Overlay open={open} onClose={onClose} title="Add New Module">
      <div className="mb-3.5">
        <label className={labelCls}>Module Name</label>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} placeholder="e.g. Backend API…" className={inputCls} />
      </div>
      <div className="grid grid-cols-2 gap-3 mb-3.5">
        <div>
          <label className={labelCls}>Assignee</label>
          <select value={assignee} onChange={(e) => setAssignee(e.target.value)} className={inputCls + " cursor-pointer"}>
            <option value="Unassigned">Unassigned</option>
            {state.members.map((m) => <option key={m.id} value={m.name}>{m.name}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value as Status)} className={inputCls + " cursor-pointer"}>
            <option value="not-started">Not started</option>
            <option value="in-progress">In progress</option>
            <option value="at-risk">At risk</option>
            <option value="complete">Complete</option>
          </select>
        </div>
      </div>
      <Footer onClose={onClose} onSave={save} saveLabel="Add Module" />
    </Overlay>
  );
}

export function AddMemberModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addMember } = useTrack();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  useEffect(() => { if (open) { setName(""); setRole(""); } }, [open]);
  const save = () => {
    const v = name.trim();
    if (!v) { toast.error("Name required"); return; }
    addMember({ name: v, role: role.trim() || "Team Member" });
    onClose();
    toast.success("Member added");
  };
  return (
    <Overlay open={open} onClose={onClose} title="Add Team Member">
      <div className="grid grid-cols-2 gap-3 mb-3.5">
        <div>
          <label className={labelCls}>Full Name</label>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} placeholder="Name…" className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Role</label>
          <input value={role} onChange={(e) => setRole(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} placeholder="e.g. Developer…" className={inputCls} />
        </div>
      </div>
      <Footer onClose={onClose} onSave={save} saveLabel="Add Member" />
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
