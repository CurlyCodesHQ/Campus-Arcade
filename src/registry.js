// Loads game code on demand so the first page load stays small (good for mobile data).
import { catalog } from './catalog.js'

const impls = {}
const pending = {}
export const meta = (id) => catalog.find((g) => g.id === id)
export const getImpl = (id) => impls[id]
export const loadGame = (id) => {
  if (impls[id]) return Promise.resolve(impls[id])
  if (!pending[id]) {
    const m = meta(id)
    if (!m) return Promise.reject(new Error('Unknown game ' + id))
    pending[id] = m.load().then((impl) => (impls[id] = impl))
    pending[id].catch(() => delete pending[id])
  }
  return pending[id]
}
export const roomGames = catalog.filter((g) => !g.solo)
export const allGames = catalog

// "solo" = playable alone, "two" = works with exactly 2, "group" = takes 3 or more (up to 10)
export const matchesFilter = (g, f) => {
  if (f === 'all') return true
  if (f === 'solo') return g.min === 1
  if (f === 'two') return g.min <= 2 && g.max >= 2
  if (f === 'group') return g.max >= 3
  return true
}
