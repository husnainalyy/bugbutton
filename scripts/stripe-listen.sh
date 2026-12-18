#!/bin/sh
# Sends Stripe's test events to the app on this computer. Without it, a local payment never reaches the app.
# Keep it open in its own terminal next to `npm run dev`. Run: npm run stripe:listen
set -eu
cd "$(dirname "$0")/.."

STRIPE_API_KEY=$(sed -n 's/^STRIPE_SECRET_KEY=//p' .env.local | tail -n 1 | tr -d "\"'")
case "$STRIPE_API_KEY" in
  sk_test_* | rk_test_*) export STRIPE_API_KEY ;;
  *) echo "Put a test key (sk_test_...) in STRIPE_SECRET_KEY in .env.local first." >&2; exit 1 ;;
esac

exec stripe listen \
  --events checkout.session.completed,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted,customer.updated,invoice.payment_failed \
  --forward-to localhost:3000/api/stripe/webhook
