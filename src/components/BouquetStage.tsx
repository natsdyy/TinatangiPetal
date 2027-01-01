import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Flower2, MousePointer2, Plus, Sparkles } from 'lucide-react'
import { flowers, greenery, wrappers } from '../data/bouquetAssets'
import { clamp } from '../data/bouquet'
import type { Adjustment, Bouquet, Stem } from '../data/bouquet'
import { ART_HEIGHT, ART_WIDTH, FLOWER_HEIGHT, FLOWER_WIDTH, PHOTO_PICK_RECT, getWrapperRect, slotLayout } from '../data/slotLayout'
import { GiftNoteCard } from './GiftNoteCard'
import { StageLayers, type LayerTarget } from './StageLayers'

type Props = {
  giftWrapAsset: string
  onSurprise?: () => void
  layersHost: HTMLElement | null
  quickControlsHost: HTMLElement | null
  onLayerEdit: (bouquet: Bouquet, commit?: boolean) => void
  onExpandStage: () => void
  bouquet: Bouquet
  tab: 'wrapper' | 'greenery' | 'flowers' | 'decorations' | 'note' | 'background' | 'giftwrap' | 'share'
  selected: number
  selectedLight: number
  onSelectLight: (index: number) => void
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
  onPhotoPickMove: (x: number, y: number) => void
  onLightMove: (index: number, x: number, y: number) => void
  onLetterMove: (x: number, y: number) => void
}


type Drag = { index: number; id: number; x: number; y: number; width: number; height: number; adjustment: Pick<Stem, 'rotation' | 'scale' | 'x' | 'y'>; moved: boolean }

export function BouquetStage({ bouquet, giftWrapAsset, tab, selected, selectedLight, onSelectLight, showSelection, wrapped, readOnly, animation, layersHost, quickControlsHost, onSelect, onAdjust, onCommit, onCancel, onUnwrap, onDropFlower, onAddStem, onNoteMove, onWrapperMove, onGreeneryMove, onPhotoPickMove, onLightMove, onLetterMove, onLayerEdit, onExpandStage }: Props) {
  const [letterOpen, setLetterOpen] = useState(false)
  const [viewerLightsOn, setViewerLightsOn] = useState(() => bouquet.lightStrands.some((strand) => strand.on))
  const [letterFrame, setLetterFrame] = useState(0)
  const reduceMotion = useReducedMotion()
  const [arranging, setArranging] = useState(false)
  const [revealedFlowers, setRevealedFlowers] = useState<number | null>(null)
  const [showLetterPrompt, setShowLetterPrompt] = useState(false)
  const [quickTarget, setQuickTarget] = useState<LayerTarget | null>(null)
  const lastFlowerTap = useRef<{ index: number; time: number } | null>(null)
  function selectFlowerOnTap(index: number, hasFlower: boolean) {
    const now = Date.now()
    const previous = lastFlowerTap.current
    lastFlowerTap.current = { index, time: now }
    if (hasFlower && previous?.index === index && now - previous.time < 450) {
      lastFlowerTap.current = null
      setQuickTarget({ kind: 'flower', index })
    } else onSelect(index)
  }
  const lastDecorationTap = useRef<{ kind: LayerTarget['kind']; index: number; time: number } | null>(null)
  function openDecorationOnDoubleTap(kind: 'light' | 'photo' | 'letter', index: number) {
    if (readOnly) return
    const now = Date.now()
    const previous = lastDecorationTap.current
    lastDecorationTap.current = { kind, index, time: now }
    if (previous?.kind === kind && previous.index === index && now - previous.time < 450) {
      lastDecorationTap.current = null
      setQuickTarget({ kind, index })
    }
  }
  const promptRef = useRef<HTMLButtonElement>(null)
  const [letterGuide, setLetterGuide] = useState('')
  useEffect(() => {
    if (!showLetterPrompt) return
    let frame = 0
    const measure = () => {
      const prompt = promptRef.current
      const stage = prompt?.closest('.stage-card')
      const letter = stage?.querySelector('.letter-decoration')
      if (prompt && stage && letter) {
        const bounds = stage.getBoundingClientRect()
        const from = prompt.getBoundingClientRect()
        const to = letter.getBoundingClientRect()
        const x = from.right - bounds.left
        const y = from.top + from.height / 2 - bounds.top
        const endX = to.left - bounds.left + to.width * .15
        const endY = to.top - bounds.top + to.height * .2
        setLetterGuide(`M ${x} ${y} C ${x + 65} ${y}, ${endX - 65} ${endY - 45}, ${endX} ${endY}`)
      }
      frame = requestAnimationFrame(measure)
    }
    measure()
    return () => cancelAnimationFrame(frame)
  }, [showLetterPrompt])
  const flowerCount = bouquet.slots.filter((stem) => stem.flowerId).length
  const revealDuration = flowerCount ? .4 + (flowerCount - 1) * 1.5 + 1.1 : 0
  const letterTimers = useRef<number[]>([])
  useEffect(() => {
    setShowLetterPrompt(false)
    if (!readOnly || wrapped || !bouquet.letter.enabled || animation === 0) return
    const timer = window.setTimeout(() => setShowLetterPrompt(true), (revealDuration + 1.2) * 1000)
    return () => window.clearTimeout(timer)
  }, [readOnly, wrapped, bouquet.letter.enabled, animation, revealDuration])
  const pinch = useRef<{ points: Map<number, { x: number; y: number }>; distance: number; zoom: number } | null>(null)
  const [stageZoom, setStageZoom] = useState(1)
  const [stagePan, setStagePan] = useState({ x: 0, y: 0 })
  const pinchOrigin = useRef({ x: 0, y: 0, panX: 0, panY: 0 })
  function beginPinch(event: PointerEvent<HTMLElement>) {
    const current = pinch.current ?? { points: new Map(), distance: 0, zoom: stageZoom }
    current.points.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (current.points.size === 2) {
      const [a, b] = [...current.points.values()]
      current.distance = Math.hypot(a.x - b.x, a.y - b.y)
      current.zoom = stageZoom
      pinchOrigin.current = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, panX: stagePan.x, panY: stagePan.y }
      drag.current = null
      lightDrag.current = null
      letterDrag.current = null
      layerDrag.current = null
      noteDrag.current = null
    }
    pinch.current = current
  }
  function movePinch(event: PointerEvent<HTMLElement>) {
    const current = pinch.current
    if (!current || !current.points.has(event.pointerId)) return
    current.points.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (current.points.size < 2 || !current.distance) return
    const [a, b] = [...current.points.values()]
    const origin = pinchOrigin.current
    setStagePan({ x: clamp(origin.panX + (a.x + b.x) / 2 - origin.x, -180, 180), y: clamp(origin.panY + (a.y + b.y) / 2 - origin.y, -220, 220) })
    setStageZoom(Math.max(1, Math.min(1.8, current.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / current.distance))))
    event.preventDefault()
  }
  function endPinch(event: PointerEvent<HTMLElement>) {
    pinch.current?.points.delete(event.pointerId)
    if (!pinch.current?.points.size) pinch.current = null
  }
  useEffect(() => {
    // Decode and cache the transparent PNGs before the reveal remounts them.
    const paths = bouquet.slots.map((stem) => flowers.find((flower) => flower.id === stem.flowerId)?.path).filter((path): path is string => Boolean(path))
    for (const path of paths) {
      const image = new Image()
      image.src = path
    }
  }, [bouquet.slots])
  useEffect(() => {
    if (!readOnly || wrapped || animation === 0 || reduceMotion) { setArranging(false); setRevealedFlowers(null); return }
    setArranging(true)
    setRevealedFlowers(0)
    let flowerIndex = 0
    const timers = bouquet.slots.flatMap((stem) => stem.flowerId ? [window.setTimeout(() => setRevealedFlowers((count) => (count ?? 0) + 1), (.4 + flowerIndex++ * 1.5) * 1000)] : [])
    timers.push(window.setTimeout(() => setArranging(false), (revealDuration + .4) * 1000))
    return () => timers.forEach(window.clearTimeout)
  }, [readOnly, wrapped, animation, reduceMotion, revealDuration])
  function openLetter() {
    if (!readOnly || letterOpen || letterFrame > 0) return
    setShowLetterPrompt(false)
    setLetterFrame(1)
    for (const [index, delay] of [260, 520, 780].entries()) letterTimers.current.push(window.setTimeout(() => setLetterFrame(index + 1), delay))
    letterTimers.current.push(window.setTimeout(() => setLetterOpen(true), 1050))
  }
  const drag = useRef<Drag | null>(null)
  const lightDrag = useRef<{ index: number; id: number; startX: number; startY: number; x: number; y: number; width: number; height: number } | null>(null)
  const letterDrag = useRef<{ id: number; x: number; y: number; startX: number; startY: number; width: number; height: number } | null>(null)
  function beginLetterDrag(event: PointerEvent<HTMLButtonElement>) { if (readOnly || tab !== 'decorations') return; const frame = event.currentTarget.closest('.art-frame')?.getBoundingClientRect(); letterDrag.current = { id: event.pointerId, x: bouquet.letter.x, y: bouquet.letter.y, startX: event.clientX, startY: event.clientY, width: frame?.width ?? 440, height: frame?.height ?? 440 }; event.currentTarget.setPointerCapture(event.pointerId) }
  function moveLetterDrag(event: PointerEvent<HTMLButtonElement>) { const state = letterDrag.current; if (!state || state.id !== event.pointerId) return; onLetterMove(clamp(state.x + (event.clientX - state.startX) / state.width * 100, -60, 60), clamp(state.y + (event.clientY - state.startY) / state.height * 100, -55, 55)) }
  function endLetterDrag(event: PointerEvent<HTMLButtonElement>) { if (letterDrag.current?.id === event.pointerId) { letterDrag.current = null; onCommit() } }
  function beginLightDrag(event: PointerEvent<HTMLImageElement>, index: number) { if (readOnly || tab !== 'decorations') return; onSelectLight(index); const frame = event.currentTarget.closest('.art-frame')?.getBoundingClientRect(); const strand = bouquet.lightStrands[index]; lightDrag.current = { index, id: event.pointerId, startX: event.clientX, startY: event.clientY, x: strand.x, y: strand.y, width: frame?.width ?? 440, height: frame?.height ?? 440 }; event.currentTarget.setPointerCapture(event.pointerId) }
  function moveLightDrag(event: PointerEvent<HTMLImageElement>) { const state = lightDrag.current; if (!state || state.id !== event.pointerId) return; onLightMove(state.index, clamp(state.x + (event.clientX - state.startX) / state.width * 100, -65, 65), clamp(state.y + (event.clientY - state.startY) / state.height * 100, -55, 55)) }
  function endLightDrag(event: PointerEvent<HTMLImageElement>) { if (lightDrag.current?.id !== event.pointerId) return; lightDrag.current = null; onCommit() }
  const noteDrag = useRef<{ id: number; x: number; y: number; startX: number; startY: number; width: number; height: number } | null>(null)
  const noteResize = useRef<{ id: number; scale: number; startX: number; width: number } | null>(null)
  const wrapper = wrappers.find(({ id }) => id === bouquet.wrapperId) ?? wrappers[0]
  const wrapperStyle = Object.fromEntries(Object.entries(getWrapperRect(bouquet.wrapperSize, bouquet.wrapperPosition, bouquet.wrapperWidth, bouquet.wrapperHeight)).map(([key, value]) => [key, `${value}%`]))
  const numberOfStems = bouquet.slots.filter(({ flowerId }) => flowerId).length
  const layerDrag = useRef<{ kind: 'wrapper' | 'greenery' | 'photo'; id: number; x: number; y: number; startX: number; startY: number; width: number; height: number } | null>(null)
  function startLayerDrag(event: PointerEvent<HTMLElement>, kind: 'wrapper' | 'greenery' | 'photo') {
    if (readOnly || (kind === 'wrapper' && tab !== 'wrapper') || (kind === 'greenery' && tab !== 'greenery') || (kind === 'photo' && tab !== 'decorations')) return
    const frame = event.currentTarget.closest('.art-frame')?.getBoundingClientRect()
    const position = kind === 'wrapper' ? bouquet.wrapperPosition : kind === 'greenery' ? bouquet.greeneryPosition : bouquet.photoPick
    layerDrag.current = { kind, id: event.pointerId, x: event.clientX, y: event.clientY, startX: position.x, startY: position.y, width: frame?.width ?? 440, height: frame?.height ?? 440 }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function moveLayerDrag(event: PointerEvent<HTMLElement>) {
    const gesture = layerDrag.current
    if (!gesture || gesture.id !== event.pointerId) return
    const x = clamp(Math.round((gesture.startX + (event.clientX - gesture.x) / gesture.width * 100) * 10) / 10, -18, 18)
    const y = clamp(Math.round((gesture.startY + (event.clientY - gesture.y) / gesture.height * 100) * 10) / 10, -16, 16)
    if (gesture.kind === 'wrapper') onWrapperMove(x, y)
    else if (gesture.kind === 'greenery') onGreeneryMove(x, y)
    else onPhotoPickMove(x, y)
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
    <section className={`stage-card ${readOnly ? 'gift-view-stage' : ''} ${wrapped ? 'gift-wrapped' : ''} ${readOnly && !wrapped && animation > 0 ? 'reveal-sequence' : ''}`} style={{ '--front-wrap-delay': `${revealDuration}s` } as CSSProperties} aria-label={readOnly ? 'Gift bouquet' : 'Bouquet preview'} onPointerDown={beginPinch} onPointerMove={movePinch} onPointerUp={endPinch} onPointerCancel={endPinch}>

      {!readOnly && <button type="button" className="stage-reset-view" onClick={() => { setStageZoom(1); setStagePan({ x: 0, y: 0 }) }}>Reset view</button>}
      {readOnly && !wrapped && showLetterPrompt && <><button ref={promptRef} type="button" className="letter-prompt" onClick={openLetter}><span>↗ Tap the letter</span></button><svg className="letter-guide" aria-hidden="true"><defs><marker id="letter-guide-tip" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M 1 1 L 7 4 L 1 7" fill="none" stroke="#a56b86" strokeWidth="1.5" /></marker></defs><path d={letterGuide} fill="none" stroke="#a56b86" strokeWidth="2" strokeDasharray="5 5" markerEnd="url(#letter-guide-tip)" /></svg></>}
      <div className="art-frame" style={{ aspectRatio: `${ART_WIDTH} / ${ART_HEIGHT}`, transform: `translate(calc(-50% + ${stagePan.x}px), calc(-50% + ${stagePan.y}px)) scale(${stageZoom})` }}>
        <AnimatePresence initial={false}>
          <motion.div className="art-reveal" initial={false} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: .55, ease: 'easeOut' }}>
              <div className="bouquet-art">
                <div className="bouquet-shadow" aria-hidden="true" />
                <img className="wrapper-art layer-back" style={wrapperStyle} src={wrapper.back} alt="" draggable={false} onPointerDown={(event) => startLayerDrag(event, 'wrapper')} onPointerMove={moveLayerDrag} onPointerUp={endLayerDrag} onPointerCancel={endLayerDrag} />
                <div className="art-layer layer-greenery" style={{ transform: `translate(${bouquet.greeneryPosition.x}%, ${bouquet.greeneryPosition.y}%) scale(${bouquet.greeneryWidth / 100}, ${bouquet.greeneryHeight / 100})`, zIndex: 10 + (bouquet.greeneryLayer ?? -1) }} onPointerDown={(event) => startLayerDrag(event, 'greenery')} onPointerMove={moveLayerDrag} onPointerUp={endLayerDrag} onPointerCancel={endLayerDrag} aria-label="Drag greenery" role="group">
                  {greenery.filter(({ id }) => bouquet.greeneryIds.includes(id)).map(({ id, path }) => <img key={id} src={path} alt="" draggable={false} />)}
                </div>
                <div className="art-layer layer-flowers">
                  {slotLayout.map((slot, index) => {
                    const stem = bouquet.slots[index]
                    const flower = flowers.find(({ id }) => id === stem.flowerId)
                    const active = showSelection && selected === index
                    const style: CSSProperties = {
                      left: `${slot.left - FLOWER_WIDTH / 2 + stem.x}%`, top: `${slot.top + stem.y}%`,
                      width: `${FLOWER_WIDTH}%`, height: `${FLOWER_HEIGHT}%`, zIndex: 10 + stem.layer,
                      transform: `rotate(${slot.rotation + stem.rotation}deg) scale(${slot.scale * stem.scale})`,
                    }
                    return (
                      <div className="stem-anchor" style={style} key={slot.id}>
                        {flower && (revealedFlowers === null || bouquet.slots.slice(0, index + 1).filter((item) => item.flowerId).length <= revealedFlowers) && (
                          <motion.img className="stem-image" src={flower.path} alt="" draggable={false}
                            key={`${flower.id}-${animation}`}
                            initial={reduceMotion || !readOnly || animation === 0 ? false : { opacity: 0, scale: .65, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={{ type: 'spring', duration: readOnly ? 1.1 : .5, delay: reduceMotion ? 0 : animation ? index * .045 : 0 }}
                          />
                        )}
                        {!readOnly && <button type="button" className={`stem-target ${active ? 'is-selected' : ''} ${flower ? '' : 'is-empty'}`}
                          aria-label={`${slot.name}: ${flower?.name ?? 'Add flower'}`} aria-pressed={selected === index}
                          onPointerDown={(event) => startDrag(event, index)} onPointerMove={moveDrag}
                          onPointerUp={(event) => endDrag(event)} onPointerCancel={(event) => endDrag(event, true)}
                          onLostPointerCapture={(event) => endDrag(event, true)} onClick={() => selectFlowerOnTap(index, Boolean(flower))}
                          onDragOver={(event) => { if (event.dataTransfer.types.includes('application/x-petal-flower')) event.preventDefault() }}
                          onDrop={(event) => { event.preventDefault(); const id = event.dataTransfer.getData('application/x-petal-flower'); if (flowers.some((item) => item.id === id)) onDropFlower(index, id as typeof flowers[number]['id']) }}
                        >
                          {!flower && <Plus size={15} />}
                        </button>}
                      </div>
                    )
                  })}
                </div>
                {bouquet.lights.enabled && <img className={`light-decoration ${bouquet.lights.on ? 'is-on' : ''}`} src={bouquet.lights.asset === 'copy' ? '/assets/Decoration/Lights/Off/image copy.png' : bouquet.lights.on ? '/assets/Decoration/Lights/On/Lightson.png' : '/assets/Decoration/Lights/Off/Lightsoff.png'} alt="" draggable={false}
                  style={{ left: `${4 + bouquet.lights.x}%`, top: `${36 + bouquet.lights.y}%`, width: `${bouquet.lights.width}%`, transform: `scale(${bouquet.lights.scale}) rotate(${bouquet.lights.rotation}deg)`, zIndex: bouquet.lights.layer < 0 ? 2 : bouquet.lights.layer > 0 ? 5 : 3 }} />}
                {bouquet.lightStrands.map((strand, index) => { const lit = readOnly ? viewerLightsOn : strand.on; return <img key={index} className={`light-decoration ${index === selectedLight ? 'is-selected' : ''} ${!readOnly && tab === 'decorations' ? 'is-draggable' : ''} ${lit ? 'is-on' : ''}`} src={strand.asset === 'copy' ? lit ? '/assets/Decoration/Lights/On/image.png' : '/assets/Decoration/Lights/Off/image copy.png' : lit ? '/assets/Decoration/Lights/On/Lightson.png' : '/assets/Decoration/Lights/Off/Lightsoff.png'} alt={`Light strand ${index + 1}`} draggable={false} onClick={() => openDecorationOnDoubleTap('light', index)} onPointerDown={(event) => beginLightDrag(event, index)} onPointerMove={moveLightDrag} onPointerUp={endLightDrag} onPointerCancel={endLightDrag}
                  style={{ left: `${4 + strand.x}%`, top: `${36 + strand.y}%`, width: `${strand.width}%`, transform: `scale(${strand.scale}) rotate(${strand.rotation}deg)`, zIndex: 10 + strand.layer }} /> })}
                <img className={`wrapper-art layer-front ${!readOnly && tab === 'wrapper' ? 'is-draggable' : ''}`} style={{ ...wrapperStyle, zIndex: 10 + (bouquet.wrapperLayer ?? 30) }} src={wrapper.front} alt="" draggable={false} onPointerDown={(event) => startLayerDrag(event, 'wrapper')} onPointerMove={moveLayerDrag} onPointerUp={endLayerDrag} onPointerCancel={endLayerDrag} />
                {bouquet.photoPick.enabled && bouquet.photoPick.image && <div className={`photo-pick ${!readOnly && tab === 'decorations' ? 'is-draggable' : ''}`}
                  style={{ left: `${PHOTO_PICK_RECT.left + bouquet.photoPick.x}%`, top: `${PHOTO_PICK_RECT.top + bouquet.photoPick.y}%`, width: `${PHOTO_PICK_RECT.width * bouquet.photoPick.width / 100}%`, height: `${PHOTO_PICK_RECT.height * bouquet.photoPick.height / 100}%`, transform: `scale(${bouquet.photoPick.scale})`, zIndex: 10 + bouquet.photoPick.layer }}
                  onClick={() => openDecorationOnDoubleTap('photo', 0)} onPointerDown={(event) => startLayerDrag(event, 'photo')} onPointerMove={moveLayerDrag} onPointerUp={endLayerDrag} onPointerCancel={endLayerDrag} aria-label="Photo pick">
                  <img className="photo-pick-image" src={bouquet.photoPick.image} alt="Your photo" draggable={false} />
                  <img className="photo-pick-frame" src="/assets/Decoration/image.png" alt="" draggable={false} />
                </div>}
                {bouquet.letter.enabled && <button type="button" className={`letter-decoration ${readOnly ? 'is-viewer-letter' : ''}`} onClick={() => { if (readOnly) openLetter(); else openDecorationOnDoubleTap('letter', 0) }} onPointerDown={beginLetterDrag} onPointerMove={moveLetterDrag} onPointerUp={endLetterDrag} onPointerCancel={endLetterDrag} aria-label={readOnly ? 'Open letter — tap here' : 'Letter decoration'} style={{ left: `${66 + bouquet.letter.x}%`, top: `${29 + bouquet.letter.y}%`, transform: `rotate(${bouquet.letter.rotation}deg) scale(${bouquet.letter.scale})`, zIndex: 10 + bouquet.letter.layer }}><img src={`/assets/Decoration/Mail-Letter/${['1-Front.png', '2-Cracked.png', '3-OpenLetter.png', '4-Open.png'][letterFrame]}`} alt="" /></button>}
                <AnimatePresence>{bouquet.note.enabled && <GiftNoteCard note={bouquet.note} onPointerDown={readOnly ? undefined : startNoteDrag} onPointerMove={readOnly ? undefined : moveNoteDrag} onPointerUp={readOnly ? undefined : endNoteDrag} onResizeStart={readOnly ? undefined : startNoteResize} onResizeMove={readOnly ? undefined : moveNoteResize} onResizeUp={readOnly ? undefined : endNoteResize} />}</AnimatePresence>
              </div>
            </motion.div>
        </AnimatePresence>
      </div>
      {arranging && <div className="flower-arranging-hands" aria-hidden="true"><img src="/assets/hand/Left-Hand.png" alt="" /><img src="/assets/hand/Right-Hand.png" alt="" /></div>}
      {arranging && <div className="creation-atmosphere" aria-hidden="true"><span /><span /><span /><i /><i /><i /></div>}
      {!wrapped && readOnly && bouquet.lightStrands.length > 0 && <button type="button" className="viewer-lights-toggle" onClick={() => setViewerLightsOn((value) => !value)} aria-pressed={viewerLightsOn}>{viewerLightsOn ? 'Turn lights off' : 'Turn lights on'}</button>}
      <AnimatePresence>{letterFrame > 0 && readOnly && <motion.div className="letter-view-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => { setLetterOpen(false); setLetterFrame(0) }}><motion.div className="letter-view-card" initial={{ opacity: 0, scale: .45, y: 20 }} animate={{ opacity: 1, scale: letterOpen ? 1 : .82, y: 0 }} transition={{ type: 'spring', stiffness: 180, damping: 18 }} onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Your letter"><button type="button" onClick={() => { setLetterOpen(false); setLetterFrame(0) }} aria-label="Close letter">×</button><img src={letterOpen ? '/assets/Decoration/Mail-Letter/5-Letter.png' : `/assets/Decoration/Mail-Letter/${['1-Front.png', '2-Cracked.png', '3-OpenLetter.png', '4-Open.png'][letterFrame]}`} alt="" /><p className={letterOpen ? 'is-visible' : ''}>{letterOpen ? bouquet.letter.message || 'A little message for you.' : ''}</p></motion.div></motion.div>}</AnimatePresence>
      <AnimatePresence>
        {wrapped && (
          <motion.div className="unwrap-overlay" exit={{ opacity: 0 }} transition={{ duration: reduceMotion ? 0 : .75 }}>
            <motion.div className="kraft-sleeve" role="button" tabIndex={0} aria-label="Tap to unwrap bouquet" onClick={onUnwrap} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') onUnwrap() }} exit={{ y: reduceMotion ? 0 : 330, opacity: 0, rotate: reduceMotion ? 0 : -5 }} transition={{ duration: .8, ease: 'easeInOut' }}>
              <img className="gift-wrap-art" src={giftWrapAsset} alt="" />
              <div className="kraft-sleeve-back" />
              <div className="kraft-sleeve-front" />
              <div className="kraft-sleeve-fold" />
              <div className="kraft-sleeve-twine" />
              <div className="kraft-sleeve-label">A bouquet for you</div>
            </motion.div>
            <span className="unwrap-hint">Tap to unwrap</span>
          </motion.div>
        )}
      </AnimatePresence>
      {!wrapped && !readOnly && (
        <StageLayers bouquet={bouquet} change={onLayerEdit} commit={onCommit} expand={onExpandStage} host={layersHost} quickControlsHost={quickControlsHost} quickTarget={quickTarget} />
      )}
      {!wrapped && !readOnly && (
        <div className="stage-footer">
          <span><MousePointer2 size={15} /> <span>Pick or freely move a stem</span></span>
          <button type="button" className="stem-count stem-count-button" onClick={onAddStem} title={numberOfStems >= 10 ? 'Unlock more stems' : 'Add another stem'} aria-label={numberOfStems >= 10 ? 'Unlock more stems' : 'Add another stem'}><Flower2 size={15} /> {numberOfStems}/{bouquet.slots.length} stems <Plus size={13} /></button>
        </div>
      )}
    </section>
  )
}
