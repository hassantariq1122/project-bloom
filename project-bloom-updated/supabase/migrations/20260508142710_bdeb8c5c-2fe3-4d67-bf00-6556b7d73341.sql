
CREATE TABLE public.risks_issues (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL,
  module_id UUID,
  kind TEXT NOT NULL DEFAULT 'risk',
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  impact TEXT NOT NULL DEFAULT 'medium',
  likelihood TEXT NOT NULL DEFAULT 'medium',
  status TEXT NOT NULL DEFAULT 'open',
  owner_id UUID,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.risks_issues ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ri select project members" ON public.risks_issues
  FOR SELECT TO authenticated
  USING (public.is_project_member(auth.uid(), project_id));

CREATE POLICY "ri insert project members" ON public.risks_issues
  FOR INSERT TO authenticated
  WITH CHECK (public.is_project_member(auth.uid(), project_id) AND created_by = auth.uid());

CREATE POLICY "ri update owner/admin/creator" ON public.risks_issues
  FOR UPDATE TO authenticated
  USING (
    created_by = auth.uid()
    OR public.is_admin(auth.uid())
    OR EXISTS (SELECT 1 FROM public.projects p WHERE p.id = risks_issues.project_id AND p.owner_id = auth.uid())
  );

CREATE POLICY "ri delete owner/admin/creator" ON public.risks_issues
  FOR DELETE TO authenticated
  USING (
    created_by = auth.uid()
    OR public.is_admin(auth.uid())
    OR EXISTS (SELECT 1 FROM public.projects p WHERE p.id = risks_issues.project_id AND p.owner_id = auth.uid())
  );

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER trg_risks_issues_updated_at
  BEFORE UPDATE ON public.risks_issues
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_risks_issues_project ON public.risks_issues(project_id);
CREATE INDEX idx_risks_issues_module ON public.risks_issues(module_id);
