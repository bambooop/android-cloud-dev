export const avenues = [-104, -69, -33, 0, 33, 69, 104]
export const crossStreets = [-56, -8, 62]
export const coast = -75
export const bridge = -117
export const lots = [-1, 1].flatMap(side => [51, 86.5].flatMap(center =>
  [-39, -24, 9, 44.5].map(south => ({ east: side * center, south, width: south < 0 ? 13.8 : 17.4, depth: south < 0 ? 13.8 : 17.4 })))
  .concat([-46, -19, 3].map(south => ({ east: side * 17.5, south, width: 12, depth: 7.8 }))))

export function terrain(east: number, south: number) {
  if (south < coast) return -5
  let distance = Math.abs(east) >= 33 ? Math.abs(27 - south) - 4.5 : Infinity
  for (const row of crossStreets) distance = Math.min(distance, Math.abs(row - south) - 4.5)
  if (south >= -56) for (const column of avenues) distance = Math.min(distance, Math.abs(column - east) - 5.1)
  const blend = Math.min(1, Math.max(0, -distance / 0.29))
  return -0.09 * blend * blend * (3 - 2 * blend)
}
