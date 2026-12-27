import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFluidDomain, IAutoMovieFluidState } from "@automovie/interface";

import { fluidDomain } from "../test/motions/fluidDomain";
import type { IFluidAxis } from "./IFluidAxis";
import { pushFluidFaces } from "./pushFluidFaces";
import { simulateFluidDomain } from "./simulateFluidDomain";

describe("the faces of two cells", (): void => {
  /** What one step makes of the three faces before, between and behind the cells. */
  interface IPushed {
    readonly finite: boolean;
    readonly velocity: readonly number[];
    readonly flux: readonly number[];
    readonly donor: readonly number[];
  }
  interface IAsked {
    readonly depth: readonly [number, number];
    readonly bed?: readonly [number, number];
    readonly solid?: readonly [boolean, boolean];
    readonly velocity?: readonly [number, number, number];
    readonly dryDepth?: number;
    readonly width?: number;
    readonly walls?: readonly [boolean, boolean];
    readonly along?: "x" | "z";
  }

  /** A step of 1/4 s under g = 8 m/s² and a drag of 4/s over cells of half a metre, whose faces pass half a square metre second. */
  function push({ depth, bed = [0, 0], solid = [false, false], velocity = [0, 0, 0], dryDepth = 0, width = 0.5, walls = [true, true], along = "x" }: IAsked): IPushed {
    const domain: IAutoMovieFluidDomain = fluidDomain({
      grid: { columns: along === "x" ? 2 : 1, rows: along === "x" ? 1 : 2, cellX: width, cellZ: width, origin: { x: 0, y: 0, z: 0 } },
      solver: { fixedStepDuration: 0.25, gravity: 8, drag: 4, dryDepth, referenceDepth: 1, maxSteps: 1 },
      bed: [...bed], depth: [...depth], solid: [...solid],
    });
    const axis: IFluidAxis = {
      stepX: along === "x" ? 1 : 0, stepZ: along === "x" ? 0 : 1, width, across: 0.5, wallBefore: walls[0], wallAfter: walls[1],
      velocity: Float64Array.from(velocity), flux: new Float64Array(3).fill(9), donor: new Int32Array(3).fill(9),
    };
    const finite: boolean = pushFluidFaces(domain, Float64Array.from(depth), axis);
    return { finite, velocity: [...axis.velocity], flux: [...axis.flux], donor: [...axis.donor] };
  }

  test("the slope of the surface speeds the fluid up, the drag halves it, and the cell behind the flow gives", (): void => {
    // Downhill by 1 m in 0.5 m: (2 + 1/4 * 8 * 1 / 0.5) / (1 + 1/4 * 4) = 3 m/s, which takes 3 * 2 m * 0.5 = 3 m³ from the first cell.
    assert.deepEqual(push({ depth: [2, 1], velocity: [0, 2, 0] }), { finite: true, velocity: [0, 3, 0], flux: [0, 3, 0], donor: [-1, 0, -1] });
    // From rest it is 2 m/s, and the mirrored cells give the opposite.
    assert.deepEqual(push({ depth: [2, 1] }), { finite: true, velocity: [0, 2, 0], flux: [0, 2, 0], donor: [-1, 0, -1] });
    assert.deepEqual(push({ depth: [1, 2] }), { finite: true, velocity: [0, -2, 0], flux: [0, -2, 0], donor: [-1, 1, -1] });
  });

  test("against the slope the cell in front of it still gives while the fluid runs on", (): void => {
    // Uphill by 1/4 m: (4 - 1) / 2 = 1.5 m/s out of the lower cell of 1 m.
    assert.deepEqual(push({ depth: [1, 1.25], velocity: [0, 4, 0] }), { finite: true, velocity: [0, 1.5, 0], flux: [0, 0.75, 0], donor: [-1, 0, -1] });
  });

  test("a level surface over an uneven bed moves nothing", (): void => {
    assert.deepEqual(push({ bed: [0, 0.75], depth: [1, 0.25] }), { finite: true, velocity: [0, 0, 0], flux: [0, 0, 0], donor: [-1, -1, -1] });
  });

  test("fluid along Z goes as fluid along X", (): void => {
    for (const asked of [{ depth: [2, 1], velocity: [0, 2, 0] }, { depth: [1, 2], walls: [false, false] }, { depth: [1, 1], solid: [false, true] }] as const)
      assert.deepEqual(push({ ...asked, along: "z" }), push(asked));
  });

  test("an open edge lets fluid out over the bed beside it, and a wall holds it", (): void => {
    // 1 m of fluid stands over each edge: 1/4 * 8 * 1 / 0.5 / 2 = 2 m/s outwards on both sides, 1 m³ each.
    assert.deepEqual(push({ depth: [1, 1], bed: [0.5, 0.5], walls: [false, false] }), { finite: true, velocity: [-2, 0, 2], flux: [-1, 0, 1], donor: [0, -1, 1] });
    assert.deepEqual(push({ depth: [1, 1], bed: [0.5, 0.5], velocity: [-3, 0, 3] }), { finite: true, velocity: [0, 0, 0], flux: [0, 0, 0], donor: [-1, -1, -1] });
    // Nothing seeps in over the edge of a dry cell.
    assert.deepEqual(push({ depth: [0, 0], walls: [false, false] }), { finite: true, velocity: [0, 0, 0], flux: [0, 0, 0], donor: [-1, -1, -1] });
  });

  test("a solid cell on either side stops the fluid that was moving", (): void => {
    for (const solid of [[true, false], [false, true]] as const)
      assert.deepEqual(push({ depth: [2, 1], solid, velocity: [0, 5, 0] }), { finite: true, velocity: [0, 0, 0], flux: [0, 0, 0], donor: [-1, -1, -1] });
  });

  test("a dry cell gives nothing and takes only from a higher surface", (): void => {
    const still: IPushed = { finite: true, velocity: [0, 0, 0], flux: [0, 0, 0], donor: [-1, -1, -1] };
    // A film of 1/16 m on a step of 1 m counts as dry and stays there, though it was moving.
    assert.deepEqual(push({ depth: [0.0625, 0.5], bed: [1, 0], dryDepth: 0.125, velocity: [0, 5, 0] }), still);
    // The water in front of a dry step does not climb it.
    assert.deepEqual(push({ depth: [0.5, 0], bed: [0, 1], velocity: [0, 5, 0] }), still);
    // Down a step of 1/2 m on to dry ground the surface falls 1 m: 2 m/s, 2 * 0.5 m * 0.5 = 0.5 m³.
    assert.deepEqual(push({ depth: [0.5, 0], bed: [0.5, 0] }), { finite: true, velocity: [0, 2, 0], flux: [0, 0.5, 0], donor: [-1, 0, -1] });
  });

  test("a speed or a volume that no number holds is told", (): void => {
    assert.equal(push({ depth: [2, 1], width: 1e-310 }).finite, false);
    // 1e200 m/s through 1e200 m of depth.
    assert.equal(push({ depth: [1e200, 1e200], velocity: [0, 1e200, 0] }).finite, false);
    assert.equal(push({ depth: [1, 1], velocity: [0, 1e200, 0] }).finite, true);
  });
});

test("fluid runs along X as it runs along Z", (): void => {
  const [columns, rows] = [4, 3];
  const cells: readonly number[] = Array.from({ length: columns * rows }, (_, cell) => cell);
  const solver: IAutoMovieFluidDomain["solver"] = { fixedStepDuration: 0.02, gravity: 8, drag: 0.1, dryDepth: 0, referenceDepth: 1, maxSteps: 100 };
  const bed: readonly number[] = cells.map((cell) => ((cell * 5) % 7) * 0.02);
  const solid: readonly boolean[] = cells.map((cell) => cell === 6);
  const depth: readonly number[] = cells.map((cell) => (solid[cell] ? 0 : 0.5 + ((cell * 3) % 5) * 0.05));
  const lying: IAutoMovieFluidDomain = fluidDomain({
    grid: { columns, rows, cellX: 0.5, cellZ: 0.7, origin: { x: 0, y: 0, z: 0 } }, solver,
    boundaries: { xMin: "open", xMax: "wall", zMin: "wall", zMax: "open" },
    bed: [...bed], depth: [...depth], solid: [...solid],
  });

  /** The list of a grid of so many columns with its rows and columns exchanged. */
  const turn = <T>(list: ArrayLike<T>, width: number): T[] =>
    Array.from({ length: list.length }, (_, at) => {
      const height: number = list.length / width;
      return list[(at % height) * width + Math.floor(at / height)];
    });
  const turned: IAutoMovieFluidDomain = fluidDomain({
    grid: { columns: rows, rows: columns, cellX: 0.7, cellZ: 0.5, origin: { x: 0, y: 0, z: 0 } }, solver,
    boundaries: { xMin: "wall", xMax: "open", zMin: "open", zMax: "wall" },
    bed: turn(bed, columns), depth: turn(depth, columns), solid: turn(solid, columns),
  });
  const authored: number = depth.reduce((sum, own) => sum + own, 0) * 0.5 * 0.7;
  for (const step of [1, 7, 40]) {
    const [first, second]: readonly IAutoMovieFluidState[] = [lying, turned].map((domain) => simulateFluidDomain(domain, step));
    // Fluid runs along both axes and over both open edges, and none is lost.
    assert.ok(first!.velocityX.some((speed) => speed !== 0) && first!.velocityZ.some((speed) => speed !== 0));
    assert.ok(first!.velocityX[0]! < 0 && first!.velocityZ.at(-1)! > 0 && first!.outflowVolume > 0);
    assert.ok(Math.abs(first!.volume + first!.outflowVolume - authored) <= 1e-12, `${first!.volume} left of ${authored}`);
    assert.deepEqual([...second!.depth], turn(first!.depth, columns));
    assert.deepEqual([...second!.velocityZ], turn(first!.velocityX, columns + 1));
    assert.deepEqual([...second!.velocityX], turn(first!.velocityZ, columns));
  }
});
