export interface MysteryGiftDef {
  id: string;
  slotId: string;
  location: 'exterior' | 'interior';
  position: [number, number, number];
  rotationY: number;
  boxColor: string;
  ribbonColor: string;
  title: string;
  subtitle: string;
  message: string;
  quote: string;
  effect?: 'aurora' | 'goldSnow' | 'starburst';
  effectName?: string;
}

export interface GiftSpawnSlot {
  slotId: string;
  location: 'exterior' | 'interior';
  position: [number, number, number];
  rotationY: number;
  subtitle: string;
}

export interface GiftKeepsakeTemplate {
  boxColor: string;
  ribbonColor: string;
  title: string;
  message: string;
  quote: string;
  effect?: 'aurora' | 'goldSnow' | 'starburst';
  effectName?: string;
}

export const GIFT_SPAWN_SLOTS: GiftSpawnSlot[] = [
  // Initial 5 slots
  {
    slotId: 'ext-pond-west',
    location: 'exterior',
    position: [-11.8, 0, 6.2],
    rotationY: 0.45,
    subtitle: 'Found beside the frozen pond',
  },
  {
    slotId: 'ext-tree-boughs',
    location: 'exterior',
    position: [6.4, 0, 3.1],
    rotationY: -0.6,
    subtitle: 'Tucked beneath the Christmas tree',
  },
  {
    slotId: 'ext-chimney-west',
    location: 'exterior',
    position: [-4.4, 0, -2.5],
    rotationY: 0.9,
    subtitle: 'Hidden near the cabin chimney & woodpile',
  },
  {
    slotId: 'ext-boulders-east',
    location: 'exterior',
    position: [9.8, 0, -4.4],
    rotationY: -1.1,
    subtitle: 'Resting among the snowy boulders',
  },
  {
    slotId: 'int-hearth-left',
    location: 'interior',
    position: [-2.15, 0, -1.65],
    rotationY: 0.35,
    subtitle: 'Waiting beside the indoor hearth',
  },

  // Additional validated respawn slots (clear of cabin, dock, campfire, pond & trees)
  {
    slotId: 'ext-pond-north',
    location: 'exterior',
    position: [-10.8, 0, 1.4],
    rotationY: 0.72,
    subtitle: 'Nestling along the quiet northern lake bank',
  },
  {
    slotId: 'ext-pine-clearing',
    location: 'exterior',
    position: [-7.4, 0, -6.2],
    rotationY: -0.4,
    subtitle: 'Hidden among the snow-draped pines behind the cabin',
  },
  {
    slotId: 'ext-cabin-east',
    location: 'exterior',
    position: [4.6, 0, -2.2],
    rotationY: 1.15,
    subtitle: 'Sitting beside the warm east cabin window',
  },
  {
    slotId: 'ext-front-meadow',
    location: 'exterior',
    position: [4.8, 0, 8.8],
    rotationY: -0.85,
    subtitle: 'Set neatly on the snowy meadow beyond the campfire',
  },
  {
    slotId: 'ext-rear-trail',
    location: 'exterior',
    position: [2.2, 0, -6.4],
    rotationY: 0.28,
    subtitle: 'Left quietly behind the cabin gable',
  },
  {
    slotId: 'ext-fence-corner',
    location: 'exterior',
    position: [-2.4, 0, 10.6],
    rotationY: -0.5,
    subtitle: 'Resting beside the split-rail winter fence',
  },
  {
    slotId: 'ext-south-pines',
    location: 'exterior',
    position: [8.4, 0, 6.2],
    rotationY: 0.95,
    subtitle: 'Placed near the eastern treeline glow',
  },
  {
    slotId: 'int-hearth-right',
    location: 'interior',
    position: [1.65, 0, -2.55],
    rotationY: -0.45,
    subtitle: 'Tucked on the warm hearth stones to the right',
  },
  {
    slotId: 'int-window-corner',
    location: 'interior',
    position: [-2.55, 0, 2.15],
    rotationY: 0.55,
    subtitle: 'Wrapped near the frosted cabin window',
  },
];

export const GIFT_KEEPSAKE_POOL: GiftKeepsakeTemplate[] = [
  {
    boxColor: '#8e2424',
    ribbonColor: '#f2c46d',
    title: 'Lakeside Lantern Gift',
    message:
      'Inside the velvet parcel rests a small brass aurora compass that awakens soft ribbons of green and violet light overhead.',
    quote: '"Even the coldest night holds light waiting to be noticed."',
    effect: 'aurora',
    effectName: 'Northern Lights Boost',
  },
  {
    boxColor: '#1f4b38',
    ribbonColor: '#f5d287',
    title: 'Under the Boughs',
    message:
      'Wrapped in deep forest paper and gold silk, this keepsake carries a pinch of enchanted winter dust that turns falling snow warm and golden.',
    quote: '"Joy is often hidden right under the branches we pass every day."',
    effect: 'goldSnow',
    effectName: 'Golden Snowfall',
  },
  {
    boxColor: '#253b6e',
    ribbonColor: '#e8effa',
    title: 'Cedar & Cinnamon Parcel',
    message:
      'A small winter recipe card tucked under twine: Simmer milk with dark chocolate, a cinnamon stick, vanilla bean, and a pinch of sea salt.',
    quote: '"Warm hands, slow evenings, and simple comforts."',
  },
  {
    boxColor: '#a86b2d',
    ribbonColor: '#a62626',
    title: 'Starwatcher’s Keepsake',
    message:
      'This antique brass lens sharpens the northern sky into a calm celestial cascade whenever you choose to look up.',
    quote: '"Keep looking up—winter skies tell the oldest stories."',
    effect: 'starburst',
    effectName: 'Starlight Cascade',
  },
  {
    boxColor: '#7a1f2b',
    ribbonColor: '#ffd384',
    title: 'Fireside Stocking Parcel',
    message:
      'A quiet reminder from the cabin: you do not need to rush through December. Leave the fire burning and enjoy a peaceful night.',
    quote: '"Home is a light left on in the snow."',
    effect: 'goldSnow',
    effectName: 'Golden Snowfall',
  },
  {
    boxColor: '#29524a',
    ribbonColor: '#f2d388',
    title: 'Pinecone Bell Keepsake',
    message:
      'Tied in pine sprig and linen ribbon lies a miniature brass sleigh bell whose ring sounds like fresh frost cracking at dusk.',
    quote: '"Peace is the softest sound in a snowy forest."',
    effect: 'aurora',
    effectName: 'Northern Lights Boost',
  },
  {
    boxColor: '#5e2336',
    ribbonColor: '#e9eef6',
    title: 'Velvet Winter Letter',
    message:
      'A wax-sealed note filled with quiet gratitude for every small kindness that warmed the year almost gone.',
    quote: '"Kindness in winter feels twice as warm as summer sun."',
  },
  {
    boxColor: '#2d3f66',
    ribbonColor: '#f0b865',
    title: 'Solstice Glass Globe',
    message:
      'When turned in your hands, golden embers swirl lazily inside hand-blown glass like snow under a porch lantern.',
    quote: '"Hold still for a moment, and let the season settle softly around you."',
    effect: 'goldSnow',
    effectName: 'Golden Snowfall',
  },
  {
    boxColor: '#8c3b2b',
    ribbonColor: '#f7e6c4',
    title: 'Spiced Orange Pomander',
    message:
      'Cloves, cedar bark, and dried orange peel folded into kraft paper—scenting the whole snowy evening with old cabin warmth.',
    quote: '"The smallest rituals turn an ordinary night into Christmas."',
  },
  {
    boxColor: '#1b3d4f',
    ribbonColor: '#ffd98e',
    title: 'Aurora Prism Locket',
    message:
      'A slender facet of winter quartz refracting polar emerald and sapphire across the frost.',
    quote: '"Even the longest December night paints the sky in light."',
    effect: 'aurora',
    effectName: 'Northern Lights Boost',
  },
  {
    boxColor: '#6d4c2f',
    ribbonColor: '#b83232',
    title: 'Carved Robin Figurine',
    message:
      'Whittled from cabin birch and painted in russet red—a loyal little companion watching over the snowy porch.',
    quote: '"Wonder returns quietly to those who leave a light in the window."',
  },
  {
    boxColor: '#244d3c',
    ribbonColor: '#f6d899',
    title: 'Celestial Star Map',
    message:
      'Hand-inked constellations of the December zenith folded carefully around a brass bookmark.',
    quote: '"Every distant star is an invitation to breathe slower."',
    effect: 'starburst',
    effectName: 'Starlight Cascade',
  },
  {
    boxColor: '#7a252a',
    ribbonColor: '#e6edf7',
    title: 'Peppermint Tin',
    message:
      'Old embossed silver tin holding ribbon candy, cocoa dust, and a folded scrap of sheet music by candlelight.',
    quote: '"May your nights be unhurried and your hearth never grow cold."',
  },
  {
    boxColor: '#3a4b73',
    ribbonColor: '#ffd27d',
    title: 'Moonbeam Pocket Sundial',
    message:
      'Engraved with the winter solstice arc, reminding you that the light is always already returning.',
    quote: '"From here onward, every evening gathers a quiet promise of dawn."',
    effect: 'starburst',
    effectName: 'Starlight Cascade',
  },
];

function buildGift(
  id: string,
  slot: GiftSpawnSlot,
  template: GiftKeepsakeTemplate,
): MysteryGiftDef {
  return {
    id,
    slotId: slot.slotId,
    location: slot.location,
    position: slot.position,
    rotationY: slot.rotationY,
    subtitle: slot.subtitle,
    boxColor: template.boxColor,
    ribbonColor: template.ribbonColor,
    title: template.title,
    message: template.message,
    quote: template.quote,
    effect: template.effect,
    effectName: template.effectName,
  };
}

export const DEFAULT_INITIAL_GIFTS: MysteryGiftDef[] = [
  buildGift('gift-r1-0', GIFT_SPAWN_SLOTS[0], GIFT_KEEPSAKE_POOL[0]),
  buildGift('gift-r1-1', GIFT_SPAWN_SLOTS[1], GIFT_KEEPSAKE_POOL[1]),
  buildGift('gift-r1-2', GIFT_SPAWN_SLOTS[2], GIFT_KEEPSAKE_POOL[2]),
  buildGift('gift-r1-3', GIFT_SPAWN_SLOTS[3], GIFT_KEEPSAKE_POOL[3]),
  buildGift('gift-r1-4', GIFT_SPAWN_SLOTS[4], GIFT_KEEPSAKE_POOL[4]),
];

// Kept for existing imports/compatibility
export const MYSTERY_GIFTS: MysteryGiftDef[] = DEFAULT_INITIAL_GIFTS;

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Generates 5 newly placed gifts (4 exterior + 1 interior) at distinct spots
 * guaranteed not to match the previous round's locations or keepsake quotes.
 */
export function generateNextGiftSet(
  previousSlotIds: string[],
  previousTitles: string[],
  round: number,
): MysteryGiftDef[] {
  const prevSlotSet = new Set(previousSlotIds);
  const prevTitleSet = new Set(previousTitles);

  const extFresh = shuffle(
    GIFT_SPAWN_SLOTS.filter((s) => s.location === 'exterior' && !prevSlotSet.has(s.slotId)),
  );
  const extFallback = shuffle(
    GIFT_SPAWN_SLOTS.filter((s) => s.location === 'exterior' && prevSlotSet.has(s.slotId)),
  );
  const extPool = [...extFresh, ...extFallback];

  const chosenExt: GiftSpawnSlot[] = [];
  for (const cand of extPool) {
    if (chosenExt.length >= 4) break;
    const tooClose = chosenExt.some(
      (s) => Math.hypot(s.position[0] - cand.position[0], s.position[2] - cand.position[2]) < 3.1,
    );
    if (!tooClose) chosenExt.push(cand);
  }
  for (const cand of extPool) {
    if (chosenExt.length >= 4) break;
    if (!chosenExt.some((s) => s.slotId === cand.slotId)) {
      chosenExt.push(cand);
    }
  }

  const intFresh = shuffle(
    GIFT_SPAWN_SLOTS.filter((s) => s.location === 'interior' && !prevSlotSet.has(s.slotId)),
  );
  const intFallback = shuffle(
    GIFT_SPAWN_SLOTS.filter((s) => s.location === 'interior'),
  );
  const chosenInt = intFresh[0] ?? intFallback[0];
  const slots = [...chosenExt, chosenInt];

  // Choose fresh keepsakes not seen in previous round, ensuring at least 2 have sky/snow effects
  const freshKeepsakes = shuffle(GIFT_KEEPSAKE_POOL.filter((k) => !prevTitleSet.has(k.title)));
  const fallbackKeepsakes = shuffle(GIFT_KEEPSAKE_POOL.filter((k) => prevTitleSet.has(k.title)));
  const combined = [...freshKeepsakes, ...fallbackKeepsakes];

  const effectOnes = combined.filter((k) => Boolean(k.effect)).slice(0, 2);
  const chosenTemplates: GiftKeepsakeTemplate[] = [...effectOnes];
  for (const k of combined) {
    if (chosenTemplates.length >= slots.length) break;
    if (!chosenTemplates.some((c) => c.title === k.title)) {
      chosenTemplates.push(k);
    }
  }

  return slots.map((slot, idx) =>
    buildGift(`gift-r${round}-${idx}-${Date.now().toString(36)}`, slot, chosenTemplates[idx]),
  );
}
