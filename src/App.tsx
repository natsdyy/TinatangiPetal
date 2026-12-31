import { useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Check, Sparkles, X } from 'lucide-react'
import { BouquetStage } from './components/BouquetStage'
import { CustomizerPanel } from './components/CustomizerPanel'
import type { Tab } from './components/CustomizerPanel'
import { HeaderActions } from './components/HeaderActions'
import { emptyBouquet, initialBouquet, readShare, shareUrl, surpriseBouquet } from './data/bouquet'
import type { Adjustment, Bouquet, Stem } from './data/bouquet'
import { FOCAL_SLOT } from './data/slotLayout'
import { exportBouquet } from './exportBouquet'

type History = { past: Bouquet[]; current: Bouquet; future: Bouquet[]; beforeEdit?: Bouquet }
const LOCAL_DRAFT_KEY = 'tinatangi-blooms-draft-v1'

function push(history: History, next: Bouquet): History {
  const before = history.beforeEdit ?? history.current
  if (JSON.stringify(before) === JSON.stringify(next)) return { ...history, current: before, beforeEdit: undefined }
  return { past: [...history.past.slice(-79), before], current: next, future: [] }
}

export default function App() {
  const [shared] = useState(() => readShare(window.location.search))
  const [history, setHistory] = useState<History>(() => {
    if (shared) return { past: [], current: shared, future: [] }
    try {
      const saved = localStorage.getItem(LOCAL_DRAFT_KEY)
      const draft = saved ? readShare(`?bouquet=${encodeURIComponent(saved)}`) : null
      return { past: [], current: draft ?? initialBouquet, future: [] }
    } catch { return { past: [], current: initialBouquet, future: [] } }
  })
  const [tab, setTab] = useState<Tab>('flowers')
  const [mobilePanelOpen, setMobilePanelOpen] = useState(true)
  const [selected, setSelected] = useState(FOCAL_SLOT)
  const [selectedLight, setSelectedLight] = useState(0)
  const [showSelection, setShowSelection] = useState(false)
  const [wrapped, setWrapped] = useState(Boolean(shared))
  const [giftView, setGiftView] = useState(Boolean(shared))
  const [animation, setAnimation] = useState(0)
  const [downloading, setDownloading] = useState(false)
  const [notice, setNotice] = useState('')
  const [manualLink, setManualLink] = useState('')
  const [showStemUpgrade, setShowStemUpgrade] = useState(false)
  const [stemPickerRequest, setStemPickerRequest] = useState(0)
  const [layersHost, setLayersHost] = useState<HTMLElement | null>(null)
  const { current: bouquet } = history

  useEffect(() => {
    function clearSelection(event: PointerEvent) {
      const target = event.target
      if (target instanceof Element && target.closest('.stem-target, .flower-option')) return
      setShowSelection(false)
    }
    document.addEventListener('pointerdown', clearSelection)
    return () => document.removeEventListener('pointerdown', clearSelection)
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 3800)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    if (shared || giftView) return
    try { localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(history.current)) } catch { /* storage can be unavailable */ }
  }, [history.current, shared, giftView])

  function update(transform: (bouquet: Bouquet) => Bouquet, commit = true) {
    setHistory((history) => {
      const current = transform(history.current)
      return commit ? push(history, current) : { ...history, current, beforeEdit: history.beforeEdit ?? history.current }
    })
  }

  const commitEdit = () => setHistory((history) => history.beforeEdit ? push(history, history.current) : history)
  const cancelEdit = () => setHistory((history) => history.beforeEdit ? { ...history, current: history.beforeEdit, beforeEdit: undefined } : history)

  function undo() {
    setHistory((history) => {
      const ready = history.beforeEdit ? push(history, history.current) : history
      const previous = ready.past.at(-1)
      return previous ? { past: ready.past.slice(0, -1), current: previous, future: [ready.current, ...ready.future] } : ready
    })
  }

  function redo() {
    setHistory((history) => {
      const [next, ...rest] = history.future
      return next ? { past: [...history.past, history.current], current: next, future: rest } : history
    })
  }

  function patchStem(index: number, patch: Partial<Stem>, commit = true) {
    update((value) => ({ ...value, slots: value.slots.map((stem, position) => position === index ? { ...stem, ...patch } : stem) }), commit)
  }

  function selectStem(index: number) {
    setSelected(index)
    setShowSelection(true)
    setTab('flowers')
  }

  function adjustStem(index: number, adjustment: Adjustment) {
    patchStem(index, adjustment, false)
    setShowSelection(true)
  }

  function surprise() {
    const next = surpriseBouquet(bouquet)
    update(() => next)
    setSelected(FOCAL_SLOT)
    setShowSelection(false)
    setAnimation((value) => value + 1)
  }

  async function download() {
    setDownloading(true)
    try {
      await exportBouquet(bouquet)
      setNotice('Bouquet downloaded')
    } catch {
      setNotice('The PNG couldn’t be saved. Please try again.')
    } finally {
      setDownloading(false)
    }
  }

  async function copyShareLink() {
    const url = shareUrl(bouquet)
    try {
      await navigator.clipboard.writeText(url)
      setNotice('Share link copied')
    } catch {
      setManualLink(url)
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <header className="site-header">
        <div className="header-inner flex items-center justify-between">
          <div className="brand flex items-center"><img src={`${import.meta.env.BASE_URL}petal.svg`} alt="" /><span>Tinatangi <i>Blooms</i></span></div>
          {!giftView && <HeaderActions canUndo={history.past.length > 0 || Boolean(history.beforeEdit)} canRedo={history.future.length > 0}
            onUndo={undo} onRedo={redo} onClear={() => { update(() => emptyBouquet); setSelected(FOCAL_SLOT); setShowSelection(false) }} />}
        </div>
      </header>
      <main className={`page-shell ${giftView ? 'is-wrapped' : ''} ${!giftView && !mobilePanelOpen ? 'is-editor-collapsed' : ''}`}>
        {giftView && <div className="gift-intro"><h1>{wrapped ? 'A bouquet for you' : 'Made with you in mind'}</h1><p>{wrapped ? 'A little surprise is waiting inside.' : 'A little joy, sent your way.'}</p></div>}
        {!giftView && <div className="page-intro">
          <div><h1>Build a bouquet<span>.</span></h1><p>Arrange your favorite blooms and send a little joy.</p></div>
          <button type="button" className="primary-button surprise-button" aria-label="Surprise Me" onClick={surprise}><Sparkles size={17} strokeWidth={1.8} /><span>Surprise Me</span></button>
        </div>}
        <div className="studio-grid">
          <BouquetStage bouquet={bouquet} tab={tab} selected={selected} selectedLight={selectedLight} onSelectLight={setSelectedLight} wrapped={wrapped} readOnly={giftView} showSelection={!giftView && showSelection && tab === 'flowers'} animation={animation} layersHost={layersHost}
            onSelect={selectStem} onAdjust={adjustStem} onCommit={commitEdit} onCancel={cancelEdit}
            onLayerEdit={(next, commit = true) => update(() => next, commit)} onExpandStage={() => setMobilePanelOpen(false)}
            onAddStem={() => { if (bouquet.slots.filter((stem) => stem.flowerId).length >= 10) setShowStemUpgrade(true); else { setTab('flowers'); setStemPickerRequest((value) => value + 1) } }}
            onNoteMove={(x, y, scale = bouquet.note.scale) => update((value) => ({ ...value, note: { ...value.note, x, y, scale } }), false)}
            onWrapperMove={(x, y) => update((value) => ({ ...value, wrapperPosition: { x, y } }), false)}
            onGreeneryMove={(x, y) => update((value) => ({ ...value, greeneryPosition: { x, y } }), false)}
            onPhotoPickMove={(x, y) => update((value) => ({ ...value, photoPick: { ...value.photoPick, x, y } }), false)}
            onLightMove={(index, x, y) => update((value) => ({ ...value, lightStrands: value.lightStrands.map((strand, at) => at === index ? { ...strand, x, y } : strand) }), false)}
            onLetterMove={(x, y) => update((value) => ({ ...value, letter: { ...value.letter, x, y } }), false)}
            onDropFlower={(index, flowerId) => { patchStem(index, { flowerId, rotation: 0, scale: 1, x: 0, y: 0 }); setSelected(index); setShowSelection(true); setTab('flowers') }}
            onUnwrap={() => { setAnimation((value) => value + 1); setWrapped(false) }} />
          {!giftView && <CustomizerPanel panelOpen={mobilePanelOpen} onTogglePanel={() => setMobilePanelOpen((open) => !open)} bouquet={bouquet} tab={tab} selected={selected} selectedLight={selectedLight} onSelectLight={setSelectedLight} downloading={downloading}
            onTab={(nextTab) => { setTab(nextTab); setMobilePanelOpen(true) }}
            stemPickerRequest={stemPickerRequest}
            onSelectStem={selectStem}
            onWrapper={(wrapperId) => update((value) => ({ ...value, wrapperId }))}
            onWrapperSize={(wrapperSize) => update((value) => ({ ...value, wrapperSize }), false)}
            onWrapperPosition={(axis, offset) => update((value) => ({
              ...value,
              wrapperPosition: { ...value.wrapperPosition, [axis]: offset },
            }), false)}
            onWrapperDimensions={(axis, value) => update((current) => ({ ...current, [axis === 'width' ? 'wrapperWidth' : 'wrapperHeight']: value }), false)}
            onGreenery={(id) => update((value) => ({ ...value, greeneryIds: value.greeneryIds.includes(id) ? value.greeneryIds.filter((item) => item !== id) : [...value.greeneryIds, id] }))}
            onPhotoPick={(patch, commit = true) => update((value) => ({ ...value, photoPick: { ...value.photoPick, ...patch } }), commit)}
            onLights={(patch, commit = true) => update((value) => ({ ...value, lights: { ...value.lights, ...patch } }), commit)}
            onAddLight={(asset) => update((value) => value.lightStrands.length >= 5 ? value : ({ ...value, lightStrands: [...value.lightStrands, { ...value.lights, enabled: true, asset, on: asset === 'on', x: value.lightStrands.length * 3, y: -8 + value.lightStrands.length * 6 }] }))}
            onLightChange={(index, patch, commit = true) => update((value) => ({ ...value, lightStrands: value.lightStrands.map((strand, at) => at === index ? { ...strand, ...patch } : strand) }), commit)}
            onRemoveLight={(index) => update((value) => ({ ...value, lightStrands: value.lightStrands.filter((_, at) => at !== index) }))}
            onToggleAllLights={(on) => update((value) => ({ ...value, lightStrands: value.lightStrands.map((strand) => ({ ...strand, on })) }))}
            onLetter={(patch, commit = true) => update((value) => ({ ...value, letter: { ...value.letter, ...patch } }), commit)}
            onGreeneryDimensions={(axis, value) => update((current) => ({ ...current, [axis === 'width' ? 'greeneryWidth' : 'greeneryHeight']: value }), false)}
            onFlower={(flowerId) => {
              patchStem(selected, flowerId ? { flowerId } : { flowerId, rotation: 0, scale: 1, x: 0, y: 0 })
              setShowSelection(true)
            }}
            onAddFlower={(flowerId) => {
              if (bouquet.slots.filter((stem) => stem.flowerId).length >= 10) { setShowStemUpgrade(true); return }
              const empty = bouquet.slots.findIndex((stem) => !stem.flowerId)
              const target = empty
              if (target >= 0) {
                patchStem(target, { flowerId: flowerId ?? bouquet.slots[selected].flowerId ?? 'rose', rotation: 0, scale: 1, x: 0, y: 0 })
                setSelected(target)
                setShowSelection(true)
              }
            }}
            onAdjust={(adjustment) => adjustStem(selected, adjustment)}
            onLayer={(direction) => update((value) => ({ ...value, slots: value.slots.map((stem, index) => index === selected ? { ...stem, layer: Math.max(-10, Math.min(10, stem.layer + (direction === 'front' ? 1 : -1))) } : stem) }))}
            onNote={(patch, commit = false) => update((value) => ({ ...value, note: { ...value.note, ...patch } }), commit)}
            onCommit={commitEdit} onExport={download} onShare={copyShareLink} />}
          {!giftView && <aside className="desktop-layers-rail" ref={setLayersHost} aria-label="Bouquet layers" />}
        </div>
        {giftView && !wrapped && <button type="button" className="secondary-button gift-edit-button" onClick={() => { window.history.pushState(null, '', window.location.pathname); setHistory({ past: [], current: initialBouquet, future: [] }); setGiftView(false) }}>Create your own bouquet</button>}
      </main>
      {showStemUpgrade && <div className="add-flower-modal" role="dialog" aria-modal="true" aria-label="Unlock more stems"><div className="add-flower-dialog upgrade-dialog"><h3>Unlock more stems</h3><p>You’ve reached the 10-stem free limit. Subscribe to add more flowers to your bouquet.</p><button type="button" className="primary-button" onClick={() => setShowStemUpgrade(false)}>View subscription options</button><button type="button" className="secondary-button modal-close" onClick={() => setShowStemUpgrade(false)}>Maybe later</button></div></div>}
      <AnimatePresence>{notice && <motion.div role="status" className="toast" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
        <Check size={16} /> {notice}
      </motion.div>}</AnimatePresence>
      {manualLink && <div className="share-fallback">
        <section role="dialog" aria-modal="true" aria-labelledby="manual-share-title" onKeyDown={(event) => { if (event.key === 'Escape') setManualLink('') }}>
          <button type="button" className="icon-button" aria-label="Close share link" onClick={() => setManualLink('')}><X size={18} /></button>
          <h2 id="manual-share-title">Your share link</h2>
          <input readOnly value={manualLink} autoFocus onFocus={(event) => event.target.select()} aria-label="Share link" />
        </section>
      </div>}
    </MotionConfig>
  )
}
