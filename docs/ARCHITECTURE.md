# Architecture

One Next.js app holds the website, the admin dashboard and the backend.

```
Browser ──> Next.js (pages + API routes) ──> PostgreSQL (through Prisma)
                    │            ▲
                    ▼            │ webhook (signed)
                        Paystack
```

## Folders

```
src/
  app/
    (site)/          Customer pages: home, menu, cart, checkout, order, payment return
    admin/           Login, dashboard pages and their server actions
    api/             Paystack webhook, login, images
  components/        Reusable pieces, grouped by feature
  lib/               Pure rules: money, prices, statuses, hours, input checks
  server/            Server code: database, orders, payments, Paystack, PDF, login
prisma/              Schema, migration and seed
scripts/             create-admin
tests/               Automated tests for the rules in lib/ and webhook signatures
```

## Rules the code follows

1. Money is stored in kobo, as whole numbers.
2. The server calculates every order total from database prices. Prices sent by
   the browser are ignored.
3. An order is marked paid only after the server verifies the transaction with
   Paystack, including the amount and currency. The webhook and the return page
   run the same function, and running it twice changes nothing.
4. Order items copy the meal name, options and price at the time of ordering.
5. Secrets live in environment variables and are used only in `src/server/`.
6. Every admin page and action checks the admin's role on the server.

## Services needed

PostgreSQL (for example Neon), a Paystack account and a Node.js host (Vercel).
Food photos are stored in the database, so no separate file service is needed.
That suits a restaurant-sized menu; move them to an image service if it grows large.

## Order flow

1. The browser sends meal IDs, options and quantities to the server.
2. The server prices them, saves a pending order and asks Paystack to start a payment.
3. The customer pays on Paystack.
4. The webhook (and the return page) verify the payment and update the order.
5. The confirmation page shows the order number and receipt.

Cash on delivery orders skip steps 2 to 4 and stay unpaid until staff mark them paid.

## Printing

The receipt uses a print stylesheet for A4 and 80mm paper and opens the
browser's print window. "Save as PDF" in that window gives a PDF copy.
