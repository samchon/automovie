/**
 * Enumerate the original cone grid in degrees: 10-degree tilt, 45-degree
 * azimuth and 30-degree roll.
 */
export function readStrikingRollHandGrid(cone: number): number[][] {
  const grid: number[][] = [];
  for (let tilt: number = 0; tilt <= cone + 1e-9; tilt += 10)
    for (let around: number = 0; around < 360; around += 45) {
      for (let turn: number = 0; turn < 360; turn += 30)
        grid.push([tilt, around, turn]);
      if (tilt === 0) break;
    }
  return grid;
}
