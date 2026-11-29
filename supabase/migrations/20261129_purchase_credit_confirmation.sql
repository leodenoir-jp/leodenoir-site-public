-- Confirm payment and grant credits in one transaction. No existing rows change.
create or replace function public.confirm_lesson_purchase(p_offer_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  offer public.lesson_purchase_offers%rowtype;
  package_id uuid;
begin
  select * into offer from public.lesson_purchase_offers where id = p_offer_id for update;
  if not found then raise exception 'Purchase offer not found'; end if;
  if offer.status = 'paid' then return false; end if;
  if offer.status <> 'pending_payment' then raise exception 'Purchase offer is not pending'; end if;
  -- Serialize different offers for the same student as well as repeated requests.
  perform 1 from public.students where id = offer.student_id for update;
  select id into package_id from public.lesson_packages
    where student_id = offer.student_id and lesson_kind = offer.lesson_kind
      and lesson_menu_id = offer.lesson_menu_id and currency = offer.currency
      and unit_price = offer.unit_price
    order by purchased_at desc limit 1 for update;
  if package_id is null then
    insert into public.lesson_packages(student_id,lesson_kind,lesson_menu_id,package_label,currency,unit_price,purchased_lessons,remaining_lessons)
    values(offer.student_id,offer.lesson_kind,offer.lesson_menu_id,offer.package_label,offer.currency,offer.unit_price,offer.quantity,offer.quantity);
  else
    update public.lesson_packages set purchased_lessons = purchased_lessons + offer.quantity,
      remaining_lessons = remaining_lessons + offer.quantity, purchased_at = now()
      where id = package_id;
  end if;
  update public.lesson_purchase_offers set status = 'paid', paid_at = now(), updated_at = now()
    where id = offer.id;
  return true;
end;
$$;
revoke all on function public.confirm_lesson_purchase(uuid) from public, anon, authenticated;
grant execute on function public.confirm_lesson_purchase(uuid) to service_role;
