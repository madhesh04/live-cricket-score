-- Earlier policies let any signed-in account write all match data.
-- Replace every write policy on these tables with an admin-only one.
-- Public read policies are left as they are.
DO $$
DECLARE t text; p record;
BEGIN
  FOREACH t IN ARRAY ARRAY['teams','players','matches','ball_events','tournaments','tournament_teams'] LOOP
    FOR p IN SELECT policyname FROM pg_policies
             WHERE schemaname = 'public' AND tablename = t AND cmd <> 'SELECT' LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, t);
    END LOOP;

    EXECUTE format('CREATE POLICY "Admins can insert" ON public.%I FOR INSERT TO authenticated
      WITH CHECK (public.has_role(auth.uid(), ''admin''))', t);
    EXECUTE format('CREATE POLICY "Admins can update" ON public.%I FOR UPDATE TO authenticated
      USING (public.has_role(auth.uid(), ''admin''))
      WITH CHECK (public.has_role(auth.uid(), ''admin''))', t);
    EXECUTE format('CREATE POLICY "Admins can delete" ON public.%I FOR DELETE TO authenticated
      USING (public.has_role(auth.uid(), ''admin''))', t);
  END LOOP;
END $$;
