# Helping with Bazar Monitor

বাংলায় লিখলেও চলবে। Bangla or English, both are welcome.

## Without code

- [Report a price you paid](https://bazarmonitor.vercel.app/add). It helps more than anything else.
- See a wrong price? Press "ভুল দাম?" beside it on the site.
- A product is missing? Ask for it with the [product form](https://github.com/mhfahim-next/Bazar-Monitor/issues/new/choose) or the [contact page](https://bazarmonitor.vercel.app/contact).

## With code

1. For anything bigger than a small fix, open an issue first so the work is not wasted.
2. Run the site with `npm install` and `npm run dev`. No keys are needed, it starts with sample prices.
3. Before opening a pull request, run:

```bash
npm run lint && ALLOW_DEMO=1 npm run typecheck && npm test
```

`ALLOW_DEMO=1` is only needed when you have no Supabase keys.

A few rules that keep the prices honest:

- Buyers' prices and official prices are never mixed. Official prices are shown unchanged, with their source.
- Never change a file in `supabase/migrations` that is already there. Add a new one.
- Every new product needs a picture at `public/products/<id>.svg`.
- Text on the site is in simple Bangla.
- Never commit keys or passwords. `.env.local` stays on your computer.

The project has no licence yet. By sending a change you agree that it may be used in this project.
