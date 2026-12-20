import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  AutoMovieViolationKind,
  IAutoMovieFluidDomain,
  IAutoMovieFluidDrain,
  IAutoMovieFluidSource,
  IAutoMovieFluidSpray,
  IAutoMovieConstraintValidation,
} from "@automovie/interface";

import { FLUID_MAX_FLOWS } from "../fluid-limits/FLUID_MAX_FLOWS";
import { FLUID_MAX_SPRAY_PARTICLES } from "../fluid-limits/FLUID_MAX_SPRAY_PARTICLES";
import { FLUID_MAX_SPRAYS } from "../fluid-limits/FLUID_MAX_SPRAYS";
import { FLUID_MAX_STEPS } from "../fluid-limits/FLUID_MAX_STEPS";
import { hasViolation } from "../test/archetypes/hasViolation";
import { flatBasin } from "../test/motions/flatBasin";
import { validateFluidDomain } from "./validateFluidDomain";

const jet: IAutoMovieFluidSpray = {
  id: "jet",
  column: 0,
  row: 0,
  rate: 2,
  lifetime: 1,
  speed: 4,
  direction: { x: 0, y: 1, z: 0 },
  spread: 0.5,
  size: 0.02,
  seed: 7,
  maxParticles: 10,
  lodDistance: 5,
};

/** A stable 2 x 1 pond: Courant 0.1 sqrt(10 * 0.1) sqrt(2) < 1. */
function pond(partial: Partial<IAutoMovieFluidDomain> = {}): IAutoMovieFluidDomain {
  return {
    version: 1,
    id: "pond",
    units: "meter",
    grid: { columns: 2, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
    solver: {
      fixedStepDuration: 0.1,
      gravity: 10,
      drag: 0,
      dryDepth: 0,
      referenceDepth: 0.1,
      maxSteps: 10,
    },
    boundaries: { xMin: "wall", xMax: "open", zMin: "wall", zMax: "wall" },
    bed: [0, 0],
    depth: [0.1, 0],
    solid: [false, false],
    sources: [{ id: "tap", column: 0, row: 0, flowRate: 1, start: 0, end: null }],
    drains: [{ id: "plug", column: 1, row: 0, flowRate: 1, sillLevel: 0, start: 0, end: 1 }],
    sprays: [jet],
    ...partial,
  };
}

function refusals(validation: IAutoMovieConstraintValidation): [string, string][] {
  return validation.success
    ? []
    : validation.errors.map((v) => [v.path, v.expected]);
}

test("admits a stable, consistent domain", () => {
  assert.deepEqual(validateFluidDomain({ domain: pond() }), { success: true, value: null });
});

test("refuses lattice counts and sizes, then the arrays they size", () => {
  assert.deepEqual(
    refusals(
      validateFluidDomain({
        domain: pond({
          grid: { columns: 1.5, rows: 0, cellX: 0, cellZ: -1, origin: { x: 0, y: 0, z: 0 } },
        }),
      }),
    ),
    [
      ["$input.grid.columns", "grid columns must be an integer within [1, Infinity]"],
      ["$input.grid.rows", "grid rows must be an integer within [1, Infinity]"],
      ["$input.grid.cellX", "cell size x must be > 0, but was 0"],
      ["$input.grid.cellZ", "cell size z must be > 0, but was -1"],
      ["$input.bed", "bed must hold exactly one value per cell (0), but held 2"],
      ["$input.depth", "depth must hold exactly one value per cell (0), but held 2"],
      ["$input.solid", "solid must hold exactly one value per cell (0), but held 2"],
      // Column 0 still lies in [0, columns - 1] = [0, 0.5]; the drain's 1 does not.
      ["$input.sources[0].row", "cell row must be an integer within [0, -1]"],
      ["$input.drains[0].column", "cell column must be an integer within [0, 0.5]"],
      ["$input.drains[0].row", "cell row must be an integer within [0, -1]"],
      ["$input.sprays[0].row", "cell row must be an integer within [0, -1]"],
    ],
  );
});

test("refuses a lattice over the cell budget with the excess as overshoot", () => {
  const validation = validateFluidDomain({
    domain: pond({ grid: { columns: 65_537, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } } }),
  });
  assert.ok(validation.success === false);
  assert.deepEqual(validation.errors[0], {
    domain: "constraint",
    reason: "fluid lattice must hold at most 65536 cells, but declared 65537",
    fix: "Use a value for $input.grid that meets the requirement (fluid lattice must hold at most 65536 cells, but declared 65537)",
    kind: "range",
    path: "$input.grid",
    expected: "fluid lattice must hold at most 65536 cells, but declared 65537",
    value: 65_537,
    overshoot: 1,
    severity: "error",
  });
});

test("refuses solver scalars and an unstable step with its Courant excess", () => {
  const unstable = validateFluidDomain({
    domain: pond({
      solver: { fixedStepDuration: 1, gravity: 10, drag: -1, dryDepth: -1, referenceDepth: 0.1, maxSteps: 0 },
    }),
  });
  assert.ok(unstable.success === false);
  assert.deepEqual(
    unstable.errors.map((v) => [v.path, v.expected]),
    [
      ["$input.solver.drag", "drag must be >= 0, but was -1"],
      ["$input.solver.dryDepth", "dry depth must be >= 0, but was -1"],
      ["$input.solver.maxSteps", "max steps must be an integer within [1, 100000]"],
      [
        "$input.solver.fixedStepSeconds",
        `the explicit shallow-water step is stable only while dt·sqrt(g·referenceDepth)·sqrt(1/dx² + 1/dz²) <= 1, but the Courant number is ${Math.SQRT2}`,
      ],
    ],
  );
  assert.deepEqual(unstable.errors.slice(0, 3).map((v) => v.overshoot), [
    undefined,
    undefined,
    undefined,
  ]);
  assert.ok(Math.abs(unstable.errors[3]!.overshoot! - (Math.SQRT2 - 1)) <= 1e-15);
});

test("skips the Courant comparison while an operand is nonpositive", () => {
  assert.deepEqual(
    refusals(
      validateFluidDomain({
        domain: pond({
          solver: { fixedStepDuration: 0, gravity: 10, drag: 0, dryDepth: 0, referenceDepth: 0.1, maxSteps: 10 },
        }),
      }),
    ),
    [["$input.solver.fixedStepSeconds", "fixed step must be > 0, but was 0"]],
  );
});

test("refuses depths outside [0, referenceDepth] and water in a solid cell", () => {
  assert.deepEqual(
    refusals(
      validateFluidDomain({
        domain: pond({ depth: [0.2, 0.05], solid: [false, true], drains: [], sources: [], sprays: [] }),
      }),
    ),
    [
      ["$input.depth[0]", "water depth must be within [0, 0.1], but was 0.2"],
      ["$input.depth[1]", "a solid cell must hold no water"],
    ],
  );
});

test("refuses duplicate ids, solid sites, negative rates and inverted windows", () => {
  assert.deepEqual(
    refusals(
      validateFluidDomain({
        domain: pond({
          solid: [false, true],
          depth: [0.1, 0],
          sources: [
            { id: "tap", column: 0, row: 0, flowRate: 1, start: 0, end: null },
            { id: "tap", column: 1, row: 0, flowRate: -1, start: 2, end: 1 },
          ],
          drains: [],
          sprays: [],
        }),
      }),
    ),
    [
      ["$input.sources[1].id", 'source id "tap" is duplicated'],
      ["$input.sources[1]", "cell (1, 0) is solid and cannot host a declared source, drain, or spray"],
      ["$input.sources[1].flowRate", "source flow rate must be >= 0, but was -1"],
      ["$input.sources[1].end", "activity end must be strictly after its start (2), but was 1"],
    ],
  );
});

/** A 4 x 4 basin a quarter metre deep, so (1, 1) and (2, 2) are interior wet cells. */
function basin(overrides: Partial<IAutoMovieFluidDomain> = {}): IAutoMovieFluidDomain {
  return flatBasin({ columns: 4, rows: 4, depth: 0.25, overrides });
}
const source = (overrides: Partial<IAutoMovieFluidSource> = {}): IAutoMovieFluidSource => ({ id: "jet", column: 1, row: 1, flowRate: 0.05, start: 0, end: null, ...overrides });
const drain = (overrides: Partial<IAutoMovieFluidDrain> = {}): IAutoMovieFluidDrain => ({ id: "return", column: 2, row: 2, flowRate: 0.05, sillLevel: 0, start: 0, end: null, ...overrides });
const spray = (overrides: Partial<IAutoMovieFluidSpray> = {}): IAutoMovieFluidSpray => ({ ...jet, column: 1, row: 1, ...overrides });
const validate = (domain: IAutoMovieFluidDomain): IAutoMovieConstraintValidation => validateFluidDomain({ domain });
function reports(result: IAutoMovieConstraintValidation, expected: [AutoMovieViolationKind, string][]): void {
  for (const [kind, path] of expected) assert.ok(hasViolation(result, kind, path), `${kind} at ${path}`);
}
const STEP = "$input.solver.fixedStepSeconds";
const ORIGIN = { x: 0, y: 0, z: 0 };

test("refuses a lattice whose safe-integer sides multiply past the budget at the lattice, not its sides", () => {
  const overflowing = validate(basin({ grid: { columns: 2 ** 30, rows: 2 ** 30, cellX: 1, cellZ: 1, origin: ORIGIN } }));
  reports(overflowing, [["range", "$input.grid"]]);
  assert.ok(!hasViolation(overflowing, "type", "$input.grid.columns"));
  assert.ok(!hasViolation(overflowing, "type", "$input.grid.rows"));
});

test("refuses a weightless or shallow-referenced solver and a step budget past the cap", () => {
  reports(validate(basin({ solver: { fixedStepDuration: 0, gravity: 0, drag: -1, dryDepth: -0.5, referenceDepth: 0, maxSteps: FLUID_MAX_STEPS + 1 } })), [
    ["range", STEP],
    ["range", "$input.solver.gravity"],
    ["range", "$input.solver.drag"],
    ["range", "$input.solver.dryDepth"],
    ["range", "$input.solver.referenceDepth"],
    ["type", "$input.solver.maxSteps"],
  ]);
});

test("gates the Courant number at one across extreme but finite operands", () => {
  // On a unit grid under g = 8 and H = 2 the number is dt sqrt(16) sqrt(2) = 4 sqrt(2) dt.
  const unitGrid = (dt: number): IAutoMovieFluidDomain =>
    basin({
      grid: { columns: 4, rows: 4, cellX: 1, cellZ: 1, origin: ORIGIN },
      solver: { fixedStepDuration: dt, gravity: 8, drag: 0, dryDepth: 0, referenceDepth: 2, maxSteps: 100 },
    });
  const onLimit: number = 1 / (4 * Math.SQRT2);
  assert.ok(validate(unitGrid(onLimit)).success);
  reports(validate(unitGrid(onLimit * 2)), [["range", STEP]]);
  // g H overflows, yet the step, not gravity or the reference depth, is what is refused.
  const large = validate(basin({ solver: { fixedStepDuration: 0.015625, gravity: 1e200, drag: 0, dryDepth: 0, referenceDepth: 1e200, maxSteps: 100 } }));
  reports(large, [["range", STEP]]);
  assert.ok(!hasViolation(large, "range", "$input.solver.gravity"));
  assert.ok(!hasViolation(large, "range", "$input.solver.referenceDepth"));
  // sqrt(g H) = 1e-200 over a 1e-200 cell is a wave speed of one cell per second.
  const dry = flatBasin({ columns: 2, rows: 1, depth: 0 });
  const scaled: IAutoMovieFluidDomain = { ...dry, grid: { ...dry.grid, cellX: 1e-200, cellZ: 1 }, solver: { ...dry.solver, gravity: 1e-200, referenceDepth: 1e-200 } };
  assert.ok(validate({ ...scaled, solver: { ...scaled.solver, fixedStepDuration: 1 / 8 } }).success);
  reports(validate({ ...scaled, solver: { ...scaled.solver, fixedStepDuration: 2 } }), [["range", STEP]]);
  reports(validate({ ...dry, solver: { ...dry.solver, fixedStepDuration: Number.MAX_VALUE, gravity: Number.MAX_VALUE, referenceDepth: Number.MAX_VALUE } }), [["range", STEP]]);
  // An infinite cell drops its axis from the sum: dt sqrt(g H) / dz = 2 > 1.
  const unbounded = validate({ ...scaled, grid: { ...scaled.grid, cellX: Infinity }, solver: { ...scaled.solver, fixedStepDuration: 2, gravity: 1, referenceDepth: 1 } });
  assert.ok(!hasViolation(unbounded, "range", "$input.grid.cellX"));
  reports(unbounded, [["range", STEP]]);
});

test("refuses short state arrays and depths below zero or above the reference", () => {
  const solid: boolean[] = new Array<boolean>(16).fill(false);
  solid[5] = true;
  reports(validate(basin({ bed: [0, 0, 0], depth: [-0.1, 99, 0.25, 0.25], solid })), [
    ["type", "$input.bed"],
    ["type", "$input.depth"],
    ["range", "$input.depth[0]"],
    ["range", "$input.depth[1]"],
  ]);
  reports(validate(basin({ solid, depth: new Array<number>(16).fill(0.25) })), [["type", "$input.depth[5]"]]);
  reports(validate(basin({ solid: [false] })), [["type", "$input.solid"]]);
});

test("refuses flow sites off the lattice and flows that drain backwards or start before zero", () => {
  const solid: boolean[] = new Array<boolean>(16).fill(false);
  solid[5] = true;
  reports(
    validate(
      basin({
        solid,
        sources: [
          source({ id: "first" }),
          source({ id: "jet" }),
          source({ id: "jet" }),
          source({ id: "off-lattice", column: 1.5 }),
          source({ id: "negative", column: -1 }),
          source({ id: "past-edge", column: 99 }),
          source({ id: "row-past-edge", row: 99 }),
          source({ id: "on-pier" }),
          source({ id: "backwards", flowRate: -1 }),
        ],
        drains: [drain({ id: "sill" }), drain({ id: "reverse", flowRate: -2 }), drain({ id: "backwards-window", start: 5, end: 1 }), drain({ id: "unstarted", start: -1 })],
      }),
    ),
    [
      ["type", "$input.sources[2].id"],
      ["type", "$input.sources[3].column"],
      ["type", "$input.sources[4].column"],
      ["type", "$input.sources[5].column"],
      ["type", "$input.sources[6].row"],
      ["type", "$input.sources[7]"],
      ["range", "$input.sources[8].flowRate"],
      ["range", "$input.drains[1].flowRate"],
      ["range", "$input.drains[2].end"],
      ["range", "$input.drains[3].start"],
    ],
  );
});

test("refuses one source, drain or spray past each budget", () => {
  reports(
    validate(
      basin({
        sources: Array.from({ length: FLUID_MAX_FLOWS + 1 }, (_: unknown, at: number): IAutoMovieFluidSource => source({ id: `jet-${at}` })),
        drains: Array.from({ length: FLUID_MAX_FLOWS + 1 }, (_: unknown, at: number): IAutoMovieFluidDrain => drain({ id: `drain-${at}` })),
        sprays: Array.from({ length: FLUID_MAX_SPRAYS + 1 }, (_: unknown, at: number): IAutoMovieFluidSpray => spray({ id: `mist-${at}` })),
      }),
    ),
    [
      ["range", "$input.sources"],
      ["range", "$input.drains"],
      ["range", "$input.sprays"],
    ],
  );
});

test("refuses a negative spread and a particle cap past its budget and admits a tiny finite direction", () => {
  reports(validate(basin({ sprays: [spray({ id: "over", maxParticles: FLUID_MAX_SPRAY_PARTICLES + 1 }), spray({ id: "under", spread: -0.5, maxParticles: 0 })] })), [
    ["type", "$input.sprays[0].maxParticles"],
    ["range", "$input.sprays[1].spread"],
    ["type", "$input.sprays[1].maxParticles"],
  ]);
  assert.ok(validate(basin({ sprays: [spray({ direction: { x: 1e-200, y: 0, z: 0 } })] })).success);
});

test("refuses each spray field outside its interval and a zero direction", () => {
  assert.deepEqual(
    refusals(
      validateFluidDomain({
        domain: pond({
          sprays: [
            {
              ...jet,
              rate: 0,
              lifetime: 0,
              speed: -1,
              spread: 2,
              size: 0,
              lodDistance: 0,
              maxParticles: 0,
              direction: { x: 0, y: 0, z: 0 },
            },
          ],
        }),
      }),
    ),
    [
      ["$input.sprays[0].rate", "spray rate must be > 0, but was 0"],
      ["$input.sprays[0].lifetime", "spray lifetime must be > 0, but was 0"],
      ["$input.sprays[0].speed", "spray speed must be >= 0, but was -1"],
      ["$input.sprays[0].spread", "spray spread must be within [0, 1], but was 2"],
      ["$input.sprays[0].size", "spray particle size must be > 0, but was 0"],
      ["$input.sprays[0].lodDistance", "spray LOD distance must be > 0, but was 0"],
      ["$input.sprays[0].maxParticles", "spray particle cap must be an integer within [1, 4096]"],
      ["$input.sprays[0].direction", "spray direction must be a non-zero vector"],
    ],
  );
});
