export const studio = {
  name: 'ArchaldStudio',
  origin: 'https://archaldstudio.com',
  intro: 'An independent game studio creating unexpected experiences.',
  motto: 'Independent by design. Different by nature.',
  logo: '/media/archald.png',
  contact: 'dillonleehowell@gmail.com', // Public support contact listed on Steam
  topics: [
    'General inquiries',
    'Content creators',
    'Press & media',
    'Publishing opportunities',
    'Business inquiries',
    'Platform partnerships',
  ],
}

export const worlds = [
  {
    id: 'summit',
    title: 'The summit',
    description: 'A retriever in a red scarf looks out over a sea of suspended rock.',
  },
  { id: 'tide', title: 'High tide', description: 'The dog watches a whale sail over a stormy ocean.' },
  { id: 'signal', title: 'Night signal', description: 'From a rooftop the dog surveys a distant city.' },
]

export interface Game {
  slug: string
  name: string
  status: string
  release: string
  tagline: string
  summary: string
  paragraphs: string[]
  platforms: string[]
  modes: string
  genre: string
  store: { name: string; url: string }
  shop?: string
  art: string
  cover: string
  logo: string
  trailer: string
  captions?: string
  screenshots: { src: string; thumb: string; alt: string }[]
  press: { file: string; contents: string }
}

const gallery: [number, string][] = [
  [1, 'The truck outside Last Light on a snowy night'],
  [2, 'Holiday lights in the cab on the approach to North Pass'],
  [3, 'A police officer shines a light through the side window'],
  [5, 'A payphone beside the road'],
  [10, 'A shower of sparks seen through the windshield'],
  [8, 'A television flickers in a motel room'],
  [4, 'A rain-streaked windshield and a quiet CB radio'],
  [11, 'Headlights pick out the girders of a dark bridge'],
  [6, 'Red and green lights in the containment lab'],
  [7, 'Parked trucks in a cavernous garage'],
  [12, 'The Jeremy Bowl minigame at the truck stop'],
]

const trucker: Game = {
  slug: 'scary-trucker',
  name: 'Scary Trucker',
  status: 'Available now',
  release: '2026-12-17',
  tagline: 'Night driving is the easy part.',
  summary:
    'An atmospheric first-person horror game where an ordinary delivery across the American Midwest turns into a fight to get back to your truck.',
  paragraphs: [
    'Denver to Kansas City. One load of meat. You’re Taylor, a trucker on the night shift in December 1984. Tune the radio, settle into the cab and head east toward North Pass.',
    'You’ll need to pull over eventually. Grab a bite, check the tires and talk to the people working through the night. Keep an eye on the distance back to the cab. And remember which door you left unlocked.',
    'Drive alone or bring up to three friends along for the ride.',
  ],
  platforms: ['Windows', 'macOS', 'Linux'],
  modes: 'Solo or online co-op · 1–4 players',
  genre: 'First-person horror',
  store: { name: 'Steam', url: 'https://store.steampowered.com/app/5614750/' },
  shop: 'https://scarytruckergame.myshopify.com',
  art: '/scary-trucker/hero.webp',
  cover: '/scary-trucker/cover.jpg',
  logo: '/scary-trucker/logo.png',
  trailer: '/scary-trucker/trailer.mp4',
  captions: '/scary-trucker/captions.vtt',
  screenshots: gallery.map(([id, alt]) => ({
    src: '/scary-trucker/shot-' + id + '.webp',
    thumb: '/scary-trucker/shot-' + id + '-sm.webp',
    alt,
  })),
  press: {
    file: '/press/scary-trucker.zip',
    contents: 'Studio and game logos, key art and 11 full-resolution screenshots',
  },
}
export const games: Game[] = [trucker]
export const showTeaser = true

export const socials: Record<string, string | undefined> = {
  Discord: 'https://discord.com/invite/8RzGyvTaPH',
  Instagram: 'https://www.instagram.com/scary.trucker.game/',
  YouTube: undefined,
  TikTok: undefined,
  Steam: trucker.store.url,
  Merchandise: trucker.shop,
}

type Category =
  | 'Announcement'
  | 'Development'
  | 'Release'
  | 'Patch notes'
  | 'Trailer'
  | 'Community'
  | 'Behind the scenes'
  | 'Creator coverage'
export interface Story {
  slug: string
  category: Category
  game?: string
  title: string
  date: string
  image: string
  thumbnail?: string
  body: string[]
  source?: { label: string; url: string }
  trailer?: string
}
function update(
  id: string,
  title: string,
  date: string,
  category: Category,
  index: number | string,
  ...body: string[]
): Story {
  const image = typeof index === 'number' ? trucker.screenshots[index].src : index
  return {
    slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    title,
    date,
    category,
    game: trucker.slug,
    image,
    thumbnail: image.replace('.webp', '-sm.webp'),
    body,
    source: {
      label: 'Original post on Steam',
      url: 'https://steamcommunity.com/games/5614750/announcements/detail/' + id,
    },
  }
}

export const stories: Story[] = [
  update(
    '1852363463750507',
    'Room for One More',
    '2026-12-22',
    'Patch notes',
    7,
    'Locking up before entering the tunnel at County Cut used to work a little too well. A friend could start the crawl and leave the whole crew locked out.',
    'The cab now unlocks when you return from the tunnel. We also fixed a separate problem that kept a fourth player outside whenever three people crowded the aisle. There’s space behind the seats. Everybody gets a ride.',
  ),
  update(
    '1852363463748822',
    'The After Hours Update',
    '2026-12-21',
    'Development',
    '/scary-trucker/after-hours.webp',
    'Four people in the cab means three people waiting for a turn behind the wheel. We wanted to give passengers a few more ways to spend that time.',
    'Press 3 to open the auxiliary power panel. You and another passenger can turn the relays together to clear a fogged windshield or get a tire changed faster.',
    'Off duty? Take a seat in the bunk and try to beat the crew record on Stack Shift or Night Crossing. If you’re driving alone, park first, then turn on the TV and tap Crouch while looking at it.',
    'We also rebuilt three scares in the game engine and fixed a door prompt that went missing at the worst possible moment in the lab.',
  ),
  update(
    '1852363463745197',
    'More for the crew to do',
    '2026-12-20',
    'Patch notes',
    1,
    'The passenger seat just got a few more responsibilities. You can flag a flat tire from the cab, answer the attendant and carry dinner to the table.',
    'If the person who ordered the food disconnects, someone else can finish the meal. If the driver drops out during Crosswinds, the host can take over.',
    'We fixed a bug that left a passenger stuck in neutral after a quick gear change. We also made it possible to reopen the cab guide with F1. Make sure everybody updates before joining a co-op lobby.',
  ),
  {
    ...update(
      '1852363463730006',
      'Scary Trucker is out now',
      '2026-12-17',
      'Release',
      0,
      'Our debut game, Scary Trucker, is available on Steam. Load up in Denver and make the overnight drive to Kansas City, alone or with up to three friends.',
    ),
    trailer: trucker.trailer,
  },
].sort((a, b) => b.date.localeCompare(a.date))

export const gamePath = (game: Game) => '/games/' + game.slug
export const pressPath = (game: Game) => '/press/' + game.slug
export const storyPath = (post: Story) => '/news/' + post.slug
export const routes = [
  '/',
  ...games.flatMap((game) => [gamePath(game), pressPath(game)]),
  ...stories.map(storyPath),
]

export function dateLabel(value: string) {
  return new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
