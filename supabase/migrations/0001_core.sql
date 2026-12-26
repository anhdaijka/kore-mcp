-- KoreMCP v2 — Lean Core Kernel Schema (0001_core.sql)
-- Zero-trust multi-workspace RLS with non-recursive SECURITY DEFINER helper.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

CREATE TYPE public.workspace_type AS ENUM ('personal', 'shared');
CREATE TYPE public.workspace_role AS ENUM ('owner', 'editor', 'viewer');

-- =========================================================
-- Core Identity & Workspaces
-- =========================================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  timezone TEXT NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  locale TEXT NOT NULL DEFAULT 'en-US',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  type public.workspace_type NOT NULL DEFAULT 'personal',
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.workspace_members (
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.workspace_role NOT NULL DEFAULT 'viewer',
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, user_id)
);
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;

-- Non-recursive RLS helper (NEVER query workspace_members recursively inside policies)
CREATE OR REPLACE FUNCTION public.has_workspace_role(
  p_workspace_id UUID,
  p_min_role public.workspace_role DEFAULT 'viewer'
) RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspace_members wm
    WHERE wm.workspace_id = p_workspace_id
      AND wm.user_id = auth.uid()
      AND (CASE wm.role WHEN 'owner' THEN 3 WHEN 'editor' THEN 2 ELSE 1 END)
          >= (CASE p_min_role WHEN 'owner' THEN 3 WHEN 'editor' THEN 2 ELSE 1 END)
  );
$$;

-- Signup trigger: create profile + default personal workspace
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_workspace_id UUID;
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)));

  INSERT INTO public.workspaces (name, slug, type, owner_id)
  VALUES ('Personal', 'personal-' || left(NEW.id::text, 8), 'personal', NEW.id)
  RETURNING id INTO v_workspace_id;

  INSERT INTO public.workspace_members (workspace_id, user_id, role)
  VALUES (v_workspace_id, NEW.id, 'owner');

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =========================================================
-- Workspace Config & Skills
-- =========================================================
CREATE TABLE public.workspace_configs (
  workspace_id UUID PRIMARY KEY REFERENCES public.workspaces(id) ON DELETE CASCADE,
  os_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  mcp_registry JSONB NOT NULL DEFAULT '{}'::jsonb,
  agents_md TEXT,
  user_md TEXT,
  dock_layout JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.workspace_configs ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.workspace_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  trigger_hint TEXT,
  markdown_body TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, slug)
);
ALTER TABLE public.workspace_skills ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- User AI Providers & Scoped MCP Access Tokens
-- =========================================================
CREATE TABLE public.user_ai_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider_type TEXT NOT NULL,
  label TEXT NOT NULL,
  base_url TEXT,
  vault_secret_id UUID,
  key_last4 TEXT,
  cached_models JSONB NOT NULL DEFAULT '[]'::jsonb,
  models_cached_at TIMESTAMPTZ,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.user_ai_providers ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.mcp_access_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  token_hash TEXT UNIQUE NOT NULL,
  token_prefix TEXT NOT NULL,
  allowed_profile TEXT NOT NULL DEFAULT 'daily_review',
  permission_mode TEXT NOT NULL CHECK (permission_mode IN ('read_only', 'propose_write')) DEFAULT 'read_only',
  expires_at TIMESTAMPTZ,
  last_used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.mcp_access_tokens ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.mcp_server_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  namespace TEXT NOT NULL,
  display_name TEXT NOT NULL,
  transport TEXT NOT NULL CHECK (transport IN ('remote_http', 'rest_wrapper', 'bridge_http')),
  endpoint_url TEXT,
  original_app_url TEXT,
  vault_secret_id UUID,
  default_read_only BOOLEAN NOT NULL DEFAULT true,
  cached_tools JSONB NOT NULL DEFAULT '[]'::jsonb,
  tools_cached_at TIMESTAMPTZ,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, namespace)
);
ALTER TABLE public.mcp_server_connections ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- Capture Inbox, Approval Gate & Immutable Audit Log
-- =========================================================
CREATE TABLE public.capture_inbox (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  source_channel TEXT NOT NULL DEFAULT 'spotlight',
  raw_text TEXT NOT NULL,
  media_storage_path TEXT,
  parsed_intent JSONB,
  status TEXT NOT NULL CHECK (status IN ('new', 'triaged', 'archived')) DEFAULT 'new',
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.capture_inbox ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.pending_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  requested_by UUID NOT NULL REFERENCES auth.users(id),
  source_channel TEXT NOT NULL DEFAULT 'pet_chat',
  tool_name TEXT NOT NULL,
  target_app_id TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  human_summary TEXT NOT NULL,
  diff_preview JSONB,
  status TEXT NOT NULL CHECK (status IN ('awaiting_approval', 'approved', 'rejected', 'executed', 'failed', 'expired')) DEFAULT 'awaiting_approval',
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  execution_result JSONB,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '7 days'),
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.pending_actions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.tool_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES auth.users(id),
  client_type TEXT NOT NULL DEFAULT 'web_spa',
  mcp_token_id UUID REFERENCES public.mcp_access_tokens(id) ON DELETE SET NULL,
  tool_name TEXT NOT NULL,
  arguments_redacted JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL,
  latency_ms INTEGER,
  pending_action_id UUID REFERENCES public.pending_actions(id) ON DELETE SET NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.tool_audit_logs ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- Memory, Cross-App Entity Links & Chat History
-- =========================================================
CREATE TABLE public.memory_facts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'general',
  fact_text TEXT NOT NULL,
  confidence NUMERIC(3,2) NOT NULL DEFAULT 0.80,
  embedding vector(1536),
  fts tsvector GENERATED ALWAYS AS (to_tsvector('english', fact_text)) STORED,
  status TEXT NOT NULL CHECK (status IN ('proposed', 'active', 'superseded')) DEFAULT 'proposed',
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.memory_facts ENABLE ROW LEVEL SECURITY;
CREATE INDEX memory_facts_fts_idx ON public.memory_facts USING gin(fts);

CREATE TABLE public.entity_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  source_app TEXT NOT NULL,
  source_type TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  target_app TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_ref TEXT NOT NULL,
  relation TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.entity_links ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'New Session',
  active_profile TEXT NOT NULL DEFAULT 'daily_review',
  model_id TEXT,
  reasoning_effort TEXT,
  rolling_summary TEXT,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES public.chat_sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system', 'tool')),
  content TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- RLS Policies (Non-recursive via public.has_workspace_role)
-- =========================================================
CREATE POLICY profiles_self_select ON public.profiles FOR SELECT USING (id = auth.uid());
CREATE POLICY profiles_self_update ON public.profiles FOR UPDATE USING (id = auth.uid());

CREATE POLICY workspaces_select ON public.workspaces FOR SELECT USING (public.has_workspace_role(id, 'viewer'));
CREATE POLICY workspaces_insert ON public.workspaces FOR INSERT WITH CHECK (owner_id = auth.uid());
CREATE POLICY workspaces_update ON public.workspaces FOR UPDATE USING (public.has_workspace_role(id, 'owner'));
CREATE POLICY workspaces_delete ON public.workspaces FOR DELETE USING (public.has_workspace_role(id, 'owner'));

CREATE POLICY workspace_members_select ON public.workspace_members FOR SELECT USING (public.has_workspace_role(workspace_id, 'viewer'));
CREATE POLICY workspace_members_manage ON public.workspace_members FOR ALL USING (public.has_workspace_role(workspace_id, 'owner')) WITH CHECK (public.has_workspace_role(workspace_id, 'owner'));

CREATE POLICY workspace_configs_select ON public.workspace_configs FOR SELECT USING (public.has_workspace_role(workspace_id, 'viewer'));
CREATE POLICY workspace_configs_write ON public.workspace_configs FOR ALL USING (public.has_workspace_role(workspace_id, 'owner')) WITH CHECK (public.has_workspace_role(workspace_id, 'owner'));

CREATE POLICY workspace_skills_select ON public.workspace_skills FOR SELECT USING (public.has_workspace_role(workspace_id, 'viewer'));
CREATE POLICY workspace_skills_write ON public.workspace_skills FOR ALL USING (public.has_workspace_role(workspace_id, 'editor')) WITH CHECK (public.has_workspace_role(workspace_id, 'editor'));

CREATE POLICY user_ai_providers_owner ON public.user_ai_providers FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY mcp_tokens_select ON public.mcp_access_tokens FOR SELECT USING (public.has_workspace_role(workspace_id, 'viewer') AND user_id = auth.uid());
CREATE POLICY mcp_tokens_write ON public.mcp_access_tokens FOR ALL USING (public.has_workspace_role(workspace_id, 'editor') AND user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY mcp_connections_select ON public.mcp_server_connections FOR SELECT USING (public.has_workspace_role(workspace_id, 'viewer'));
CREATE POLICY mcp_connections_write ON public.mcp_server_connections FOR ALL USING (public.has_workspace_role(workspace_id, 'owner')) WITH CHECK (public.has_workspace_role(workspace_id, 'owner'));

CREATE POLICY capture_inbox_select ON public.capture_inbox FOR SELECT USING (public.has_workspace_role(workspace_id, 'viewer'));
CREATE POLICY capture_inbox_write ON public.capture_inbox FOR ALL USING (public.has_workspace_role(workspace_id, 'editor')) WITH CHECK (public.has_workspace_role(workspace_id, 'editor'));

CREATE POLICY pending_actions_select ON public.pending_actions FOR SELECT USING (public.has_workspace_role(workspace_id, 'viewer'));
CREATE POLICY pending_actions_insert ON public.pending_actions FOR INSERT WITH CHECK (public.has_workspace_role(workspace_id, 'editor'));
CREATE POLICY pending_actions_update ON public.pending_actions FOR UPDATE USING (public.has_workspace_role(workspace_id, 'owner'));

-- Append-only audit log: SELECT + INSERT allowed; UPDATE & DELETE denied by omission
CREATE POLICY tool_audit_logs_select ON public.tool_audit_logs FOR SELECT USING (public.has_workspace_role(workspace_id, 'viewer'));
CREATE POLICY tool_audit_logs_insert ON public.tool_audit_logs FOR INSERT WITH CHECK (public.has_workspace_role(workspace_id, 'editor'));

CREATE POLICY memory_facts_select ON public.memory_facts FOR SELECT USING (public.has_workspace_role(workspace_id, 'viewer'));
CREATE POLICY memory_facts_write ON public.memory_facts FOR ALL USING (public.has_workspace_role(workspace_id, 'editor')) WITH CHECK (public.has_workspace_role(workspace_id, 'editor'));

CREATE POLICY entity_links_select ON public.entity_links FOR SELECT USING (public.has_workspace_role(workspace_id, 'viewer'));
CREATE POLICY entity_links_write ON public.entity_links FOR ALL USING (public.has_workspace_role(workspace_id, 'editor')) WITH CHECK (public.has_workspace_role(workspace_id, 'editor'));

CREATE POLICY chat_sessions_select ON public.chat_sessions FOR SELECT USING (public.has_workspace_role(workspace_id, 'viewer'));
CREATE POLICY chat_sessions_write ON public.chat_sessions FOR ALL USING (public.has_workspace_role(workspace_id, 'editor')) WITH CHECK (public.has_workspace_role(workspace_id, 'editor'));

CREATE POLICY chat_messages_select ON public.chat_messages FOR SELECT USING (public.has_workspace_role(workspace_id, 'viewer'));
CREATE POLICY chat_messages_write ON public.chat_messages FOR ALL USING (public.has_workspace_role(workspace_id, 'editor')) WITH CHECK (public.has_workspace_role(workspace_id, 'editor'));
