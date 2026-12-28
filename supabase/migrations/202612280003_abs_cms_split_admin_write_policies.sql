drop policy if exists cms_sections_admin_write on public.cms_sections;
drop policy if exists cms_blocks_admin_write on public.cms_content_blocks;
create policy cms_sections_admin_insert on public.cms_sections for insert to authenticated with check ((select private.is_abs_admin()));
create policy cms_sections_admin_update on public.cms_sections for update to authenticated using ((select private.is_abs_admin())) with check ((select private.is_abs_admin()));
create policy cms_sections_admin_delete on public.cms_sections for delete to authenticated using ((select private.is_abs_admin()));
create policy cms_blocks_admin_insert on public.cms_content_blocks for insert to authenticated with check ((select private.is_abs_admin()));
create policy cms_blocks_admin_update on public.cms_content_blocks for update to authenticated using ((select private.is_abs_admin())) with check ((select private.is_abs_admin()));
create policy cms_blocks_admin_delete on public.cms_content_blocks for delete to authenticated using ((select private.is_abs_admin()));