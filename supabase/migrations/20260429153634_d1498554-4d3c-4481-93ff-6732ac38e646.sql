CREATE TABLE public.studio_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  studio_name TEXT NOT NULL DEFAULT 'My Studio',
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_by UUID
);

ALTER TABLE public.studio_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "settings_select_authenticated" ON public.studio_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "settings_insert_authenticated" ON public.studio_settings FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "settings_update_authenticated" ON public.studio_settings FOR UPDATE TO authenticated USING (true);
CREATE POLICY "settings_delete_admin" ON public.studio_settings FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

INSERT INTO public.studio_settings (studio_name) VALUES ('My Studio');