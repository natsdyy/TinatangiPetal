import { Redo2, Trash2, Undo2 } from 'lucide-react'

type Props = {
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  onClear: () => void
}

export function HeaderActions({ canUndo, canRedo, onUndo, onRedo, onClear }: Props) {
  return (
    <div className="header-actions flex items-center" aria-label="Bouquet history">
      <button type="button" className="icon-button" title="Undo" aria-label="Undo" onClick={onUndo} disabled={!canUndo}><Undo2 size={17} /></button>
      <button type="button" className="icon-button" title="Redo" aria-label="Redo" onClick={onRedo} disabled={!canRedo}><Redo2 size={17} /></button>
      <span className="action-divider" aria-hidden="true" />
      <button type="button" className="clear-button" title="Clear bouquet" aria-label="Clear bouquet" onClick={onClear}><Trash2 size={15} /><span>Clear</span></button>
    </div>
  )
}
