do $$
begin
  begin
    drop policy if exists "shejire_update_own" on public.shejire;
  exception when undefined_object then null;
  end;

  begin
    create policy "shejire_update_own" on public.shejire
      for update
      to authenticated
      using (auth.uid()::text = userid or userid is null)
      with check (auth.uid()::text = userid);
  exception when duplicate_object then null;
  end;
end $$;

