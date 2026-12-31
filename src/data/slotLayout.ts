// All measurements use the square artwork area inside the preview.
export const ART_WIDTH = 440
export const ART_HEIGHT = 440
export const FLOWER_WIDTH = 27.3
export const FLOWER_HEIGHT = 36

const WRAPPER_RECT = { left: 22, top: 37, width: 56, height: 58 }
export const wrapperSizeLimits = { min: 75, max: 125, default: 100 }
export const wrapperPositionLimits = {
  x: { min: -14, max: 14 },
  y: { min: -18, max: 8 },
}
export type WrapperPosition = Record<keyof typeof wrapperPositionLimits, number>

export function getWrapperRect(size: number, position: WrapperPosition, widthScale = 100, heightScale = 100) {
  const width = WRAPPER_RECT.width * size / 100 * widthScale / 100
  const height = WRAPPER_RECT.height * size / 100 * heightScale / 100
  return {
    left: WRAPPER_RECT.left + (WRAPPER_RECT.width - width) / 2 + position.x,
    top: WRAPPER_RECT.top + WRAPPER_RECT.height - height + position.y,
    width,
    height,
  }
}
export const NOTE_RECT = { left: 68, top: 58, width: 29, height: 23, rotation: 9 }
export const PHOTO_PICK_RECT = { left: 36, top: 19, width: 28, height: 57 }

export const slotLayout = [
  { id: 'back-left', name: 'Back left', left: 32, top: 16, rotation: -24, scale: .91, zIndex: 1 },
  { id: 'back-center', name: 'Back center', left: 50, top: 9, rotation: -1, scale: 1.01, zIndex: 2 },
  { id: 'back-right', name: 'Back right', left: 65, top: 15, rotation: 22, scale: .96, zIndex: 3 },
  { id: 'middle-left', name: 'Middle left', left: 30, top: 27, rotation: -20, scale: 1, zIndex: 4 },
  { id: 'focal', name: 'Center bloom', left: 50, top: 23, rotation: 0, scale: 1.22, zIndex: 6 },
  { id: 'middle-right', name: 'Middle right', left: 69, top: 27, rotation: 24, scale: 1.06, zIndex: 5 },
  { id: 'front-left', name: 'Front left', left: 44, top: 33, rotation: -10, scale: .84, zIndex: 7 },
  { id: 'front-right', name: 'Front right', left: 57, top: 33, rotation: 12, scale: .82, zIndex: 8 },
  { id: 'outer-left', name: 'Outer left', left: 23, top: 37, rotation: -18, scale: .78, zIndex: 5 },
  { id: 'outer-right', name: 'Outer right', left: 77, top: 37, rotation: 18, scale: .78, zIndex: 5 },
] as const

export const FOCAL_SLOT = 4
