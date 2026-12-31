-- Payments moved to Paddle. The stripe_ columns stay until no running version of the app reads them.
alter table public.subscriptions
  add column paddle_customer_id text unique,
  add column paddle_subscription_id text unique;
