<div align="center">

<a href="https://bazarmonitor.vercel.app"><img src="docs/images/banner.png" alt="Bazar Monitor: know the price before you go to the market. Everyday food prices across Bangladesh's 64 districts." width="100%"></a>

<br><br>

[![Live site](https://img.shields.io/badge/Live_site-bazarmonitor.vercel.app-0B5D3B?style=for-the-badge)](https://bazarmonitor.vercel.app)

![Next.js 16](https://img.shields.io/badge/Next.js-16-14211B?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-14211B?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-14211B?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-14211B?logo=supabase&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-14211B?logo=tailwindcss&logoColor=white)

**English** · [বাংলা](README.bn.md)

[Visit the site](https://bazarmonitor.vercel.app) · [Report a price you paid](https://bazarmonitor.vercel.app/add) · [Request a feature](https://github.com/mhfahim-next/Bazar-Monitor/issues/new/choose)

</div>

## What it is

**Bazar Monitor (বাজার মনিটর)** shows what everyday food costs in the local markets of Bangladesh. The prices come from ordinary buyers: someone buys a kilo of onions, enters what they paid, and everyone in that district can see the going rate before leaving home.

The same onion can cost very different amounts in two markets on the same morning, and most people only find out after paying. A few seconds from each buyer fixes that for everybody else.

- **169 products** in 7 groups: vegetables, fish, meat, eggs and milk, onions and spices, rice, lentils and oil, fruit
- **All 64 districts**, or the whole country at once
- **No account, name or phone number** needed to report a price
- **Entirely in Bangla**, made for a phone first

## Screenshots

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-dark.png">
  <img src="docs/images/home.png" alt="Home page with today's prices of rice, onions, eggs and oil" width="100%">
</picture>

<img src="docs/images/phones.png" alt="Four phone screens: home, one product, a shared shopping list, and the price form in dark mode" width="100%">

<details>
<summary><b>More: price history and the admin dashboard</b></summary>
<br>
<img src="docs/images/product.png" alt="A product page with buyers' prices, official prices and a 30-day chart" width="100%">
<br><br>
<img src="docs/images/admin.png" alt="Admin dashboard with visitors, reported prices and items waiting for review" width="100%">
</details>

> Buyers' prices and visitor numbers in these pictures are **sample data**. Official prices are the retail prices published by the [Department of Agricultural Marketing](https://moa-services.com/market-directory/market-daily-price-report) for 24 December 2026.

## Features

| | |
|---|---|
| **Today's prices** | The going rate per district, with an arrow showing the change since last week |
| **Price history** | Charts for 30 days, 3 months and 1 year |
| **Report a price** | Choose the product, its kind, the amount and what you paid |
| **Shopping list (ফর্দ)** | Adds up the expected total. Share it as a link, with its own picture on Facebook and WhatsApp |
| **My prices** | See and delete what you reported |
| **By piece or by kilo** | Both are kept apart, so a cauliflower sold each way never gives a wrong price |
| **Official prices** | Government retail prices beside buyers' prices, never mixed, always with their source. Optional |
| **On your phone** | Installs to the home screen. Light and dark mode |
| **Admin panel** | Review flagged prices, read messages, manage products, see visitor numbers |

## Can the prices be trusted?

Anyone can report a price, so the site is built to withstand wrong ones:

1. **The middle price, not the average.** One absurd entry does not move the result.
2. **Sensible limits.** Each product has a lowest and highest price that is accepted.
3. **People watch it.** When three different people mark a price as wrong, it stops counting.
4. **A cap per person.** At most 60 prices a day, and 3 for the same product and day.
5. **A bot check** (Cloudflare Turnstile) the first time a device reports a price.
6. **A person decides.** Suspicious entries are listed for the admin. Nothing is removed only because a program found it odd.

The prices are a guide, not a fixed rate. Shops and quality differ.

## Privacy

Nobody has to say who they are, and who reported a price is never shown. Favourites and shopping lists stay on the visitor's own device. To count visits and catch made-up prices, the site records the page, the site a visitor came from, the type of device and an approximate city, with one cookie so that a browser is counted once. IP addresses are not stored; a price carries only a one-way code made from it. The site says the same on its [About page](https://bazarmonitor.vercel.app/about).

## How it works

```mermaid
flowchart LR
  A[Buyer's phone] -->|reports a price| B[Next.js on Vercel]
  B -->|SQL functions only| C[(Supabase Postgres)]
  D[Official daily prices] -->|collected by the database| C
  C -->|middle price of the last 7 days| B
  B --> E[Everyone in the district]
```

| Part | Made with |
|---|---|
| Site | Next.js 16 (App Router), React 19, TypeScript |
| Look | Tailwind CSS 4, shadcn/ui, Recharts, Anek Bangla |
| Data | Supabase: Postgres, anonymous sign-in, row level security |
| Bot check | Cloudflare Turnstile |
| Without keys | PGlite, a Postgres that runs inside the project |

The tables cannot be opened from outside. Everything goes through SQL functions in [`supabase/migrations`](supabase/migrations), and a future mobile app can use the same ones.

## Run it yourself

You need Node.js 22.18 or newer. No keys or database are required: without them the site runs on a local database with sample prices.

```bash
git clone https://github.com/mhfahim-next/Bazar-Monitor.git
cd Bazar-Monitor
npm install
npm run dev
```

Open [localhost:3000](http://localhost:3000). `npm test` runs the tests.

To connect Supabase, set up the bot check, go online or create an admin, follow the [setup guide (in Bangla)](docs/guide.bn.md).

<details>
<summary><b>Project layout</b></summary>

```text
app/          pages: (site) is public, admin is the dashboard
components/   parts of the pages
lib/          prices, units, official prices, share pictures
supabase/     database tables, functions and sample data
tests/        automatic tests
docs/         setup guide and pictures
```

</details>

## What comes next

- [ ] More buyers in more districts
- [ ] A mobile app on the same database

Have a better idea? [Open an issue](https://github.com/mhfahim-next/Bazar-Monitor/issues/new/choose).

## Help out

The most useful thing takes half a minute and no code: **[report what you paid today](https://bazarmonitor.vercel.app/add)**. You can also share the site with people who shop, ask for a missing product, or fix something in the code. See [CONTRIBUTING.md](CONTRIBUTING.md).

If you find the project useful, a ⭐ helps others find it.

## Credits

- Official prices: Department of Agricultural Marketing, Bangladesh. This project is independent and not connected to the government.
- Parts of the design are adapted from [Velora UI](https://github.com/ColorlibHQ/velora-ui) (MIT, [licence](components/velora/LICENSE)). Components by [shadcn/ui](https://ui.shadcn.com).
- Typeface: Anek Bangla and Anek Latin (SIL Open Font License).

**Licence:** none has been chosen yet, so please ask before reusing the code, name or logo.

<div align="center">
<br>
<img src="public/icon-192.png" width="56" alt="">
<br>
<b>বাজারে যাওয়ার আগেই দাম জানুন</b>
<br>
<a href="https://bazarmonitor.vercel.app">bazarmonitor.vercel.app</a>
</div>
