import { flowers, greenery, wrappers } from './data/bouquetAssets'
import type { Bouquet, Note } from './data/bouquet'
import { ART_HEIGHT, ART_WIDTH, FLOWER_HEIGHT, FLOWER_WIDTH, NOTE_RECT, PHOTO_PICK_RECT, getWrapperRect, slotLayout } from './data/slotLayout'

function loadImage(path: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`Could not load ${path}`))
    image.src = path
  })
}

function wrappedLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (const word of paragraph.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word
      if (ctx.measureText(next).width <= maxWidth) {
        line = next
      } else {
        if (line) lines.push(line)
        line = ''
        for (const letter of word) {
          if (ctx.measureText(line + letter).width > maxWidth) {
            lines.push(line)
            line = ''
          }
          line += letter
        }
      }
    }
    lines.push(line)
  }
  return lines
}

function drawNote(ctx: CanvasRenderingContext2D, note: Note) {
  const width = ART_WIDTH * NOTE_RECT.width / 100
  const height = ART_HEIGHT * NOTE_RECT.height / 100
  ctx.save()
  ctx.translate(ART_WIDTH * NOTE_RECT.left / 100 + width / 2, ART_HEIGHT * NOTE_RECT.top / 100 + height / 2)
  ctx.rotate(NOTE_RECT.rotation * Math.PI / 180)
  ctx.translate(-width / 2, -height / 2)
  ctx.shadowColor = '#6231472c'
  ctx.shadowBlur = 13
  ctx.shadowOffsetY = 5
  ctx.fillStyle = '#fffaf1'
  ctx.beginPath()
  ctx.roundRect(0, 0, width, height, 5)
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.strokeStyle = '#e8d6ca'
  ctx.strokeRect(5, 5, width - 10, height - 10)
  ctx.fillStyle = '#8f5369'
  ctx.textAlign = 'center'
  ctx.font = '11px Georgia'
  ctx.fillText('♡', width / 2, 20)
  const sections = [
    { font: 'italic 13px Georgia', text: note.to ? `To ${note.to}` : 'For you', leading: 13 },
    { font: '9px Arial', text: note.message, leading: 10 },
    { font: 'italic 9px Arial', text: note.from ? `From ${note.from}` : '', leading: 10 },
  ].filter(({ text }) => text)
  const layout = sections.map((section) => {
    ctx.font = section.font
    return { ...section, lines: wrappedLines(ctx, section.text, width - 19) }
  })
  const contentHeight = layout.reduce((total, section) => total + section.lines.length * section.leading + 3, 0)
  const fit = Math.min(1, (height - 31) / contentHeight)
  ctx.translate(width / 2, 25)
  ctx.scale(fit, fit)
  let y = 0
  ctx.textBaseline = 'top'
  for (const section of layout) {
    ctx.font = section.font
    for (const line of section.lines) {
      ctx.fillText(line, 0, y)
      y += section.leading
    }
    y += 3
  }
  ctx.restore()
}

export async function exportBouquet(bouquet: Bouquet) {
  const wrapper = wrappers.find(({ id }) => id === bouquet.wrapperId) ?? wrappers[0]
  const fillers = greenery.filter(({ id }) => bouquet.greeneryIds.includes(id))
  const stems = slotLayout.flatMap((slot, index) => {
    const stem = bouquet.slots[index]
    const flower = flowers.find(({ id }) => id === stem.flowerId)
    return flower ? [{ slot, stem, flower }] : []
  }).sort((a, b) => a.slot.zIndex - b.slot.zIndex)
  const [back, front, fillerImages, stemImages, photoFrame, photo] = await Promise.all([
    loadImage(wrapper.back), loadImage(wrapper.front),
    Promise.all(fillers.map(({ path }) => loadImage(path))),
    Promise.all(stems.map(({ flower }) => loadImage(flower.path))),
    bouquet.photoPick.enabled && bouquet.photoPick.image ? loadImage('/assets/Decoration/image.png') : Promise.resolve(null),
    bouquet.photoPick.enabled && bouquet.photoPick.image ? loadImage(bouquet.photoPick.image) : Promise.resolve(null),
  ])
  const canvas = document.createElement('canvas')
  const size = 520
  const resolution = 3
  canvas.width = canvas.height = size * resolution
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is unavailable')
  ctx.scale(resolution, resolution)
  const gradient = ctx.createRadialGradient(260, 225, 15, 260, 245, 330)
  gradient.addColorStop(0, '#fff9f1')
  gradient.addColorStop(1, '#f1e0e6')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  ctx.translate((size - ART_WIDTH) / 2, (size - ART_HEIGHT) / 2)
  const paper = getWrapperRect(bouquet.wrapperSize, bouquet.wrapperPosition, bouquet.wrapperWidth, bouquet.wrapperHeight)
  const wrapperRect = [
    ART_WIDTH * paper.left / 100, ART_HEIGHT * paper.top / 100,
    ART_WIDTH * paper.width / 100, ART_HEIGHT * paper.height / 100,
  ] as const
  ctx.drawImage(back, ...wrapperRect)
  ctx.save()
  ctx.translate(ART_WIDTH * bouquet.greeneryPosition.x / 100, ART_HEIGHT * bouquet.greeneryPosition.y / 100)
  ctx.scale(bouquet.greeneryWidth / 100, bouquet.greeneryHeight / 100)
  fillerImages.forEach((image) => ctx.drawImage(image, 0, 0, ART_WIDTH, ART_HEIGHT))
  ctx.restore()
  stems.forEach(({ slot, stem }, index) => {
    const width = ART_WIDTH * FLOWER_WIDTH / 100
    const height = ART_HEIGHT * FLOWER_HEIGHT / 100
    ctx.save()
    ctx.translate(ART_WIDTH * (slot.left + stem.x) / 100, ART_HEIGHT * (slot.top + stem.y) / 100 + height * .88)
    ctx.rotate((slot.rotation + stem.rotation) * Math.PI / 180)
    ctx.scale(slot.scale * stem.scale, slot.scale * stem.scale)
    ctx.drawImage(stemImages[index], -width / 2, -height * .88, width, height)
    ctx.restore()
  })
  if (photoFrame && photo) {
    const width = ART_WIDTH * PHOTO_PICK_RECT.width / 100 * bouquet.photoPick.width / 100
    const height = ART_HEIGHT * PHOTO_PICK_RECT.height / 100 * bouquet.photoPick.height / 100
    ctx.save()
    ctx.translate(ART_WIDTH * (PHOTO_PICK_RECT.left + bouquet.photoPick.x) / 100 + width / 2, ART_HEIGHT * (PHOTO_PICK_RECT.top + bouquet.photoPick.y) / 100 + height * .75)
    ctx.scale(bouquet.photoPick.scale, bouquet.photoPick.scale)
    ctx.translate(-width / 2, -height * .75)
    const photoX = width * .173, photoY = height * .125, photoW = width * .652, photoH = height * .322
    ctx.drawImage(photo, photoX, photoY, photoW, photoH)
    ctx.drawImage(photoFrame, 0, 0, width, height)
    ctx.restore()
  }
  ctx.drawImage(front, ...wrapperRect)
  if (bouquet.note.enabled) drawNote(ctx, bouquet.note)
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((result) => result ? resolve(result) : reject(new Error('PNG encoding failed')), 'image/png'))
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'petal-and-paper-bouquet.png'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
