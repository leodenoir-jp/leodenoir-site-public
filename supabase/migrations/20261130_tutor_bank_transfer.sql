alter table public.lesson_purchase_offers
  drop constraint if exists lesson_purchase_offers_payment_method_check,
  add constraint lesson_purchase_offers_payment_method_check check (payment_method in ('PayPal', 'PayPay', 'BankTransfer')),
  alter column payment_link drop not null;
