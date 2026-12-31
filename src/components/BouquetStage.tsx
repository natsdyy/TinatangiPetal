import { useRef } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Flower2, MousePointer2, Plus, Sparkles } from 'lucide-react'
import { flowers, greenery, wrappers } from '../data/bouquetAssets'
import { clamp } from '../data/bouquet'
import type { Adjustment, Bouquet, Stem } from '../data/bouquet'
import { ART_HEIGHT, ART_WIDTH, FLOWER_HEIGHT, FLOWER_WIDTH, getWrapperRect, slotLayout } from '../data/slotLayout'
import { GiftNoteCard } from './GiftNoteCard'

type Props = {
  bouquet: Bouquet
  tab: 'wrapper' | 'greenery' | 'flowers' | 'note' | 'share'
  selected: number
  showSelection: boolean
  wrapped: boolean
  readOnly: boolean
  animation: number
  onSelect: (index: number) => void
  onAdjust: (index: number, adjustment: Adjustment) => void
  onCommit: () => void
  onCancel: () => void
  onUnwrap: () => void
  onDropFlower: (index: number, flowerId: typeof flowers[number]['id']) => void
  onAddStem: () => void
  onNoteMove: (x: number, y: number, scale?: number) => void
  onWrapperMove: (x: number, y: number) => void
  onGreeneryMove: (x: number, y: number) => void
}


type Drag = { index: number; id: number; x: number; y: number; width: number; height: number; adjustment: Pick<Stem, 'rotation' | 'scale' | 'x' | 'y'>; moved: boolean }

export function BouquetStage({ bouquet, tab, selected, showSelection, wrapped, readOnly, animation, onSelect, onAdjust, onCommit, onCancel, onUnwrap, onDropFlower, onAddStem, onNoteMove, onWrapperMove, onGreeneryMove }: Props) {
  const drag = useRef<Drag | null>(null)
  const reduceMotion = useReducedMotion()
  const noteDrag = useRef<{ id: number; x: number; y: number; startX: number; startY: number; width: number; height: number } | null>(null)
  const noteResize = useRef<{ id: number; scale: number; startX: number; width: number } | null>(null)
  const wrapper = wrappers.find(({ id }) => id === bouquet.wrapperId) ?? wrappers[0]
  const wrapperStyle = Object.fromEntries(Object.entries(getWrapperRect(bouquet.wrapperSize, bouquet.wrapperPosition, bouquet.wrapperWidth, bouquet.wrapperHeight)).map(([key, value]) => [key, `${value}%`]))
  const numberOfStems = bouquet.slots.filter(({ flowerId }) => flowerId).length
  const layerDrag = useRef<{ kind: 'wrapper' | 'greenery'; id: number; x: number; y: number; startX: number; startY: number; width: number; height: number } | null>(null)
  function startLayerDrag(event: PointerEvent<HTMLElement>, kind: 'wrapper' | 'greenery') {
    if (readOnly || (kind === 'wrapper' && tab !== 'wrapper') || (kind === 'greenery' && tab !== 'greenery')) return
    const frame = event.currentTarget.closest('.art-frame')?.getBoundingClientRect()
    const position = kind === 'wrapper' ? bouquet.wrapperPosition : bouquet.greeneryPosition
    layerDrag.current = { kind, id: event.pointerId, x: event.clientX, y: event.clientY, startX: position.x, startY: position.y, width: frame?.width ?? 440, height: frame?.height ?? 440 }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function moveLayerDrag(event: PointerEvent<HTMLElement>) {
    const gesture = layerDrag.current
    if (!gesture || gesture.id !== event.pointerId) return
    const x = clamp(Math.round((gesture.startX + (event.clientX - gesture.x) / gesture.width * 100) * 10) / 10, -18, 18)
    const y = clamp(Math.round((gesture.startY + (event.clientY - gesture.y) / gesture.height * 100) * 10) / 10, -16, 16)
    if (gesture.kind === 'wrapper') onWrapperMove(x, y)
    else onGreeneryMove(x, y)
  }
  function endLayerDrag() { if (layerDrag.current) { layerDrag.current = null; onCommit() } }

  function startDrag(event: PointerEvent<HTMLButtonElement>, index: number) {
    if (readOnly || tab !== 'flowers' || event.button !== 0 || drag.current) return
    const { rotation, scale, x, y } = bouquet.slots[index]
    const frame = event.currentTarget.closest('.art-frame')?.getBoundingClientRect()
    drag.current = { index, id: event.pointerId, x: event.clientX, y: event.clientY, width: frame?.width ?? 440, height: frame?.height ?? 440, adjustment: { rotation, scale, x, y }, moved: false }
    event.currentTarget.setPointerCapture(event.pointerId)
    onSelect(index)
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const gesture = drag.current
    if (!gesture || gesture.id !== event.pointerId || !bouquet.slots[gesture.index].flowerId) return
    const dx = event.clientX - gesture.x
    const dy = event.clientY - gesture.y
    if (!gesture.moved && Math.hypot(dx, dy) < 6) return
    gesture.moved = true
    onAdjust(gesture.index, {
      rotation: gesture.adjustment.rotation,
      scale: gesture.adjustment.scale,
      x: clamp(Math.round((gesture.adjustment.x + dx / gesture.width * 100) * 10) / 10, -38, 38),
      y: clamp(Math.round((gesture.adjustment.y + dy / gesture.height * 100) * 10) / 10, -30, 30),
    })
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>, canceled = false) {
    const gesture = drag.current
    if (!gesture || gesture.id !== event.pointerId) return
    drag.current = null
    if (!gesture.moved) return
    if (canceled) onCancel()
    else onCommit()
  }

  function startNoteDrag(event: PointerEvent<HTMLElement>) {
    if (readOnly || event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const frame = event.currentTarget.closest('.art-frame')?.getBoundingClientRect()
    noteDrag.current = { id: event.pointerId, x: bouquet.note.x, y: bouquet.note.y, startX: event.clientX, startY: event.clientY, width: frame?.width ?? 440, height: frame?.height ?? 440 }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function moveNoteDrag(event: PointerEvent<HTMLElement>) {
    const dragState = noteDrag.current
    if (!dragState || dragState.id !== event.pointerId) return
    event.preventDefault()
    onNoteMove(Math.max(-42, Math.min(42, dragState.x + (event.clientX - dragState.startX) / dragState.width * 100)), Math.max(-42, Math.min(42, dragState.y + (event.clientY - dragState.startY) / dragState.height * 100)))
  }

  function endNoteDrag(event: PointerEvent<HTMLElement>) { if (noteDrag.current?.id === event.pointerId) { noteDrag.current = null; onCommit() } }
  function startNoteResize(event: PointerEvent<HTMLButtonElement>) { if (readOnly) return; event.preventDefault(); event.stopPropagation(); const frame = event.currentTarget.closest('.art-frame')?.getBoundingClientRect(); noteResize.current = { id: event.pointerId, scale: bouquet.note.scale, startX: event.clientX, width: frame?.width ?? 440 }; event.currentTarget.setPointerCapture(event.pointerId) }
  function moveNoteResize(event: PointerEvent<HTMLElement>) { const state = noteResize.current; if (!state || state.id !== event.pointerId) return; onNoteMove(bouquet.note.x, bouquet.note.y, Math.max(.65, Math.min(1.6, state.scale + (event.clientX - state.startX) / state.width))) }
  function endNoteResize(event: PointerEvent<HTMLElement>) { if (noteResize.current?.id === event.pointerId) { noteResize.current = null; onCommit() } }

  return (
    <section className={`stage-card ${readOnly ? 'gift-view-stage' : ''} ${wrapped ? 'gift-wrapped' : ''} ${readOnly && !wrapped && animation > 0 ? 'reveal-sequence' : ''}`} aria-label={readOnly ? 'Gift bouquet' : 'Bouquet preview'}>

      <div className="art-frame" style={{ aspectRatio: `${ART_WIDTH} / ${ART_HEIGHT}` }}>
        <AnimatePresence initial={false}>
          <motion.div className="art-reveal" initial={false} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: .55, ease: 'easeOut' }}>
              <div className="bouquet-art">
                <div className="bouquet-shadow" aria-hidden="true" />
                <img className="wrapper-art layer-back" style={wrapperStyle} src={wrapper.back} alt="" draggable={false} onPointerDown={(event) => startLayerDrag(event, 'wrapper')} onPointerMove={moveLayerDrag} onPointerUp={endLayerDrag} onPointerCancel={endLayerDrag} />
                <div className="art-layer layer-greenery" style={{ transform: `translate(${bouquet.greeneryPosition.x}%, ${bouquet.greeneryPosition.y}%) scale(${bouquet.greeneryWidth / 100}, ${bouquet.greeneryHeight / 100})` }} onPointerDown={(event) => startLayerDrag(event, 'greenery')} onPointerMove={moveLayerDrag} onPointerUp={endLayerDrag} onPointerCancel={endLayerDrag} aria-label="Drag greenery" role="group">
                  {greenery.filter(({ id }) => bouquet.greeneryIds.includes(id)).map(({ id, path }) => <img key={id} src={path} alt="" draggable={false} />)}
                </div>
                <div className="art-layer layer-flowers">
                  {slotLayout.map((slot, index) => {
                    const stem = bouquet.slots[index]
                    const flower = flowers.find(({ id }) => id === stem.flowerId)
                    const active = showSelection && selected === index
                    const style: CSSProperties = {
                      left: `${slot.left - FLOWER_WIDTH / 2 + stem.x}%`, top: `${slot.top + stem.y}%`,
                      width: `${FLOWER_WIDTH}%`, height: `${FLOWER_HEIGHT}%`, zIndex: slot.zIndex + stem.layer,
                      transform: `rotate(${slot.rotation + stem.rotation}deg) scale(${slot.scale * stem.scale})`,
                    }
                    return (
                      <div className="stem-anchor" style={style} key={slot.id}>
                        {flower && (
                          <motion.img className="stem-image" src={flower.path} alt="" draggable={false}
                            key={`${flower.id}-${animation}`}
                            initial={reduceMotion || animation === 0 ? false : { opacity: 0, scale: .65, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={{ type: 'spring', duration: .5, delay: reduceMotion ? 0 : readOnly ? .95 + index * .1 : animation ? index * .045 : 0 }}
                          />
                        )}
                        {!readOnly && <button type="button" className={`stem-target ${active ? 'is-selected' : ''} ${flower ? '' : 'is-empty'}`}
                          aria-label={`${slot.name}: ${flower?.name ?? 'Add flower'}`} aria-pressed={selected === index}
                          onPointerDown={(event) => startDrag(event, index)} onPointerMove={moveDrag}
                          onPointerUp={(event) => endDrag(event)} onPointerCancel={(event) => endDrag(event, true)}
                          onLostPointerCapture={(event) => endDrag(event, true)} onClick={() => onSelect(index)}
                          onDragOver={(event) => { if (event.dataTransfer.types.includes('application/x-petal-flower')) event.preventDefault() }}
                          onDrop={(event) => { event.preventDefault(); const id = event.dataTransfer.getData('application/x-petal-flower'); if (flowers.some((item) => item.id === id)) onDropFlower(index, id as typeof flowers[number]['id']) }}
                        >
                          {!flower && <Plus size={15} />}
                        </button>}
                      </div>
                    )
                  })}
                </div>
                <img className={`wrapper-art layer-front ${!readOnly && tab === 'wrapper' ? 'is-draggable' : ''}`} style={wrapperStyle} src={wrapper.front} alt="" draggable={false} onPointerDown={(event) => startLayerDrag(event, 'wrapper')} onPointerMove={moveLayerDrag} onPointerUp={endLayerDrag} onPointerCancel={endLayerDrag} />
                <AnimatePresence>{bouquet.note.enabled && <GiftNoteCard note={bouquet.note} onPointerDown={readOnly ? undefined : startNoteDrag} onPointerMove={readOnly ? undefined : moveNoteDrag} onPointerUp={readOnly ? undefined : endNoteDrag} onResizeStart={readOnly ? undefined : startNoteResize} onResizeMove={readOnly ? undefined : moveNoteResize} onResizeUp={readOnly ? undefined : endNoteResize} />}</AnimatePresence>
              </div>
            </motion.div>
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {wrapped && (
          <motion.div className="unwrap-overlay" exit={{ opacity: 0 }} transition={{ duration: reduceMotion ? 0 : .75 }}>
            <motion.div className="kraft-sleeve" exit={{ y: reduceMotion ? 0 : 330, opacity: 0, rotate: reduceMotion ? 0 : -5 }} transition={{ duration: .8, ease: 'easeInOut' }} aria-hidden="true">
              <div className="kraft-sleeve-back" />
              <div className="kraft-sleeve-front" />
              <div className="kraft-sleeve-fold" />
              <div className="kraft-sleeve-twine" />
              <div className="kraft-sleeve-label">A bouquet for you</div>
            </motion.div>
            <button type="button" className="primary-button unwrap-button" onClick={onUnwrap}><Sparkles size={16} /> Unwrap bouquet</button>
          </motion.div>
        )}
      </AnimatePresence>
      {!wrapped && !readOnly && (
        <div className="stage-footer">
          <span><MousePointer2 size={15} /> <span>Pick or freely move a stem</span></span>
          <button type="button" className="stem-count stem-count-button" onClick={onAddStem} title={numberOfStems >= 10 ? 'Unlock more stems' : 'Add another stem'} aria-label={numberOfStems >= 10 ? 'Unlock more stems' : 'Add another stem'}><Flower2 size={15} /> {numberOfStems}/{bouquet.slots.length} stems <Plus size={13} /></button>
        </div>
      )}
    </section>
  )
}
