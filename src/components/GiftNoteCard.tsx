import { Flower2, Heart } from 'lucide-react'
import type { PointerEvent } from 'react'
import { motion } from 'framer-motion'
import type { Note } from '../data/bouquet'
import { NOTE_RECT } from '../data/slotLayout'

export function GiftNoteCard({ note, onPointerDown, onPointerMove, onPointerUp, onResizeStart, onResizeMove, onResizeUp }: { note: Note; onPointerDown?: (event: PointerEvent<HTMLElement>) => void; onPointerMove?: (event: PointerEvent<HTMLElement>) => void; onPointerUp?: (event: PointerEvent<HTMLElement>) => void; onResizeStart?: (event: PointerEvent<HTMLButtonElement>) => void; onResizeMove?: (event: PointerEvent<HTMLButtonElement>) => void; onResizeUp?: (event: PointerEvent<HTMLButtonElement>) => void }) {
  return (
    <motion.aside
      className={`gift-note note-theme-${note.theme}`}
      style={{ left: `${NOTE_RECT.left + note.x}%`, top: `${NOTE_RECT.top + note.y}%`, width: `${NOTE_RECT.width}%`, height: `${NOTE_RECT.height}%` }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      initial={{ opacity: 0, rotate: 0, y: 6 }}
      animate={{ opacity: 1, rotate: note.rotation, y: 0, scale: note.scale }}
      exit={{ opacity: 0, rotate: 0, y: 6 }}
      aria-label="Gift note"
    >
      <Heart className="note-heart" aria-hidden="true" />
      <Flower2 className="note-flower" aria-hidden="true" />
      <div className="note-body">
        <strong>{note.to ? `To ${note.to}` : 'For you'}</strong>
        {note.message && <p>{note.message}</p>}
        {note.from && <small>From {note.from}</small>}
      </div>
      {onResizeStart && <button type="button" className="note-resize-handle" aria-label="Resize gift note" onPointerDown={onResizeStart} onPointerMove={onResizeMove} onPointerUp={onResizeUp} onPointerCancel={onResizeUp} />}
    </motion.aside>
  )
}
