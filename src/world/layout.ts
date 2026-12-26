export const avenues = [-104, -69, -33, 0, 33, 69, 104]
export const crossStreets = [-56, -8, 62]
export const coast = -75
export const bridge = -117
export const lots = [-1, 1].flatMap(side => [51, 86.5].flatMap(center =>
  [-39, -24, 9, 44.5].map(south => ({ east: side * center, south, width: south < 0 ? 13.8 : 17.4, depth: south < 0 ? 13.8 : 17.4 })))
  .concat([-46, -19, 3].map(south => ({ east: side * 17.5, south, width: 12, depth: 7.8 }))))

export function terrain(east: number, south: number) {
  if (south < coast) return -5
  const junction = crossStreets.some(row => Math.abs(row - south) < 4.5) || (Math.abs(east) >= 33 && Math.abs(27 - south) < 4.5)
  return junction || (south >= -56 && avenues.some(column => Math.abs(column - east) < 5.1)) ? -0.085 : 0
}
