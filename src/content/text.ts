import type { FailureReason } from '../services/connectivity.ts'

// All player-facing text, grouped by screen. Edit wording here; components only
// read from this file. Entries written as functions fill in a changing value
// (a count, a name, a time) — keep the parameter, change the words around it.
//
// Not here on purpose: pet names and rarity labels (Cat, Mythic, …) live in
// src/game/pets.ts because they double as game data.

export const TEXT = {
  app: {
    name: 'Hatch a Pet',
  },

  welcome: {
    eyebrow: 'A cozy garden adventure',
    intro: 'Wander into a little meadow, find a mysterious egg, and meet the soft new friend waiting inside.',
    play: 'Play',
    offline: 'You’re offline. Connect to the internet to open your garden.',
    guestNote: 'Your guest garden lives in this browser. Clearing site data or using private browsing starts a new garden.',
    tutorial: 'Tutorial',
  },

  loading: {
    eyebrow: 'Just a moment',
    signingIn: { title: 'Finding your nest…', body: 'Warming up the meadow and finding your saved garden.', status: 'Signing in.' },
    collection: { title: 'Checking your pets…', body: 'Opening your sticker book before we head outside.', status: 'Loading your collection.' },
  },

  error: {
    eyebrow: 'A tiny rain cloud',
    storageEyebrow: 'Your nest needs a safe spot',
    insecureTitle: 'This page needs a secure address',
    insecureBody: 'Open the game from its https:// address. During development, use localhost on this computer.',
    storageTitle: 'This browser can’t save your guest',
    storageBody: 'Enable browser storage so your garden can recognize you next time.',
    collectionTitle: 'We couldn’t check your pets',
    collectionBody: (hint: string) => `${hint} You’re still signed in; retrying won’t create another guest.`,
    loginBody: (hint: string) => `${hint} Your guest identity is safe.`,
    offline: 'You’re offline. Reconnect before trying again.',
    ready: 'Retry when you’re ready. Your saved progress will be checked.',
    retry: 'Try again',
    back: 'Back to welcome',
  },

  // One sentence per failure class; screens append what is still safe.
  failure: {
    hints: {
      network: 'We couldn’t reach the garden. Check your connection, then try again.',
      busy: 'The garden service is busy. Wait a moment, then try again.',
      service: 'The garden service is having trouble right now. Try again in a little while.',
      forbidden: 'This game couldn’t get permission to reach the garden service, so trying again may not help. Please try later.',
      setup: 'This game couldn’t get permission to reach the garden service, so trying again may not help. Please try later.',
      session: 'Your garden session needs refreshing.',
      unknown: 'Something unexpected happened. Try again.',
    } satisfies Record<FailureReason, string>,
    loginTitles: {
      busy: 'The meadow is busy',
      service: 'The garden service is having trouble',
      stuck: 'The garden gate is stuck',
      other: 'We couldn’t reach the meadow',
    },
  },

  header: {
    brandLabel: 'Hatch a Pet — meadow',
    online: 'Guest garden',
    offline: 'Offline',
    offlineDetail: ' · saved view',
    navLabel: 'Main navigation',
    meadow: 'Meadow',
    tutorial: 'Tutorial',
    collection: 'Collection',
  },

  collection: {
    eyebrow: 'Your sticker book',
    title: 'Little friends, big joy.',
    intro: 'Six little friends are hiding in the meadow. Who will you meet next?',
    speciesLabel: 'species in your collection',
    speciesProgressLabel: 'Owned species',
    pets: (count: number) => `${count} ${count === 1 ? 'pet' : 'pets'}`,
    eggsWaiting: (count: number) => ` · ${count} eggs waiting`,
    refresh: 'Refresh collection',
    refreshing: 'Checking…',
    offline: 'You’re offline. Showing your last saved view; counts may have changed. Refresh when connected.',
    checking: 'Checking your online collection…',
    refreshFailed: (hint: string) => `Couldn’t refresh. ${hint} Showing your last saved view.`,
    lastChecked: (time: string) => `Last checked ${time}.`,
    stale: 'This view may be out of date. Refresh to check.',
    fresh: 'Showing your saved online snapshot.',
    activePetLegend: 'Your active pet',
    emptyTitle: 'Your first friend is waiting.',
    emptyBody: 'Hatch an egg to fill your first sticker. All six friends have a place here.',
    complete: 'All six friends are here! Every extra pet adds to your collection.',
    gridLabel: 'Pets, common to rarest',
    ownedBadge: (count: number) => `${count} owned`,
    undiscoveredName: '???',
    undiscoveredLabel: 'Undiscovered pet',
    activeTag: 'Active pet',
    owned: (count: number) => `${count} owned`,
    notDiscovered: 'Not discovered',
    back: 'Back to meadow',
  },

  meadow: {
    eyebrow: 'Morning in Clover Meadow',
    checkingGarden: 'Checking your garden…',
    titleReady: 'A little mystery awaits.',
    titleGuarded: 'Goblins are guarding the meadow!',
    title: 'Where should we look?',
    introReady: 'Your egg is waiting safely in your nest.',
    introGuarded: 'Bonk 15 goblins to earn a search. A mystery egg is hiding in one of these spots.',
    intro: 'A mystery egg is hiding in one of these spots. Where will you find it?',
    activePetButton: (name: string) => `Active pet: ${name}. Change it in your collection`,
    startRound: 'Start goblin round',
    progressLabel: 'Search progress',
    progressWaitingLabel: 'Next search after hatching',
    progressWaiting: 'Egg waiting',
    progress: (searched: number) => `${searched} / 3`,
    progressAria: 'Spots searched',
    areaLabel: 'Clover Meadow search area',
    statusTitles: { ready: 'Egg ready', pending: 'Finding your egg', guarded: 'Goblins about!', default: 'Meadow discoveries' },
    status: {
      offline: 'You’re offline. Your searches are saved. Connect, then check your garden before continuing.',
      foundChecking: 'You found the egg! Checking it online…',
      checking: 'Checking your garden…',
      ready: 'Your Common Egg is saved in your online collection.',
      guarded: 'Mischievous goblins are guarding the hiding spots. Bonk 15 to earn a search.',
      pending: 'Your searches are saved. We haven’t confirmed an egg yet. Check again to look for it.',
      noEgg: (find: string, left: number) => `${find}, but no egg here. ${left} ${left === 1 ? 'spot' : 'spots'} left to try.`,
      start: 'Pick a hiding spot to begin your little adventure.',
    },
    findsLabel: 'Decorative meadow finds',
    eggFind: 'A mystery egg!',
    findsNote: 'Little keepsakes for this walk.',
    reconnect: 'Reconnect to garden',
    checkAgain: 'Check again',
    hatch: 'Hatch egg',
    // Appended to a failure hint after an error in the meadow.
    safe: { hatch: 'Your hatch is saved; no extra egg will be opened.', egg: 'Your egg is still safe.', searches: 'Your searches are saved.' },
    passSaveFailed: 'This browser couldn’t save your search chance. Enable site storage, then play another round.',
  },

  // Hiding spots and the small things found behind them.
  spots: {
    labels: { bush: 'Berry bush', log: 'Hollow log', flowers: 'Flower patch' },
    finds: { bush: 'A shiny little leaf', log: 'A smooth river pebble', flowers: 'A fallen pink petal' },
    actionSearch: 'search',
    actionSearched: 'searched',
    actionPreview: 'gameplay preview only',
    searched: 'Searched',
  },

  hatch: {
    eyebrow: 'A little mystery',
    meet: (species: string) => `Meet your ${species}!`,
    checkingSaved: 'Checking your saved hatch…',
    opening: 'Opening your egg…',
    beingSaved: 'Your friend is being saved',
    needsCheck: 'Your hatch needs a check',
    offline: 'You’re offline. Your saved hatch is kept safely. Reconnect, then check again; no new egg will be opened.',
    isNew: 'New to your collection!',
    isDuplicate: 'Another familiar friend!',
    nowHave: (count: number, species: string) => `You now have ${count} ${species}.`,
    waiting: 'Waiting for your online hatch result…',
    savedWaiting: 'Your hatch result is saved. Reconnect and check again to confirm your online collection.',
    unconfirmed: 'We couldn’t confirm which friend hatched. Anything that hatched is safe in your collection, and an unopened egg stays yours. No extra egg will be opened.',
    reference: 'Hatch reference:',
    reconnect: 'Reconnect to garden',
    back: 'Back to meadow',
    checkAgain: 'Check hatch again',
    continue: 'Continue to meadow',
  },

  round: {
    sceneLabel: 'Three goblins standing guard in front of the berry bush, the hollow log, and the flower patch in Clover Meadow',
    eyebrow: 'Morning in Clover Meadow',
    title: 'Goblins are guarding the meadow!',
    intro: 'Win a level, then search for its egg.',
    choosePet: 'Choose your pet',
    modeLegend: 'Level',
    modeHard: 'Hard',
    modeNormal: 'Normal',
    start: 'Start round',
    timeLabel: 'Time',
    timeEasy: 'Practice',
    seconds: (seconds: number) => `${seconds}s`,
    goblinsLabel: 'Goblins',
    goblins: (hits: number, target: number) => `${hits} / ${target}`,
    goblinsAria: 'Goblins bonked',
    playingTitle: 'Goblin round in progress',
    areaLabel: 'Goblin play area. Pointer or touch only.',
    liveStatus: (hits: number, target: number) => `${hits} of ${target} goblins bonked`,
    resultEyebrowPassed: 'Search earned',
    resultEyebrow: 'Goblin round',
    passedTitle: 'You did it!',
    pausedTitle: 'Round paused',
    failedTitle: 'So close!',
    passedBody: (hits: number) => `You bonked ${hits} goblins. The meadow is yours to search.`,
    pausedBody: 'You switched away, so this round stopped. Start a new one whenever you’re ready.',
    failedBody: (hits: number, target: number) => `You bonked ${hits} of ${target}. Try again as many times as you like.`,
    search: 'Search the meadow',
    retry: 'Try again',
    back: 'Back to meadow',
  },

  pet: {
    activePet: 'Active pet',
    activeTag: 'Active',
  },

  // Developer-only #round preview (screen-reader status messages).
  preview: {
    passed: 'Preview: a passed round would unlock one search.',
    exit: 'Preview: back to meadow.',
  },
}
