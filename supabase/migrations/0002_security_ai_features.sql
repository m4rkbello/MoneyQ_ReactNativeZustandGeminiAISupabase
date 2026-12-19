-- MoneyQ 0002: MPIN flags, settings, notifications, AI quota, tags, rules,
-- receipts, snapshots, audit log, budget alerts, reporting views.
-- Safe to re-run (idempotent). Run in the Supabase SQL editor or `supabase db push`.

----------------------------------------------------------------------
-- helpers
----------------------------------------------------------------------
create or replace function set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

----------------------------------------------------------------------
-- profiles: a few extra columns
----------------------------------------------------------------------
alter table profiles add column if not exists avatar_url text;
alter table profiles add column if not exists monthly_income numeric check (monthly_income >= 0);
alter table profiles add column if not exists onboarding_done boolean not null default false;

----------------------------------------------------------------------
-- user_security: NON-SECRET flags only. The PIN hash stays on the device.
----------------------------------------------------------------------
create table if not exists user_security (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  mpin_enabled boolean not null default false,
  biometric_enabled boolean not null default false,
  pin_set_at timestamptz,
  updated_at timestamptz not null default now()
);

----------------------------------------------------------------------
-- user_settings
----------------------------------------------------------------------
create table if not exists user_settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  ai_enabled boolean not null default true,
  ai_daily_limit int not null default 20 check (ai_daily_limit between 1 and 200),
  budget_alert_pct int not null default 80 check (budget_alert_pct between 1 and 100),
  daily_reminder boolean not null default false,
  reminder_time time not null default '20:00',
  week_starts_on smallint not null default 1 check (week_starts_on between 0 and 6),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_security_updated on user_security;
create trigger trg_user_security_updated before update on user_security
  for each row execute function set_updated_at();
drop trigger if exists trg_user_settings_updated on user_settings;
create trigger trg_user_settings_updated before update on user_settings
  for each row execute function set_updated_at();

----------------------------------------------------------------------
-- notifications (in-app inbox)
----------------------------------------------------------------------
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('budget_alert','goal','debt_due','bill_due','insight','security','system')),
  title text not null,
  body text,
  data jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_unread_idx
  on notifications (user_id, created_at desc) where read_at is null;

----------------------------------------------------------------------
-- ai_usage: daily quota so the Gemini free tier is never exhausted by one user
----------------------------------------------------------------------
create table if not exists ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date,
  feature text not null,
  calls int not null default 0,
  primary key (user_id, day, feature)
);

-- Atomically count a call; returns false when the user's daily limit is reached.
create or replace function consume_ai_quota(p_user uuid, p_feature text, p_default_limit int default 20)
returns boolean language plpgsql security definer set search_path = public as $$
declare lim int; used int;
begin
  select coalesce((select ai_daily_limit from user_settings where user_id = p_user), p_default_limit) into lim;
  if exists (select 1 from user_settings where user_id = p_user and not ai_enabled) then
    return false;
  end if;
  select coalesce(sum(calls), 0) into used from ai_usage where user_id = p_user and day = current_date;
  if used >= lim then return false; end if;
  insert into ai_usage (user_id, day, feature, calls) values (p_user, current_date, p_feature, 1)
  on conflict (user_id, day, feature) do update set calls = ai_usage.calls + 1;
  return true;
end $$;
revoke execute on function consume_ai_quota(uuid, text, int) from public, anon, authenticated;
grant execute on function consume_ai_quota(uuid, text, int) to service_role;

----------------------------------------------------------------------
-- category_rules: "jollibee" -> Food (used before calling AI = free & instant)
----------------------------------------------------------------------
create table if not exists category_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null references categories(id) on delete cascade,
  keyword text not null check (length(trim(keyword)) > 0),
  created_at timestamptz not null default now()
);
create unique index if not exists category_rules_kw_idx on category_rules (user_id, lower(keyword));

----------------------------------------------------------------------
-- tags
----------------------------------------------------------------------
create table if not exists tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now()
);
create unique index if not exists tags_name_idx on tags (user_id, lower(name));

create table if not exists transaction_tags (
  transaction_id uuid not null references transactions(id) on delete cascade,
  tag_id uuid not null references tags(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  primary key (transaction_id, tag_id)
);

----------------------------------------------------------------------
-- receipts
----------------------------------------------------------------------
create table if not exists transaction_attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  transaction_id uuid references transactions(id) on delete cascade,
  storage_path text not null,
  mime text,
  ocr jsonb,
  created_at timestamptz not null default now()
);
create index if not exists attachments_tx_idx on transaction_attachments (transaction_id);

insert into storage.buckets (id, name, public) values ('receipts', 'receipts', false)
on conflict (id) do nothing;

drop policy if exists receipts_own on storage.objects;
create policy receipts_own on storage.objects for all to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);

----------------------------------------------------------------------
-- balance_snapshots: net-worth trend
----------------------------------------------------------------------
create table if not exists balance_snapshots (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date,
  total numeric not null,
  primary key (user_id, day)
);

create or replace function take_balance_snapshots() returns void
language sql security definer set search_path = public as $$
  insert into balance_snapshots (user_id, day, total)
  select user_id, current_date, sum(balance) from v_account_balances_all group by user_id
  on conflict (user_id, day) do update set total = excluded.total;
$$;
revoke execute on function take_balance_snapshots() from public, anon, authenticated;

----------------------------------------------------------------------
-- audit_logs (+ triggers)
----------------------------------------------------------------------
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  table_name text not null,
  record_id uuid,
  action text not null check (action in ('INSERT','UPDATE','DELETE')),
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_user_idx on audit_logs (user_id, created_at desc);

create or replace function audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
declare uid uuid; rid uuid;
begin
  if tg_op = 'DELETE' then uid := old.user_id; rid := old.id;
  else uid := new.user_id; rid := new.id; end if;
  insert into audit_logs (user_id, table_name, record_id, action, old_data, new_data)
  values (uid, tg_table_name, rid, tg_op,
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return null;
end $$;

do $$ declare t text; begin
  foreach t in array array['transactions','accounts','categories','budgets','goals',
    'goal_contributions','debts','debt_payments','recurring_transactions'] loop
    execute format('drop trigger if exists trg_audit on %I', t);
    execute format('create trigger trg_audit after insert or update or delete on %I
                    for each row execute function audit_row()', t);
  end loop;
end $$;

----------------------------------------------------------------------
-- budget alerts: notify once at alert_pct and once at 100% each month
----------------------------------------------------------------------
create or replace function notify_budget_threshold() returns trigger
language plpgsql security definer set search_path = public as $$
declare b record; pct int; spent numeric; lvl int; m text := to_char(new.occurred_on, 'YYYY-MM');
begin
  if new.type <> 'expense' or new.category_id is null then return new; end if;
  select b2.id, b2.monthly_limit, c.name into b from budgets b2
    join categories c on c.id = b2.category_id
    where b2.user_id = new.user_id and b2.category_id = new.category_id limit 1;
  if not found then return new; end if;

  select coalesce((select budget_alert_pct from user_settings where user_id = new.user_id), 80) into pct;
  select coalesce(sum(amount), 0) into spent from transactions
    where user_id = new.user_id and category_id = new.category_id and type = 'expense'
      and date_trunc('month', occurred_on) = date_trunc('month', new.occurred_on);

  lvl := case when spent >= b.monthly_limit then 100
              when spent >= b.monthly_limit * pct / 100.0 then pct else 0 end;
  if lvl = 0 then return new; end if;

  if not exists (select 1 from notifications where user_id = new.user_id and kind = 'budget_alert'
      and data->>'budget_id' = b.id::text and data->>'month' = m and (data->>'level')::int >= lvl) then
    insert into notifications (user_id, kind, title, body, data) values (
      new.user_id, 'budget_alert',
      case when lvl = 100 then b.name || ' budget exceeded' else b.name || ' budget at ' || lvl || '%' end,
      'Spent ' || round(spent) || ' of ' || round(b.monthly_limit) || ' this month.',
      jsonb_build_object('budget_id', b.id, 'month', m, 'level', lvl));
  end if;
  return new;
end $$;
drop trigger if exists trg_budget_alert on transactions;
create trigger trg_budget_alert after insert on transactions
  for each row execute function notify_budget_threshold();

----------------------------------------------------------------------
-- RLS for all new tables
----------------------------------------------------------------------
do $$ declare t text; begin
  foreach t in array array['user_security','user_settings','notifications','category_rules',
    'tags','transaction_tags','transaction_attachments'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists own on %I', t);
    execute format('create policy own on %I for all to authenticated
      using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
  -- read-only for the client; written by triggers / edge functions
  foreach t in array array['ai_usage','balance_snapshots','audit_logs'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists own_read on %I', t);
    execute format('create policy own_read on %I for select to authenticated using (user_id = auth.uid())', t);
  end loop;
end $$;

-- stop a user pointing a rule / tag link at someone else's rows
drop policy if exists own on category_rules;
create policy own on category_rules for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists
    (select 1 from categories c where c.id = category_id and c.user_id = auth.uid()));
drop policy if exists own on transaction_tags;
create policy own on transaction_tags for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid()
    and exists (select 1 from transactions x where x.id = transaction_id and x.user_id = auth.uid())
    and exists (select 1 from tags g where g.id = tag_id and g.user_id = auth.uid()));

-- audit_logs / notifications may only be edited by the owner in limited ways
revoke insert, update, delete on audit_logs, ai_usage, balance_snapshots from authenticated, anon;

----------------------------------------------------------------------
-- reporting views (security_invoker => RLS applies)
----------------------------------------------------------------------
drop view if exists v_goal_progress;
create view v_goal_progress with (security_invoker = true) as
select g.id, g.user_id, g.name, g.target, g.due_on,
  coalesce(sum(c.amount), 0) as saved,
  case when g.target > 0 then least(100, round(coalesce(sum(c.amount),0) / g.target * 100, 1)) else 0 end as pct
from goals g left join goal_contributions c on c.goal_id = g.id
group by g.id;

drop view if exists v_debt_status;
create view v_debt_status with (security_invoker = true) as
select d.id, d.user_id, d.person, d.direction, d.principal, d.due_on,
  coalesce(sum(p.amount), 0) as paid,
  greatest(d.principal - coalesce(sum(p.amount), 0), 0) as remaining
from debts d left join debt_payments p on p.debt_id = d.id
group by d.id;

-- one row per day: the app rolls this up to week / month / year / all
drop view if exists v_daily_summary;
create view v_daily_summary with (security_invoker = true) as
select user_id, occurred_on as day,
  coalesce(sum(amount) filter (where type = 'income'), 0) as income,
  coalesce(sum(amount) filter (where type = 'expense'), 0) as expense
from transactions group by 1, 2;

-- same as v_account_balances but usable from security-definer jobs (no RLS context)
create or replace view v_account_balances_all as
select a.user_id, a.id, a.opening_balance + coalesce(sum(case
  when t.type = 'income' then t.amount
  when t.type = 'transfer' and t.to_account_id = a.id then t.amount
  else -t.amount end), 0) as balance
from accounts a left join transactions t on a.id in (t.account_id, t.to_account_id)
group by a.id;
revoke all on v_account_balances_all from anon, authenticated;

----------------------------------------------------------------------
-- new-user bootstrap: settings, security row, richer default categories + Cash account
----------------------------------------------------------------------
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id) values (new.id) on conflict do nothing;
  insert into user_settings (user_id) values (new.id) on conflict do nothing;
  insert into user_security (user_id) values (new.id) on conflict do nothing;
  insert into accounts (user_id, name, type) values (new.id, 'Cash', 'cash');
  insert into categories (user_id, name, kind) values
    (new.id,'Salary','income'), (new.id,'Other income','income'),
    (new.id,'Food','expense'), (new.id,'Transport','expense'), (new.id,'Bills','expense'),
    (new.id,'Shopping','expense'), (new.id,'Health','expense'),
    (new.id,'Entertainment','expense'), (new.id,'Education','expense');
  return new;
end $$;

-- backfill existing users
insert into user_settings (user_id) select id from profiles on conflict do nothing;
insert into user_security (user_id) select id from profiles on conflict do nothing;

----------------------------------------------------------------------
-- realtime for the in-app inbox
----------------------------------------------------------------------
do $$ begin
  alter publication supabase_realtime add table notifications;
exception when duplicate_object then null; end $$;

-- OPTIONAL (enable pg_cron first): daily snapshot + recurring transactions
-- select cron.schedule('moneyq-snapshots', '5 16 * * *', 'select take_balance_snapshots()');
-- select cron.schedule('moneyq-recurring',  '10 16 * * *', 'select run_recurring()');
