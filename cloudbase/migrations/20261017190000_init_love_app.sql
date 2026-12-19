-- 情侣小程序数据表初始化
-- 包含：4 张业务表 + 索引 + 情侣关系函数 + 权限 + 行级安全(RLS)

-- 1. 用户资料表（uid 对应 CloudBase Auth 用户 ID）
create table public.profiles (
  uid text primary key default auth.uid(),
  username text unique not null,
  nickname text not null default '',
  couple_code text unique,
  partner_uid text,
  created_at timestamptz not null default now()
);

-- 2. 活动计划表（表格形式的今日计划）
create table public.plans (
  id bigint generated always as identity primary key,
  owner_uid text not null,
  plan_date text not null,
  title text not null default '',
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 3. 早安晚安打卡表
create table public.checkins (
  id bigint generated always as identity primary key,
  uid text not null,
  checkin_type text not null,
  checkin_date text not null,
  message text not null default '',
  created_at timestamptz not null default now()
);

-- 4. 悄悄话表
create table public.whispers (
  id bigint generated always as identity primary key,
  sender_uid text not null,
  receiver_uid text not null,
  content text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 索引
create index idx_plans_owner_date on public.plans(owner_uid, plan_date);
create index idx_checkins_uid_date on public.checkins(uid, checkin_date);
create index idx_whispers_receiver on public.whispers(receiver_uid, created_at);
create index idx_profiles_partner on public.profiles(partner_uid);

-- 情侣关系辅助函数：返回当前用户的伴侣 uid
create or replace function public.my_partner_uid() returns text
language sql stable security definer set search_path = public as $$
  select partner_uid from public.profiles where uid = auth.uid()
$$;

-- 绑定情侣：双方互设 partner_uid（服务端原子操作）
create or replace function public.bind_partner(p_couple_code text) returns text
language plpgsql security definer set search_path = public as $$
declare
  me text;
  other record;
begin
  me := auth.uid();
  if me is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;
  select uid, partner_uid into other from public.profiles
    where couple_code = p_couple_code and uid <> me limit 1;
  if not found then
    raise exception 'CODE_NOT_FOUND';
  end if;
  if other.partner_uid is not null and other.partner_uid <> me then
    raise exception 'ALREADY_BOUND';
  end if;
  update public.profiles set partner_uid = other.uid where uid = me;
  update public.profiles set partner_uid = me where uid = other.uid;
  return other.uid;
end $$;

-- 解绑情侣
create or replace function public.unbind_partner() returns void
language plpgsql security definer set search_path = public as $$
declare
  me text;
  other_uid text;
begin
  me := auth.uid();
  if me is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;
  select partner_uid into other_uid from public.profiles where uid = me;
  update public.profiles set partner_uid = null where uid = me;
  if other_uid is not null then
    update public.profiles set partner_uid = null where uid = other_uid;
  end if;
end $$;

-- 权限授予
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.bind_partner(text) to authenticated;
grant execute on function public.unbind_partner() to authenticated;

-- 行级安全
alter table public.profiles enable row level security;
alter table public.plans enable row level security;
alter table public.checkins enable row level security;
alter table public.whispers enable row level security;

-- profiles：可读自己和伴侣，只可写自己
create policy profiles_select on public.profiles
  for select to authenticated
  using (uid = auth.uid() or uid = public.my_partner_uid());

create policy profiles_insert on public.profiles
  for insert to authenticated
  with check (uid = auth.uid());

create policy profiles_update on public.profiles
  for update to authenticated
  using (uid = auth.uid())
  with check (uid = auth.uid());

-- plans：双方共享（计划发给对方看），只能写自己的
create policy plans_all on public.plans
  for all to authenticated
  using (owner_uid = auth.uid() or owner_uid = public.my_partner_uid())
  with check (owner_uid = auth.uid());

-- checkins：双方共享，只能写自己的
create policy checkins_all on public.checkins
  for all to authenticated
  using (uid = auth.uid() or uid = public.my_partner_uid())
  with check (uid = auth.uid());

-- whispers：收发双方可见，只能以自己名义发送
create policy whispers_all on public.whispers
  for all to authenticated
  using (sender_uid = auth.uid() or receiver_uid = auth.uid())
  with check (sender_uid = auth.uid());
