import { AutoMovieGeometryViolationCollector } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieViolationKind,
  IAutoMovieSpaceLayer,
  IAutoMovieFluidDomain,
  IAutoMovieValidateFluidFeatures,
  IAutoMovieConstraintValidation,
  IAutoMovieFluidFeature,
} from "@automovie/interface";

import { hasViolation } from "../test/archetypes/hasViolation";
import { createFluidBindingPondDomain } from "../test/engine/createFluidBindingPondDomain";
import { createNotchedFluidBasinEnvironment } from "../test/engine/createNotchedFluidBasinEnvironment";
import { basinEnvironment } from "../test/motions/basinEnvironment";
import { appendNested } from "../validation-shared/appendNested";
import { validateFluidFeatures } from "./validateFluidFeatures";

/** A court bounded by x, z in [0, 2] and y in [0, 1], a rim wall, and a volume-less garden. */
const house: IAutoMovieSpaceLayer = {
  id: "house",
  units: [],
  elements: [],
  spaces: [
    {
      id: "court",
      kind: "court",
      parent: null,
      cells: [
        {
          id: "box",
          planes: [
            { normal: { x: 1, y: 0, z: 0 }, offset: 2 },
            { normal: { x: -1, y: 0, z: 0 }, offset: 0 },
            { normal: { x: 0, y: 1, z: 0 }, offset: 1 },
            { normal: { x: 0, y: -1, z: 0 }, offset: 0 },
            { normal: { x: 0, y: 0, z: 1 }, offset: 2 },
            { normal: { x: 0, y: 0, z: -1 }, offset: 0 },
          ],
        },
      ],
    },
    { id: "garden", kind: "garden", parent: null, cells: [] },
  ],
  boundaries: [
    { id: "rim", kind: "wall", spaces: ["court"], elements: [] },
    { id: "fence", kind: "wall", spaces: ["garden"], elements: [] },
  ],
  openings: [],
  connectors: [],
};

/** A stable 2 x 2 pool of unit cells from origin (x0, 0, 0). */
function pool(id: string = "pool", x0: number = 0): IAutoMovieFluidDomain {
  return {
    version: 1,
    id,
    units: "meter",
    grid: { columns: 2, rows: 2, cellX: 1, cellZ: 1, origin: { x: x0, y: 0, z: 0 } },
    solver: {
      fixedStepDuration: 0.1,
      gravity: 10,
      drag: 0,
      dryDepth: 0,
      referenceDepth: 0.1,
      maxSteps: 10,
    },
    boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
    bed: [0, 0, 0, 0],
    depth: [0.1, 0.1, 0.1, 0.1],
    solid: [false, false, false, false],
    sources: [],
    drains: [],
    emitters: [],
  };
}

function feature(partial: Partial<IAutoMovieFluidFeature> = {}): IAutoMovieFluidFeature {
  return {
    id: "basin",
    environment: "house",
    space: "court",
    domain: "pool",
    mode: "static",
    boundaries: ["rim"],
    material: null,
    ...partial,
  };
}

function props(
  partial: Partial<IAutoMovieValidateFluidFeatures.IProps> = {},
): IAutoMovieValidateFluidFeatures.IProps {
  return { environment: house, features: [feature()], domains: [pool()], ...partial };
}

function refusals(validation: IAutoMovieConstraintValidation): [string, string][] {
  return validation.success
    ? []
    : validation.errors.map((v) => [v.path, v.expected]);
}

test.each([8, 16])("fluid validation shares nested path handling for %i pairs", (count): void => {
  const validation = validateFluidFeatures(props({ domains: [pool("pool", 1)] }));
  assert.ok(!validation.success);
  const out = new AutoMovieGeometryViolationCollector();
  const path = "$input";
  const error = { ...validation.errors[0], value: 0, path, reason: path, fix: path };
  const warning = { ...error, severity: "warning" as const };
  let calls = 0;
  for (let k = 0; k < count; ++k) {
    const nested = "$&.domains[" + k + "]";
    appendNested(out, { ...validation, errors: [error], warnings: [warning] }, () => {
      ++calls;
      return nested;
    });
    assert.deepEqual(out.items.slice(2 * k), [error, warning].map((item) => ({
      ...item, path: nested, reason: nested, fix: nested,
    })));
  }
  assert.equal(calls, 2 * count);
  assert.equal(appendNested, AutoMovieGeometryViolationCollector.appendNested);
});

test("admits a resolved feature whose lattice stands in its basin", () => {
  assert.deepEqual(validateFluidFeatures(props()), { success: true, value: null });
});

test("reports the first bed centre outside the basin", () => {
  // From x0 = 1 the centres are x = 1.5 and 2.5; (2.5, 0, 0.5) is outside.
  assert.deepEqual(validateFluidFeatures(props({ domains: [pool("pool", 1)] })), {
    success: false,
    value: null,
    errors: [
      {
        domain: "constraint",
        kind: "type",
        path: "$input.features[0].domain",
        expected: 'fluid lattice of "pool" reaches outside basin space "court"',
        reason: 'fluid lattice of "pool" reaches outside basin space "court"',
        fix: "Use a value for $input.features[0].domain that meets the requirement (fluid lattice of \"pool\" reaches outside basin space \"court\")",
        value: { x: 2.5, y: 0, z: 0.5 },
        severity: "error",
      },
    ],
  });
});

test("measures no geometry for a volume-less basin or an unsound domain", () => {
  assert.deepEqual(
    refusals(
      validateFluidFeatures(
        props({ domains: [pool("pool", 5)], features: [feature({ space: "garden", boundaries: ["fence"] })] }),
      ),
    ),
    [],
  );
  const unsound: IAutoMovieFluidDomain = { ...pool("pool", 5), bed: [0] };
  assert.deepEqual(refusals(validateFluidFeatures(props({ domains: [unsound] }))), [
    ["$input.domains[0].bed", "bed must hold exactly one value per cell (4), but held 1"],
  ]);
});

test("judges a duplicated domain id by its last record", () => {
  // The first record would stray; the last, sound and inside, is measured.
  assert.deepEqual(refusals(validateFluidFeatures(props({ domains: [pool("pool", 5), pool()] }))), [
    ["$input.domains[1].id", 'fluid domain id "pool" is duplicated'],
  ]);
});

describe("the atrium pond bound to its basin", () => {
  const atrium = (overrides: Partial<IAutoMovieFluidFeature> = {}): IAutoMovieFluidFeature => ({
    id: "atrium-pond",
    environment: "atrium",
    space: "atrium-basin",
    domain: "basin",
    mode: "simulated",
    boundaries: ["coping"],
    material: null,
    ...overrides,
  });
  const bind = (domain: IAutoMovieFluidDomain, environment: IAutoMovieSpaceLayer = basinEnvironment()): IAutoMovieConstraintValidation =>
    validateFluidFeatures({ environment, features: [atrium()], domains: [domain] });
  const reports = (result: IAutoMovieConstraintValidation, kind: AutoMovieViolationKind, path: string): void => assert.ok(hasViolation(result, kind, path), `${kind} at ${path}`);
  const FEATURE = "$input.features[0].domain";

  test("admits the pond, and a named material beside a blank-named twin", () => {
    assert.ok(bind(createFluidBindingPondDomain()).success);
    const named = validateFluidFeatures({ environment: basinEnvironment(), features: [atrium({ id: "blank", material: "  " }), atrium({ id: "named", material: "water-glass" })], domains: [createFluidBindingPondDomain()] });
    assert.ok(!hasViolation(named, "type", "$input.features[1].material"));
  });

  test("carries the domain's Courant refusal with its overshoot under the domain's path", () => {
    // 1 s * sqrt(8 * 2) * sqrt(1/0.25 + 1/0.25) = 4 sqrt(8), past the limit of 1.
    const unstable = bind(createFluidBindingPondDomain({ solver: { fixedStepDuration: 1, gravity: 8, drag: 0, dryDepth: 0, referenceDepth: 2, maxSteps: 100 } }));
    assert.ok(!unstable.success);
    assert.ok(
      unstable.errors.some(
        (item): boolean =>
          item.path === "$input.domains[0].solver.fixedStepDuration" && item.kind === "range" && item.severity === "error" && Math.abs((item.overshoot ?? -1) - (4 * Math.sqrt(8) - 1)) <= 1e-9,
      ),
    );
  });

  test("checks every bed centre, not only the lattice corners, against a concave basin", () => {
    // Centres at -0.5, 0, 0.5 on a flat bed between floor -1 and ceiling 4.
    const flat = createFluidBindingPondDomain({
      grid: { columns: 3, rows: 3, cellX: 0.5, cellZ: 0.5, origin: { x: -0.75, y: 0, z: -0.75 } },
      bed: new Array<number>(9).fill(0),
      depth: new Array<number>(9).fill(0.25),
      solid: new Array<boolean>(9).fill(false),
    });
    assert.ok(bind(flat).success);
    reports(bind({ ...flat, bed: flat.bed.map((height: number, i: number): number => (i === 4 ? 100 : height)) }), "type", FEATURE);
    // Centres -0.75..0.75 bridge the notch between two convex halves; -1.75..-1 sit in the west half.
    const lattice = (origin: IAutoMovieFluidDomain["grid"]["origin"], cellX: number): IAutoMovieFluidDomain["grid"] => ({ columns: 4, rows: 4, cellX, cellZ: 0.5, origin });
    reports(bind(createFluidBindingPondDomain({ grid: lattice({ x: -1, y: 0, z: -1 }, 0.5) }), createNotchedFluidBasinEnvironment()), "type", FEATURE);
    assert.ok(bind(createFluidBindingPondDomain({ grid: lattice({ x: -1.875, y: 0, z: -1 }, 0.25) }), createNotchedFluidBasinEnvironment()).success);
  });
});

test("refuses references that do not resolve and rims that do not bound the basin", () => {
  assert.deepEqual(
    refusals(
      validateFluidFeatures(
        props({
          features: [
            feature({ environment: "barn", space: "attic", boundaries: ["gate", "rim", "rim"] }),
            feature({ boundaries: ["fence"], domain: "lake" }),
          ],
        }),
      ),
    ),
    [
      ["$input.features[0].environment", 'fluid feature must cite its owning built environment "house"'],
      ["$input.features[0].space", 'basin logical space "attic" does not resolve in built environment "house"'],
      ["$input.features[0].boundaries[0]", 'rim boundary "gate" does not resolve in built environment "house"'],
      ["$input.features[0].boundaries[1]", 'rim boundary "rim" does not bound basin space "attic"'],
      ["$input.features[0].boundaries[2]", 'rim boundary "rim" is duplicated'],
      ["$input.features[0].boundaries[2]", 'rim boundary "rim" does not bound basin space "attic"'],
      ["$input.features[1].id", 'fluid feature id "basin" is duplicated'],
      ["$input.features[1].boundaries[0]", 'rim boundary "fence" does not bound basin space "court"'],
      ["$input.features[1].domain", 'fluid domain "lake" was not supplied with this binding'],
    ],
  );
});
