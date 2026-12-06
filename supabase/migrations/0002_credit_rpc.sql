-- Atomic credit deduction to prevent race conditions
create or replace function public.deduct_credit(
  p_user_id uuid,
  p_reason text,
  p_reference_id uuid default null
)
returns boolean as $$
declare
  v_credits integer;
begin
  update public.profiles
  set credits = credits - 1,
      updated_at = now()
  where id = p_user_id and credits >= 1
  returning credits into v_credits;

  if not found then
    return false;
  end if;

  insert into public.credit_transactions (user_id, amount, reason, reference_id)
  values (p_user_id, -1, p_reason, p_reference_id);

  return true;
end;
$$ language plpgsql security definer;

-- Refund 1 credit if a background research job fails
create or replace function public.refund_credit(
  p_user_id uuid,
  p_reason text,
  p_reference_id uuid default null
)
returns void as $$
begin
  update public.profiles
  set credits = credits + 1,
      updated_at = now()
  where id = p_user_id;

  insert into public.credit_transactions (user_id, amount, reason, reference_id)
  values (p_user_id, 1, p_reason, p_reference_id);
end;
$$ language plpgsql security definer;
