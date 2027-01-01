import { useEffect, useState } from 'react'
import type { Note } from '../data/bouquet'

export function TypedGiftMessage({ note, delay }: { note: Note; delay: number }) {
  const [visible, setVisible] = useState(0)
  const content = [note.to && `To ${note.to},`, note.message, note.from && `From ${note.from}`].filter(Boolean).join('\n\n')

  useEffect(() => {
    setVisible(0)
    const start = window.setTimeout(() => {
      let count = 0
      const timer = window.setInterval(() => {
        count += 1
        setVisible(count)
        if (count >= content.length) window.clearInterval(timer)
      }, 115)
      return () => window.clearInterval(timer)
    }, delay)
    return () => window.clearTimeout(start)
  }, [content, delay])

  return <section className={`typed-gift-message note-theme-${note.theme}`} aria-label="Gift message"><span>{content.slice(0, visible)}</span>{visible < content.length && <i aria-hidden="true" />}</section>
}
