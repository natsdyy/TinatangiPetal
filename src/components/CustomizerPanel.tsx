import { useEffect, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { ArrowDown, ArrowUp, Check, ChevronDown, ChevronUp, Download, Flower2, Leaf, Link2, Maximize2, Minus, Plus, RotateCw, Share2, StickyNote, Trash2, WrapText } from 'lucide-react'
import { flowers, greenery, wrappers } from '../data/bouquetAssets'
import type { FlowerId, GreeneryId, WrapperId } from '../data/bouquetAssets'
import { noteLimits } from '../data/bouquet'
import type { Adjustment, Bouquet, Note } from '../data/bouquet'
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
  { id: 'wrapper', name: 'Wrapper', icon: WrapText },
  { id: 'greenery', name: 'Greenery', icon: Leaf },
  { id: 'flowers', name: 'Flowers', icon: Flower2 },
  { id: 'note', name: 'Card & Note', icon: StickyNote },
  { id: 'share', name: 'Export / Share', icon: Share2 },
] as const

export type Tab = typeof tabs[number]['id']
type Props = {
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
  onCommit: () => void
  onExport: () => void
  onShare: () => void
  panelOpen: boolean
  onTogglePanel: () => void
}

function PanelHeading({ title, description }: { title: string; description: string }) {
  return <div className="panel-heading"><h2>{title}</h2><p>{description}</p></div>
}

export function CustomizerPanel(props: Props) {
  const { bouquet, tab, selected, downloading, onTab, onWrapper, onWrapperSize, onWrapperPosition, onWrapperDimensions, onGreenery, onGreeneryDimensions, onFlower, onSelectStem, onAddFlower, onAdjust, onLayer, onNote, onCommit, onExport, onShare, panelOpen, onTogglePanel } = props
  const stem = bouquet.slots[selected]
  const flower = flowers.find(({ id }) => id === stem.flowerId)
  const totalStems = bouquet.slots.filter((item) => item.flowerId).length
  const stemLimit = bouquet.slots.length
  const layers = bouquet.slots.map((item, index) => ({ item, index, asset: flowers.find(({ id }) => id === item.flowerId), depth: slotLayout[index].zIndex + item.layer })).filter(({ asset }) => asset).sort((a, b) => b.depth - a.depth)
  const [addModalOpen, setAddModalOpen] = useState(false)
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

  return (
    <section className={`customizer-card ${panelOpen ? 'is-open' : 'is-collapsed'}`} aria-label="Customize your bouquet">
      <button type="button" className="mobile-panel-handle" aria-controls="customizer-content" aria-expanded={panelOpen} onClick={onTogglePanel}>
        <span className="mobile-panel-grip" aria-hidden="true" />
        <span>{panelOpen ? 'Hide controls' : 'Show controls'}</span>
        {panelOpen ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronUp size={16} aria-hidden="true" />}
      </button>
      <div className="customizer-tabs" role="tablist" aria-label="Bouquet options">
        {tabs.map(({ id, name, icon: Icon }, index) => (
          <button type="button" key={id} id={`tab-${id}`} role="tab" aria-selected={tab === id} tabIndex={tab === id ? 0 : -1}
            aria-controls="customizer-content" onClick={() => onTab(id)} onKeyDown={(event) => navigateTabs(event, index)}>
            <Icon size={17} strokeWidth={1.65} /><span>{name}</span>
          </button>
        ))}
      </div>
      <div id="customizer-content" className="customizer-content" role="tabpanel" aria-labelledby={`tab-${tab}`} tabIndex={0}>
        {tab === 'flowers' && <>
          <PanelHeading title="Pick your flowers" description="Select a stem on the bouquet, then choose a bloom." />
          <div className="flower-total" aria-live="polite"><span>Stems in bouquet <strong>{totalStems}/{stemLimit}</strong></span></div>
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
                <input aria-label="Rotation" type="range" min={-30} max={30} value={stem.rotation} disabled={!flower}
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
          <PanelHeading title="Choose a wrapper" description="Resize or shift the paper to tuck in the stems." />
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
              <span><Maximize2 size={13} /> Wrapper size <output>{bouquet.wrapperSize}%</output></span>
              <input aria-label="Wrapper size" type="range" min={wrapperSizeLimits.min} max={wrapperSizeLimits.max}
                value={bouquet.wrapperSize} onChange={(event) => onWrapperSize(Number(event.target.value))}
                onPointerUp={onCommit} onPointerCancel={onCommit} onKeyUp={onCommit} onBlur={onCommit} />
            </label>
            {(['width', 'height'] as const).map((axis) => {
              const value = axis === 'width' ? bouquet.wrapperWidth : bouquet.wrapperHeight
              return <label key={axis}><span>Wrapper {axis} <output>{value}%</output></span><input aria-label={`Wrapper ${axis}`} type="range" min="75" max="125" value={value} onChange={(event) => onWrapperDimensions(axis, Number(event.target.value))} onPointerUp={onCommit} onBlur={onCommit} /></label>
            })}
            {([{ axis: 'x', label: 'Left / Right' }, { axis: 'y', label: 'Up / Down' }] as const).map(({ axis, label }) => (
              <label key={axis}>
                <span>{label} <output>{bouquet.wrapperPosition[axis]}%</output></span>
                <input aria-label={`Wrapper position ${label.toLowerCase()}`} type="range"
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
        {tab === 'share' && <>
          <PanelHeading title="Send your bouquet" description="Save a picture or share an interactive bouquet they can unwrap." />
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
