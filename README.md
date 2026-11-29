# RepMount

Look up any World of Warcraft character and see every mount they can buy
from a reputation vendor right now, plus the ones they're one rank (or two
renown levels) away from. Mounts the character already owns are marked.

No login needed: it reads public character data from the Blizzard API.

**Live:** <https://wow-rep-mount-uiflex.vercel.app>. Vercel redeploys it on every push to `main`.

## Run it locally

Requires Node 20+ (Node 22+ for `npm test`).

```bash
npm install
cp .env.local.example .env.local   # then add your Blizzard client ID and secret
npm run dev                        # http://localhost:3000
```

Get a client ID and secret by creating a client at
<https://develop.battle.net>.

| Script | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` / `npm start` | Production build, then serve it |
| `npm test` | Unit tests for the mount-matching logic (`node:test`) |
| `npm run lint` | ESLint |

Results are shareable by URL:
`/?character=slippysnek&realm=Stormrage&region=us`.

## Docs

- [Architecture](docs/ARCHITECTURE.md): how a lookup flows through the app, the file layout and the design direction
- [Blizzard API](docs/API.md): the endpoints used and what they return
- [Mount dataset](docs/DATASET.md): the dataset schema, the matching rules and how to maintain them
- [Roadmap](docs/ROADMAP.md): what's done and what's next, including Battle.net sign-in and mount comments
