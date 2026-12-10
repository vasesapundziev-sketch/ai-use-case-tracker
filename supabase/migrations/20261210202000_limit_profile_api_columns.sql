-- Apply to a hosted project after deploying the client that selects the columns below.
-- The demo manager can read author names through RLS, while Auth keeps account emails private.
revoke select on table public.profiles from authenticated;
grant select (id, full_name, role, department_id) on table public.profiles to authenticated;
