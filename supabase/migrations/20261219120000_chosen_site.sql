-- Free covers one site. When Pro ends, the owner's chosen site stays on and the others pause.
-- Which one is on is worked out from this and the plan (src/lib/active-site.ts), so going back
-- to Pro turns every site on again without changing a row.
alter table public.sites add column chosen_at timestamptz;

grant update (chosen_at) on table public.sites to authenticated;
