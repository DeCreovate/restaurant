# Deploying to Vercel

You need free accounts on GitHub, Vercel, Neon (database) and Paystack.

> Vercel's free Hobby plan is for non-commercial use only. A restaurant taking real
> orders needs a paid plan, or another Node.js host.

## 1. Put the code on GitHub

Unzip the project, then in its folder:

```bash
git init
git add .
git commit -m "Restaurant ordering site"
```

Create an empty **private** repository on GitHub and follow its "push an existing
repository" commands. `.env` is ignored by git, so your secrets stay on your computer.

## 2. Create the database

In Neon, create a project in a region near your customers. Click **Connect** and copy
two connection strings: the pooled one and the direct one (pooling switched off).

## 3. Create the Vercel project

Import the GitHub repository in Vercel. Before pressing Deploy, add these
environment variables:

| Name | Value |
|---|---|
| `DATABASE_URL` | Neon pooled connection string |
| `DATABASE_URL_UNPOOLED` | Neon direct connection string |
| `BETTER_AUTH_SECRET` | A new random value (command in `.env.example`) |
| `PAYSTACK_SECRET_KEY` | `sk_test_...` for now |

Then deploy. Vercel runs `npm run vercel-build`, which also creates the database tables.

If Vercel shows a different address from the one you want to use (for example your own
domain), set `NEXT_PUBLIC_SITE_URL` to it and redeploy.

## 4. Create your admin account and categories

This runs on your computer but writes to the live database. Copy `.env.example` to
`.env`, put the same `DATABASE_URL` and `BETTER_AUTH_SECRET` in it, then:

```bash
npm install
npm run admin:create
npm run db:seed
```

`db:seed` adds only the categories. Do not use `db:seed:sample` on the live site.

Sign in at `https://your-site/admin`, then fill in **Settings** (name, address, hours,
delivery fee, photo, logo) and add your meals.

## 5. Connect Paystack

In the Paystack dashboard, under **Settings, API Keys & Webhooks**, set the webhook URL to:

```
https://your-site/api/paystack/webhook
```

If the dashboard gives you a signing secret starting `whsec_`, add it in Vercel as
`PAYSTACK_WEBHOOK_SECRET` and redeploy.

## 6. Test with test keys

Use Paystack's test cards (listed in their documentation). Check each of these:

- [ ] Paying successfully shows "Order confirmed" and a receipt marked Paid
- [ ] Closing the payment page leaves the order "Not paid"
- [ ] Paying and closing the browser at once still marks it Paid (this tests the webhook)
- [ ] The order appears in the admin dashboard and can be accepted
- [ ] Printing works on your actual printer

## 7. Go live

Finish Paystack's business activation, replace the test key with `sk_live_...`, set the
**live** webhook URL, redeploy, and make one small real order yourself.

## Good to know

- Preview deployments use whatever database their variables point to. Give previews a
  separate Neon branch, or they will change your live tables.
- Refunds are made in the Paystack dashboard.
- Turn on database backups in Neon according to your plan.
