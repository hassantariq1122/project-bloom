import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export default function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (data.session) navigate("/", { replace: true }); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, sess) => { if (sess) navigate("/", { replace: true }); });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    } catch (err: any) {
      toast.error(err.message ?? "Failed");
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-surface border border-border rounded-xl p-6">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-semibold">TF</div>
          <div>
            <div className="text-[15px] font-semibold tracking-tight">TrackFlow</div>
            <div className="text-[11px] text-muted-foreground-2">Project management</div>
          </div>
        </div>
        <h1 className="text-lg font-semibold mb-4">Sign in</h1>
        <form onSubmit={submit} className="space-y-3">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email"
            className="w-full bg-surface-2 border border-border-strong rounded-lg text-[13px] px-3 py-2 outline-none focus:border-primary" />
          <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 6)"
            className="w-full bg-surface-2 border border-border-strong rounded-lg text-[13px] px-3 py-2 outline-none focus:border-primary" />
          <button disabled={busy} type="submit" className="w-full text-sm px-3 py-2.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary-2 transition-colors disabled:opacity-60">
            {busy ? "Please wait…" : "Sign in"}
          </button>
        </form>
        <p className="mt-4 text-[10px] text-muted-foreground-2 text-center">Sign-ups are disabled. Contact your admin for an account.</p>
      </div>
    </div>
  );
}
