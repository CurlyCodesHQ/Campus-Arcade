import { useEffect, useState } from 'react'

// Dead-simple toast bus: call toast('message') from anywhere.
let listener = null
export const toast = (msg) => listener?.(msg)

export function Toasts() {
  const [items, setItems] = useState([])
  useEffect(() => {
    let n = 0
    listener = (msg) => {
      const id = ++n
      setItems((list) => [...list, { id, msg }])
      setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), 2600)
    }
    return () => (listener = null)
  }, [])
  return (
    <div className="toasts" role="status" aria-live="polite">
      {items.map((t) => (
        <div className="toast pop" key={t.id}>{t.msg}</div>
      ))}
    </div>
  )
}
