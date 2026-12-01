export interface AdventSurprise {
  day: number;
  title: string;
  type: 'message' | 'fact' | 'quote' | 'gift' | 'effect';
  body: string;
  effect?: 'aurora' | 'goldSnow' | 'starburst' | 'chime';
  effectLabel?: string;
}

export const ADVENT_SURPRISES: AdventSurprise[] = [
  {
    day: 1,
    title: 'First Lantern Lit',
    type: 'message',
    body: 'December begins quietly. Light a lantern on the porch, let the pine forest settle under fresh snow, and take a slow breath.',
  },
  {
    day: 2,
    title: 'Silence of Snowfall',
    type: 'fact',
    body: 'Freshly fallen snow traps pockets of air between delicate ice crystals, absorbing sound waves and creating that unmistakable hushed winter stillness.',
  },
  {
    day: 3,
    title: 'Northern Sky Glow',
    type: 'effect',
    body: 'Look upward toward the midnight ridge—an emerald ribbon of winter aurora shimmers softly above the pines.',
    effect: 'aurora',
    effectLabel: 'Awaken Northern Lights',
  },
  {
    day: 4,
    title: 'Scandinavian Hygge',
    type: 'quote',
    body: '"May your walls know joy, may every room hold laughter, and may every window open to great possibility."',
  },
  {
    day: 5,
    title: 'Pine & Cedar Aroma',
    type: 'fact',
    body: 'Evergreen needles produce natural phytoncides and pinene even in freezing weather—the crisp scent that makes winter woods feel alive.',
  },
  {
    day: 6,
    title: 'Golden Snowfall',
    type: 'effect',
    body: 'For a moment tonight, the snowfall catches the warm candlelight from the cabin windows and drifts down like stardust.',
    effect: 'goldSnow',
    effectLabel: 'Shimmer Golden Snow',
  },
  {
    day: 7,
    title: 'The Hearth Keeper',
    type: 'message',
    body: 'Step inside the cabin and leave the fireplace burning in Cozy Mode while you read, write, or work through the evening.',
  },
  {
    day: 8,
    title: 'Winter Solstice Approach',
    type: 'fact',
    body: 'Before electric bulbs, evergreen boughs were brought indoors in December as a living promise that light and warmth always return.',
  },
  {
    day: 9,
    title: 'A Note for Later',
    type: 'message',
    body: 'Open the Christmas Notes desk inside the cabin and write one small wish for someone you care about—or for your future self.',
  },
  {
    day: 10,
    title: 'The Longest Shadows',
    type: 'quote',
    body: '"In the depth of winter, I finally learned that within me there lay an invincible summer." — Albert Camus',
  },
  {
    day: 11,
    title: 'Starlight Cascade',
    type: 'effect',
    body: 'Tonight the winter sky brightens with crisp constellation light above the frozen pond.',
    effect: 'starburst',
    effectLabel: 'Brighten Starlight',
  },
  {
    day: 12,
    title: 'Twelve Nights of Warmth',
    type: 'gift',
    body: 'Halfway to Christmas Eve. Pause for a cup of spiced cocoa, listen to the winter bells, and admire the ornaments you placed on the tree.',
    effect: 'chime',
    effectLabel: 'Ring Winter Bells',
  },
  {
    day: 13,
    title: 'Lucia Candlelight',
    type: 'fact',
    body: 'Across Scandinavia, December 13 is celebrated with candles and saffron buns—bringing gentle light into the darkest stretch of the year.',
  },
  {
    day: 14,
    title: 'Six-Sided Crystals',
    type: 'fact',
    body: 'Because water molecules bond at 120-degree angles when freezing, nearly every snowflake grows with six-fold symmetry shaped by temperature and humidity.',
  },
  {
    day: 15,
    title: 'Quiet Focus',
    type: 'message',
    body: 'Light the Focus Lantern inside the cabin for a calm 25-minute session beside the crackling hearth.',
  },
  {
    day: 16,
    title: 'Midnight Blue & Amber',
    type: 'quote',
    body: '"Christmas is not a time nor a season, but a state of mind. To cherish peace and goodwill is to have the real spirit of Christmas."',
  },
  {
    day: 17,
    title: 'The Frozen Pond',
    type: 'fact',
    body: 'Clear black lake ice forms slowly on calm, windless freezing nights—locking tiny bubbles beneath a mirror-smooth surface.',
  },
  {
    day: 18,
    title: 'Sleigh Bell Echo',
    type: 'effect',
    body: 'Listen closely across the snowfield—a soft winter chime carries on the breeze.',
    effect: 'chime',
    effectLabel: 'Play Winter Chime',
  },
  {
    day: 19,
    title: 'Handcrafted Ornaments',
    type: 'message',
    body: 'Try adding a golden ribbon or switching the Christmas tree lights to Candle Amber for a nostalgic vintage glow.',
  },
  {
    day: 20,
    title: 'Star of Bethlehem',
    type: 'quote',
    body: '"Look at how a single candle can both defy and define the darkness." — Anne Frank',
  },
  {
    day: 21,
    title: 'Winter Solstice',
    type: 'fact',
    body: 'Today marks the astronomical turning point of winter in the Northern Hemisphere—from tomorrow onward, each day quietly grows brighter.',
  },
  {
    day: 22,
    title: 'Aurora Over the Ridge',
    type: 'effect',
    body: 'Solar winds dance high above the mountain peaks, painting the midnight sky in pale jade and frost violet.',
    effect: 'aurora',
    effectLabel: 'Awaken Northern Lights',
  },
  {
    day: 23,
    title: 'Eve Before the Eve',
    type: 'message',
    body: 'Stack one more cedar log on the hearth, check your wishlist notes, and let the cabin glow softly into the night.',
  },
  {
    day: 24,
    title: 'Christmas Eve',
    type: 'gift',
    body: 'The fire is warm, the tree is glowing, and snow drifts softly past the window. Wishing you peace, wonder, and a bright Christmas morning.',
    effect: 'goldSnow',
    effectLabel: 'Celebrate with Golden Snow',
  },
];
