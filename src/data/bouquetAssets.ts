const assetRoot = `${import.meta.env.BASE_URL}assets`

export const wrappers = [
  { id: 'ivory', name: 'Vanilla Cream', category: 'wrapper', swatch: '#ead8af', back: `${assetRoot}/wrapper-back/ivory.png`, front: `${assetRoot}/wrapper-front/ivory.png` },
  { id: 'blush', name: 'Rosewater', category: 'wrapper', swatch: '#efbdcb', back: `${assetRoot}/wrapper-back/blush.png`, front: `${assetRoot}/wrapper-front/blush.png` },
  { id: 'sage', name: 'Soft Sage', category: 'wrapper', swatch: '#cbd5b1', back: `${assetRoot}/wrapper-back/sage.svg`, front: `${assetRoot}/wrapper-front/sage.svg` },
  { id: 'newspaper', name: 'Sunday Paper', category: 'wrapper', swatch: '#e8d2a8', back: `${assetRoot}/wrapper-back/newspaper.png`, front: `${assetRoot}/wrapper-front/newspaper.png` },
  { id: 'ruby', name: 'Ruby Ribbon', category: 'wrapper', swatch: '#9f2632', back: `${assetRoot}/wrapper-back/ruby.png`, front: `${assetRoot}/wrapper-front/ruby.png` },
  { id: 'lace', name: 'Lace & Twine', category: 'wrapper', swatch: '#bd9164', back: `${assetRoot}/wrapper-back/lace.png`, front: `${assetRoot}/wrapper-front/lace.png` },
] as const

export const flowers = ([
  { id: 'rose', name: 'Rose', extension: 'png', color: '#f6e4e5' },
  { id: 'tulip', name: 'Tulip', extension: 'png', color: '#f8e8eb' },
  { id: 'daisy', name: 'Daisy', extension: 'svg', color: '#f8eedb' },
  { id: 'sunflower', name: 'Sunflower', extension: 'svg', color: '#fbefda' },
  { id: 'hydrangea', name: 'Hydrangea', extension: 'svg', color: '#eee8f4' },
  { id: 'carnation', name: 'Carnation', extension: 'svg', color: '#f7e5eb' },
  { id: 'peony', name: 'Peony', extension: 'svg', color: '#f8e8e9' },
  { id: 'lily', name: 'Lily', extension: 'svg', color: '#faeced' },
  { id: 'daffodil', name: 'Daffodil', extension: 'svg', color: '#fbf1d9' },
  { id: 'aster', name: 'Aster', extension: 'svg', color: '#f0e8f4' },
] as const).map(({ extension, ...flower }) => ({
  ...flower, category: 'flower' as const, path: `${assetRoot}/flowers/${flower.id}.${extension}`,
}))

export const greenery = ([
  { id: 'eucalyptus', name: 'Eucalyptus', color: '#e7eddf' },
  { id: 'babys-breath', name: 'Baby’s Breath', color: '#f6efde' },
  { id: 'olive', name: 'Olive Branch', color: '#e9ebdb' },
  { id: 'fern-eucalyptus', name: 'Fern Eucalyptus', color: '#dce6d8' },
  { id: 'silver-branch', name: 'Silver Branch', color: '#e2e8dc' },
  { id: 'deep-green', name: 'Deep Greenery', color: '#d5e1d2' },
] as const).map((stem) => ({
  ...stem, category: 'greenery' as const, path: `${assetRoot}/greenery/${stem.id}.${['fern-eucalyptus', 'silver-branch', 'deep-green'].includes(stem.id) ? 'png' : 'svg'}`,
}))

export type WrapperId = typeof wrappers[number]['id']
export type FlowerId = typeof flowers[number]['id']
export type GreeneryId = typeof greenery[number]['id']
