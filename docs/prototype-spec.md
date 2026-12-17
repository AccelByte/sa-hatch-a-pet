# Hatch a Pet — Prototype Specification

Status: Revised draft — goblin target round, starter Dog, and active pet added  
Last updated: 2026-09-30

Technical architecture and the agreed React + TypeScript + Vite stack are documented in the [technical specification](technical-spec.md). Capacitor is planned for later mobile packaging.

## Goal

Build a web-based game prototype that tests whether a short skill challenge, finding a random egg, hatching a pet, and growing a collection make players want to repeat the loop.

The first playable version should be small, quick to understand, and focused on the surprise of each reveal.

## Core concept

Players earn each search by clearing a short goblin target round, then forage in a meadow to discover an egg. Each search guarantees an egg, which they hatch immediately to discover a random pet. Pets join a collection that players can revisit between searches. Every player starts with a Dog. The active pet's paw is the player's "cursor" in the target round, and rarer pets have bigger paws, so collecting rarer pets makes the round easier.

## Core loop

1. Enter the meadow and start a goblin target round.
2. Hit goblins with the active pet's paw for up to 30 seconds. Hitting **15 of the 25 goblins** passes the round straight away and earns one search chance. A failed round can be retried immediately, as many times as the player likes.
3. Use the search chance: the egg is hidden in one of three hiding spots (a bush, a hollow log, and a flower patch), chosen at random when the trip starts.
4. Searching a spot without the egg reveals a small decorative find. Searching the egg's spot reveals the egg and ends the search, so it takes one to three searches.
5. Tap the egg to hatch it and reveal a pet.
6. Add the pet to the collection, optionally make it the active pet, then start another round or inspect the collection.

Each completed search guarantees one egg. The target round is the only failure state, and it costs nothing: there is no energy, cooldown, or retry limit. There is no hatching timer.

## First playable scope

| Area | Initial scope |
| --- | --- |
| Platform | Web browser; pointer and touch input |
| Search gate | Goblin target round of up to 30 seconds; hitting 15 of 25 goblins earns one search; unlimited retries |
| Search location | One meadow |
| Search interaction | Three hiding spots; the egg is in one random spot per trip (found on search 1–3) |
| Egg reward | Exactly one random egg, revealed when its spot is searched |
| Hatching | One tap starts a short reveal; no waiting period |
| Pets | Starter Dog for every player, plus six hatchable species: Dragon, Giraffe, Elephant, Whale, Lion, and Cat |
| Active pet | Shown on screen as a thumbnail; chosen before each target round and on the collection screen from owned pets; Dog by default; saved in the browser; sets the paw used in the round |
| Collection | View the starter Dog, discovered pets, and undiscovered slots |
| Replay | Start another search immediately after the reveal |

A location picker is unnecessary while only one location exists.

## Goblin target round

The round gates each search. It is a light skill challenge, not a punishment: failing only means trying again.

**Confirmed by the user (2026-09-30):**
- Mouse-click target hitting within a **30-second** round.
- Targets are goblin monsters drawn in the same plush style as the pets. They appear at random positions in the play area.
- ~~Hitting more than 75% of the goblins passes the round.~~ Replaced the same day by the user's request for casual-friendly numbers; see "Casual tuning" below.
- Unlimited retries; a failed round can be restarted immediately.
- **Normal / Hard level (2026-10-04):** players pick a **Level** on the round start page. **Normal** awards a Common Egg, and **Hard** unlocks after the first Normal win and awards a Rare Egg (see "Egg tiers"). This replaced the earlier Easy mode and "No timer" checkbox.
- Each hit shows the **active pet's paw** as the hit animation.
- The higher the active pet's tier, the **larger its paw**. A larger paw has a larger hit area, so goblins are easier to hit.

**Casual tuning (confirmed by the user 2026-09-30; tune in playtest):**

| Setting | Value |
| --- | --- |
| Round length | Up to 30 s |
| Goblins per round | 25: the first at 0.5 s, then one about every 1.15 s; the last appears by 28 s |
| Time a goblin stays | 2.0 s, then it escapes (counts as not hit) |
| Goblins on screen at once | At most 2 |
| Goblin hit area | About 64 px across on phones, 76 px on desktop |
| **Pass target** | **Hit 15 of 25** (60%) |
| Reaching the target | The round ends immediately with a pass |

- A casual player using the Dog is expected to land about 18–22 of 25, so most pass on the first or second try. The round is meant as a light gate, not a wall.
- Clicks that hit nothing cost nothing.
- Positions are random but never overlap the HUD or each other.
- The round fails when 30 s run out, or earlier once 15 hits are no longer possible (more than 10 goblins escaped).
- **Hit test:** a click or tap hits a goblin when the active pet's paw circle, centred on the pointer, overlaps the goblin's hit area. One click hits at most one goblin (the most recently appeared).
- **Paw size by tier** (relative to the Dog's base paw; tune in playtest). With a 64 px goblin, the Dog's effective hit area is about 88 px across and the Dragon's about 136 px. The Dragon is deliberately overpowered (user decision 2026-10-01: 3.00×, up from 2.00×) so the rarest pet feels like a big step up:

| Active pet | Tier | Paw size |
| --- | --- | ---: |
| Dog | Starter | 1.00× |
| Cat | Common | 1.15× |
| Giraffe | Uncommon | 1.30× |
| Elephant | Rare | 1.45× |
| Whale | Epic | 1.60× |
| Lion | Legendary | 1.80× |
| Dragon | Mythic | 3.00× |

- **Input (confirmed 2026-09-30):** mouse click and touch tap, because phones and the later mobile apps are in scope. See the accessibility decision below for keyboard and screen-reader players.
- **HUD:** the active pet's thumbnail (its paw is the hit marker), a countdown, and hits against the target, for example `Goblins 12 / 15`. The result screen shows the hits, then either **Search the meadow** (pass) or **Try again** (fail).
- **Hit animation:** every hit stamps the **active pet's paw** where the player clicked or tapped. The paw stamp's drawn size matches its hit area, so a Dragon's paw visibly covers more than the Dog's.
- **Interruptions:** if the page is hidden or loses focus during a round, that round is voided and can be restarted. It never counts as a pass.
- **One pass = one search.** "One search" is one meadow trip: its one to three spot searches, until the egg is found. A passed round is saved so a reload doesn't lose it, and it is used up when that trip's egg is confirmed. If the player already owns an unopened egg or has an egg award pending, skip the round and resume the hatch flow.
- The round never touches rewards. AGS still awards the egg only after the third search, and AGS still selects the pet.

**Accessibility.** The round needs pointer or touch aiming within a time limit, so it is **not** playable with a keyboard alone or a screen reader. Easy mode (no timer; goblins stay until hit) was removed from the player UI when Hard was added on 2026-10-04, so there is currently no timing accommodation for players who need more time or have motor difficulties. The round engine still supports a no-timer option. Both gaps are recorded prototype exceptions, to be revisited before release. The rest of the game stays keyboard and screen-reader accessible.

## Foraging behavior

- The meadow's hiding spots become searchable only after a passed target round (one search chance).
- Show three clearly selectable hiding spots in the meadow.
- Let players choose their order. Spot choice never changes which pet hatches; the interface should not imply otherwise.
- **Random egg spot (decided 2026-09-30):** when a trip starts, the game secretly picks one of the three spots, with equal chance, to hide the egg. The choice is saved, so reloading or retrying can't move it. Every trip still earns exactly one egg; the random spot only changes how many searches it takes (two on average).
- Show search progress, such as `1 / 3 spots searched`.
- After selection, mark a spot as searched and prevent it from counting again.
- A spot without the egg reveals a flavor item such as a leaf, pebble, or petal, and says the egg wasn't there. These don't create an inventory or currency system.
- Searching the egg's spot requests the egg and moves the player to the hatching step. The remaining spots become unavailable for that trip.
- Starting another trip resets the spots and progress, and requires another passed round.

## Egg and pet reveal

- Present the awarded egg with a clear hatch action.
- On activation, play a brief cracking/reveal transition and show the pet's name and appearance.
- Award exactly one pet per egg, even if the player taps repeatedly.
- Clearly label a first discovery as `New pet!`.
- Provide `Search again` and `View collection` actions after the reveal.

### Confirmed starting reward rules

These values are the confirmed prototype balance. They can be revisited after playtesting, but AGS configuration and UI references must use them consistently:

- Use the weighted hatch probabilities for each egg tier in the confirmed rarity tables below.
- Allow duplicate pets and show an owned count for each species.
- Keep the reward independent of hiding-spot order.
- Use a mystery egg appearance before opening; the pet is determined by the online hatch operation, not by browser randomness.
- Resolve the outcome once through AGS when opening an awarded egg; retries must reconcile the same operation without another grant or reroll.

The species roster, rarity labels, and hatch probabilities are confirmed below. Species names are the finalized display names. Pet design details are locked in the [pet design brief](art/pet-designs.md).

### Pet rarity — confirmed order

From most common to rarest: **Cat → Giraffe → Elephant → Whale → Lion → Dragon**.

### Egg tiers

The pets are split between two eggs. Each egg is its own AGS loot box and can only hatch the three pets in its pool.

| Egg | Earned by | Pets |
| --- | --- | --- |
| Common Egg | Winning a Normal round | Cat, Giraffe, Elephant |
| Rare Egg | Winning a Hard round. Hard unlocks after the player's first Normal win. | Whale, Lion, Dragon |

Normal asks for 15 hits from 25 goblins in 30 seconds, with 2-second goblin lifetimes. Hard asks for 18 hits from 28 goblins in 30 seconds, spawning a goblin every second with 1.8-second lifetimes. Both show at most two goblins at a time. The Normal unlock and the tier of an already-earned search are saved per guest in the browser. Like the search pass, this is client-enforced progression, not anti-cheat.

| Rank | Pet | Rarity label | Egg | Loot-box weight | Chance within its egg |
| --- | --- | --- | --- | ---: | ---: |
| 1 — most common | Cat | Common | Common | 40 | 50% |
| 2 | Giraffe | Uncommon | Common | 25 | 31.25% |
| 3 | Elephant | Rare | Common | 15 | 18.75% |
| 4 | Whale | Epic | Rare | 10 | 50% |
| 5 | Lion | Legendary | Rare | 7 | 35% |
| 6 — rarest | Dragon | Mythic | Rare | 3 | 15% |

The species order, tier names, and weights are confirmed for the prototype. Each weight is positive, the weights strictly decrease from Cat through Dragon, and each egg's chances total 100%. A Common Egg can never hatch a Rare Egg pet, and the reverse. How often a player sees each rarity overall therefore depends on how many Hard rounds they win. These values are configured and evaluated by AGS; the browser stores them only as typed display/reference data and never selects a hatch result.

Rarity changes which pet hatches, not whether the player receives an egg. Every completed search still guarantees one egg. The level won decides the egg tier. Spot order, tapping speed, target-round score, and the active pet do not influence rarity.

### Starter Dog

- Every player, including a completely new one, has a **Dog** from the start. It is the default active pet.
- The Dog is a **Starter** tier pet with the smallest paw. It is not in the egg pool, can't be hatched, and doesn't count toward the six-species discovery progress.
- It uses the same plush design language as the other pets: a round, friendly puppy with floppy ears (exact design in the [pet design brief](art/pet-designs.md)).
- **Ownership (revised 2026-09-30):** the Dog is a real AGS item. After login, every player who doesn't have it yet is granted a Dog entitlement automatically, exactly once. The grant path is described in the online spec. The game treats the Dog as the active pet from the first second, so a slow or failed grant never blocks play; a missing grant is requested again on the next login.
- **Active-pet thumbnail:** the current active pet, the Dog by default, is shown on screen as a small portrait thumbnail with its name. It appears in the meadow and in the target-round HUD, so players always know whose paw they're using.

Show the rarity label beside the pet name on the hatch reveal and discovered collection cards. Use a readable text badge; color may supplement it but must not be the only indicator. Keep pet body colors unchanged, including the light-green Dragon. The existing concept sheet remains the character appearance reference; it does not yet display rarity badges.

## Collection

- The starter Dog doesn't need its own collection card. It appears as a selectable **Starter** option in the active-pet choice, so players can switch back to it.
- Show six species slots.
- Use an unknown silhouette or placeholder for species not yet discovered. Hide the species name (show `???`); keep the rarity label.
- Do not show hatch chances or percentages to players anywhere in the collection.
- For discovered species, show the pet art, name, rarity label, and owned count.
- Order collection slots from most common to rarest: Cat, Giraffe, Elephant, Whale, Lion, Dragon.
- Display collection progress, such as `3 / 6 species discovered`. The Dog is not counted.
- **Active pet:** the player can pick the active pet from owned pets (the Dog and any hatched species), both **just before each target round** (a "Choose your pet" step on the round start panel, defaulting to the current active pet) and on the collection screen. Undiscovered pets can't be selected. Mark the current active pet clearly, not by color alone, and show its tier. Paw multipliers aren't shown (minimal copy, 2026-10-02); the bigger paw is felt in the round and seen in the paw stamp.
- The active pet choice is **stored in the browser's local storage** per player and kept across reloads. It is a preference, not reward state. If the saved choice is no longer owned according to AGS, fall back to the Dog. It does not follow the player to another device.
- Let the player return to the meadow without losing progress.

Confirmed online requirement: use AGS device-ID guest login and persistent AGS pet ownership. Generate and retain a random browser-specific ID for returning guests. AGS is authoritative for hatch outcomes and collection progress; local data is only a cache. Clearing browser storage or switching devices does not recover the same guest account automatically. See the [online capability specification](online-spec.md).

## Screens and state flow

`Play (guest login) → Load collection → Round start page → Target round → Round result (retry ↺) → Meadow search → Egg ready → Online hatch → Pet reveal → Round start page or Collection`

**Decided 2026-10-02:** Play goes straight to the round start page. Without a search chance, the meadow *is* that page; the menu's "Meadow" and "Back to meadow" after a hatch also lead there. An owned or pending egg, a pending hatch, or a trip already under way skips it and opens the meadow.

- **Round start page:** artwork of goblins guarding the meadow (a goblin standing in front of each hiding spot on the meadow background), the heading "Goblins are guarding the meadow!", "Choose your pet", the Normal/Hard **Level** choice, and **Start round**. It shows no search progress.
- **Meadow:** hiding spots and search progress, only once a round is passed (or to resume an egg); access to the collection when no hatch is pending.
- **Target round:** 30-second play area with goblins, the active pet's paw, countdown, and score.
- **Round result:** hits with **Search the meadow** (pass) or **Try again** (fail; unlimited). From the guarded meadow there is no "back" option, since the start page is the meadow.
- **Egg ready:** egg display and hatch action.
- **Pet reveal:** pet identity, discovery/duplicate status, and next actions.
- **Collection:** starter Dog, discovered species, unknown slots, counts, active-pet selection, and return action.

These may be panels in one page rather than separate browser routes. A new trip should begin only after the current egg has been resolved.

## Interaction and presentation

- Use the cozy storybook garden art direction below, with readable labels and clear feedback.
- Support small mobile screens and desktop browsers.
- Make interactive spots and buttons usable with touch, mouse, and keyboard. Exception: the target round needs pointer or touch aiming within a time limit and isn't playable by keyboard alone or with a screen reader (recorded prototype exception).
- Do not communicate searched state or pet identity through color alone.
- Keep animations short and respect reduced-motion preferences.
- Aim for a complete round-search-and-hatch cycle of roughly 45–60 seconds. The 30-second round is the only timer; searching and hatching are never timed.

## Art direction — confirmed

The game takes place in a **cozy storybook garden**, with pets inspired by the soft, rounded plush aesthetic of Squishmallows. Create original characters with a consistent plush-like shape language.

### First concept sheet

![Six plush-inspired pet concepts](art/pet-concepts-v2.png)

Concept version 2 updates the Dragon to light green and establishes a shared visual direction for Dragon, Giraffe, Elephant, Whale, Lion, and Cat. This is a draft for visual review, not final game-ready sprite artwork. Individual transparent assets and animation treatments will be derived after the designs are accepted.

### World and interface

- Flat 2D illustration with subtle paper texture and soft shading.
- A fixed search scene with a bush, hollow log, and flower patch as the three search spots. **Changing to a cozy storybook jungle clearing (2026-09-30):** gentle, not dark or dense, with the three spots placed on clear ground in the scene. Wide and tall versions are specified in [the jungle background brief](art/jungle-background.md). The on-screen location name stays "Clover Meadow" and the navigation stays "Meadow" (decided 2026-09-30).
- Cream and sage green as the base palette; butter yellow, peach, and lavender as accents.
- Rounded cream panels, dark brown text, chunky buttons, and generous spacing.
- A sticker-album collection with pet silhouettes for undiscovered species and small duplicate-count badges.
- Keep scenery quieter than the interactive spots and revealed pet so the next action is easy to find.

### Shared pet design language

- Plump oval bodies, soft contours, tiny limbs, and no sharp edges.
- Small embroidered-looking eyes and mouths, gentle expressions, and simple facial features.
- Restrained plush shading and subtle fabric texture, readable at small collection-card sizes.
- Mostly front-facing or slight three-quarter poses with consistent scale, lighting, and detail.
- Distinguish species through silhouette and signature features as well as color.
- Use the same pet artwork in the hatch reveal and collection; scale it to suit each context.

### Confirmed pet roster

The six species, display names, colors, and signature features are finalized for the prototype. See the [production design brief](art/pet-designs.md) for detailed character requirements and framing and export guidance.

| Pet / display name | Final colors | Distinguishing features |
| --- | --- | --- |
| Dragon | Light green with a cream belly | Tiny rounded horns, small wings, a curled tail, and soft back spikes |
| Giraffe | Butter yellow with caramel spots | Stubby ossicones, small ears, and a slightly taller oval body suggesting a neck |
| Elephant | Soft blue-gray with peach ear interiors | Large rounded ears and a short curved trunk |
| Whale | Dusty sky blue with a cream belly | Broad oval body, tiny side flippers, and a visible tail fluke |
| Lion | Warm peach-gold with a caramel mane | A rounded scalloped mane framing a small face and tiny ears |
| Cat | Cream with muted peach patches | Rounded triangular ears, tiny whiskers, and a curled tail |

All six belong to the same whimsical world and can hatch from meadow eggs, including the whale. Realistic habitats and biology do not constrain the prototype.

### Goblins and paws

- **Goblins:** small, mischievous-but-friendly plush monsters in the same shape language as the pets (round bodies, tiny limbs, embroidered faces). Never scary or gory. They need appear, idle, hit (a soft "bonk" squish) and escape states, readable at target size on phones. Two or three color variants are enough.
- **Paw prints:** one paw design per pet (Dog plus six species), matching each pet's colors and features (for example, the Dragon's light-green clawed pad and the Lion's caramel paw). Each paw appears as a brief stamp where the player clicks; its drawn size matches its hit area.

### Motion and reveal

- The bush rustles, the log wiggles, and the flowers part when searched.
- Hatch sequence: two small wobbles, a crack, then the pet pops out with a few sparkles.
- Give the pet a gentle settling bounce to reinforce its soft plush feel.
- Make the hatch reveal the most rewarding visual moment while keeping animation brief.
- Goblins pop in and squish when hit; the paw stamps and fades. Keep each effect brief.
- Reduced-motion mode uses simple state changes or fades without wobble or bounce. Goblins appear and disappear without movement; paw stamps fade without scaling.

### Initial art asset scope

- One meadow background and three search spots with searched-state treatments.
- Six pet illustrations, with silhouettes derived for undiscovered collection slots.
- Starter Dog illustration.
- Goblin target sprites with hit and escape treatments.
- Seven paw-print stamps, one per pet.
- Egg artwork and a simple cracked-shell treatment; final variants remain to be designed.
- Small decorative finds and a reusable sparkle effect.
- Reusable buttons, panels, and collection cards.

## Acceptance criteria

- A new player can complete a target round, a search, and a hatch without a tutorial page.
- A new player has the Dog as their active pet before their first hatch.
- A round lasts at most 30 seconds, passes as soon as 15 of its 25 goblins are hit, and otherwise fails; a failed round can be retried immediately with no limit.
- The active pet's thumbnail is visible in the meadow and during the round, and each hit shows that pet's paw.
- A passed round grants exactly one search, which survives a reload; the meadow can't be searched without a pass, except to resume an egg that is already owned or pending.
- Hit area and paw art follow the active pet's tier, from the Dog (smallest) to the Dragon (largest).
- The player can choose any owned pet as active before each round and on the collection screen; the choice is saved in local storage and falls back to the Dog if no longer owned.
- After login, a player without a Dog is granted exactly one Dog entitlement by AGS; play is never blocked while that grant is pending.
- Each distinct spot selection advances progress exactly once.
- An egg is requested only when the trip's hidden egg spot is searched, at most once per trip; the egg spot is random per trip and doesn't change after a reload.
- One egg produces exactly one pet from that egg's three-species pool: Cat, Giraffe or Elephant from a Common Egg, and Whale, Lion or Dragon from a Rare Egg.
- Configured loot-box weights are positive and strictly decrease from Cat through Dragon in the confirmed order. Each egg's chances total 100%.
- The hatch reveal and discovered collection cards display the correct rarity label.
- Repeated input during transitions cannot duplicate rewards or reroll a pet.
- First discoveries and duplicates are distinguishable.
- The collection accurately shows discovered species and owned counts.
- The player can repeat the loop immediately after hatching.
- After guest login, AGS collection progress survives a page refresh and is reloaded from the server.
- Offline or failed hatch requests never award a local pet; uncertain outcomes are reconciled before retrying.
- The full loop, including the target round, is usable on both a phone-sized viewport and desktop.
- Target-round score and the active pet never change egg awards or hatch odds. Only the level won (Normal or Hard) chooses the egg tier.

## Prototype playtest questions

- Do players understand what to select without guidance?
- Does finding the egg in a random spot feel like a fun surprise?
- Is the egg-to-pet reveal satisfying?
- Do players voluntarily start another search?
- Does collecting six species provide enough motivation?
- Are duplicates acceptable, or do they quickly become frustrating?
- Is the target round fun, or does it feel like a chore before the reward?
- Is "hit 15 of 25" about right for casual players using the Dog's paw? How many tries does a first pass take?
- Do bigger paws make rarer pets feel worth collecting, and do players switch their active pet?

Use a short observed playtest before adding progression systems. A production analytics pipeline is not required for this test.

## Deferred ideas

- Forest and pond locations, each favoring a different pet family.
- A collected pet visibly accompanying the player while searching. (The active pet now affects the target round; a visible companion in the meadow remains deferred.)
- Duplicate protection.
- Additional species and location unlocks.

## Out of scope for the first playable version

- Pet combat, breeding, trading, or multiplayer.
- Currency, shops, paid eggs, and monetization.
- Energy systems, daily limits, retry limits, and real-time incubation.
- Full account registration, account linking/recovery, and cross-device synchronization (guest login and cloud pet ownership are in scope).
- Complex inventories, crafting, and quest systems.

## Decisions before implementation

1. Produce individual pet assets from the finalized pet design brief, and design the egg appearances.
2. Confirm duplicate ownership/count behavior against the selected AGS item model.
3. Finalize the asset production approach; the web stack is agreed in the [technical specification](technical-spec.md).
4. Verify AGS device login, native loot-box behavior, and the trusted egg-award path described in the online spec.
5. Target-round rules confirmed, with Normal and Hard levels.
6. Active-pet storage decided: local storage. Configure and verify the AGS starter-Dog grant after login.
