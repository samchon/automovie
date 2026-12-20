import type { IAutoMovieIndexedSoftCloth } from "@automovie/interface";

/**
 * A 6 x 4 stitched indexed-cloth panel at y = 1/4 on a one-metre grid, its
 * quads at rows 1, columns 1 and 3 left open: 13 quads, three rims, weightless
 * and self-colliding at quarter-second steps.
 */
export function sewnSoftPanel(): IAutoMovieIndexedSoftCloth {
  const rest: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row < 4; ++row)
    for (let column: number = 0; column < 6; ++column) {
      const a: number = row * 6 + column;
      rest.push(column, 0.25, row);
      if (row === 3 || column === 5 || (row === 1 && (column === 1 || column === 3))) continue;
      indices.push(a, a + 6, a + 1, a + 1, a + 6, a + 7);
    }
  return {
    type: "indexed-cloth",
    version: 1,
    units: "meter",
    id: "sewn-panel",
    rest,
    indices,
    mass: new Array<number>(24).fill(1),
    solver: {
      fixedStepDuration: 0.25,
      gravity: { x: 0, y: 0, z: 0 },
      drag: 0,
      iterations: 4,
      stretchCompliance: 0.001,
      dihedralCompliance: 0.001,
      referenceSpeed: 1,
      maxSteps: 4,
    },
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: true,
    contact: { thickness: 0.01, friction: 0 },
  };
}
