import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { Layers, Trash2 } from 'lucide-react'
import type { Bouquet } from '../data/bouquet'
import { flowers } from '../data/bouquetAssets'

export function StageLayers({ bouquet, change, commit, expand, host }: { bouquet: Bouquet; change: (value: Bouquet, commit?: boolean) => void; commit: () => void; expand: () => void; host: HTMLElement | null }) {
  const [desktopRail, setDesktopRail] = useState(() => window.matchMedia('(min-width: 1450px)').matches)
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1450px)')
    const sync = () => setDesktopRail(media.matches)
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])
  const [open, setOpen] = useState(() => window.matchMedia('(min-width: 1450px)').matches)
  const [filter, setFilter] = useState<'flowers' | 'decorations'>('flowers')
  const [target, setTarget] = useState<{ kind: 'flower' | 'light' | 'photo' | 'letter'; index: number } | null>(null)
  const gesture = useRef<{ id: number; x: number; y: number; width: number; height: number; start: Bouquet } | null>(null)
  const item = target?.kind === 'flower' ? bouquet.slots[target.index] : target?.kind === 'light' ? bouquet.lightStrands[target.index] : target?.kind === 'photo' ? bouquet.photoPick : target?.kind === 'letter' ? bouquet.letter : null
  function patch(values: Record<string, number>, finish = true, base = bouquet) {
    if (!target) return
    change(target.kind === 'flower' ? { ...base, slots: base.slots.map((entry, index) => index === target.index ? { ...entry, ...values } : entry) } : target.kind === 'light' ? { ...base, lightStrands: base.lightStrands.map((entry, index) => index === target.index ? { ...entry, ...values } : entry) } : target.kind === 'photo' ? { ...base, photoPick: { ...base.photoPick, ...values } } : { ...base, letter: { ...base.letter, ...values } }, finish)
  }
  function start(event: PointerEvent<HTMLDivElement>) {
    const frame = event.currentTarget.closest('.stage-card')?.querySelector('.art-frame')?.getBoundingClientRect()
    if (!frame || !item) return
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, width: frame.width, height: frame.height, start: bouquet }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const state = gesture.current
    if (!state || !target || state.id !== event.pointerId) return
    const initial = target.kind === 'flower' ? state.start.slots[target.index] : target.kind === 'light' ? state.start.lightStrands[target.index] : target.kind === 'photo' ? state.start.photoPick : state.start.letter
    patch({ x: initial.x + (event.clientX - state.x) / state.width * 100, y: initial.y + (event.clientY - state.y) / state.height * 100 }, false, state.start)
  }
  function finish() { if (gesture.current) { gesture.current = null; commit() } }
  function select(kind: 'flower' | 'light' | 'photo' | 'letter', index: number) { setTarget({ kind, index }); setOpen(desktopRail); if (!desktopRail) expand() }
  const panel = <div className="stage-layers">
      <button type="button" onClick={() => { setOpen(!open); expand() }}><Layers size={16} /> Layers</button>
      {open && <div className="stage-layer-list"><div className="stage-layer-filters">{(['flowers', 'decorations'] as const).map((value) => <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{value === 'flowers' ? 'Flowers' : 'Decorations'}</button>)}</div>
        {filter === 'flowers' ? bouquet.slots.map((stem, index) => { const asset = flowers.find((entry) => entry.id === stem.flowerId); return asset && <button key={index} onClick={() => select('flower', index)}><img src={asset.path} alt="" />{asset.name} {index + 1}</button> }) : <>
          {bouquet.lightStrands.map((strand, index) => <button key={index} onClick={() => select('light', index)}><img src={strand.asset === 'copy' ? '/assets/Decoration/Lights/Off/image copy.png' : '/assets/Decoration/Lights/Off/Lightsoff.png'} alt="" />Strand {index + 1}</button>)}
          {bouquet.photoPick.enabled && <button onClick={() => select('photo', 0)}><img src={bouquet.photoPick.image} alt="" />Photo pick</button>}
          {bouquet.letter.enabled && <button onClick={() => select('letter', 0)}><img src="/assets/Decoration/Mail-Letter/1-Front.png" alt="" />Mail letter</button>}
        </>}
      </div>}
      {target && item && (!open || desktopRail) && <div className="stage-layer-toolbar"><span>Drag anywhere to move {target.kind === 'flower' ? 'flower' : target.kind === 'light' ? `strand ${target.index + 1}` : target.kind === 'letter' ? 'letter' : 'photo'}</span><div>
        <button aria-label="Decrease size" onClick={() => patch({ scale: Math.max(.45, item.scale - .05) })}>−</button><button aria-label="Increase size" onClick={() => patch({ scale: Math.min(1.6, item.scale + .05) })}>+</button>
        <button onClick={() => patch({ layer: target.kind === 'flower' ? -10 : -1 })}>Back</button><button onClick={() => patch({ layer: target.kind === 'flower' ? 10 : 1 })}>Front</button>
        <button aria-label="Remove selected item" onClick={() => { change(target.kind === 'flower' ? { ...bouquet, slots: bouquet.slots.map((stem, index) => index === target.index ? { ...stem, flowerId: null } : stem) } : target.kind === 'light' ? { ...bouquet, lightStrands: bouquet.lightStrands.filter((_, index) => index !== target.index) } : target.kind === 'photo' ? { ...bouquet, photoPick: { ...bouquet.photoPick, enabled: false } } : { ...bouquet, letter: { ...bouquet.letter, enabled: false } }); setTarget(null) }}><Trash2 size={16} /></button><button onClick={() => { finish(); setTarget(null) }}>Done</button>
      </div></div>}
    </div>
  return <>
    {target && item && <div className="layer-move-surface" onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} aria-label="Drag anywhere to move selected item" />}
    {host && desktopRail ? createPortal(panel, host) : panel}
  </>
}
