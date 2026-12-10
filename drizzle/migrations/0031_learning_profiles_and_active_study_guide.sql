CREATE TABLE public.learning_profiles (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  interview_status text NOT NULL CHECK (interview_status IN ('completed', 'skipped')),
  experience text CHECK (experience IN ('beginning', 'regular', 'established')),
  active_recall smallint CHECK (active_recall BETWEEN 0 AND 3),
  spaced_review smallint CHECK (spaced_review BETWEEN 0 AND 3),
  challenges text[] NOT NULL DEFAULT '{}' CHECK (cardinality(challenges) <= 5 AND challenges <@ ARRAY['forgetting', 'consistency', 'passive_reading', 'questions', 'organization']::text[]),
  completed_lessons text[] NOT NULL DEFAULT '{}' CHECK (cardinality(completed_lessons) <= 20),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.learning_profiles TO authenticated;
GRANT ALL ON public.learning_profiles TO service_role;
ALTER TABLE public.learning_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own learning profile" ON public.learning_profiles FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- Existing accounts can open the guide from Settings without an unexpected first-run prompt.
INSERT INTO public.learning_profiles (user_id, interview_status)
SELECT id, 'skipped' FROM auth.users
ON CONFLICT (user_id) DO NOTHING;