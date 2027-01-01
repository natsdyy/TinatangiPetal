import { flowers, greenery, wrappers } from '../data/bouquetAssets'
import { FLOWER_HEIGHT, FLOWER_WIDTH, slotLayout } from '../data/slotLayout'

export function BouquetPreview({ variant = 0 }: { variant?: number }) {
  const mixes = [
    ['tulip', 'daisy', 'aster', 'carnation', 'peony', 'tulip', 'daisy', 'rose'],
    ['rose', 'peony', 'rose', 'tulip', 'rose', 'carnation', 'peony', 'rose'],
    ['tulip', 'daisy', 'tulip', 'carnation', 'peony', 'tulip', 'daisy', 'carnation'],
    ['sunflower', 'daisy', 'daffodil', 'daisy', 'sunflower', 'daffodil', 'daisy', 'sunflower'],
  ]
  const wrapper = wrappers[variant === 2 ? 1 : 0]
  return <div className="bouquet-preview-art" aria-hidden="true">
    <img className="preview-paper" src={wrapper.back} alt="" style={{ zIndex: 1 }} decoding="async" />
    {greenery.slice(0, 2).map((asset) => <img className="preview-greenery" key={asset.id} src={asset.path} alt="" decoding="async" />)}
    <div className="preview-blooms">{mixes[variant].map((id, index) => {
      if (index === 3 || index === 5) return null
      const slot = slotLayout[index]
      const tuckedLeft = 50 + (slot.left - 50) * .86
      return <img key={index} src={flowers.find((asset) => asset.id === id)!.path} alt="" decoding="async" style={{ left: `${tuckedLeft - FLOWER_WIDTH / 2}%`, top: `${slot.top + 4}%`, width: `${FLOWER_WIDTH}%`, height: `${FLOWER_HEIGHT}%`, transform: `rotate(${slot.rotation * .8}deg) scale(${slot.scale})`, zIndex: slot.zIndex }} />
    })}</div>
    <img className="preview-paper" src={wrapper.front} alt="" style={{ zIndex: 4 }} decoding="async" />
  </div>
}
