// Only released games with public Steam announcements belong in this list.
// Both the browser and server use this mapping. Request parameters never select upstream URLs.
export const steamApps: Record<string, number> = {
  'scary-trucker': 5614750,
}

export interface SteamUpdate {
  gid: string
  game: string
  title: string
  date: string
  patch: boolean
  body: string[]
}

export interface SteamResult {
  items: SteamUpdate[]
  unavailable: string[]
}

export const steamURL = (game: string, id: string) =>
  'https://steamcommunity.com/games/' + steamApps[game] + '/announcements/detail/' + id
