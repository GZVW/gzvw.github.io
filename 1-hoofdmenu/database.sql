-- Hoofdmenu GZVW: agenda en meldingen
-- Plak dit hele bestand in Supabase > SQL Editor en klik op Run.
-- Gebruik hetzelfde project als clubrecords en wedstrijdkosten.
-- Je kunt dit veilig nog een keer uitvoeren. Records en bedragen worden niet aangepast.

begin;

do $$ begin
  if to_regprocedure('public.wk_mijn_personen()') is null then
    raise exception 'Voer eerst database.sql van de wedstrijdkosten uit.';
  end if;
end $$;

-- 1. Agenda: elk ingelogd lid mag naam, datum en plaats van alle wedstrijden zien (geen bedragen)
drop policy if exists agenda on public.wk_wedstrijden;
create policy agenda on public.wk_wedstrijden for select to authenticated using (true);

-- 2. Meldingen. Zonder persoon_id is de melding voor iedereen.
create table if not exists public.hm_meldingen (
  id bigint generated always as identity primary key,
  soort text not null check (soort in ('record','kosten')),
  persoon_id bigint references public.wk_personen(id) on delete cascade,
  kosten_id bigint unique references public.wk_kosten(id) on delete cascade,
  record_ref text unique,
  titel text not null,
  tekst text not null,
  gemaakt timestamptz not null default now(),
  check (soort <> 'kosten' or persoon_id is not null)
);
create index if not exists hm_meldingen_gemaakt on public.hm_meldingen (gemaakt desc);

-- Tot waar heeft iemand de meldingen gelezen?
create table if not exists public.hm_gezien (
  user_id uuid primary key references auth.users(id) on delete cascade,
  tot timestamptz not null
);

alter table public.hm_meldingen enable row level security;
alter table public.hm_gezien    enable row level security;
revoke all on public.hm_meldingen, public.hm_gezien from anon, authenticated;
grant select on public.hm_meldingen to authenticated;
grant select, insert, update on public.hm_gezien to authenticated;

drop policy if exists lezen on public.hm_meldingen;
create policy lezen on public.hm_meldingen for select to authenticated
  using (persoon_id is null or persoon_id in (select public.wk_mijn_personen()));
drop policy if exists eigen on public.hm_gezien;
create policy eigen on public.hm_gezien for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 3. Meldingen ontstaan vanzelf. Gaat daarbij iets mis, dan gaat het opslaan zelf gewoon door.
create or replace function public.hm_na_record()
returns trigger language plpgsql security definer set search_path = '' as $$
declare aantal int;
begin
  begin
    if tg_op = 'DELETE' then
      delete from public.hm_meldingen where record_ref in (select o.id::text from oud o);
      return null;
    end if;
    if tg_op = 'INSERT' then
      select count(*) into aantal from nieuw;
      if aantal > 5 then -- grote import: één melding in plaats van honderden
        insert into public.hm_meldingen (soort, titel, tekst)
        values ('record', 'Clubrecords bijgewerkt', aantal || ' records toegevoegd');
      else
        insert into public.hm_meldingen (soort, record_ref, titel, tekst)
        select 'record', n.id::text, 'Nieuw clubrecord',
               n.naam || ': ' || n.afstand || 'm ' || lower(n.slag) || ' in ' || n.tijd || ' (' || n.categorie || ', ' || n.baan || ')'
        from nieuw n;
      end if;
    else -- alleen bij een andere tijd of naam, niet bij het verbeteren van een plaats of datum
      insert into public.hm_meldingen (soort, record_ref, titel, tekst)
      select 'record', n.id::text, 'Nieuw clubrecord',
             n.naam || ': ' || n.afstand || 'm ' || lower(n.slag) || ' in ' || n.tijd || ' (' || n.categorie || ', ' || n.baan || ')'
      from nieuw n join oud o on o.id = n.id
      where (o.tijd::text, o.naam::text) is distinct from (n.tijd::text, n.naam::text)
      on conflict (record_ref) do update set tekst = excluded.tekst, gemaakt = now();
    end if;
  exception when others then raise warning 'Melding niet gemaakt: %', sqlerrm;
  end;
  return null;
end $$;

create or replace function public.hm_na_kosten()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  begin
    if tg_op = 'UPDATE' and new.bedrag = old.bedrag then return null; end if;
    insert into public.hm_meldingen (soort, persoon_id, kosten_id, titel, tekst)
    select 'kosten', new.persoon_id, new.id,
           case when tg_op = 'INSERT' then 'Nieuwe kosten' else 'Kosten gewijzigd' end,
           w.naam || ': € ' || replace(new.bedrag::text, '.', ',')
    from public.wk_wedstrijden w where w.id = new.wedstrijd_id
    on conflict (kosten_id) do update set titel = excluded.titel, tekst = excluded.tekst, gemaakt = now();
  exception when others then raise warning 'Melding niet gemaakt: %', sqlerrm;
  end;
  return null;
end $$;
revoke all on function public.hm_na_record(), public.hm_na_kosten() from public, anon, authenticated;

drop trigger if exists hm_record_nieuw on public.records;
drop trigger if exists hm_record_wijzig on public.records;
drop trigger if exists hm_record_weg on public.records;
drop trigger if exists hm_kosten on public.wk_kosten;
create trigger hm_record_nieuw after insert on public.records
  referencing new table as nieuw for each statement execute function public.hm_na_record();
create trigger hm_record_wijzig after update on public.records
  referencing old table as oud new table as nieuw for each statement execute function public.hm_na_record();
create trigger hm_record_weg after delete on public.records
  referencing old table as oud for each statement execute function public.hm_na_record();
create trigger hm_kosten after insert or update on public.wk_kosten
  for each row execute function public.hm_na_kosten();

commit;
