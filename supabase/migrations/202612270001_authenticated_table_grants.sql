-- PostgREST needs SQL privileges before Row Level Security policies can apply.
-- Keep these grants broad enough for the application API; RLS remains the
-- row-level boundary for garages, sellers, and administrators.
grant usage on schema public to authenticated;

grant select, insert, update on table
  public.organizations,
  public.profiles,
  public.seller_profiles,
  public.part_requests,
  public.request_matches,
  public.offers,
  public.request_photos,
  public.request_events
to authenticated;

grant usage, select on all sequences in schema public to authenticated;
