# Agent guide: Hatch a Pet

A React + Vite browser game whose online features use native AccelByte Gaming Services (AGS) only. There is no custom backend; a small same-origin proxy (`server/ags-proxy.js`) relays player calls to AGS.

## Set up a new AGS environment

Follow this when asked to configure, connect or deploy the game to a new namespace or environment. You don't need to read the specs first. `ags/setup.json` is the complete, ordered list of what to create.

1. **Ask the user for the three inputs** in `ags/setup.json` > `inputs`: game API base URL, namespace, and Public IAM client ID. Don't guess them. The base URL is the game host (`https://<studio>-<game>.prod.gamingservices.accelbyte.io`), not the Admin Portal host.
2. **Confirm the prerequisites** with the user: a Public client with no secret, Device ID login active, and operator access for setup. You can't create the client or login method through this manifest.
3. **Check what already exists** in the namespace (currency `HAP`, stores, items by SKU, statistics, rewards by code). Reuse matching resources instead of creating duplicates. Stop and ask if something exists with different settings.
4. **Show the user the plan and get approval** before creating anything. These are admin writes to their namespace.
5. **Apply `steps` in order.** Later steps use IDs captured by earlier ones. `{{name}}` is an input or a captured output, and `$merge`/`$template` refer to `templates`. Publish before creating statistics and rewards, and read the published catalog back.
6. **Write the captured IDs** into the files listed in `writeConfig`. Only IDs and the namespace change; keep SKUs, species, pools and weights as they are. The production proxy gets its host and namespace from `.env.local` at build time, so there is nothing else to edit.
7. **Run `verify`.** Report each check's actual result to the user, including any that failed or that you couldn't run (for example, a browser check).

### Rules

- Never put a client secret, admin token or player token in `.env*`, `src/`, `public/` or a commit. `VITE_*` values ship to the browser.
- Use operator credentials only for setup calls. The game itself uses only the Public client and player tokens.
- Don't change loot-box weights, reward caps or statistic settings without the user's approval. The starter Dog's `maxAwardedPerUser: 1` and the `MAX` update strategy in the client are what prevent duplicate grants.
- Each deployment has its own hosting configuration. The build copies `.openai/hosting.json` into `dist/` if one exists, but the repository doesn't include one. Never point a new environment at another environment's site.

## Background, if you need it

- `docs/online-spec.md`: why each AGS service is used, request contracts, verified behavior and known limits.
- `public/tutorial.html`: the same integration as a walkthrough (served at `/tutorial.html`).
- `docs/technical-spec.md`: architecture. `docs/prototype-spec.md`: gameplay and balance.

## Commands

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm typecheck
pnpm lint
pnpm build      # needs VITE_AGS_BASE_URL and VITE_AGS_NAMESPACE (from .env.local)
```
