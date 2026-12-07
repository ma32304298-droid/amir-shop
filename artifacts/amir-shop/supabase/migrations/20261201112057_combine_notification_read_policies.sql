-- Combine customer/admin notification SELECT access to avoid duplicate permissive SELECT policies.
drop policy if exists "Admins can manage notifications" on public.notifications;
drop policy if exists "Customers read own notifications" on public.notifications;
create policy "Customers and admins read notifications"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "Admins insert notifications"
  on public.notifications for insert to authenticated
  with check ((select private.is_admin()));
create policy "Admins update notifications"
  on public.notifications for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete notifications"
  on public.notifications for delete to authenticated
  using ((select private.is_admin()));
