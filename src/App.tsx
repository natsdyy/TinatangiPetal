import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { CakeSlice, Camera, Check, Flower2, Music2, Play, SkipBack, SkipForward, Sparkles, X } from 'lucide-react'
import { BouquetStage } from './components/BouquetStage'
import { TypedGiftMessage } from './components/TypedGiftMessage'
import { BouquetPreview } from './components/BouquetPreview'
import { CustomizerPanel } from './components/CustomizerPanel'
import type { Tab } from './components/CustomizerPanel'
import { HeaderActions } from './components/HeaderActions'
import { emptyBouquet, initialBouquet, presetBouquet, readShare, shareUrl, surpriseBouquet } from './data/bouquet'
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
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [stemPickerRequest, setStemPickerRequest] = useState(0)
  const [showHome, setShowHome] = useState(() => !Boolean(readShare(window.location.search)))
  const [showRecipientCta, setShowRecipientCta] = useState(false)
  const [creationPickerOpen, setCreationPickerOpen] = useState(false)
  const [partnershipAnnouncementOpen, setPartnershipAnnouncementOpen] = useState(() => {
    try { return !localStorage.getItem('tinatangi-partnership-announcement-seen') } catch { return true }
  })
  const [stageBackground, setStageBackground] = useState<'blush' | 'lavender' | 'sage'>('blush')
  const [giftWrapAsset, setGiftWrapAsset] = useState('/assets/GiftWrap/image.png')
  const [musicPlaying, setMusicPlaying] = useState(false)
  const [musicLoopSeconds, setMusicLoopSeconds] = useState<5 | 10 | 30 | 60>(10)
  const [musicStartSeconds, setMusicStartSeconds] = useState(0)
  const [musicOpen, setMusicOpen] = useState(false)
  const [giftMusicCompact, setGiftMusicCompact] = useState(false)
  const [musicDuration, setMusicDuration] = useState(180)
  const musicRef = useRef<HTMLAudioElement | null>(null)
  const autoplayAttempted = useRef(false)
  const musicTimelineRef = useRef<HTMLDivElement | null>(null)
  const [layersHost, setLayersHost] = useState<HTMLElement | null>(null)
  const [quickControlsHost, setQuickControlsHost] = useState<HTMLElement | null>(null)
  const { current: bouquet } = history

  useEffect(() => {
    if (!giftView) { setGiftMusicCompact(false); return }
    const timer = window.setTimeout(() => setGiftMusicCompact(true), 5000)
    return () => window.clearTimeout(timer)
  }, [giftView])

  useEffect(() => {
    setShowRecipientCta(false)
    if (!giftView || wrapped) return
    const timer = window.setTimeout(() => setShowRecipientCta(true), 15000)
    return () => window.clearTimeout(timer)
  }, [giftView, wrapped, animation])

  useEffect(() => {
    const match = new URLSearchParams(window.location.search).get('music')?.match(/^(\d+)-(5|10|30|60)$/)
    if (match) { setMusicStartSeconds(Number(match[1])); setMusicLoopSeconds(Number(match[2]) as 5 | 10 | 30 | 60) }
  }, [])

  useEffect(() => {
    const audio = musicRef.current
    if (!audio) return
    const keepInLoop = () => { if (audio.currentTime >= musicStartSeconds + musicLoopSeconds) audio.currentTime = musicStartSeconds }
    audio.addEventListener('timeupdate', keepInLoop)
    return () => audio.removeEventListener('timeupdate', keepInLoop)
  }, [musicLoopSeconds, musicStartSeconds])

  function toggleMusic() {
    const audio = musicRef.current
    if (!audio) return
    if (musicPlaying) { audio.pause(); setMusicPlaying(false); return }
    if (audio.currentTime < musicStartSeconds || audio.currentTime >= musicStartSeconds + musicLoopSeconds) audio.currentTime = musicStartSeconds
    void audio.play().then(() => setMusicPlaying(true)).catch(() => setNotice('Tap play again to start the music'))
  }

  function moveMusicLoop(clientX: number) {
    const rect = musicTimelineRef.current?.getBoundingClientRect()
    if (!rect) return
    const max = Math.max(0, Math.floor(musicDuration) - musicLoopSeconds)
    const start = Math.round(Math.max(0, Math.min(max, ((clientX - rect.left) / rect.width) * musicDuration - musicLoopSeconds / 2)))
    setMusicStartSeconds(start)
    if (musicRef.current) musicRef.current.currentTime = start
  }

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
    if (!musicOpen) return
    function closeMusicOutside(event: PointerEvent) {
      const target = event.target
      if (target instanceof Element && !target.closest('.music-player-card')) setMusicOpen(false)
    }
    document.addEventListener('pointerdown', closeMusicOutside)
    return () => document.removeEventListener('pointerdown', closeMusicOutside)
  }, [musicOpen])

  useEffect(() => {
    document.querySelector('.home-contact')?.setAttribute('id', 'contact')
    document.querySelector('.partnership-email')?.setAttribute('href', '#contact')
    function openContact(event: MouseEvent) {
      const target = event.target
      if (!(target instanceof Element)) return
      const feedbackLink = target.closest('.home-feedback-link')
      const partnershipLink = target.closest('.partnership-email')
      if (!feedbackLink && !partnershipLink) return
      event.preventDefault()
      if (partnershipLink) {
        setPartnershipAnnouncementOpen(false)
        localStorage.setItem('tinatangi-partnership-announcement-seen', '1')
      }
      document.querySelector('.home-contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    document.addEventListener('click', openContact, true)
    return () => document.removeEventListener('click', openContact, true)
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 3800)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    if (shared) return
    try { localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(history.current)) } catch { /* storage can be unavailable */ }
  }, [history.current, shared])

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

  function choosePreset(preset: 'romantic' | 'soft' | 'sunny') {
    setHistory({ past: [], current: presetBouquet(preset), future: [] })
    setSelected(FOCAL_SLOT)
    setShowSelection(false)
    setTab('flowers')
    setCreationPickerOpen(false)
    setShowHome(false)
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
    const url = new URL(shareUrl(bouquet))
    url.searchParams.set('music', `${musicStartSeconds}-${musicLoopSeconds}`)
    try {
      await navigator.clipboard.writeText(url.href)
      setNotice('Share link copied')
    } catch {
      setManualLink(url.href)
    }
  }

  if (showHome) return <div className="home-page">{partnershipAnnouncementOpen && <div className="creation-picker-backdrop" onClick={() => { setPartnershipAnnouncementOpen(false); localStorage.setItem('tinatangi-partnership-announcement-seen', '1') }}><section className="creation-picker partnership-announcement" role="dialog" aria-modal="true" aria-labelledby="partnership-announcement-title" onClick={(event) => event.stopPropagation()}><button autoFocus type="button" className="icon-button creation-picker-close" aria-label="Close partnership announcement" onClick={() => { setPartnershipAnnouncementOpen(false); localStorage.setItem('tinatangi-partnership-announcement-seen', '1') }}><X size={20} /></button><p className="home-eyebrow">Announcement</p><h2 id="partnership-announcement-title">Looking for flower shop partners</h2><p>Tinatangi Blooms is open to partnerships and creative collaborations with flower stores, florists, and gift shops.</p><p>Would you like to feature your flowers, create a special collection, or work together on something thoughtful?</p><a className="primary-button partnership-email" href="mailto:Charleslouiealvaran@gmail.com?subject=Flower%20shop%20partnership%20with%20Tinatangi%20Blooms">Let’s collaborate</a><button type="button" className="secondary-button partnership-later" onClick={() => { setPartnershipAnnouncementOpen(false); localStorage.setItem('tinatangi-partnership-announcement-seen', '1') }}>Maybe later</button></section></div>}
    <header className="site-header"><div className="header-inner home-header"><div className="brand flex items-center"><img src={`${import.meta.env.BASE_URL}petal.svg`} alt="" /><span>Tinatangi <i>Blooms</i></span></div><div className="home-header-actions"><a className="secondary-button home-feedback-link" href="mailto:Charleslouiealvaran@gmail.com?subject=Tinatangi%20Blooms%20suggestion">Suggestions / concerns?</a><button type="button" className="secondary-button home-header-link" onClick={() => setShowHome(false)}>Build a bouquet</button></div></div></header>
    <main className="home-main">
      <section className="home-copy"><p className="home-eyebrow">A little joy, made by you</p><h1>Send flowers<br /><i>with feeling.</i></h1><p className="home-description">Create a bouquet that feels personal, add a note, and share a tiny moment of joy with someone special.</p><button type="button" className="primary-button home-cta" onClick={() => setCreationPickerOpen(true)}><Sparkles size={17} /> Create something special</button><p className="home-caption">No account needed · Save and share in seconds</p></section>
      <section className="home-preview" aria-label="Bouquet preview"><div className="home-glow" /><BouquetPreview /><span className="home-note">made with love</span></section>
    </main>
    <section className="home-explainer"><p className="home-eyebrow">More ways to make a moment</p><h2>One little place for thoughtful surprises.</h2><p>Start with a bouquet, choose the details, write your message, and send a link that opens like a gift.</p><div className="home-services"><article className="home-service active"><span>01</span><h3>Building Bouquet</h3><p>Arrange flowers, greenery, lights, photos, and notes.</p><button type="button" onClick={() => setShowHome(false)}>Start building</button></article><article className="home-service"><span>02</span><h3>Cake Decoration</h3><em>Coming soon</em><p>Design a sweet celebration with your own colors and message.</p></article><article className="home-service"><span>03</span><h3>LDR Photobooth</h3><em>Coming soon</em><p>Make a playful photo moment for people near or far.</p></article><article className="home-service"><span>04</span><h3>More little things</h3><em>Coming soon</em><p>More creative gifts and shared moments are on the way.</p></article></div></section>
    <section className="home-samples"><p className="home-eyebrow">A little inspiration</p><h2>Start with a feeling.</h2><div className="sample-grid">{['Romantic', 'Soft & sweet', 'Sunny days'].map((name, index) => <button type="button" key={name} onClick={() => choosePreset(index === 0 ? 'romantic' : index === 1 ? 'soft' : 'sunny')}><BouquetPreview variant={index + 1} /><span>{name}</span></button>)}</div></section>
    <section className="home-faq"><p className="home-eyebrow">Questions, answered</p><h2>FAQ</h2><details><summary>Do I need an account?</summary><p>No. You can build, save locally, and share a bouquet without signing in.</p></details><details><summary>Can I edit my bouquet after refreshing?</summary><p>Yes. Your latest editor draft is saved in this browser automatically.</p></details><details><summary>What does the recipient see?</summary><p>They see a read-only bouquet with the reveal animation, note, lights, and letter.</p></details></section>
    <footer className="home-contact"><p className="home-eyebrow">Have a suggestion?</p><h2>Let’s make Tinatangi Blooms better.</h2><p>Send feedback, ideas, or questions through any of these channels.</p><div className="home-contact-links"><a href="mailto:Charleslouiealvaran@gmail.com"><strong>Email</strong><span>Charleslouiealvaran@gmail.com</span></a><a href="https://www.facebook.com/CharlesLouieAlvaran" target="_blank" rel="noreferrer"><strong>Facebook</strong><span>Charles Louie Alvaran</span></a><div><strong>Discord</strong><span>Natsdy</span></div></div></footer>
    {creationPickerOpen && <div className="creation-picker-backdrop" onClick={() => setCreationPickerOpen(false)} onKeyDown={(event) => { if (event.key === 'Escape') setCreationPickerOpen(false) }}><section className="creation-picker" role="dialog" aria-modal="true" aria-labelledby="creation-picker-title" onClick={(event) => event.stopPropagation()}><button autoFocus type="button" className="icon-button creation-picker-close" aria-label="Close options" onClick={() => setCreationPickerOpen(false)}><X size={20} /></button><h2 id="creation-picker-title">What would you like to create?</h2><p>A little something for someone special.</p><button type="button" className="creation-option" onClick={() => { setCreationPickerOpen(false); setShowHome(false) }}><Flower2 className="creation-option-icon" size={24} aria-hidden="true" /><span className="creation-option-copy">Build a Bouquet<small>Arrange blooms and add your personal touches.</small></span><span aria-hidden="true">→</span></button><button type="button" className="creation-option" disabled><CakeSlice className="creation-option-icon" size={24} aria-hidden="true" /><span className="creation-option-copy">Cake Decoration<small>Decorate a sweet celebration.</small></span><em>Coming soon</em></button><button type="button" className="creation-option" disabled><Camera className="creation-option-icon" size={24} aria-hidden="true" /><span className="creation-option-copy">LDR Photobooth / Photobooth<small>Make memories, wherever you are.</small></span><em>Coming soon</em></button></section></div>}
  </div>

  return (
    <MotionConfig reducedMotion="user">
      <header className={`site-header ${giftView && shared ? 'recipient-header' : ''}`}>
        <div className="header-inner flex items-center justify-between">
          <button type="button" className="brand brand-home-button flex items-center" onClick={() => { setShowHome(true); setGiftView(false) }} aria-label="Go to home"><img src={`${import.meta.env.BASE_URL}petal.svg`} alt="" /><span>Tinatangi <i>Blooms</i></span></button>
          {!giftView && <HeaderActions canUndo={history.past.length > 0 || Boolean(history.beforeEdit)} canRedo={history.future.length > 0}
            onUndo={undo} onRedo={redo} onShare={() => { setTab('share'); setMobilePanelOpen(true) }} onPreview={() => { autoplayAttempted.current = false; setWrapped(true); setGiftView(true) }} onClear={() => setShowClearConfirm(true)} />}
          {giftView && !shared && <button type="button" className="secondary-button preview-editor-button" onClick={() => { musicRef.current?.pause(); setMusicPlaying(false); setGiftView(false); setWrapped(false); setAnimation(0) }}>Back to editor</button>}
        </div>
      </header>
      <main className={`page-shell background-${stageBackground} ${giftView ? 'is-wrapped' : ''} ${giftView && shared ? 'recipient-page' : ''} ${giftView && !wrapped && bouquet.note.enabled ? 'has-typed-note' : ''} ${!giftView && !mobilePanelOpen ? 'is-editor-collapsed' : ''}`}>
        {!giftView && <div className="page-intro">
          <div><h1>Build a bouquet<span>.</span></h1><p>Arrange your favorite blooms and send a little joy.</p></div>
          <div className="page-intro-actions"><button type="button" className="primary-button surprise-button" aria-label="Surprise Me" onClick={surprise}><Sparkles size={17} strokeWidth={1.8} /><span>Surprise Me</span></button><div className={`music-player-card ${musicOpen ? 'is-open' : ''}`} aria-label="Music player"><button type="button" className="music-cover" aria-label="Open music controls" onClick={() => setMusicOpen((open) => !open)}><Music2 size={18} /></button><div className="music-details"><strong>Tahanan · Wedding Version</strong><span>Loop from {musicStartSeconds}s to {musicStartSeconds + musicLoopSeconds}s</span><div className="music-loop-options" aria-label="Music loop length">{([5, 10, 30, 60] as const).map((seconds) => <button key={seconds} type="button" className={musicLoopSeconds === seconds ? 'is-active' : ''} onClick={() => { setMusicLoopSeconds(seconds); const start = Math.min(musicStartSeconds, Math.max(0, musicDuration - seconds)); setMusicStartSeconds(start); if (musicRef.current) musicRef.current.currentTime = start }}>{seconds}s</button>)}</div></div><div className="music-controls"><button type="button" aria-label="Restart loop" onClick={() => { if (musicRef.current) musicRef.current.currentTime = musicStartSeconds }}><SkipBack size={14} /></button><button type="button" className="music-play" aria-label={musicPlaying ? 'Pause song' : 'Play song'} onClick={toggleMusic}>{musicPlaying ? 'Ⅱ' : <Play size={14} />}</button><button type="button" aria-label="Go to loop end" onClick={() => { if (musicRef.current) musicRef.current.currentTime = musicStartSeconds }}><SkipForward size={14} /></button></div><div className="music-seek-control"><div className="music-timeline" ref={musicTimelineRef} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); moveMusicLoop(event.clientX) }} onPointerMove={(event) => { if (event.buttons) moveMusicLoop(event.clientX) }}><div className="music-timeline-selection" style={{ left: `${musicStartSeconds / musicDuration * 100}%`, width: `${musicLoopSeconds / musicDuration * 100}%` }} /></div><input type="range" min="0" max={Math.max(0, Math.floor(musicDuration) - musicLoopSeconds)} step="1" value={musicStartSeconds} aria-label="Choose loop start time" onChange={(event) => { const start = Number(event.target.value); setMusicStartSeconds(start); if (musicRef.current) musicRef.current.currentTime = start }} /><span>{musicStartSeconds}s–{musicStartSeconds + musicLoopSeconds}s</span></div></div></div>
        </div>}
        <audio ref={musicRef} src={`${import.meta.env.BASE_URL}assets/tahanan-wedding.mp3`} preload="metadata" onLoadedMetadata={(event) => { const duration = event.currentTarget.duration; if (Number.isFinite(duration)) setMusicDuration(duration) }} onEnded={() => setMusicPlaying(false)} />
        <div className="studio-grid">
          {giftView && <div className={`gift-music-player ${musicPlaying ? 'is-playing' : ''} ${giftMusicCompact ? 'is-compact' : ''}`}><button type="button" className="gift-music-disc" onClick={toggleMusic} aria-label={musicPlaying ? 'Pause music' : 'Play music'}><img src={`${import.meta.env.BASE_URL}assets/tahanan.png`} alt="Tahanan cover art" /></button><span>Tahanan <small>{musicPlaying ? 'Playing' : 'Tap CD to play'}</small></span></div>}
          <BouquetStage bouquet={bouquet} giftWrapAsset={giftWrapAsset} tab={tab} selected={selected} selectedLight={selectedLight} onSelectLight={setSelectedLight} wrapped={wrapped} readOnly={giftView} showSelection={!giftView && showSelection && tab === 'flowers'} animation={animation} layersHost={layersHost} quickControlsHost={quickControlsHost}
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
            onUnwrap={() => { setAnimation((value) => value + 1); setWrapped(false); toggleMusic() }} />
          {!giftView && <CustomizerPanel quickControlsHost={setQuickControlsHost} panelOpen={mobilePanelOpen} onTogglePanel={() => setMobilePanelOpen((open) => !open)} bouquet={bouquet} tab={tab} selected={selected} selectedLight={selectedLight} onSelectLight={setSelectedLight} downloading={downloading}
            onTab={(nextTab) => { setTab(nextTab); setMobilePanelOpen(true) }}
            stageBackground={stageBackground} onStageBackground={setStageBackground}
            giftWrapAsset={giftWrapAsset} onGiftWrapAsset={setGiftWrapAsset}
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
        {giftView && !wrapped && bouquet.note.enabled && <TypedGiftMessage key={animation} note={bouquet.note} delay={0} />}
        {giftView && !wrapped && showRecipientCta && <button type="button" className="recipient-cta" onClick={() => setShowHome(true)}>Make your own bouquet</button>}
        {giftView && shared && <div className="recipient-watermark"><img src={`${import.meta.env.BASE_URL}petal.svg`} alt="" /><strong>Made with Tinatangi Blooms</strong></div>}
      </main>
      {showStemUpgrade && <div className="add-flower-modal" role="dialog" aria-modal="true" aria-label="Unlock more stems"><div className="add-flower-dialog upgrade-dialog"><h3>Unlock more stems</h3><p>You’ve reached the 10-stem free limit. Subscribe to add more flowers to your bouquet.</p><button type="button" className="primary-button" onClick={() => setShowStemUpgrade(false)}>View subscription options</button><button type="button" className="secondary-button modal-close" onClick={() => setShowStemUpgrade(false)}>Maybe later</button></div></div>}
      {showClearConfirm && <div className="add-flower-modal" role="dialog" aria-modal="true" aria-labelledby="clear-confirm-title" onClick={() => setShowClearConfirm(false)}><div className="add-flower-dialog upgrade-dialog" onClick={(event) => event.stopPropagation()}><h3 id="clear-confirm-title">Clear this bouquet?</h3><p>This will remove all flowers, greenery, decorations, and note details.</p><button type="button" className="primary-button danger-button" onClick={() => { update(() => emptyBouquet); setSelected(FOCAL_SLOT); setShowSelection(false); setShowClearConfirm(false) }}>Clear bouquet</button><button type="button" className="secondary-button modal-close" onClick={() => setShowClearConfirm(false)}>Cancel</button></div></div>}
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
