# Hatch a Pet — Technical Specification

Status: Agreed stack; architecture updated 2026-09-30 for the goblin target round, starter Dog, and active pet

## Purpose and document ownership

The [prototype specification](prototype-spec.md) owns gameplay, pet species, rarity order, art direction, and player-facing acceptance criteria. The [online capability specification](online-spec.md) owns the AGS configuration and request contracts. This document owns the implementation approach and mobile portability. Keep game balance in the prototype specification and implementation configuration rather than duplicating percentages here.

## Agreed stack

| Layer | Choice | Purpose |
| --- | --- | --- |
| UI | React | Meadow interactions, hatch reveal, collection, and menus |
| Language | TypeScript with strict checking | Typed game state, pet definitions, and save data |
| Development/build | Vite | Local development and static web production build |
| Presentation | HTML, CSS, and illustrated image assets | Responsive layout and short animations |
| Later mobile packaging | Capacitor | Reuse the web application in iOS and Android apps |

Use CSS transitions and keyframe animations for the initial interactions. A dedicated game engine is still unnecessary: the target round has at most two stationary goblins at a time, which positioned DOM elements and CSS handle well. Reconsider Phaser if goblins need to move continuously, collide, or appear in much larger numbers.

The scaffold uses React 19, TypeScript 6, and Vite 8 with pnpm 11 and a committed `pnpm-lock.yaml`. The project requires Node.js 22.12 or newer. TypeScript strict mode, unchecked indexed-access checks, exact optional-property checks, Oxlint, and a production build are part of the standard verification commands.

## Online architecture

See the [online capability specification](online-spec.md) for the AGS service mapping, configuration and end-to-end flow. AGS login, persistent pet ownership, and online rarity rolls are now required. This supersedes the earlier local-save and client-side random-selection proposal.

- React owns presentation, navigation, and temporary search feedback.
- Framework-independent TypeScript owns state transitions and typed service contracts.
- An authentication adapter handles the device identity and AGS user session.
- A game-service adapter handles collection reads, egg claims, hatch requests, and reconciliation.
- AGS owns pet grants, hatch probabilities, and the persistent collection. Browser state cannot mint pets or choose outcomes.
- Use React reducer/context initially; perform network effects outside reducers and render functions.
- Local persistence holds the guest device identity, preferences, and optional collection cache. It is not authoritative inventory.
- Keep pending operation identifiers through reloads so uncertain network results can be reconciled.

Suggested source areas: `app`, `game`, `screens`, `components`, `services`, `storage`, `assets`, and `styles`.

**Player-facing text (2026-10-02):** every on-screen string, including screen-reader labels, lives in `src/content/text.ts` (`TEXT`, grouped by screen). Components only read from it; text with a changing value is a small function there. Pet names and rarity labels stay in `src/game/pets.ts` because they are also game data. Add new text to `TEXT` rather than hardcoding it.

The UI shell establishes CSS design tokens under `src/styles`, reusable welcome/loading/error states, a responsive meadow shell, and collection navigation. These surfaces are intentionally service-neutral so the authentication adapter can drive them without restructuring the UI.

The browser flow uses small REST adapters rather than the TypeScript SDK, whose documented scope does not establish this browser-game Device contract. AGS returns browser CORS headers only for allowlisted origins, so local Vite development proxies `/ags-api` to the configured AGS host. The reference GitHub Pages build is on the AGS allowlist and calls AGS directly through `VITE_AGS_API_URL` (see the [online specification](online-spec.md)). In production, `server/ags-proxy.js` provides the same route as an allowlist: it forwards only the player endpoints the game uses, rejects cross-origin requests unless the origin is listed in `PROXY_ALLOWED_ORIGINS` at build time, forwards only the `Authorization` and `Content-Type` headers, refuses upstream redirects, and times out after 15 seconds. `scripts/build-hosting.mjs` bundles it with the page HTML into a Worker at `dist/server/index.js`, setting the proxy's upstream host and namespace from `VITE_AGS_BASE_URL` and `VITE_AGS_NAMESPACE`. The build fails if either is missing.

The client recovers an expired player session by performing one fresh Device login with the same persisted identity and retrying the failed entitlement read once. Non-auth failures remain retryable without reauthentication. Authentication work is single-flight, tokens remain memory-only, and invalid or unavailable identity storage is never replaced silently.

The meadow trip record (`game/meadow-trip.ts`, saved per player) holds the searched spots and the egg's spot. The egg spot is picked with `crypto.getRandomValues` when the trip starts. Older saves that list only searched spots still load, and a saved three-spot trip counts its third spot as the egg.

Game phases: `authenticating → loading-collection → target-round → round-result → searching → claiming-egg → egg-ready → hatching → result` with explicit retry/error states. Collection navigation must not bypass a pending hatch. An owned or pending egg skips `target-round` and resumes at `egg-ready` or reconciliation.

### Goblin target round

- Put the round logic in framework-independent TypeScript (`game/target-round.ts`): spawn schedule, timer, hit testing, scoring and the pass rule. Inject the clock and random source so tests are deterministic. React only renders the state and forwards pointer events.
- The round timer is gameplay state, not decoration. The existing rule still applies: rewards and network actions never wait on animation events, and the motion tests' ban on timers in reward-flow components stays. Only the round engine owns timers.
- Use pointer events (mouse, pen and touch) with `touch-action: none` on the play area. Hit testing uses the active pet's paw radius, defined in typed data next to the pet roster. Convert positions to play-area coordinates so results don't depend on screen size.
- Void the round on `visibilitychange` (hidden) or window blur, and when the app is backgrounded later in Capacitor.
- Persist a passed round as a small local "search chance" record keyed by player (like the meadow trip record), and serialize it across tabs with Web Locks so two tabs can't turn one pass into two searches. Clear it when that trip's egg is confirmed.
- Preload goblin and paw images before the countdown starts.

### Starter Dog and active pet

- Add the Dog to the typed pet data as a `Starter` tier with its own AGS item (durable entitlement) and no hatch weight, so catalog and odds checks still cover exactly six hatchable species. After the collection loads, a starter-grant adapter shaped like the egg-award service requests the Dog once if it's missing, and never blocks play.
- Store the active pet choice in local storage per player as a preference (decided). The round start panel and the collection both write it. Validate it against the latest AGS collection whenever one loads, and fall back to the Dog. It is not reward state, so a local preference is acceptable; Cloud Save is an option if cross-device continuity is added later.

Repeated input must not create duplicate requests. Server-side duplicate protection is also required; UI disabling alone is insufficient. Of the AGS calls used, only the egg consume is idempotent, through its `requestId`. Statistic writes are made safe to repeat by sending `MAX` to a fixed target, and Rewards grants have no receipt. Every reward-affecting operation therefore runs under a per-player Web Lock, saves a pending record before its single write, and recovers with read-only checks. Browsers without Web Locks get an error, not an unsafe fallback.

## Assets and interaction

- Use the concept sheet in `docs/art/pet-concepts-v2.png` as the visual reference, not as a production sprite atlas.
- Prepare separate transparent pet assets with consistent framing. Preserve the light-green Dragon.
- Separate meadow background artwork from clickable search spots.
- Render spots as semantic buttons with accessible names and visible focus indicators.
- Keep rarity labels textual as well as colored. Announce hatch results accessibly.
- Animate transforms and opacity where practical. Respect reduced-motion settings and do not depend solely on animation events to finish a game action.
- Load required reveal artwork before starting the hatch animation to avoid blank reveals.

## Mobile approach

Build and validate the browser game first, then add Capacitor packaging for iOS and Android. Capacitor retains web rendering inside a native container; it does not turn React DOM components into React Native views.

Design for touch from the start:

- Responsive layouts for narrow phones through desktop, with no hover-only interactions.
- Comfortable tap targets and safe-area spacing around device cutouts and home indicators.
- Viewport sizing that tolerates mobile browser chrome and orientation changes.
- The only running timer is the 30-second target round. Backgrounding voids that round instead of pausing it. Backgrounding and resuming must preserve saved searches, eggs and hatch results.
- Bundle game assets for mobile use. Browser offline installation/service-worker behavior is a separate future decision.

Mobile release still requires native projects, device testing, signing, and store submission. Do an early device smoke test after the web loop works; do not defer every mobile check until release.

## Backend boundary

AGS is required for the first playable online build. Prefer native IAM, Catalog/Loot Box, and Entitlements capabilities. Egg awards use native Statistics → Rewards: after a trip, an authenticated player raises a client-writable statistic, and a Reward rule on the `statItemUpdated` event grants one egg. Search progression is enforced only in the browser. The user accepts that a modified client can bypass the round and searches and farm eggs, so this is not anti-cheat. No Extend app, custom backend, trip ledger or confidential client is used. Native loot boxes select pets, and Entitlements stores ownership. Repeat awards and retry behavior are live-verified; the configuration and known limits are in the [online specification](online-spec.md#egg-award-enforcement-and-retries).

The browser uses a public IAM client with player tokens. Never reuse administrative CLI credentials in the game or put confidential secrets in the frontend.

## Validation plan

At implementation time:

- Type-check and produce a production build.
- Validate AGS loot-box probability configuration against the confirmed rarity ordering and verify returned rewards map to the correct pets.
- Test repeated spot/hatch actions, pending-egg reloads, and reloads after reward resolution.
- Test guest identity persistence, session expiry, service failures, and cache validation.
- Exercise one complete search, hatch, collection, and reload journey in the browser.
- Check phone and desktop layouts, keyboard use, and reduced motion.
- Unit-test the target-round engine: pass at exactly 15 of 25 hits with an early end, fail on timeout or once 15 is unreachable, escaped goblins count as missed, paw-size hit areas per tier, voiding on hide, and one search per pass, including across two tabs.
- Browser-test the round with pointer and touch input at phone and desktop sizes, retries after failure, reload after a pass, and active-pet selection and fallback.
- After Capacitor packaging, verify the loop and save/resume behavior on iOS and Android devices or simulators, including at least one real-device pass before release.

Prefer focused behavior tests over snapshots of presentation internals. Specific test tooling will be selected during scaffolding.

## Implementation milestones

1. Scaffold React, TypeScript, and Vite; establish design tokens and screen structure.
2. Integrate device-ID login, AGS collection reads, and the verified egg-award/hatch flow.
3. Integrate individual artwork, interaction feedback, and the collection.
4. Add the goblin target round, starter Dog, and active-pet selection.
5. Validate the browser loop and conduct a short playtest.
6. Add Capacitor projects and test mobile lifecycle, layout, and persistence.

## Open decisions

- Exact hatch probabilities and final rarity labels.
- Final individual artwork, pet names, and egg variants.
- Web hosting and the timing of mobile distribution. Hosting must be HTTPS: Web Locks and `crypto.randomUUID` are unavailable on insecure origins.
- Target-round balance is confirmed. A no-timer mode (no deadline, no escapes) is an engine option, but the player UI no longer offers it. Keyboard-only and screen-reader play of the round is a recorded prototype exception.

## References

- [Capacitor documentation](https://capacitorjs.com/docs)
- [Phaser documentation](https://docs.phaser.io/) — potential future engine option
- [Phaser mobile packaging guide](https://phaser.io/tutorials/bring-your-phaser-game-to-ios-and-android-with-capacitor) — an example of the web-to-mobile packaging approach
