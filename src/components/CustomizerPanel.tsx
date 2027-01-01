import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { ArrowDown, ArrowUp, Check, ChevronDown, ChevronUp, Download, Flower2, ImagePlus, Leaf, Link2, Maximize2, Menu, Minus, Palette, Plus, RotateCw, Share2, StickyNote, Trash2, WrapText } from 'lucide-react'
import { flowers, greenery, wrappers } from '../data/bouquetAssets'
import type { FlowerId, GreeneryId, WrapperId } from '../data/bouquetAssets'
import { noteLimits } from '../data/bouquet'
import type { Adjustment, Bouquet, LetterDecoration, LightDecoration, Note, PhotoPick } from '../data/bouquet'
import type { NoteTheme } from '../data/bouquet'
import { slotLayout, wrapperPositionLimits, wrapperSizeLimits } from '../data/slotLayout'
import type { WrapperPosition } from '../data/slotLayout'

const noteTemplates = [
  { name: 'Just because', message: 'A little something to brighten your day. Thinking of you!' },
  { name: 'Birthday wishes', message: 'Wishing you a beautiful birthday filled with joy and wonderful surprises!' },
  { name: 'Thank you', message: 'Thank you for being so thoughtful. I appreciate you more than you know.' },
] as const
const noteThemes: { id: NoteTheme; name: string }[] = [
  { id: 'blush', name: 'Blush' }, { id: 'sage', name: 'Sage' }, { id: 'sunshine', name: 'Sunshine' }, { id: 'lavender', name: 'Lavender' },
]

const tabs = [
  { id: 'wrapper', name: 'Sleeve', icon: WrapText },
  { id: 'greenery', name: 'Greenery', icon: Leaf },
  { id: 'flowers', name: 'Flowers', icon: Flower2 },
  { id: 'decorations', name: 'Decorations', icon: ImagePlus },
  { id: 'note', name: 'Card & Note', icon: StickyNote },
  { id: 'background', name: 'Background', icon: Palette },
  { id: 'giftwrap', name: 'Gift Wrap', icon: WrapText },
  { id: 'share', name: 'Export / Share', icon: Share2 },
] as const

export type Tab = typeof tabs[number]['id']
type Props = {
  quickControlsHost: (element: HTMLElement | null) => void
  stemPickerRequest: number
  bouquet: Bouquet
  tab: Tab
  selected: number
  downloading: boolean
  onTab: (tab: Tab) => void
  onWrapper: (id: WrapperId) => void
  onWrapperSize: (size: number) => void
  onWrapperPosition: (axis: keyof WrapperPosition, offset: number) => void
  onWrapperDimensions: (axis: 'width' | 'height', value: number) => void
  onGreenery: (id: GreeneryId) => void
  onGreeneryDimensions: (axis: 'width' | 'height', value: number) => void
  onFlower: (id: FlowerId | null) => void
  onSelectStem: (index: number) => void
  onAddFlower: (id?: FlowerId) => void
  onAdjust: (adjustment: Adjustment) => void
  onLayer: (direction: 'front' | 'back') => void
  onNote: (patch: Partial<Note>, commit?: boolean) => void
  onPhotoPick: (patch: Partial<PhotoPick>, commit?: boolean) => void
  onLights: (patch: Partial<LightDecoration>, commit?: boolean) => void
  onAddLight: (asset: LightDecoration['asset']) => void
  onLightChange: (index: number, patch: Partial<LightDecoration>, commit?: boolean) => void
  onRemoveLight: (index: number) => void
  onToggleAllLights: (on: boolean) => void
  onLetter: (patch: Partial<LetterDecoration>, commit?: boolean) => void
  selectedLight: number
  onSelectLight: (index: number) => void
  onCommit: () => void
  onExport: () => void
  onShare: () => void
  panelOpen: boolean
  onTogglePanel: () => void
  stageBackground: 'blush' | 'lavender' | 'sage'
  onStageBackground: (theme: 'blush' | 'lavender' | 'sage') => void
  giftWrapAsset: string
  onGiftWrapAsset: (asset: string) => void
}

function PanelHeading({ title, description }: { title: string; description: string }) {
  return <div className="panel-heading"><h2>{title}</h2><p>{description}</p></div>
}

export function CustomizerPanel(props: Props) {
  const { bouquet, tab, selected, downloading, onTab, onWrapper, onWrapperSize, onWrapperPosition, onWrapperDimensions, onGreenery, onGreeneryDimensions, onFlower, onSelectStem, onAddFlower, onAdjust, onLayer, onNote, onPhotoPick, onLights, onAddLight, onLightChange, onRemoveLight, onToggleAllLights, onLetter, selectedLight, onSelectLight, onCommit, onExport, onShare, panelOpen, onTogglePanel, stageBackground, onStageBackground, giftWrapAsset, onGiftWrapAsset } = props
  const stem = bouquet.slots[selected]
  const flower = flowers.find(({ id }) => id === stem.flowerId)
  const totalStems = bouquet.slots.filter((item) => item.flowerId).length
  const stemLimit = bouquet.slots.length
  const layers = bouquet.slots.map((item, index) => ({ item, index, asset: flowers.find(({ id }) => id === item.flowerId), depth: slotLayout[index].zIndex + item.layer })).filter(({ asset }) => asset).sort((a, b) => b.depth - a.depth)
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [letterPreviewOpen, setLetterPreviewOpen] = useState(false)
  const sheetDrag = useRef<{ id: number; startY: number; moved: boolean } | null>(null)
  const suppressSheetClick = useRef(false)
  const [sheetOffset, setSheetOffset] = useState(0)
  const [panelCompact, setPanelCompact] = useState(false)
  const [moreTabsOpen, setMoreTabsOpen] = useState(false)
  const MIN_DRAG_OFFSET = -180
  const MAX_DRAG_OFFSET = 220
  const primaryTabs = tabs.slice(0, 4)
  const secondaryTabs = tabs.slice(4)
  function startSheetDrag(event: React.PointerEvent<HTMLButtonElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    sheetDrag.current = { id: event.pointerId, startY: event.clientY, moved: false }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function moveSheetDrag(event: React.PointerEvent<HTMLButtonElement>) {
    const drag = sheetDrag.current
    if (!drag || drag.id !== event.pointerId) return
    const offset = event.clientY - drag.startY
    if (Math.abs(offset) > 5) drag.moved = true
    setSheetOffset(Math.max(MIN_DRAG_OFFSET, Math.min(MAX_DRAG_OFFSET, offset)))
    event.preventDefault()
  }
  function endSheetDrag(event: React.PointerEvent<HTMLButtonElement>) {
    const drag = sheetDrag.current
    if (!drag || drag.id !== event.pointerId) return
    const offset = event.clientY - drag.startY
    if (drag.moved) {
      suppressSheetClick.current = true
      window.setTimeout(() => { suppressSheetClick.current = false }, 250)
      if (offset < -35 && panelOpen && panelCompact) setPanelCompact(false)
      else if (offset < -35 && !panelOpen) onTogglePanel()
      if (offset > 35 && panelOpen && !panelCompact) setPanelCompact(true)
      else if (offset > 35 && panelOpen && panelCompact) onTogglePanel()
    }
    sheetDrag.current = null
    setSheetOffset(0)
  }
  async function uploadPhoto(file?: File) {
    if (!file) return
    setPhotoError('')
    if (!file.type.startsWith('image/')) { setPhotoError('Choose an image file.'); return }
    const url = URL.createObjectURL(file)
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = 420
      canvas.height = 270
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas unavailable')
      const crop = Math.min(image.naturalWidth / canvas.width, image.naturalHeight / canvas.height)
      const width = canvas.width * crop
      const height = canvas.height * crop
      context.drawImage(image, (image.naturalWidth - width) / 2, (image.naturalHeight - height) / 2, width, height, 0, 0, canvas.width, canvas.height)
      onPhotoPick({ image: canvas.toDataURL('image/jpeg', .82), enabled: true }, true)
    } catch { setPhotoError('This photo could not be opened. Try another image.') }
    finally { URL.revokeObjectURL(url) }
  }
  useEffect(() => {
    if (props.stemPickerRequest > 0) setAddModalOpen(true)
  }, [props.stemPickerRequest])
  const [pendingFlower, setPendingFlower] = useState<FlowerId | undefined>()
  const flowerQuantity = (id: typeof flowers[number]['id']) => bouquet.slots.filter((item) => item.flowerId === id).length

  function navigateTabs(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const keys: Record<string, number> = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }
    if (!(event.key in keys)) return
    event.preventDefault()
    const next = tabs[(keys[event.key] + tabs.length) % tabs.length].id
    onTab(next)
    document.getElementById(`tab-${next}`)?.focus()
  }

  function selectTab(next: Tab) {
    onTab(next)
    if (secondaryTabs.some(({ id }) => id === next)) setMoreTabsOpen(false)
  }

  return (
    <section className={`customizer-card ${panelOpen ? 'is-open' : 'is-collapsed'} ${panelCompact && panelOpen ? 'is-compact' : ''}`} style={{ '--sheet-drag-offset': `${sheetOffset}px` } as React.CSSProperties} aria-label="Customize your bouquet">
      <button type="button" className="mobile-panel-handle" aria-controls="customizer-content" aria-expanded={panelOpen} onClick={() => { if (!suppressSheetClick.current) onTogglePanel() }} onPointerDown={startSheetDrag} onPointerMove={moveSheetDrag} onPointerUp={endSheetDrag} onPointerCancel={endSheetDrag}>
        <span className="mobile-panel-grip" aria-hidden="true" />
        <span>{panelOpen ? 'Hide controls' : 'Show controls'}</span>
        {panelOpen ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronUp size={16} aria-hidden="true" />}
      </button>
      {panelOpen && <button type="button" className="mobile-panel-minimize" onClick={() => setPanelCompact((value) => !value)} aria-label={panelCompact ? 'Expand controls' : 'Make controls smaller'}>{panelCompact ? 'Expand' : 'Smaller'}</button>}
      <div className="customizer-tabs" role="tablist" aria-label="Bouquet options">
        {primaryTabs.map(({ id, name, icon: Icon }, index) => (
          <button type="button" key={id} id={`tab-${id}`} role="tab" aria-selected={tab === id} tabIndex={tab === id ? 0 : -1}
            aria-controls="customizer-content" onClick={() => selectTab(id)} onKeyDown={(event) => navigateTabs(event, index)}>
            <Icon size={17} strokeWidth={1.65} /><span>{name}</span>
          </button>
        ))}
        {secondaryTabs.map(({ id, name, icon: Icon }, index) => (
          <button type="button" className={`desktop-secondary-tab ${id === 'share' ? 'desktop-share-tab' : ''} ${id === 'giftwrap' ? 'desktop-giftwrap-tab' : ''}`} key={id} id={`tab-${id}`} role="tab" aria-selected={tab === id} tabIndex={tab === id ? 0 : -1}
            aria-controls="customizer-content" onClick={() => selectTab(id)} onKeyDown={(event) => navigateTabs(event, index + primaryTabs.length)}>
            <Icon size={17} strokeWidth={1.65} /><span>{name}</span>
          </button>
        ))}
        <button type="button" className={`more-tabs-button ${moreTabsOpen || secondaryTabs.some(({ id }) => id === tab) ? 'is-active' : ''}`} aria-expanded={moreTabsOpen} aria-haspopup="menu" onClick={() => setMoreTabsOpen((value) => !value)}>
          <Menu size={17} strokeWidth={1.65} /><span>More</span>
        </button>
        {moreTabsOpen && <div className="more-tabs-menu" role="menu" aria-label="More bouquet options">
          {secondaryTabs.map(({ id, name, icon: Icon }) => <button type="button" key={id} role="menuitem" className={tab === id ? 'is-active' : ''} onClick={() => selectTab(id)}><Icon size={17} strokeWidth={1.65} /><span>{name}</span></button>)}
        </div>}
      </div>
      <div ref={props.quickControlsHost} className="desktop-quick-controls-host" />
      <div id="customizer-content" className="customizer-content" role="tabpanel" aria-labelledby={`tab-${tab}`} tabIndex={0}>
        {tab === 'flowers' && <>
          <div className="flowers-heading-row">
            <PanelHeading title="Pick your flowers" description="Select a stem on the bouquet, then choose a bloom." />
            <div className="flower-total" aria-live="polite"><span>Stems <strong>{totalStems}/{stemLimit}</strong></span></div>
          </div>
          <p className="flower-move-hint">Drag the selected flower directly on the bouquet to move it freely.</p>
          <div className="flower-grid">
            {flowers.map((asset) => (
              <button type="button" key={asset.id} className={`flower-option ${pendingFlower === asset.id ? 'is-pending' : ''}`} draggable onDragStart={(event) => { event.dataTransfer.setData('application/x-petal-flower', asset.id); event.dataTransfer.effectAllowed = 'copy' }} aria-pressed={stem.flowerId === asset.id || pendingFlower === asset.id} onClick={() => { const index = bouquet.slots.findIndex((item) => item.flowerId === asset.id); if (index < 0) setPendingFlower(asset.id); else if (index === selected) onFlower(null); else onSelectStem(index) }}>
                <span className="flower-option-art" style={{ backgroundColor: asset.color }}>
                  <img src={asset.path} alt="" draggable={false} />
                  <span className={`flower-quantity ${flowerQuantity(asset.id) ? 'has-quantity' : ''}`} aria-label={`${flowerQuantity(asset.id)} in bouquet`}>{flowerQuantity(asset.id)}</span>
                  {stem.flowerId === asset.id && <span className="option-check"><Check size={10} strokeWidth={3} /></span>}
                </span>
                <span className="flower-option-name">{asset.name}</span>
              </button>
            ))}
          </div>
          <div className="flower-count-controls flower-count-controls-top" aria-label="Flower quantity controls">
              <button type="button" className="secondary-button count-button count-icon-button" onClick={() => onAddFlower(pendingFlower ?? stem.flowerId ?? 'rose')} title="Add flower" aria-label="Add flower"><Plus size={17} /></button>
            <button type="button" className="secondary-button count-button count-icon-button" disabled={!flower} onClick={() => onFlower(null)} title="Remove selected flower" aria-label="Remove selected flower"><Minus size={17} /></button>
          </div>
          <div className="stem-controls">
            <div className="stem-controls-heading">
              <div className="stem-icon"><Flower2 size={17} strokeWidth={1.7} /></div>
              <div><span>Selected stem</span><strong>{slotLayout[selected].name}{flower && ` · ${flower.name}`}</strong></div>
              <button type="button" className="icon-button remove-stem" title="Remove selected stem" aria-label="Remove selected stem" disabled={!flower} onClick={() => onFlower(null)}><Trash2 size={15} /></button>
            </div>
            <div className="layer-controls" aria-label="Flower layer controls">
              <span>Layers</span>
              <div className="layer-list" aria-label="Flower layer order">{layers.map(({ asset, index }, layerIndex) => <button type="button" key={index} className={`layer-row ${selected === index ? 'is-active' : ''}`} onClick={() => onSelectStem(index)}><span className="layer-number">{layerIndex + 1}</span><span>{asset?.name}</span><small>{layerIndex === 0 ? 'Front' : layerIndex === layers.length - 1 ? 'Back' : `Layer ${layers.length - layerIndex}`}</small></button>)}</div>
              <button type="button" className="secondary-button layer-button" disabled={!flower} onClick={() => onLayer('back')}><ArrowDown size={14} /> Send back</button>
              <button type="button" className="secondary-button layer-button" disabled={!flower} onClick={() => onLayer('front')}><ArrowUp size={14} /> Bring front</button>
            </div>
          <div className="range-controls">
              <label>
                <span><RotateCw size={13} /> Rotation <output>{stem.rotation}°</output></span>
                <input aria-label="Rotation" type="range" min={0} max={360} value={((stem.rotation % 360) + 360) % 360} disabled={!flower}
                  onChange={(event) => onAdjust({ rotation: Number(event.target.value), scale: stem.scale })}
                  onPointerUp={onCommit} onPointerCancel={onCommit} onKeyUp={onCommit} onBlur={onCommit} />
              </label>
              <label>
                <span><Maximize2 size={13} /> Size <output>{Math.round(stem.scale * 100)}%</output></span>
                <input aria-label="Size" type="range" min={75} max={125} value={Math.round(stem.scale * 100)} disabled={!flower}
                  onChange={(event) => onAdjust({ rotation: stem.rotation, scale: Number(event.target.value) / 100 })}
                  onPointerUp={onCommit} onPointerCancel={onCommit} onKeyUp={onCommit} onBlur={onCommit} />
              </label>
            </div>
          </div>
        </>}
        {tab === 'wrapper' && <>
          <PanelHeading title="Choose your bouquet sleeve" description="Pick the paper style that wraps and holds your flowers together." />
          <div className="material-grid">
            {wrappers.map((asset) => (
              <button type="button" className="material-option" key={asset.id} aria-pressed={bouquet.wrapperId === asset.id} onClick={() => onWrapper(asset.id)}>
                <span className="material-art" style={{ backgroundColor: asset.swatch }}>
                  <img src={asset.back} alt="" /><img src={asset.front} alt="" />
                  {bouquet.wrapperId === asset.id && <span className="option-check"><Check size={10} strokeWidth={3} /></span>}
                </span><span>{asset.name}</span>
              </button>
            ))}
          </div>
          <div className="stem-controls range-controls wrapper-size-control">
            <label className="wrapper-size-range">
              <span><Maximize2 size={13} /> Sleeve size <output>{bouquet.wrapperSize}%</output></span>
              <input aria-label="Wrapper size" type="range" min={wrapperSizeLimits.min} max={wrapperSizeLimits.max}
                value={bouquet.wrapperSize} onChange={(event) => onWrapperSize(Number(event.target.value))}
                onPointerUp={onCommit} onPointerCancel={onCommit} onKeyUp={onCommit} onBlur={onCommit} />
            </label>
            {(['width', 'height'] as const).map((axis) => {
              const value = axis === 'width' ? bouquet.wrapperWidth : bouquet.wrapperHeight
              return <label key={axis}><span>Sleeve {axis} <output>{value}%</output></span><input aria-label={`Sleeve ${axis}`} type="range" min="75" max="125" value={value} onChange={(event) => onWrapperDimensions(axis, Number(event.target.value))} onPointerUp={onCommit} onBlur={onCommit} /></label>
            })}
            {([{ axis: 'x', label: 'Left / Right' }, { axis: 'y', label: 'Up / Down' }] as const).map(({ axis, label }) => (
              <label key={axis}>
                <span>{label} <output>{bouquet.wrapperPosition[axis]}%</output></span>
                <input aria-label={`Sleeve position ${label.toLowerCase()}`} type="range"
                  min={wrapperPositionLimits[axis].min} max={wrapperPositionLimits[axis].max}
                  value={bouquet.wrapperPosition[axis]} onChange={(event) => onWrapperPosition(axis, Number(event.target.value))}
                  onPointerUp={onCommit} onPointerCancel={onCommit} onKeyUp={onCommit} onBlur={onCommit} />
              </label>
            ))}
          </div>
        </>}
        {tab === 'greenery' && <>
          <PanelHeading title="Add greenery" description="Mix leaves and little blooms to frame your flowers." />
          <div className="material-grid">
            {greenery.map((asset) => (
              <button type="button" className="material-option" key={asset.id} aria-pressed={bouquet.greeneryIds.includes(asset.id)} onClick={() => onGreenery(asset.id)}>
                <span className="material-art greenery-option-art" style={{ backgroundColor: asset.color }}>
                  <img src={asset.path} alt="" />
                  {bouquet.greeneryIds.includes(asset.id) && <span className="option-check"><Check size={10} strokeWidth={3} /></span>}
                </span><span>{asset.name}</span>
              </button>
            ))}
          </div>
          <div className="stem-controls range-controls greenery-size-control">
            {(['width', 'height'] as const).map((axis) => {
              const value = axis === 'width' ? bouquet.greeneryWidth : bouquet.greeneryHeight
              return <label key={axis}><span>Greenery {axis} <output>{value}%</output></span><input aria-label={`Greenery ${axis}`} type="range" min="75" max="125" value={value} onChange={(event) => onGreeneryDimensions(axis, Number(event.target.value))} onPointerUp={onCommit} onBlur={onCommit} /></label>
            })}
          </div>
        </>}
        {tab === 'decorations' && <>
          <PanelHeading title="Add a decoration" description="Add a photo pick and place it among the blooms." />
          <div className="light-controls">
            <div className="photo-pick-heading"><strong>String lights</strong><span>Wrap a soft line of lights around the bouquet.</span></div>
            <span>{bouquet.lightStrands.length}/5 strands</span>
            {bouquet.lightStrands.length > 0 && <button type="button" className="secondary-button all-lights-button" onClick={() => onToggleAllLights(!bouquet.lightStrands.every((strand) => strand.on))}>{bouquet.lightStrands.every((strand) => strand.on) ? 'Turn all lights off' : 'Turn all lights on'}</button>}
              <div className="decoration-picker" aria-label="Choose light decoration">
                {[['off', 'Lightsoff.png', 'Soft lights'], ['on', 'Lightson.png', 'Glow lights'], ['copy', 'image copy.png', 'Warm strand']].map(([id, file, name]) => <button type="button" key={id} className="decoration-choice" disabled={bouquet.lightStrands.length >= 5} onClick={() => onAddLight(id as LightDecoration['asset'])}><img src={`/assets/Decoration/Lights/${id === 'on' ? 'On' : 'Off'}/${file}`} alt="" /><span>+ {name}</span></button>)}
              </div>
            {bouquet.lightStrands.map((strand, index) => <div className={`light-strand-row ${index === selectedLight ? 'is-selected' : ''}`} key={index} onClick={() => onSelectLight(index)}><strong>Strand {index + 1}</strong><button type="button" className="strand-remove" aria-label={`Remove strand ${index + 1}`} title="Remove strand" onClick={(event) => { event.stopPropagation(); onRemoveLight(index) }}><Trash2 size={15} /></button><label className="photo-pick-toggle"><input type="checkbox" checked={strand.on} onChange={(event) => onLightChange(index, { on: event.target.checked }, true)} /> Lights on</label><label className="photo-pick-size">Size <output>{Math.round(strand.scale * 100)}%</output><input type="range" min="45" max="120" value={Math.round(strand.scale * 100)} onChange={(event) => onLightChange(index, { scale: Number(event.target.value) / 100 }, false)} onPointerUp={onCommit} /></label><div className="strand-quick-actions"><button type="button" onClick={() => onLightChange(index, { x: 0, y: 0 }, true)}>Center</button><button type="button" onClick={() => onLightChange(index, { scale: Math.max(.45, strand.scale - .1) }, true)}>−</button><button type="button" onClick={() => onLightChange(index, { scale: Math.min(1.2, strand.scale + .1) }, true)}>+</button></div><div className="photo-pick-layer"><span>Place strand</span>{([[-1, 'Behind flowers'], [0, 'With flowers'], [1, 'In front']] as const).map(([layer, label]) => <button type="button" key={layer} className={`secondary-button layer-button ${strand.layer === layer ? 'is-active' : ''}`} onClick={() => onLightChange(index, { layer }, true)}>{label}</button>)}</div></div>)}
          </div>
          <div className="photo-pick-controls">
            <div className="photo-pick-heading"><strong>Photo pick</strong><span>Place a favorite photo among the blooms.</span></div>
            <div className={`photo-pick-thumbnail ${bouquet.photoPick.image ? 'has-image' : ''}`} aria-label="Photo pick decoration preview">
              {bouquet.photoPick.image && <img className="photo-pick-thumbnail-photo" src={bouquet.photoPick.image} alt="Uploaded photo" />}
              <img className="photo-pick-thumbnail-frame" src="/assets/Decoration/image.png" alt="Photo pick decoration" />
            </div>
            <label className="photo-pick-upload"><ImagePlus size={17} /> {bouquet.photoPick.image ? 'Change photo' : 'Add photo'}<input type="file" accept="image/*" onChange={(event) => { void uploadPhoto(event.target.files?.[0]); event.target.value = '' }} /></label>
            {bouquet.photoPick.image && <>
              <label className="photo-pick-toggle"><input type="checkbox" checked={bouquet.photoPick.enabled} onChange={(event) => onPhotoPick({ enabled: event.target.checked }, true)} /> Show photo pick</label>
              <div className="photo-pick-preview"><img src={bouquet.photoPick.image} alt="Photo preview" /><span>Preview</span></div>
              <label className="photo-pick-size">Overall size <output>{Math.round(bouquet.photoPick.scale * 100)}%</output><input type="range" min="65" max="150" value={Math.round(bouquet.photoPick.scale * 100)} onChange={(event) => onPhotoPick({ scale: Number(event.target.value) / 100 }, false)} onPointerUp={onCommit} onKeyUp={onCommit} /></label>
              <label className="photo-pick-size">Photo width <output>{bouquet.photoPick.width}%</output><input type="range" min="70" max="130" value={bouquet.photoPick.width} onChange={(event) => onPhotoPick({ width: Number(event.target.value) }, false)} onPointerUp={onCommit} onKeyUp={onCommit} /></label>
              <label className="photo-pick-size">Photo height <output>{bouquet.photoPick.height}%</output><input type="range" min="70" max="130" value={bouquet.photoPick.height} onChange={(event) => onPhotoPick({ height: Number(event.target.value) }, false)} onPointerUp={onCommit} onKeyUp={onCommit} /></label>
              <div className="photo-pick-layer"><span>Place decoration</span><button type="button" className={`secondary-button layer-button ${bouquet.photoPick.layer < 0 ? 'is-active' : ''}`} onClick={() => onPhotoPick({ layer: -1 }, true)}><ArrowDown size={14} /> Behind flowers</button><button type="button" className={`secondary-button layer-button ${bouquet.photoPick.layer === 0 ? 'is-active' : ''}`} onClick={() => onPhotoPick({ layer: 0 }, true)}>With flowers</button><button type="button" className={`secondary-button layer-button ${bouquet.photoPick.layer > 0 ? 'is-active' : ''}`} onClick={() => onPhotoPick({ layer: 1 }, true)}><ArrowUp size={14} /> In front</button></div>
              <button type="button" className="photo-pick-remove" onClick={() => onPhotoPick({ image: '', enabled: false }, true)}>Remove photo pick</button>
            </>}
            {photoError && <p className="photo-pick-error" role="alert">{photoError}</p>}
          </div>
          <div className="letter-decoration-controls"><div className="photo-pick-heading"><strong>Mail letter</strong><span>Tap the preview to read it larger.</span></div><button type="button" className="letter-preview" onClick={() => setLetterPreviewOpen(true)}><img src="/assets/Decoration/Mail-Letter/5-Letter.png" alt="Open letter preview" /><span>{bouquet.letter.message || 'Your message appears here'}</span></button><label className="photo-pick-toggle"><input type="checkbox" checked={bouquet.letter.enabled} onChange={(event) => onLetter({ enabled: event.target.checked }, true)} /> Add letter</label>{bouquet.letter.enabled && <label className="letter-message-field">Letter message<textarea value={bouquet.letter.message} maxLength={180} placeholder="Write a little message..." onChange={(event) => onLetter({ message: event.target.value, enabled: true })} onBlur={onCommit} /></label>}{letterPreviewOpen && <div className="letter-preview-modal" role="dialog" aria-modal="true" aria-label="Letter preview" onClick={() => setLetterPreviewOpen(false)}><div className="letter-preview-modal-card" onClick={(event) => event.stopPropagation()}><button type="button" className="letter-preview-close" onClick={() => setLetterPreviewOpen(false)} aria-label="Close letter preview">×</button><div className="letter-preview-large"><img src="/assets/Decoration/Mail-Letter/5-Letter.png" alt="Letter" /><span>{bouquet.letter.message || 'Your message appears here'}</span></div><p>Letter preview</p></div></div>}</div>
          {bouquet.letter.enabled && <div className="letter-adjust-controls">
            <strong className="letter-adjust-title">Letter position & layers</strong>
            <label className="photo-pick-size">Letter size <output>{Math.round(bouquet.letter.scale * 100)}%</output><input aria-label="Letter size" type="range" min="60" max="160" value={Math.round(bouquet.letter.scale * 100)} onChange={(event) => onLetter({ scale: Number(event.target.value) / 100 }, false)} onPointerUp={onCommit} onKeyUp={onCommit} onBlur={onCommit} /></label>
            <label className="photo-pick-size">Letter rotation <output>{bouquet.letter.rotation < 0 ? bouquet.letter.rotation + 360 : bouquet.letter.rotation}°</output><input aria-label="Letter rotation" type="range" min="0" max="360" value={bouquet.letter.rotation < 0 ? bouquet.letter.rotation + 360 : bouquet.letter.rotation} onChange={(event) => onLetter({ rotation: Number(event.target.value) }, false)} onPointerUp={onCommit} onKeyUp={onCommit} onBlur={onCommit} /></label>
            <div className="photo-pick-layer"><span>Place letter</span>{([[-1, 'Behind flowers'], [0, 'With flowers'], [1, 'In front']] as const).map(([layer, label]) => <button type="button" key={layer} className={`secondary-button layer-button ${bouquet.letter.layer === layer ? 'is-active' : ''}`} onClick={() => onLetter({ layer }, true)}>{label}</button>)}</div>
          </div>}
        </>}
        {tab === 'note' && <>
          <PanelHeading title="Tuck in a note" description="Add a little paper card with a message of your own." />
          <label className="note-toggle"><span><StickyNote size={17} /> Include gift card</span><input type="checkbox" checked={bouquet.note.enabled} onChange={(event) => onNote({ enabled: event.target.checked }, true)} /></label>
          <div className="note-theme-picker"><span>Card theme</span><div>{noteThemes.map((theme) => <button type="button" key={theme.id} className={`theme-swatch theme-${theme.id}`} aria-label={`${theme.name} card theme`} aria-pressed={bouquet.note.theme === theme.id} onClick={() => onNote({ theme: theme.id, enabled: true }, true)} />)}</div></div>
          <div className="note-templates" aria-label="Gift note templates"><span>Quick template</span>{noteTemplates.map((template) => <button type="button" key={template.name} className="template-chip" onClick={() => onNote({ message: template.message, enabled: true }, true)}>{template.name}</button>)}</div>
          <div className="note-fields">
            <label>To<input type="text" value={bouquet.note.to} placeholder="Someone special" maxLength={noteLimits.to} onChange={(event) => onNote({ to: event.target.value, enabled: true })} onBlur={onCommit} /></label>
            <label>From<input type="text" value={bouquet.note.from} placeholder="Your name" maxLength={noteLimits.from} onChange={(event) => onNote({ from: event.target.value, enabled: true })} onBlur={onCommit} /></label>
            <label className="message-field">Message<textarea value={bouquet.note.message} placeholder="Write a little something…" maxLength={noteLimits.message} onChange={(event) => onNote({ message: event.target.value, enabled: true })} onBlur={onCommit} />
              <small>{bouquet.note.message.length}/{noteLimits.message}</small>
            </label>
          </div>
          <div className="note-adjust-controls range-controls">
            <label><span><RotateCw size={13} /> Rotation <output>{bouquet.note.rotation}°</output></span><input aria-label="Note rotation" type="range" min={-30} max={30} value={bouquet.note.rotation} onChange={(event) => onNote({ rotation: Number(event.target.value), enabled: true })} onPointerUp={onCommit} onKeyUp={onCommit} /></label>
            <label><span><Maximize2 size={13} /> Size <output>{Math.round(bouquet.note.scale * 100)}%</output></span><input aria-label="Note size" type="range" min={65} max={160} value={Math.round(bouquet.note.scale * 100)} onChange={(event) => onNote({ scale: Number(event.target.value) / 100, enabled: true })} onPointerUp={onCommit} onKeyUp={onCommit} /></label>
          </div>
        </>}
        {tab === 'background' && <>
          <PanelHeading title="Set the scene" description="Choose a soft backdrop for your bouquet." />
          <div className="background-theme-grid" aria-label="Background themes">
            {(['blush', 'lavender', 'sage'] as const).map((theme) => <button type="button" key={theme} className={`background-theme-card background-theme-${theme}`} aria-pressed={stageBackground === theme} onClick={() => onStageBackground(theme)}><span className="background-theme-preview"><Flower2 size={36} strokeWidth={1.2} /></span><span>{theme[0].toUpperCase() + theme.slice(1)}</span>{stageBackground === theme && <Check size={16} aria-hidden="true" />}</button>)}
          </div>
        </>}
        {tab === 'giftwrap' && <>
          <PanelHeading title="Gift wrap" description="Hide the bouquet and reveal it as a surprise." />
          <div className="gift-wrap-choice-grid">{['image.png', 'image copy.png', 'image copy 2.png', 'image copy 3.png'].map((asset, index) => { const path = `/assets/GiftWrap/${asset}`; return <button type="button" key={asset} className={`gift-wrap-choice ${giftWrapAsset === path ? 'is-selected' : ''}`} aria-pressed={giftWrapAsset === path} onClick={() => onGiftWrapAsset(path)}><span className="gift-wrap-choice-art"><img src={path} alt={`Gift wrap design ${index + 1}`} /></span><span>Design {index + 1}</span>{giftWrapAsset === path && <Check size={16} aria-hidden="true" />}</button> })}</div>
          <p className="photo-share-hint">This cover appears before the bouquet is unwrapped in Preview and shared links.</p>
        </>}
        {tab === 'share' && <>
          <PanelHeading title="Send your bouquet" description="Save a picture or share an interactive bouquet they can unwrap." />
          {bouquet.photoPick.enabled && <p className="photo-share-hint">Your uploaded photo is included in PNG downloads. Shared links omit uploaded photos for reliable link sizes.</p>}
          <div className="export-options">
            <button type="button" className="primary-button" disabled={downloading} onClick={onExport}><Download size={17} /> {downloading ? 'Preparing PNG…' : 'Download PNG'}</button>
            <button type="button" className="secondary-button" onClick={onShare}><Link2 size={17} /> Copy Share Link</button>
          </div>
        </>}
      </div>
      {addModalOpen && <div className="add-flower-modal" role="dialog" aria-modal="true" aria-label="Add a flower">
        <div className="add-flower-dialog"><div className="modal-heading"><div><h3>Add flowers</h3><p>Choose a bloom to add to the bouquet.</p></div><button type="button" className="icon-button" aria-label="Close add flower dialog" onClick={() => setAddModalOpen(false)}>×</button></div>
          {totalStems >= stemLimit && <p className="upgrade-message">You’ve reached the 10-stem free limit. Subscribe to unlock more stems.</p>}
          <div className="add-flower-list">{flowers.map((asset) => { const quantity = flowerQuantity(asset.id); return <div className="add-flower-row" key={asset.id}><span className="add-flower-preview" style={{ backgroundColor: asset.color }}><img src={asset.path} alt="" /></span><strong>{asset.name}</strong><span className="add-flower-quantity">{quantity}</span><button type="button" className="quantity-button" disabled={totalStems >= stemLimit} aria-label={`Add ${asset.name}`} onClick={() => onAddFlower(asset.id)}><Plus size={15} /></button></div> })}</div>
          <button type="button" className="secondary-button modal-close" onClick={() => setAddModalOpen(false)}>Done</button>
        </div>
      </div>}
    </section>
  )
}
