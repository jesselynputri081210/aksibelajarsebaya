create table if not exists public.cms_sections (
 id uuid primary key default gen_random_uuid(),
 parent_id uuid references public.cms_sections(id) on delete set null,
 title text not null check (char_length(trim(title)) between 2 and 100),
 slug text not null unique, description text,
 sort_order integer not null default 0, is_visible boolean not null default true,
 status text not null default 'published' check (status in ('draft','published','archived')),
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.cms_content_blocks (
 id uuid primary key default gen_random_uuid(),
 section_id uuid references public.cms_sections(id) on delete cascade,
 title text not null check (char_length(trim(title)) between 1 and 160),
 block_type text not null check (block_type in ('text','youtube','pdf','slides','external_link','external_game','image','download','embed','quiz','divider')),
 body jsonb not null default '{}'::jsonb,
 sort_order integer not null default 0,
 status text not null default 'draft' check (status in ('draft','published','archived')),
 is_visible boolean not null default true, publish_at timestamptz, published_at timestamptz,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists cms_content_blocks_section_sort_idx on public.cms_content_blocks(section_id,sort_order);
create index if not exists cms_content_blocks_public_idx on public.cms_content_blocks(status,is_visible,publish_at);
create table if not exists public.cms_audit_logs (
 id bigint generated always as identity primary key,
 actor_id uuid references auth.users(id) on delete set null,
 action text not null, entity_type text not null, entity_id uuid,
 details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
alter table public.cms_sections enable row level security;
alter table public.cms_content_blocks enable row level security;
alter table public.cms_audit_logs enable row level security;
drop policy if exists cms_sections_public_read on public.cms_sections;
create policy cms_sections_public_read on public.cms_sections for select to anon,authenticated using ((status='published' and is_visible) or (select private.is_abs_admin()));
drop policy if exists cms_sections_admin_write on public.cms_sections;
create policy cms_sections_admin_write on public.cms_sections for all to authenticated using ((select private.is_abs_admin())) with check ((select private.is_abs_admin()));
drop policy if exists cms_blocks_public_read on public.cms_content_blocks;
create policy cms_blocks_public_read on public.cms_content_blocks for select to anon,authenticated using (((status='published' and is_visible and (publish_at is null or publish_at<=now()) and exists(select 1 from public.cms_sections s where s.id=section_id and s.status='published' and s.is_visible)) or (select private.is_abs_admin())));
drop policy if exists cms_blocks_admin_write on public.cms_content_blocks;
create policy cms_blocks_admin_write on public.cms_content_blocks for all to authenticated using ((select private.is_abs_admin())) with check ((select private.is_abs_admin()));
drop policy if exists cms_audit_admin_read on public.cms_audit_logs;
create policy cms_audit_admin_read on public.cms_audit_logs for select to authenticated using ((select private.is_abs_admin()));
drop policy if exists cms_audit_admin_insert on public.cms_audit_logs;
create policy cms_audit_admin_insert on public.cms_audit_logs for insert to authenticated with check ((select private.is_abs_admin()));
grant select on public.cms_sections, public.cms_content_blocks to anon,authenticated;
grant insert,update,delete on public.cms_sections, public.cms_content_blocks to authenticated;
grant select,insert on public.cms_audit_logs to authenticated;
-- Remove legacy duplicate CMS policies and redundant index detected during post-migration checks.
drop policy if exists cms_sections_read on public.cms_sections;
drop policy if exists cms_blocks_read on public.cms_content_blocks;
drop index if exists public.cms_blocks_section_order_idx;
