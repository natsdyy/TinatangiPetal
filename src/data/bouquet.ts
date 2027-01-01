import { flowers, greenery, wrappers } from './bouquetAssets'
import type { FlowerId, GreeneryId, WrapperId } from './bouquetAssets'
import { slotLayout, wrapperPositionLimits, wrapperSizeLimits } from './slotLayout'
import type { WrapperPosition } from './slotLayout'
import { deflateSync, inflateSync } from 'fflate'

export type Stem = { flowerId: FlowerId | null; rotation: number; scale: number; x: number; y: number; layer: number }
export type NoteTheme = 'blush' | 'sage' | 'sunshine' | 'lavender'
export type Note = { enabled: boolean; to: string; from: string; message: string; theme: NoteTheme; x: number; y: number; scale: number; rotation: number }
export type PhotoPick = { enabled: boolean; image: string; x: number; y: number; scale: number; width: number; height: number; layer: number }
export type LightAsset = 'on' | 'off' | 'copy'
export type LetterDecoration = { enabled: boolean; message: string; x: number; y: number; scale: number; rotation: number; layer: number }
export type LightDecoration = { enabled: boolean; on: boolean; asset: LightAsset; x: number; y: number; scale: number; width: number; rotation: number; layer: number; points: [number, number][] }
export type Bouquet = { wrapperId: WrapperId; wrapperLayer?: number; greeneryLayer?: number; wrapperSize: number; wrapperWidth: number; wrapperHeight: number; wrapperPosition: WrapperPosition; greeneryWidth: number; greeneryHeight: number; greeneryPosition: WrapperPosition; greeneryIds: GreeneryId[]; slots: Stem[]; note: Note; photoPick: PhotoPick; lights: LightDecoration; lightStrands: LightDecoration[]; letter: LetterDecoration }
export type Adjustment = Partial<Pick<Stem, 'rotation' | 'scale' | 'x' | 'y'>>

export const noteLimits = { to: 24, from: 24, message: 100 }
export const defaultNote: Note = { enabled: false, to: '', from: '', message: '', theme: 'blush', x: 0, y: 0, scale: 1, rotation: 9 }
export const defaultPhotoPick: PhotoPick = { enabled: false, image: '', x: 0, y: 0, scale: 1, width: 100, height: 100, layer: 0 }
export const wrapLightPoints: [number, number][] = [[19, 35], [16, 27], [22, 18], [34, 12], [49, 10], [65, 13], [77, 21], [84, 31], [82, 43], [77, 51], [72, 59], [67, 68], [57, 72], [45, 73], [34, 71], [28, 65], [25, 59], [20, 53], [17, 44], [19, 35]]
export const defaultLights: LightDecoration = { enabled: false, on: false, asset: 'off', x: 0, y: -8, scale: .72, width: 92, rotation: 0, layer: 0, points: wrapLightPoints }
export const defaultLetter: LetterDecoration = { enabled: false, message: '', x: 22, y: -18, scale: 1, rotation: 0, layer: 1 }
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const arrangement = (ids: (FlowerId | null)[]): Stem[] =>
  slotLayout.map((_, index) => ({ flowerId: ids[index] ?? null, rotation: 0, scale: 1, x: 0, y: 0, layer: 0 }))

export const initialBouquet: Bouquet = {
  wrapperId: 'ivory',
  wrapperLayer: 30,
  greeneryLayer: -1,
  wrapperSize: wrapperSizeLimits.default,
  wrapperWidth: 100,
  wrapperHeight: 100,
  wrapperPosition: { x: 0, y: 0 },
  greeneryPosition: { x: 0, y: 0 },
  greeneryWidth: 100,
  greeneryHeight: 100,
  greeneryIds: ['eucalyptus', 'babys-breath'],
  slots: arrangement(['tulip', 'daisy', 'aster', 'carnation', 'peony', 'tulip', 'daisy', 'rose']),
  note: defaultNote,
  photoPick: defaultPhotoPick,
  lights: defaultLights,
  lightStrands: [],
  letter: defaultLetter,
}

export const emptyBouquet: Bouquet = { ...initialBouquet, greeneryIds: [], slots: arrangement([]) }

const palettes: { wrapperId: WrapperId; greeneryIds: GreeneryId[]; blooms: FlowerId[] }[] = [
  { wrapperId: 'ivory', greeneryIds: ['eucalyptus', 'babys-breath'], blooms: ['rose', 'daisy', 'peony', 'tulip', 'aster', 'carnation', 'lily', 'rose'] },
  { wrapperId: 'blush', greeneryIds: ['babys-breath', 'silver-branch'], blooms: ['hydrangea', 'aster', 'tulip', 'carnation', 'peony', 'lily', 'tulip', 'aster'] },
  { wrapperId: 'sage', greeneryIds: ['olive', 'fern-eucalyptus'], blooms: ['sunflower', 'daisy', 'daffodil', 'lily', 'sunflower', 'aster', 'daisy', 'daffodil'] },
]

export type BouquetPreset = 'romantic' | 'soft' | 'sunny'

export function presetBouquet(preset: BouquetPreset): Bouquet {
  const palette = palettes[preset === 'romantic' ? 1 : preset === 'sunny' ? 2 : 0]
  return {
    ...initialBouquet,
    wrapperId: palette.wrapperId,
    greeneryIds: palette.greeneryIds,
    slots: arrangement(palette.blooms),
  }
}

export function surpriseBouquet(current: Bouquet): Bouquet {
  const options = palettes.filter((palette) => palette.wrapperId !== current.wrapperId)
  const palette = options[Math.floor(Math.random() * options.length)]
  const { wrapperId, greeneryIds, blooms } = palette
  return { ...current, wrapperId, greeneryIds, wrapperSize: 100, wrapperWidth: 100, wrapperHeight: 100, wrapperPosition: { x: 0, y: 0 }, greeneryWidth: 100, greeneryHeight: 100, greeneryPosition: { x: 0, y: 0 }, slots: arrangement(blooms) }
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? value as Record<string, unknown> : {}
}

export function readShare(search: string): Bouquet | null {
  const params = new URLSearchParams(search)
  const compact = params.get('b') ?? params.get('z')
  if (compact) {
    if (compact.length > 180000) return null
    try {
      const base64 = compact.replace(/-/g, '+').replace(/_/g, '/')
      const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
      const bytes = Uint8Array.from(atob(padded), (character) => character.charCodeAt(0))
      const payload = params.has('z') ? inflateSync(bytes) : bytes
      const [version, wrapperIndex, wrapperSize, wrapperWidth, wrapperHeight, wrapperX, wrapperY, greeneryWidth, greeneryHeight, greeneryX, greeneryY, greeneryMask, compactSlots, compactNote, compactStrands = [], compactLetter = [0, ''], compactPhotoPick = [0, '']] = JSON.parse(new TextDecoder().decode(payload))
      if (version !== 1 || !Number.isInteger(wrapperIndex) || !wrappers[wrapperIndex] || !Array.isArray(compactSlots) || compactSlots.length !== slotLayout.length) return null
      const letterData = compactLetter as [number, string, number?, number?, number?, number?, number?]
      const data = {
        wrapperId: wrappers[wrapperIndex].id, wrapperSize, wrapperWidth, wrapperHeight,
        wrapperPosition: { x: wrapperX, y: wrapperY }, greeneryWidth, greeneryHeight,
        greeneryPosition: { x: greeneryX, y: greeneryY },
        greeneryIds: greenery.filter((_, index) => (greeneryMask & (1 << index)) !== 0).map(({ id }) => id),
        slots: compactSlots.map((slot: number[]) => ({ flowerId: slot[0] ? flowers[slot[0] - 1]?.id : null, rotation: slot[1], scale: slot[2] / 100, x: slot[3], y: slot[4], layer: slot[5] })),
        note: { enabled: compactNote[0] === 1, to: compactNote[1], from: compactNote[2], message: compactNote[3], theme: ['blush', 'sage', 'sunshine', 'lavender'][compactNote[4]], x: compactNote[5], y: compactNote[6], scale: compactNote[7] / 100, rotation: compactNote[8] },
        lightStrands: compactStrands.map((strand: any[]) => ({ ...defaultLights, enabled: true, asset: strand[0] ?? 'off', on: strand[1] === 1, x: strand[2], y: strand[3], scale: strand[4] / 100, width: strand[5], layer: strand[6] })),
        letter: { ...defaultLetter, enabled: letterData[0] === 1, message: typeof letterData[1] === 'string' ? letterData[1] : '', x: letterData[2] ?? defaultLetter.x, y: letterData[3] ?? defaultLetter.y, scale: (letterData[4] ?? 100) / 100, rotation: letterData[5] ?? 0, layer: letterData[6] ?? 1 },
      }
      const photo = Array.isArray(compactPhotoPick) && typeof compactPhotoPick[1] === 'string' ? compactPhotoPick : [0, '']
      return readShare(new URLSearchParams({ bouquet: JSON.stringify({ ...data, photoPick: { ...defaultPhotoPick, enabled: photo[0] === 1, image: photo[1] } }) }).toString())
    } catch { return null }
  }
  const raw = params.get('bouquet')
  if (!raw || raw.length > 300000) return null
  try {
    const data = record(JSON.parse(raw))
    const wrapper = wrappers.find(({ id }) => id === data.wrapperId)
    const slots = data.slots
    const greeneryIds = data.greeneryIds
    if (!wrapper || !Array.isArray(slots) || slots.length !== slotLayout.length || !Array.isArray(greeneryIds)) return null
    const note = record(data.note)
    const letter = record(data.letter)
    const sharedStrands = Array.isArray(data.lightStrands) ? data.lightStrands : []
    const position = record(data.wrapperPosition)
    const greeneryPosition = record(data.greeneryPosition)
    const readPosition = (axis: keyof WrapperPosition) => {
      const value = position[axis]
      const limits = wrapperPositionLimits[axis]
      return typeof value === 'number' && Number.isFinite(value) ? clamp(Math.round(value), limits.min, limits.max) : 0
    }
    const readGreeneryPosition = (axis: keyof WrapperPosition) => {
      const value = greeneryPosition[axis]
      const limits = wrapperPositionLimits[axis]
      return typeof value === 'number' && Number.isFinite(value) ? clamp(Math.round(value), limits.min, limits.max) : 0
    }
    const readText = (key: keyof typeof noteLimits) => typeof note[key] === 'string' ? note[key].slice(0, noteLimits[key]) : ''
    return {
      wrapperId: wrapper.id,
      wrapperSize: typeof data.wrapperSize === 'number' && Number.isFinite(data.wrapperSize)
        ? clamp(Math.round(data.wrapperSize), wrapperSizeLimits.min, wrapperSizeLimits.max)
        : wrapperSizeLimits.default,
      wrapperPosition: { x: readPosition('x'), y: readPosition('y') },
      wrapperWidth: typeof data.wrapperWidth === 'number' ? clamp(Math.round(data.wrapperWidth), 75, 125) : 100,
      wrapperHeight: typeof data.wrapperHeight === 'number' ? clamp(Math.round(data.wrapperHeight), 75, 125) : 100,
      greeneryPosition: { x: readGreeneryPosition('x'), y: readGreeneryPosition('y') },
      greeneryWidth: typeof data.greeneryWidth === 'number' ? clamp(Math.round(data.greeneryWidth), 75, 125) : 100,
      greeneryHeight: typeof data.greeneryHeight === 'number' ? clamp(Math.round(data.greeneryHeight), 75, 125) : 100,
      greeneryIds: [...new Set(greeneryIds.flatMap((value: unknown) => {
        const match = greenery.find(({ id }) => id === value)
        return match ? [match.id] : []
      }))],
      slots: slots.map((value: unknown) => {
        const stem = record(value)
        return {
          flowerId: flowers.find(({ id }) => stem.flowerId === id)?.id ?? null,
          rotation: typeof stem.rotation === 'number' ? clamp(stem.rotation, 0, 360) : 0,
          scale: typeof stem.scale === 'number' ? clamp(stem.scale, .75, 1.25) : 1,
          x: typeof stem.x === 'number' ? clamp(stem.x, -38, 38) : 0,
          y: typeof stem.y === 'number' ? clamp(stem.y, -30, 30) : 0,
          layer: typeof stem.layer === 'number' ? clamp(Math.round(stem.layer), -10, 10) : 0,
        }
      }),
      note: { enabled: note.enabled === true, to: readText('to'), from: readText('from'), message: readText('message'), theme: ['blush', 'sage', 'sunshine', 'lavender'].includes(note.theme as string) ? note.theme as NoteTheme : 'blush', x: typeof note.x === 'number' ? clamp(note.x, -42, 42) : 0, y: typeof note.y === 'number' ? clamp(note.y, -42, 42) : 0, scale: typeof note.scale === 'number' ? clamp(note.scale, .65, 1.6) : 1, rotation: typeof note.rotation === 'number' ? clamp(note.rotation, -30, 30) : 9 },
      photoPick: { ...defaultPhotoPick, enabled: record(data.photoPick).enabled === true, image: typeof record(data.photoPick).image === 'string' ? (record(data.photoPick).image as string).slice(0, 260000) : '' },
      lights: defaultLights,
      lightStrands: sharedStrands.slice(0, 5).map((value: unknown) => {
        const strand = record(value)
        return {
          ...defaultLights, enabled: true,
          asset: strand.asset === 'copy' || strand.asset === 'on' ? strand.asset : 'off',
          on: strand.on === true,
          x: typeof strand.x === 'number' && Number.isFinite(strand.x) ? clamp(strand.x, -65, 65) : 0,
          y: typeof strand.y === 'number' && Number.isFinite(strand.y) ? clamp(strand.y, -55, 55) : 0,
          scale: typeof strand.scale === 'number' && Number.isFinite(strand.scale) ? clamp(strand.scale, .45, 1.2) : .72,
          width: typeof strand.width === 'number' && Number.isFinite(strand.width) ? clamp(strand.width, 55, 130) : 92,
          layer: typeof strand.layer === 'number' ? clamp(Math.round(strand.layer), -1, 1) : 0,
        }
      }),
      letter: { ...defaultLetter, enabled: letter.enabled === true, message: typeof letter.message === 'string' ? letter.message.slice(0, 180) : '', x: typeof letter.x === 'number' ? clamp(letter.x, -60, 60) : defaultLetter.x, y: typeof letter.y === 'number' ? clamp(letter.y, -55, 55) : defaultLetter.y, scale: typeof letter.scale === 'number' ? clamp(letter.scale, .6, 1.6) : 1, rotation: typeof letter.rotation === 'number' && Number.isFinite(letter.rotation) ? ((letter.rotation % 360) + 360) % 360 : 0, layer: typeof letter.layer === 'number' ? clamp(Math.round(letter.layer), -1, 1) : 1 },
    }
  } catch {
    return null
  }
}

export function shareUrl(bouquet: Bouquet): string {
  const url = new URL(window.location.href)
  const values = [
    1, wrappers.findIndex(({ id }) => id === bouquet.wrapperId), bouquet.wrapperSize, bouquet.wrapperWidth, bouquet.wrapperHeight,
    bouquet.wrapperPosition.x, bouquet.wrapperPosition.y, bouquet.greeneryWidth, bouquet.greeneryHeight,
    bouquet.greeneryPosition.x, bouquet.greeneryPosition.y,
    greenery.reduce((mask, item, index) => mask | (bouquet.greeneryIds.includes(item.id) ? 1 << index : 0), 0),
    bouquet.slots.map((slot) => [slot.flowerId ? flowers.findIndex(({ id }) => id === slot.flowerId) + 1 : 0, slot.rotation, Math.round(slot.scale * 100), slot.x, slot.y, slot.layer]),
    [Number(bouquet.note.enabled), bouquet.note.to, bouquet.note.from, bouquet.note.message, ['blush', 'sage', 'sunshine', 'lavender'].indexOf(bouquet.note.theme), bouquet.note.x, bouquet.note.y, Math.round(bouquet.note.scale * 100), bouquet.note.rotation],
    bouquet.lightStrands.slice(0, 5).map((strand) => [strand.asset, Number(strand.on), strand.x, strand.y, Math.round(strand.scale * 100), strand.width, strand.layer]),
    [Number(bouquet.letter.enabled), bouquet.letter.message.slice(0, 180), bouquet.letter.x, bouquet.letter.y, Math.round(bouquet.letter.scale * 100), bouquet.letter.rotation, bouquet.letter.layer],
  ]
  const bytes = deflateSync(new TextEncoder().encode(JSON.stringify(values)), { level: 9 })
  const token = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  url.searchParams.delete('bouquet')
  url.searchParams.delete('b')
  url.searchParams.set('z', token)
  return url.href
}
