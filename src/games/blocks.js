export const W = 10, H = 20
export const SHAPES = {
  I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
  S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
  Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
  J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
  L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
}
export const COLORS = { I: '#38d9e8', O: '#f2d64b', T: '#b45cf0', S: '#3fcf6e', Z: '#f0525c', J: '#4d7dff', L: '#ff9d2e' }
export const rotate = (m) => m[0].map((_, c) => m.map((r) => r[c]).reverse())
export const emptyBoard = () => Array.from({ length: H }, () => Array(W).fill(''))
export const collides = (board, m, x, y) => {
  for (let r = 0; r < m.length; r++)
    for (let c = 0; c < m[r].length; c++)
      if (m[r][c]) {
        const bx = x + c, by = y + r
        if (bx < 0 || bx >= W || by >= H) return true
        if (by >= 0 && board[by][bx]) return true
      }
  return false
}
export const lock = (board, m, x, y, t) => {
  const b = board.map((r) => [...r])
  m.forEach((row, r) => row.forEach((v, c) => v && y + r >= 0 && (b[y + r][x + c] = t)))
  return b
}
export const clearLines = (b) => {
  const keep = b.filter((r) => r.some((c) => !c))
  const n = H - keep.length
  return { board: [...Array.from({ length: n }, () => Array(W).fill('')), ...keep], n }
}
export const bag = () => {
  const a = Object.keys(SHAPES)
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const LINE_POINTS = [0, 100, 300, 500, 800]
