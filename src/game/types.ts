export const BOARD_W = 10
export const BOARD_H = 15

export type ElementType =
  | 'H2O'
  | 'CO2'
  | 'LIGHT'
  | 'YEAST'
  | 'GLUCOSE'
  | 'ALCOHOL'
  | 'O2'
  | 'PEST'
  | 'NH3'

export type Behavior = 'fall' | 'float' | 'static' | 'heavy'

export interface Cell {
  id: number
  type: ElementType
  /** true only on the top-left cell of a 2x2 block */
  anchor: boolean
}

export type Board = (Cell | null)[][]

export const BEHAVIOR: Record<ElementType, Behavior> = {
  H2O: 'fall',
  CO2: 'fall',
  LIGHT: 'fall',
  YEAST: 'fall',
  O2: 'float',
  PEST: 'fall',
  NH3: 'float',
  GLUCOSE: 'heavy',
  ALCOHOL: 'heavy',
}

export function isMulti(type: ElementType): boolean {
  return type === 'GLUCOSE' || type === 'ALCOHOL'
}
