// Tiny localStorage-backed stores: favorites and recently played. No accounts, no database.
const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback
  } catch {
    return fallback
  }
}
const write = (key, val) => {
  try {
    localStorage.setItem(key, JSON.stringify(val))
  } catch {}
}

const FAVS = 'pp-favs'
const RECENT = 'pp-recent'

export const getFavs = () => read(FAVS, [])
export const isFav = (id) => getFavs().includes(id)
export const toggleFav = (id) => {
  const favs = getFavs()
  const next = favs.includes(id) ? favs.filter((f) => f !== id) : [id, ...favs]
  write(FAVS, next)
  return next.includes(id)
}

export const getRecent = () => read(RECENT, [])
export const addRecent = (id) => {
  const next = [id, ...getRecent().filter((r) => r !== id)].slice(0, 8)
  write(RECENT, next)
  return next
}
