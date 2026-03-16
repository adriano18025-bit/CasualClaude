export const VALID_CATEGORIES = [
  'elite', 'vip', 'casual', 'masajes', 'webcam', 'trans', 'parejas'
] as const

export type Category = typeof VALID_CATEGORIES[number]
