-- profiles 增加 bound_at（伴侣绑定成功时间，作为在一起纪念日）
-- 并更新 bind_partner / unbind_partner 函数维护该字段

alter table public.profiles add column bound_at timestamptz;

-- 绑定情侣：双方互设 partner_uid + bound_at（服务端原子操作）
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
  update public.profiles set partner_uid = other.uid, bound_at = now() where uid = me;
  update public.profiles set partner_uid = me, bound_at = now() where uid = other.uid;
  return other.uid;
end $$;

-- 解绑情侣（清空 bound_at）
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
  update public.profiles set partner_uid = null, bound_at = null where uid = me;
  if other_uid is not null then
    update public.profiles set partner_uid = null, bound_at = null where uid = other_uid;
  end if;
end $$;
