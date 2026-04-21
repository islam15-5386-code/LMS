
-- Enums
CREATE TYPE public.app_role AS ENUM ('admin', 'teacher', 'student');
CREATE TYPE public.plan_tier AS ENUM ('starter', 'growth', 'professional');
CREATE TYPE public.lesson_type AS ENUM ('video', 'reading', 'quiz');
CREATE TYPE public.question_type AS ENUM ('mcq', 'true_false');

-- Tenants
CREATE TABLE public.tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  plan plan_tier NOT NULL DEFAULT 'starter',
  primary_color text NOT NULL DEFAULT '#4B49EC',
  logo_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Profiles (one per auth user)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  email text NOT NULL,
  display_name text NOT NULL,
  avatar_url text,
  bio text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- User roles (separate table — RBAC)
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);

-- Security definer helpers
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.get_user_tenant(_user_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT tenant_id FROM public.profiles WHERE id = _user_id LIMIT 1
$$;

-- Courses
CREATE TABLE public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  cover_url text,
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Modules
CREATE TABLE public.modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Lessons
CREATE TABLE public.lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  module_id uuid NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  title text NOT NULL,
  type lesson_type NOT NULL DEFAULT 'video',
  content text,
  video_url text,
  duration_min int NOT NULL DEFAULT 0,
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Quizzes
CREATE TABLE public.quizzes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  source_filename text,
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Quiz questions
CREATE TABLE public.quiz_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  type question_type NOT NULL,
  prompt text NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  correct_index int NOT NULL DEFAULT 0,
  position int NOT NULL DEFAULT 0
);

-- Enrollments
CREATE TABLE public.enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (course_id, student_id)
);

-- Auto-create tenant + profile + admin role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_tenant_id uuid;
  v_tenant_name text;
  v_slug text;
  v_role app_role;
  v_display text;
BEGIN
  v_tenant_name := COALESCE(NEW.raw_user_meta_data->>'tenant_name', split_part(NEW.email, '@', 1) || '''s Academy');
  v_display := COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1));
  v_role := COALESCE((NEW.raw_user_meta_data->>'role')::app_role, 'admin');
  v_slug := lower(regexp_replace(v_tenant_name, '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substr(NEW.id::text, 1, 6);

  -- If joining existing tenant, use its id
  IF NEW.raw_user_meta_data->>'tenant_id' IS NOT NULL THEN
    v_tenant_id := (NEW.raw_user_meta_data->>'tenant_id')::uuid;
  ELSE
    INSERT INTO public.tenants (name, slug) VALUES (v_tenant_name, v_slug) RETURNING id INTO v_tenant_id;
  END IF;

  INSERT INTO public.profiles (id, tenant_id, email, display_name)
  VALUES (NEW.id, v_tenant_id, NEW.email, v_display);

  INSERT INTO public.user_roles (user_id, tenant_id, role) VALUES (NEW.id, v_tenant_id, v_role);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enable RLS
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;

-- Tenants: members can view their tenant; admins update
CREATE POLICY "tenant_select_own" ON public.tenants FOR SELECT TO authenticated
  USING (id = public.get_user_tenant(auth.uid()));
CREATE POLICY "tenant_update_admin" ON public.tenants FOR UPDATE TO authenticated
  USING (id = public.get_user_tenant(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

-- Profiles
CREATE POLICY "profile_select_same_tenant" ON public.profiles FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant(auth.uid()));
CREATE POLICY "profile_update_self" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid());

-- User roles: viewable in same tenant, only admins manage
CREATE POLICY "roles_select_same_tenant" ON public.user_roles FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant(auth.uid()));
CREATE POLICY "roles_admin_manage" ON public.user_roles FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant(auth.uid()) AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (tenant_id = public.get_user_tenant(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

-- Courses: viewable to tenant; teachers/admins manage
CREATE POLICY "courses_select" ON public.courses FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant(auth.uid()));
CREATE POLICY "courses_manage" ON public.courses FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant(auth.uid()) AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'teacher')))
  WITH CHECK (tenant_id = public.get_user_tenant(auth.uid()) AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'teacher')));

-- Modules
CREATE POLICY "modules_select" ON public.modules FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant(auth.uid()));
CREATE POLICY "modules_manage" ON public.modules FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant(auth.uid()) AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'teacher')))
  WITH CHECK (tenant_id = public.get_user_tenant(auth.uid()) AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'teacher')));

-- Lessons
CREATE POLICY "lessons_select" ON public.lessons FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant(auth.uid()));
CREATE POLICY "lessons_manage" ON public.lessons FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant(auth.uid()) AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'teacher')))
  WITH CHECK (tenant_id = public.get_user_tenant(auth.uid()) AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'teacher')));

-- Quizzes
CREATE POLICY "quizzes_select" ON public.quizzes FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant(auth.uid()));
CREATE POLICY "quizzes_manage" ON public.quizzes FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant(auth.uid()) AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'teacher')))
  WITH CHECK (tenant_id = public.get_user_tenant(auth.uid()) AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'teacher')));

-- Quiz questions
CREATE POLICY "qq_select" ON public.quiz_questions FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant(auth.uid()));
CREATE POLICY "qq_manage" ON public.quiz_questions FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant(auth.uid()) AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'teacher')))
  WITH CHECK (tenant_id = public.get_user_tenant(auth.uid()) AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'teacher')));

-- Enrollments
CREATE POLICY "enroll_select" ON public.enrollments FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant(auth.uid()));
CREATE POLICY "enroll_self" ON public.enrollments FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant(auth.uid()) AND student_id = auth.uid());
CREATE POLICY "enroll_admin_manage" ON public.enrollments FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant(auth.uid()) AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'teacher')))
  WITH CHECK (tenant_id = public.get_user_tenant(auth.uid()) AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'teacher')));
