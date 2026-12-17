# Hatch a Pet — Online Capability Specification

Status: Implemented and live-verified against the reference namespace using native AGS services only.

Related: [game design](prototype-spec.md), [technical architecture](technical-spec.md), and the [AGS integration tutorial](../public/tutorial.html).

## Confirmed requirements

- Simple guest login using an AGS device identity, generated and retained by the browser.
- Persistent online ownership of hatched pets, restored on subsequent guest login.
- Online gacha through AGS, following Cat → Giraffe → Elephant → Whale → Lion → Dragon from most common to rarest.
- Every completed foraging trip still awards one free egg. No purchases or currency are needed.
- From 2026-09-30, each foraging trip must be unlocked by passing a client-side goblin target round. This does not change any AGS contract.

## AGS service mapping

| Need | Service | Rationale |
| --- | --- | --- |
| Guest identity | IAM device login | Headless player account without a registration form |
| Pet and egg definitions | Catalog | Six pet items, a starter Dog, and Common and Rare egg loot-box items |
| Weighted hatch | Native Loot Box | AGS evaluates configured reward probabilities and grants the result |
| Persistent pet ownership | Entitlements | Native ownership records rather than client-written collection JSON |
| Foraging egg grant | Client-writable Statistics → native Rewards | Simple prototype awards; search completion is browser-enforced |
| Starter Dog grant | Client-writable Statistics → native Rewards, capped at one per player | Same native pattern as eggs; the per-user cap makes repeats harmless |

Configure exactly one pet reward per egg using a default native loot box with `rewardCount: 1`. Give each pet its own one-item reward entry: a probability group gets a single weight and then picks uniformly within itself, which would lose per-pet weights. The eggs and six hatchable pets use stackable consumable entitlements with one use per grant. Opening an egg consumes one use. Each pet entitlement's use count is the persistent duplicate count, and the game never offers to consume it. Inventory is unnecessary for this species-count collection and its current AGS integration is not recommended for production use. Cloud Save is not the primary pet-ownership store.

### Catalog

All items are ACTIVE, hidden (`listable: false`), unpurchasable and not sellable, and have unlimited global and per-user counts. Players receive them only through Rewards or Loot Box.

| Item | SKU | Type | Entitlement | Loot-box contents |
| --- | --- | --- | --- | --- |
| Cat, Giraffe, Elephant, Whale, Lion, Dragon | `hap-pet-<species>` | `INGAMEITEM` | `CONSUMABLE`, stackable, useCount 1 | — |
| Common Egg | `hap-mystery-egg` | `LOOTBOX` | `CONSUMABLE`, stackable, useCount 1 | Cat 40, Giraffe 25, Elephant 15 (50% / 31.25% / 18.75%) |
| Rare Egg | `hap-rare-egg` | `LOOTBOX` | `CONSUMABLE`, stackable, useCount 1 | Whale 10, Lion 7, Dragon 3 (50% / 35% / 15%) |
| Starter Dog | `hap-pet-dog` | `INGAMEITEM` | `DURABLE` | Not in any loot box |

Normal-level wins award a Common Egg and Hard-level wins award a Rare Egg.

AGS requires a regional price record with currency metadata even for items that are never sold. The reference namespace has a virtual currency `HAP` created only for this zero-price metadata. No wallet grants, purchases or spending use it. Players read and consume the **published** store, so publish after every catalog change and read back the published items, not just the draft. Public item and store IDs are recorded in `src/config/catalog.json`.

## Guest login

On first play, create a cryptographically random opaque browser installation ID and persist it. Use it with the supported AGS device-login flow to obtain a player session. Reuse it on future visits and load the player's AGS collection. Do not derive it from browser fingerprinting or hardware attributes.

The browser uses a public IAM client and player access tokens. Access tokens stay in memory only. Treat the device identity as sensitive login material and exclude it from routine logs.

This is a browser-profile identity, not proof of physical hardware. Clearing site storage, private browsing, changing origin, or moving to a native installation can create a new guest identity. Server-side pets remain stored but may be inaccessible without account linking or recovery, which is deferred. Do not promise cross-device continuity.

### Namespace and login setup

- **Use the game API host.** Game calls go to the namespace's game host (for example `https://<studio>-<game>.prod.gamingservices.accelbyte.io`), not the publisher or Admin Portal host. Calls to the Admin Portal host fail with error 20030 (`subdomain mismatch`).
- **Use a Public IAM client.** The game client has no secret and needs no client or module permissions. Player access comes from the user token.
- **Add the Device ID login method.** Device login stays disabled until it is added and activated for the namespace. Until then, the token endpoint returns `401 unauthorized_client`. The reference namespace uses redirect URI `http://127.0.0.1`, and no external provider credentials are needed.
- **Login request:** `POST /iam/v4/oauth/platforms/device/token` with **URL-encoded** form fields `client_id`, `device_id`, `createHeadless=true` and `skipSetCookie=true`, and Basic authorization using the client ID with an empty secret. Multipart form data is rejected with HTTP 415.
- **Collection read:** `GET /platform/public/namespaces/{namespace}/users/{userId}/entitlements` with the player token. A new player gets a valid empty list.
- **CORS:** AGS returns browser CORS headers only for origins on its allowlist. On Public Cloud you can't add your own domain to that list. The reference demo at `https://accelbyte.github.io/sa-hatch-a-pet/` is on the allowlist, so its build calls AGS directly by setting `VITE_AGS_API_URL` to the AGS base URL. Verified 2026-12-16 with a signed-in device session: login, entitlement and statistic reads, and entitlement and statistic writes all return `Access-Control-Allow-Origin` for that origin. Every other origin, including local development and your own domain, calls AGS through the same-origin `/ags-api` proxy (see the [technical specification](technical-spec.md)).
- **SDK choice:** the game uses small REST adapters. The AGS TypeScript SDK's documented scope is web tooling and companion apps, so it doesn't establish this browser-game device-login contract.

## Player flow

1. Open the game and select Play; restore or establish the guest session.
2. Fetch owned pets and pending eggs before entering the meadow. If an egg is owned or pending, resume it and skip step 3.
3. Pass the goblin target round in the browser (unlimited retries). No AGS call is made for the round.
4. Search spots until the hidden egg is found (one to three searches; the browser picks the egg spot at random per trip), then request the earned egg through the approved grant path.
5. Show the egg only once the server confirms ownership.
6. Tap Hatch; request a server-side opening of that owned egg.
7. Reveal the returned pet, then refresh authoritative ownership/counts.
8. Start another round or view the collection, where the player may change the active pet.

Unlike the earlier offline proposal, the browser does not select the species when awarding an egg. Egg art remains a mystery until the online opening resolves.

## Egg award enforcement and retries

The browser enforces a passed target round and finding the egg's hidden spot, then updates an authenticated player statistic that triggers a native egg reward. The user accepts that a modified client can bypass the round and the searches and farm eggs. The round adds no server-side protection. AGS retains authoritative pet selection and ownership. No Extend or custom backend is part of this prototype.

### Statistics and Rewards configuration

| Tier | Statistic | Reward | Grants |
| --- | --- | --- | --- |
| Common | `hap-completed-trips` | `hap-trip-egg` | 1 Common Egg |
| Rare | `hap-hard-trips` | `hap-hard-trip-egg` | 1 Rare Egg |

- **Statistic:** set by CLIENT, private (`isPublic: false`), increment-only, default and minimum 0, maximum `9007199254740991`, with no cycles or global aggregation.
- **Reward:** topic `statistic`, event `statItemUpdated`, condition `$.[?(@.statCode == "<stat code>" && @.inc > 0)]`, granting one egg by `ITEM_ID`.
- **Caps:** namespace and per-user caps are set explicitly to 2,147,483,647. These are finite caps chosen instead of unstated defaults, not a rate limit.

### Client request contract

1. Read the counter with `GET /social/v1/public/namespaces/{namespace}/users/me/statitems?statCodes=<code>`. If it's missing, create it at zero with `POST /social/v1/public/namespaces/{namespace}/users/{userId}/stats/<code>/statitems`. A 409 means another tab created it, so read it again.
2. Save a pending record locally with target *N + 1* **before** writing. If saving fails, nothing is sent.
3. Send one `PUT /social/v2/public/namespaces/{namespace}/users/{userId}/stats/<code>/statitems/value` with `{ "updateStrategy": "MAX", "value": N + 1 }`.
4. Poll the counter and ownership after 0, 0.5, 1, 2 and 4 seconds, with 10-second request timeouts. Report the egg as ready only when the counter has reached the target **and** an egg is owned.

A statistic update success is not an egg-grant receipt, because Rewards processes the event asynchronously. A lost response, a 5xx or a malformed success keeps the pending record, and recovery is read-only. The client never sends a second write automatically. A polling timeout leaves the pending state for a later read-only check. Records are scoped by host, client, namespace and user, and contain no tokens.

Verified behavior: three spaced trips produced counters 1/2/3 and eggs 1/2/3. A same-value `MAX` replay returned 200 with no extra egg. Two concurrent `MAX` writes to the same target produced one egg. Updating another player's statistic or reading their entitlements returned 403, and so did a player token calling admin fulfillment.

Known limits:
- AGS exposes no award-status lookup by trip, and the statistic read omits submitted `additionalData`. "Egg ready" confirms ownership but doesn't attribute the egg to a specific event.
- Exactly-once delivery of internal reward events is unproven.
- In one early rapid test, before explicit caps were set, the counter reached three but only two eggs arrived. The cause is unresolved, and it hasn't been seen since.

### Hatch request

Consume one egg use with `PUT /platform/public/namespaces/{namespace}/users/{userId}/entitlements/{entitlementId}/decrement` and `{ "requestId": "<uuid>", "useCount": 1 }`. Generate the request ID once, save it with a pre-hatch ownership snapshot before sending, and reuse it for every retry. A new ID is a new consume.

- A fresh consume returns 200 with `replayed: false`, the matching `requestId`, and `rewards` holding exactly one item with `itemId`, `itemSku` and `count`.
- Repeating the same `requestId` returns 200 with `replayed: true`. It doesn't decrement again, and it **omits `rewards`**. Duplicate IDs are recognized for 24 hours.
- Duplicate pets stack on one entitlement as a higher `useCount`.

The game reveals a pet only after re-reading ownership confirms it. Public entitlement history records egg decrements and pet grants, but without a `requestId` or shared transaction receipt, so it can't connect a lost response to its result. If a consume response is lost, the client compares current ownership with the saved snapshot. Pets come only from hatching, hatches are serialized per player, and a guest identity lives in one browser, so one case is attributable: exactly one species rose by exactly one and the egg count fell. That pet is the result. Any other change leaves the hatch unresolved. The player can then release it, which never consumes, grants or re-rolls, and an unused egg can be hatched again with a new request ID. A request older than 24 hours is never resent.

### Starter Dog and active pet

The starter Dog is a real AGS item, granted automatically after login to every player who doesn't own one. A player token can't grant items directly (admin grants return 403), so the grant needs a native trigger:

- **Item:** a hidden, unpurchasable `hap-pet-dog` in-game item with a **durable** entitlement, so the public decrement endpoint can't consume it (it returns 409, error 31173). It is not part of any egg loot box.
- **Grant:** after the collection loads, if no active Dog entitlement exists, the client raises the client-writable `hap-starter-dog` statistic (set by CLIENT, default 0, increment-only, private) with `MAX` to current + 1. A native Reward `hap-starter-dog` (topic `statistic`, event `statItemUpdated`, condition `statCode == hap-starter-dog && inc > 0`) grants one Dog with `maxAwardedPerUser: 1`. Repeats, retries and other tabs can never grant a second Dog. The client then polls ownership for about six seconds.
- **Alternative (not needed):** a zero-price store item with a per-user purchase limit of 1. The Rewards path passed verification.
- **Recovery:** like eggs, a statistic update isn't a grant receipt. The client re-reads ownership and never assumes the Dog was granted; a missing Dog is requested again on the next login. The game uses the Dog as the active pet regardless, so play is never blocked.
- **Collection mapping:** the Dog entitlement is recognized but excluded from the six-species discovery count and from egg/hatch logic.
- **Verified behavior:** a new guest received exactly one Dog in about 1.6 seconds. Repeat requests, three extra counter increases, and two simultaneous unlocked requests all left one Dog. Raising another player's counter returned 403.
- **Limit:** if AGS ever counted a failed grant toward the per-user cap, that player would never receive a Dog. This wasn't observed.

**Active pet:** stored in the browser's local storage per player (decided 2026-09-30). It is validated against AGS ownership whenever the collection loads, falls back to the Dog, and affects only the client-side round, never awards or odds.

Do not generate fallback pets locally. On connection loss, show a retry/reconnecting state; a cached collection may be shown as stale. A retry must neither consume another egg nor grant another pet for the same successful opening.

## Ownership boundaries

- Pets are stackable consumables, so the public decrement endpoint lets a player consume their own pets outside the game UI. Counts are not immutable discovery history. A durable discovery record would be a separate design change.
- The only resource scopes seen in player authorization errors were `NAMESPACE:{namespace}:USER:{userId}:STATITEM` and the player's own entitlements. No IAM permission changes are needed. Operator configuration uses admin groups such as Statistic Configuration and Reward, and these must never be granted to the browser client.

## Reference deployment

The reference namespace is `sademo-hatchapet`, with game API base URL `https://sademo-hatchapet.prod.gamingservices.accelbyte.io`. It was set up from `ags/setup.json` on 2026-10-23. To run your own copy, apply [`ags/setup.json`](../ags/setup.json) to your namespace (by hand, or with an agent following [`AGENTS.md`](../AGENTS.md)), then update `.env.local` and `src/config/*.json`. The production proxy reads its host and namespace from `.env.local` at build time.

## Sources

- [AGS device-ID login](https://docs.accelbyte.io/gaming-services/tutorials/byte-wars/unity/learning-modules/access/module-login-device-id/unity-module-login-device-id-setup-login-method/)
- [AGS native loot boxes](https://accelbyte.io/blog/announcing-loot-box-for-accelbyte-gaming-services)
- [AGS Entitlements](https://docs.accelbyte.io/gaming-services/modules/online/store-catalog/entitlements/)
- [AGS entitlement management](https://docs.accelbyte.io/gaming-services/modules/online/store-catalog/entitlements/manage-entitlements/)
- [Rewards event configuration](https://docs.accelbyte.io/gaming-services/modules/online/rewards/integrating-reward-with-the-supported-events/)
