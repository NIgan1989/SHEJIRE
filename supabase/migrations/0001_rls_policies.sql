do $$
begin
  begin
    create policy "shejire_select_public" on public.shejire
      for select
      using (true);
  exception when duplicate_object then null;
  end;

  begin
    create policy "shejire_insert_own" on public.shejire
      for insert
      to authenticated
      with check (auth.uid()::text = userid);
  exception when duplicate_object then null;
  end;

  begin
    create policy "shejire_update_own" on public.shejire
      for update
      to authenticated
      using (auth.uid()::text = userid)
      with check (auth.uid()::text = userid);
  exception when duplicate_object then null;
  end;

  begin
    create policy "shejire_delete_own" on public.shejire
      for delete
      to authenticated
      using (auth.uid()::text = userid);
  exception when duplicate_object then null;
  end;

  begin
    create policy "users_select_public" on public.users
      for select
      using (true);
  exception when duplicate_object then null;
  end;

  begin
    create policy "users_insert_own" on public.users
      for insert
      to authenticated
      with check (auth.uid()::text = id);
  exception when duplicate_object then null;
  end;

  begin
    create policy "users_update_own" on public.users
      for update
      to authenticated
      using (auth.uid()::text = id)
      with check (auth.uid()::text = id);
  exception when duplicate_object then null;
  end;
end $$;

