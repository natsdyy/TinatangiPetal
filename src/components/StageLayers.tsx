import { useEffect, useRef, useState } from 'react'
import type { PointerEvent, DragEvent } from 'react'
import { createPortal } from 'react-dom'
import { GripVertical, Layers, Trash2 } from 'lucide-react'
import type { Bouquet } from '../data/bouquet'
import { flowers, greenery, wrappers } from '../data/bouquetAssets'

export type LayerTarget = { kind: 'flower' | 'light' | 'photo' | 'letter'; index: number }
export function StageLayers({ bouquet, change, commit, expand, host, quickControlsHost, quickTarget }: { bouquet: Bouquet; change: (value: Bouquet, commit?: boolean) => void; commit: () => void; expand: () => void; host: HTMLElement | null; quickControlsHost: HTMLElement | null; quickTarget?: LayerTarget | null }) {
  const [desktopRail, setDesktopRail] = useState(() => window.matchMedia('(min-width: 1450px)').matches)
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1450px)')
    const sync = () => setDesktopRail(media.matches)
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])
  const [open, setOpen] = useState(() => window.matchMedia('(min-width: 1450px)').matches)
  const [target, setTarget] = useState<{ kind: 'flower' | 'light' | 'photo' | 'letter'; index: number } | null>(null)
  const dragging = useRef<{ kind: 'flower' | 'light' | 'photo' | 'letter' | 'wrapper' | 'greenery'; index: number } | null>(null)
  const touchDrag = useRef<{ id: number; source: HTMLButtonElement; destination: HTMLButtonElement | null } | null>(null)
  const lastLayerTap = useRef<{ key: string; time: number } | null>(null)
  const [touchTarget, setTouchTarget] = useState<HTMLButtonElement | null>(null)
  useEffect(() => { if (quickTarget) { setTarget(quickTarget); if (!desktopRail) setOpen(false) } }, [quickTarget, desktopRail])
  const gesture = useRef<{ id: number; x: number; y: number; width: number; height: number; start: Bouquet } | null>(null)
  const item = target?.kind === 'flower' ? bouquet.slots[target.index] : target?.kind === 'light' ? bouquet.lightStrands[target.index] : target?.kind === 'photo' ? bouquet.photoPick : target?.kind === 'letter' ? bouquet.letter : null
  function patch(values: Record<string, number>, finish = true, base = bouquet) {
    if (!target) return
    change(target.kind === 'flower' ? { ...base, slots: base.slots.map((entry, index) => index === target.index ? { ...entry, ...values } : entry) } : target.kind === 'light' ? { ...base, lightStrands: base.lightStrands.map((entry, index) => index === target.index ? { ...entry, ...values } : entry) } : target.kind === 'photo' ? { ...base, photoPick: { ...base.photoPick, ...values } } : { ...base, letter: { ...base.letter, ...values } }, finish)
  }
  function onSelectedArtwork(x: number, y: number) {
    if (!target) return false
    const stage = document.querySelector('.stage-card')
    const artwork = target.kind === 'flower' ? stage?.querySelectorAll('.stem-target')[target.index] : target.kind === 'light' ? stage?.querySelectorAll('.light-decoration')[target.index + (bouquet.lights.enabled ? 1 : 0)] : stage?.querySelector(target.kind === 'photo' ? '.photo-pick' : '.letter-decoration')
    if (!artwork) return false
    const rect = artwork.getBoundingClientRect()
    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
  }
  function start(event: PointerEvent<HTMLDivElement>) {
    if (!onSelectedArtwork(event.clientX, event.clientY)) return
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
  function stepLayer(direction: 'front' | 'back') {
    if (!target) return
    const order = [...bouquet.slots.flatMap((stem, index) => stem.flowerId ? [{ kind: 'flower' as const, index, layer: stem.layer }] : []), ...bouquet.lightStrands.map((strand, index) => ({ kind: 'light' as const, index, layer: strand.layer })), ...(bouquet.photoPick.enabled ? [{ kind: 'photo' as const, index: 0, layer: bouquet.photoPick.layer }] : []), ...(bouquet.letter.enabled ? [{ kind: 'letter' as const, index: 0, layer: bouquet.letter.layer }] : []), ...(bouquet.greeneryIds.length ? [{ kind: 'greenery' as const, index: 0, layer: bouquet.greeneryLayer ?? -1 }] : []), { kind: 'wrapper' as const, index: 0, layer: bouquet.wrapperLayer ?? 30 }].sort((a, b) => b.layer - a.layer)
    const position = order.findIndex((entry) => entry.kind === target.kind && entry.index === target.index)
    const neighbor = order[position + (direction === 'front' ? -1 : 1)]
    if (!neighbor) return
    dragging.current = target
    moveLayer(neighbor.kind, neighbor.index)
  }
  function moveLayer(kind: 'flower' | 'light' | 'photo' | 'letter' | 'wrapper' | 'greenery', index: number) {
    const source = dragging.current
    dragging.current = null
    if (!source || source.kind === kind && source.index === index) return
    const order = [...bouquet.slots.flatMap((entry, itemIndex) => entry.flowerId ? [{ kind: 'flower' as const, index: itemIndex, layer: entry.layer }] : []), ...bouquet.lightStrands.map((entry, itemIndex) => ({ kind: 'light' as const, index: itemIndex, layer: entry.layer })), ...(bouquet.photoPick.enabled ? [{ kind: 'photo' as const, index: 0, layer: bouquet.photoPick.layer }] : []), ...(bouquet.letter.enabled ? [{ kind: 'letter' as const, index: 0, layer: bouquet.letter.layer }] : []), ...(bouquet.greeneryIds.length ? [{ kind: 'greenery' as const, index: 0, layer: bouquet.greeneryLayer ?? -1 }] : []), { kind: 'wrapper' as const, index: 0, layer: bouquet.wrapperLayer ?? 30 }].sort((a, b) => b.layer - a.layer)
    const from = order.findIndex((entry) => entry.kind === source.kind && entry.index === source.index)
    const to = order.findIndex((entry) => entry.kind === kind && entry.index === index)
    if (from < 0 || to < 0) return
    const [moved] = order.splice(from, 1)
    order.splice(to, 0, moved)
    const layerOf = (itemKind: string, itemIndex: number) => order.length - 1 - order.findIndex((entry) => entry.kind === itemKind && entry.index === itemIndex)
    change({ ...bouquet, wrapperLayer: layerOf('wrapper', 0), greeneryLayer: bouquet.greeneryIds.length ? layerOf('greenery', 0) : bouquet.greeneryLayer, slots: bouquet.slots.map((entry, itemIndex) => entry.flowerId ? { ...entry, layer: layerOf('flower', itemIndex) } : entry), lightStrands: bouquet.lightStrands.map((entry, itemIndex) => ({ ...entry, layer: layerOf('light', itemIndex) })), photoPick: { ...bouquet.photoPick, layer: bouquet.photoPick.enabled ? layerOf('photo', 0) : bouquet.photoPick.layer }, letter: { ...bouquet.letter, layer: bouquet.letter.enabled ? layerOf('letter', 0) : bouquet.letter.layer } }, true)
  }
  function layerProps(kind: 'flower' | 'light' | 'photo' | 'letter' | 'wrapper' | 'greenery', index: number) {
    return { draggable: true, onPointerDown: (event: PointerEvent<HTMLButtonElement>) => { if (event.pointerType === 'mouse' || !(event.target as Element).closest('.layer-drag-handle')) return; event.preventDefault(); dragging.current = { kind, index }; touchDrag.current = { id: event.pointerId, source: event.currentTarget, destination: null }; event.currentTarget.setPointerCapture(event.pointerId) }, onPointerMove: (event: PointerEvent<HTMLButtonElement>) => { const state = touchDrag.current; if (!state || state.id !== event.pointerId) return; const candidate = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLButtonElement>('.stage-layer-list > button[draggable="true"]') ?? null; state.destination = candidate && candidate !== state.source ? candidate : null; setTouchTarget(state.destination); const list = state.source.closest<HTMLElement>('.stage-layer-list'); if (list && event.clientY < list.getBoundingClientRect().top + 35) list.scrollTop -= 12; else if (list && event.clientY > list.getBoundingClientRect().bottom - 35) list.scrollTop += 12 }, onPointerUp: (event: PointerEvent<HTMLButtonElement>) => { const state = touchDrag.current; if (!state || state.id !== event.pointerId) return; const destination = state.destination; touchDrag.current = null; setTouchTarget(null); if (destination) { const [targetKind, targetIndex] = (destination.dataset.layerKey ?? '').split(':'); moveLayer(targetKind as typeof kind, Number(targetIndex)) } else dragging.current = null }, onPointerCancel: () => { touchDrag.current = null; dragging.current = null; setTouchTarget(null) }, onDragStart: (event: DragEvent<HTMLButtonElement>) => { dragging.current = { kind, index }; event.dataTransfer.setData('text/plain', `${kind}:${index}`); event.dataTransfer.effectAllowed = 'move' }, onDragEnd: () => { dragging.current = null }, onDragOver: (event: DragEvent<HTMLButtonElement>) => { event.preventDefault(); event.dataTransfer.dropEffect = 'move' }, onDrop: (event: DragEvent<HTMLButtonElement>) => { event.preventDefault(); moveLayer(kind, index) } }
  }
  const rotationValue = target?.kind === 'flower' ? bouquet.slots[target.index].rotation : target?.kind === 'light' ? bouquet.lightStrands[target.index].rotation : target?.kind === 'letter' ? bouquet.letter.rotation : 0
  useEffect(() => {
    if (!target) return
    const closeOnOutsideTap = (event: globalThis.PointerEvent) => {
      const element = event.target as Element
      if (element.closest('.stage-layer-toolbar') || element.closest('.stage-layers') || onSelectedArtwork(event.clientX, event.clientY)) return
      finish()
      setTarget(null)
    }
    document.addEventListener('pointerdown', closeOnOutsideTap)
    return () => document.removeEventListener('pointerdown', closeOnOutsideTap)
  }, [target])
  const panel = <div className="stage-layers">
      <button type="button" onClick={() => { if (!desktopRail) setOpen(!open); expand() }}><Layers size={16} /> Layers</button>
      {(open || desktopRail) && <div className="stage-layer-list"><span className="stage-layer-hint">Drag rows to arrange front to back</span>
          {[...bouquet.slots.flatMap((stem, index) => stem.flowerId ? [{ kind: 'flower' as const, index, layer: stem.layer }] : []), ...bouquet.lightStrands.map((strand, index) => ({ kind: 'light' as const, index, layer: strand.layer })), ...(bouquet.photoPick.enabled ? [{ kind: 'photo' as const, index: 0, layer: bouquet.photoPick.layer }] : []), ...(bouquet.letter.enabled ? [{ kind: 'letter' as const, index: 0, layer: bouquet.letter.layer }] : []), ...(bouquet.greeneryIds.length ? [{ kind: 'greenery' as const, index: 0, layer: bouquet.greeneryLayer ?? -1 }] : []), { kind: 'wrapper' as const, index: 0, layer: bouquet.wrapperLayer ?? 30 }].sort((a, b) => b.layer - a.layer).map(({ kind, index }) => <button key={`${kind}-${index}`} data-layer-key={`${kind}:${index}`} className={touchTarget?.dataset.layerKey === `${kind}:${index}` ? 'is-drop-target' : ''} {...layerProps(kind, index)} onClick={() => { const key = `${kind}:${index}`; const now = Date.now(); if (lastLayerTap.current?.key === key && now - lastLayerTap.current.time < 450) { lastLayerTap.current = null; if (kind !== 'wrapper' && kind !== 'greenery') select(kind, index) } else lastLayerTap.current = { key, time: now } }}><GripVertical className="layer-drag-handle" size={17} aria-hidden="true" /><img draggable={false} src={kind === 'flower' ? flowers.find((entry) => entry.id === bouquet.slots[index].flowerId)?.path : kind === 'light' ? bouquet.lightStrands[index].asset === 'copy' ? '/assets/Decoration/Lights/Off/image copy.png' : '/assets/Decoration/Lights/Off/Lightsoff.png' : kind === 'photo' ? bouquet.photoPick.image : kind === 'wrapper' ? wrappers.find((entry) => entry.id === bouquet.wrapperId)?.front : kind === 'greenery' ? greenery.find((entry) => bouquet.greeneryIds.includes(entry.id))?.path : '/assets/Decoration/Mail-Letter/1-Front.png'} alt="" />{kind === 'flower' ? `${flowers.find((entry) => entry.id === bouquet.slots[index].flowerId)?.name} ${index + 1}` : kind === 'light' ? `Strand ${index + 1}` : kind === 'photo' ? 'Photo pick' : kind === 'wrapper' ? 'Front bouquet sleeve' : kind === 'greenery' ? 'Greenery' : 'Mail letter'}</button>)}
      </div>}
    </div>
  const toolbar = target && item && (!open || desktopRail) && <div className="stage-layer-toolbar"><span>Drag anywhere to move {target.kind === 'flower' ? 'flower' : target.kind === 'light' ? `strand ${target.index + 1}` : target.kind === 'letter' ? 'letter' : 'photo'}</span><div>
        <label className="stage-layer-size">Size <output>{Math.round(item.scale * 100)}%</output><input type="range" min="45" max="160" value={Math.round(item.scale * 100)} aria-label="Selected layer size" onChange={(event) => patch({ scale: Number(event.target.value) / 100 }, false)} onPointerUp={commit} onPointerCancel={commit} onKeyUp={commit} onBlur={commit} /></label>
        {target.kind !== 'photo' && <label className="stage-layer-size">Rotation <output>{rotationValue}°</output><input type="range" min="0" max="360" value={rotationValue} aria-label="Selected layer rotation" onChange={(event) => patch({ rotation: Number(event.target.value) }, false)} onPointerUp={commit} onPointerCancel={commit} onKeyUp={commit} onBlur={commit} /></label>}
        <button onClick={() => stepLayer('back')}>Back</button><button onClick={() => stepLayer('front')}>Front</button>
        <button aria-label="Remove selected item" onClick={() => { change(target.kind === 'flower' ? { ...bouquet, slots: bouquet.slots.map((stem, index) => index === target.index ? { ...stem, flowerId: null } : stem) } : target.kind === 'light' ? { ...bouquet, lightStrands: bouquet.lightStrands.filter((_, index) => index !== target.index) } : target.kind === 'photo' ? { ...bouquet, photoPick: { ...bouquet.photoPick, enabled: false } } : { ...bouquet, letter: { ...bouquet.letter, enabled: false } }); setTarget(null) }}><Trash2 size={16} /></button><button onClick={() => { finish(); setTarget(null) }}>Done</button>
      </div></div>
  return <>
    {target && item && <div className="layer-move-surface" onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} aria-label="Drag anywhere to move selected item" />}
    {host && desktopRail ? createPortal(panel, host) : panel}
    {desktopRail && quickControlsHost ? createPortal(toolbar, quickControlsHost) : toolbar}
  </>
}
