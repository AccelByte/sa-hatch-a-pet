# Hatch a Pet

A web game prototype about finding a mysterious egg, hatching it, and growing a collection of plush-inspired pets.

The online features use native [AccelByte Gaming Services](https://docs.accelbyte.io/gaming-services/) (AGS) only: guest login, Entitlements, Statistics, Rewards and Loot Box. No custom backend is required.

**Tutorial:** [Build an egg-hatching mechanic with AGS](./public/tutorial.html) explains how the game awards and hatches eggs using the store catalog, loot boxes, statistics, rewards and entitlements. When the game is running, it's at `/tutorial.html`, linked from the home screen and the top bar.

## Requirements

- Node.js 22.12 or newer
- pnpm 11
- Your own AGS namespace with a Public IAM client and Device ID login enabled. [Sign up for free](https://prod.gamingservices.accelbyte.io/auth/register?utm_source=github&utm_medium=sa-content) and create a game namespace in the Admin Portal. You can get started for free.

Just want to play? Try the [hosted demo](https://accelbyte.github.io/sa-hatch-a-pet/). It needs no setup.

## Set up your AGS namespace

The game runs against your own namespace. The IDs in `src/config/` belong to the hosted demo's namespace, which you can't administer, so you create the catalog items, statistics and rewards in yours, then point the config at them. Everything to create is listed, in order and with exact settings, in [`ags/setup.json`](./ags/setup.json).

```bash
pnpm install
cp .env.example .env.local   # placeholders; fill them in below
```

**Before you start, in the AGS Admin Portal:**

1. Create a **Public** IAM client for the game. It has no secret.
2. Add and activate the **Device ID** login method.
3. Note your game API base URL, namespace and client ID.

**With an AI coding agent (recommended).** Open the repo in Claude Code or any agent that reads [`AGENTS.md`](./AGENTS.md), and give it AGS operator access. The easiest way is the [AccelByte AI plugin](https://github.com/AccelByte/ai-plugins), which adds AGS skills and the AGS API MCP server to Claude Code, Codex, Cursor and other agents. Then ask:

> Set up Hatch a Pet in my AGS environment. Base URL: `https://<your-game-host>`, namespace: `<your-namespace>`, public client ID: `<your-client-id>`.

The agent follows `AGENTS.md`: it checks what already exists, shows you the plan before making changes, applies `ags/setup.json`, writes the new IDs into the config, and verifies the game end to end.

**By hand.** Work through the `steps` in `ags/setup.json` in the Admin Portal or with the AGS CLI, publish the store, then:

- set `VITE_AGS_BASE_URL`, `VITE_AGS_NAMESPACE` and `VITE_AGS_CLIENT_ID` in `.env.local`;
- copy the new item, store and reward IDs into `src/config/catalog.json`, `egg-awards.json` and `starter-dog.json`, as listed under `writeConfig`.

These four files are the only places that change between environments. The [tutorial](./public/tutorial.html) explains what each resource does and why.

## Run it

```bash
pnpm dev
```

Open `http://localhost:5173`. Restart `pnpm dev` whenever you edit `.env.local`.

The `VITE_AGS_*` values are public browser configuration. Never add an AGS client secret or player token to a `VITE_*` variable because Vite exposes those values to the browser bundle. Operator credentials used for setup must never be added to the repo.

## How AGS requests are routed

The browser calls AGS through the same-origin path `/ags-api`:

- **Development:** Vite proxies `/ags-api` to `VITE_AGS_BASE_URL` (see `vite.config.ts`).
- **Production:** `server/ags-proxy.js` forwards only the player endpoints the game uses. `pnpm build` sets its upstream host and namespace from `VITE_AGS_BASE_URL` and `VITE_AGS_NAMESPACE`.
- **Static hosting (for example GitHub Pages):** set `VITE_AGS_API_URL` to a deployed proxy's `/ags-api` URL, and build that proxy with `PROXY_ALLOWED_ORIGINS` set to your site's origin. On Public Cloud, AGS doesn't send CORS headers to your own domain, so the browser can't call AGS directly. The hosted demo is the exception: its origin is on the AGS allowlist, so its build sets `VITE_AGS_API_URL` to the AGS base URL.

## Build

```bash
pnpm typecheck
pnpm lint
pnpm build
pnpm preview
```

`pnpm build` needs `VITE_AGS_BASE_URL` and `VITE_AGS_NAMESPACE` (from `.env.local` or the environment). It writes the static site to `dist/client`. It then bundles the proxy and the page HTML into a Worker at `dist/server/index.js` using `scripts/build-hosting.mjs`. `pnpm preview` serves the static build only, without the production proxy.

## Documentation

- [Egg-hatching tutorial](./public/tutorial.html)
- [AGS setup manifest](./ags/setup.json) and [agent guide](./AGENTS.md): everything needed to configure a new environment.
- [Prototype specification](./docs/prototype-spec.md): gameplay, pets, rarity and art direction.
- [Technical specification](./docs/technical-spec.md): stack, architecture and mobile approach.
- [Online capability specification](./docs/online-spec.md): AGS configuration, request contracts and verified behavior.
