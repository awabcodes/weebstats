# weebstats

Turns a public MyAnimeList anime list into charts, a yearly Replay, taste comparisons with other people's lists and a weekly backup, on your own machine.

![Tour of the weebstats demo: the overview, the charts and a yearly Replay](docs/tour.gif)

## Run it

1. Create a free client ID at https://myanimelist.net/apiconfig.
2. Copy `.env.example` to `.env` and set `MAL_CLIENT_ID`.
3. Run `docker compose up -d` and open http://localhost:3000.

Your list must be public on MyAnimeList. `/demo` works without a client ID.

The weekly backup runs while weebstats is running. If it was off when a backup was due, it catches up at the next start.

If other people can reach the app, set `APP_PASSWORD`.

## Work on it

`pnpm install`, then `pnpm dev`. Data goes in `./data/weebstats.db`.

- `pnpm test`: statistics, sync, backup and export rules
- `pnpm build && pnpm test:e2e`: the whole journey in a browser, against a stand-in for MyAnimeList
- `pnpm db:generate`: after changing `src/lib/schema.ts`

`GLOSSARY.md` defines the words used in the code and the app. How each number is worked out is documented in `src/lib/stats.ts`.
