import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySheetMeshOperations,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptedProperty } from "../internal/test/acceptedProperty";
import { AutoMoviePhysicsSheetMechanics } from "./AutoMoviePhysicsSheetMechanics";

/** A usable estimated spacing has exactly one unresolved displacement finding. */
function estimatedSpacing(result: AutoMoviePhysicsSheetMechanics.ICellLengthResult): number {
  assert.ok(result.success && result.value > 0);
  assert.deepEqual(result.warnings?.map(({ kind, severity, producer, value, segments }) =>
    [kind, severity, producer, value, segments]), [
    ["undecided", "warning", "AutoMoviePhysicsSheetMechanics.cellLength", result.value, []],
  ]);
  return result.value;
}

test("a rectangle held across its whole width distinguishes estimated spacing from a motion bound", () => {
  const sheet = {
    bend: 0.0128, mass: 0.1, carried: 0, gravity: 10,
    forms: [{ area: 1, outline: [
      { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 1 }, { x: 0, y: 0, z: 1 },
    ] }],
    hold: { width: 1, breadth: 1, start: 0, depth: 1 },
  };
  const first = AutoMoviePhysicsSheetMechanics.cellLength(sheet);
  const spacing: number = estimatedSpacing(first);
  const accuracy = { traction: 1, compliance: 0, nodalError: 1 / 512 };
  const bounded = AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, accuracy });
  const diameter: number = acceptedProperty(bounded);
  assert.equal(first.bendingLength, bounded.bendingLength);
  assert.ok(diameter < spacing);
  assert.ok(diameter / Math.sqrt(3) + accuracy.nodalError <= 0.005);
  accuracy.nodalError = 0.006;
  const exhausted = AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, accuracy });
  assert.ok(!exhausted.success && exhausted.value === null);
  assert.equal(exhausted.warnings, undefined);
  assert.deepEqual(exhausted.errors.map(({ kind, severity }) => [kind, severity]), [["undecided", "error"]]);
  const invalid = AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, gravity: 0 });
  assert.ok(!invalid.success && invalid.value === null);
  assert.equal(invalid.warnings, undefined);
  assert.deepEqual(AutoMoviePhysicsSheetMechanics.cellLength(sheet), first);
});


test("reads each panel area once and matches fresh sizing after a panel edit and restore", () => {
  for (const count of [8, 16]) {
    let reads = 0;
    let area = 1;
    const forms = Array.from({ length: count }, () => ({
      get area() { ++reads; return area; },
    }));
    const sheet = { mass: count, carried: 0, forms, gravity: 10, bend: 10 };
    const lengths: number[] = [];
    for (area of [1, 8, 1]) {
      reads = 0;
      const length = estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength(sheet));
      assert.equal(reads, count);
      assert.equal(length, estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, forms: forms.map(() => ({ area })) })));
      lengths.push(length);
    }
    const [before, wide, after] = lengths;
    assert.equal(before, after);
    assert.ok(wide! > before!);
  }
});

test("the thickness decision reuses the material length before rounding the cell cap", () => {
  let reads: number = 0;
  const forms = Array.from({ length: 8 }, () => ({
    get area(): number { ++reads; return 0.5; },
  }));
  const sheet = { bend: 8, mass: 3, carried: 1, gravity: 8, forms };
  const sized = AutoMoviePhysicsSheetMechanics.cellLength(sheet);
  assert.ok(estimatedSpacing(sized) < 0.5);
  assert.equal(sized.bendingLength, 1);
  assert.equal(reads, 8);
  // The former separate thickness calculation needs another area pass.
  const area: number = forms.reduce((sum, panel) => sum + panel.area, 0);
  assert.equal(area, 4);
  assert.equal(reads, 16);
  assert.equal(AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, bend: 0 }).bendingLength, 0);
  assert.equal(AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, mass: -1 }).bendingLength, null);
  const overflow = AutoMoviePhysicsSheetMechanics.cellLength({
    ...sheet, bend: Number.MAX_VALUE, gravity: Number.MIN_VALUE, mass: Number.MIN_VALUE, carried: 0,
  });
  assert.ok(overflow.success && overflow.value > 0);
  estimatedSpacing(overflow);
  assert.equal(overflow.bendingLength, null);
});

test("a swinging join takes the peak traction across the motion and skips rest angle queries", () => {
  let outlines: number = 0;
  const outline: readonly IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 }, { x: 25 / 16, y: 0, z: 0 },
    { x: 25 / 16, y: 0, z: 25 / 16 }, { x: 0, y: 0, z: 25 / 16 },
  ];
  const forms = Array.from({ length: 4 }, () => ({
    area: 625 / 256,
    get outline(): readonly IAutoMovieVector3[] { ++outlines; return outline; },
  }));
  const sheet = { mass: 4, bend: 8, gravity: 8, carried: 0, forms };
  // One kilogram with its centre at radius 2 m on a 1 m seam.
  // With uniform transfer the force at the bottom is 8 + 2 ω² N.
  // An equilateral triangle pulled into a cone can attain the
  // stretch bound at its centre, a material radius of h/√3.
  const accuracy = { traction: 8, compliance: 1 / 8, nodalError: 1 / 256 };
  const size = (): number => acceptedProperty(AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, accuracy }));
  const still: number = size();
  assert.ok(nclose(still * 512, Math.sqrt(3), 1e-12));
  accuracy.traction = 16;
  assert.ok(nclose(size() * 768, Math.sqrt(3), 1e-12));
  assert.ok(size() < still);
  accuracy.traction = 8;
  assert.equal(size(), still);
  const supported = { ...sheet, mass: 0.125, hold: { width: 0.25, breadth: 1 } };
  const withHold = (): number => acceptedProperty(AutoMoviePhysicsSheetMechanics.cellLength({ ...supported, accuracy }));
  assert.ok(nclose(withHold(), Math.sqrt(3) * (1 / 200 - 1 / 256) / 2, 1e-12));
  supported.hold.breadth = 2;
  assert.equal(withHold(), still);
  assert.equal(outlines, 0);
  estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength(supported));
  assert.equal(outlines, forms.length);
});

test("the interior of a curved triangle consumes the remaining displacement allowance exactly", () => {
  // The graph y = 3(x² + z²) above an equilateral triangle of diameter
  // 1/16 m misses its interpolated centre by 3 times the squared radius.
  // This is 1/256 m, exactly the allowance left after the vertex error.
  for (const unit of [1, 2 ** -200, 2 ** 200]) {
    const props = {
      mass: 1, carried: 0, gravity: 8 * unit, bend: 8 * unit * unit,
      forms: [{ area: (625 / 256) * unit * unit }],
      accuracy: { traction: 8, compliance: 1 / 8, nodalError: unit / 256, tangentVariation: 6 / unit },
    };
    const size = (): number => acceptedProperty(AutoMoviePhysicsSheetMechanics.cellLength(props));
    assert.equal(size(), unit / 16);
    props.accuracy.tangentVariation = AutoMovieGeometryMath.adjacentFloat64(6 / unit, true);
    assert.equal(size(), AutoMovieGeometryMath.adjacentFloat64(unit / 16, false));
    props.accuracy.tangentVariation = 6 / unit;
    assert.equal(size(), unit / 16);
  }
});

test("a motion budget admits an affine tie and refuses exhausted or invalid allowances in order", () => {
  const sheet = { mass: 1, carried: 0, gravity: 1, bend: 1, forms: [{ area: 625 / 256 }] };
  const accuracy = { traction: 0, compliance: 0, nodalError: 1 / 128, tangentVariation: 0 };
  const size = () => AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, accuracy });
  const affine = size();
  assert.equal(acceptedProperty(affine), affine.bendingLength! / 2);
  accuracy.tangentVariation = 1;
  const tight = size();
  assert.ok(!tight.success && tight.value === null);
  assert.deepEqual(tight.errors.map(({ kind }) => kind), ["undecided"]);
  accuracy.nodalError = AutoMovieGeometryMath.adjacentFloat64(1 / 128, false);
  assert.ok(acceptedProperty(size()) > 0);
  accuracy.tangentVariation = 0;
  accuracy.nodalError = AutoMovieGeometryMath.adjacentFloat64(1 / 128, true);
  assert.equal(size().success, false);
  accuracy.nodalError = 1 / 128;
  assert.deepEqual(size(), affine);
  const refused = AutoMoviePhysicsSheetMechanics.cellLength({
    ...sheet, gravity: 0,
    accuracy: { traction: -1, compliance: -2, tangentVariation: -3, nodalError: -4 },
  });
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors.map(({ value }) => value), [0, -1, -2, -3, -4]);
});

test("the nodal budget distinguishes adjacent panel areas with the same rounded square root", () => {
  const panel = { area: 1 };
  const props = {
    mass: 1, carried: 0, gravity: 1, bend: 1, forms: [panel],
    accuracy: { traction: 1, compliance: 0, nodalError: 0.005, tangentVariation: 6 },
  };
  // The binary64 value of 0.005 times 200 is exactly 1 + 3/2^57.
  const short = AutoMoviePhysicsSheetMechanics.cellLength(props);
  assert.ok(!short.success && short.errors[0]!.kind === "undecided");
  panel.area += Number.EPSILON;
  assert.equal(Math.sqrt(panel.area), 1);
  const cell = acceptedProperty(AutoMoviePhysicsSheetMechanics.cellLength(props));
  // The root increment differs from half the area increment by less
  // than its square. That is below 1e-15 of the remaining allowance.
  const target = Math.sqrt((Number.EPSILON / 2 - 3 * 2 ** -57) / 200);
  assert.ok(nclose(cell / target, 1, 1e-12));
  const narrower = AutoMoviePhysicsSheetMechanics.cellLength({ ...props, hold: { width: 1, breadth: 1 } });
  assert.ok(!narrower.success && narrower.errors[0]!.kind === "undecided");
  panel.area = 1;
  assert.deepEqual(AutoMoviePhysicsSheetMechanics.cellLength(props), short);
});

test("the final clamped join fits the declared displacement across both curved panels", () => {
  const flat: AutoMovieGeometrySheetMeshOperations.ISheetForm = {
    area: 1 / 16, thickness: 0.0001,
    origin: { x: 0, y: 0, z: 0 }, along: { x: 1, y: 0, z: 0 }, across: { x: 0, y: 0, z: 1 },
    outline: [
      { x: 0, y: 0, z: 0 }, { x: 0.25, y: 0, z: 0 },
      { x: 0.25, y: 0, z: 0.25 }, { x: 0, y: 0, z: 0.25 },
    ],
  };
  const wall = { ...flat, origin: { x: 0.25, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } };
  const forms = [flat, wall];
  const hem = [flat.outline[0]!, flat.outline[3]!];
  const props = { mass: 0.125, carried: 0, gravity: 1, bend: 0.125, forms };
  const accuracy = { traction: 100, compliance: 0.01, nodalError: 1 / 4096, tangentVariation: 2 };
  const estimate = AutoMoviePhysicsSheetMechanics.cellLength(props);
  const limit = acceptedProperty(AutoMoviePhysicsSheetMechanics.cellLength({ ...props, accuracy }));
  const laid = AutoMovieGeometrySheetMeshOperations.layHeldSheet(forms, limit, [hem], "diameter");
  assert.ok(laid !== "capacity" && laid !== null && laid.diameter !== undefined);
  assert.equal(laid.pieces.length, 2);
  assert.ok(laid.held[0]!.length > 2 && laid.diameter <= limit);
  // Deform by adding |p|² to height, with constant vertex error in
  // the same direction. Derivatives change by at most 2 per metre.
  const shift = ({ x, y, z }: IAutoMovieVector3): number => x * x + y * y + z * z;
  const budget: number = 0.25 / 200;
  for (const { triangles } of laid.pieces) {
    assert.ok(triangles.length > 0);
    for (let i = 0; i < triangles.length; i += 3) {
      const a = laid.points[triangles[i]!]!;
      const b = laid.points[triangles[i + 1]!]!;
      const c = laid.points[triangles[i + 2]!]!;
      const centre = { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3, z: (a.z + b.z + c.z) / 3 };
      const drawn = (shift(a) + shift(b) + shift(c)) / 3 + accuracy.nodalError;
      assert.ok(Math.abs(drawn - shift(centre)) <= budget);
      for (const [p, q] of [[a, b], [b, c], [c, a]] as const) {
        const edge = AutoMovieGeometryMath.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
        assert.ok(edge <= laid.diameter);
        assert.ok(accuracy.nodalError + edge * edge / 4 <= budget);
      }
    }
  }
  assert.deepEqual(AutoMoviePhysicsSheetMechanics.cellLength(props), estimate);
  const plain = AutoMovieGeometrySheetMeshOperations.layHeldSheet(forms, estimatedSpacing(estimate), [hem]);
  assert.ok(plain !== null && plain.diameter === undefined);
});

test("a motion bound preserves a subnormal diameter even when the stretch factor overflows", () => {
  const props = {
    mass: 1, carried: 0, gravity: 1, bend: 1, forms: [{ area: 625 / 256 }],
    accuracy: { traction: 2 ** 1023, compliance: 2 ** 43, nodalError: 1 / 256 },
  };
  assert.equal(acceptedProperty(AutoMoviePhysicsSheetMechanics.cellLength(props)), Number.MIN_VALUE);
  props.accuracy.compliance *= 2;
  const refused = AutoMoviePhysicsSheetMechanics.cellLength(props);
  assert.ok(!refused.success);
  assert.equal(refused.errors[0]!.kind, "undecided");
});

test("restores density after changing and collapsing the same rest triangle", () => {
  const points = [{ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }];
  const sheet = { mass: 1, spread: 1, points, triangles: Uint32Array.of(0, 1, 2) };
  for (const height of [1, 2, 0, 1]) {
    points[2]!.y = height;
    const own = AutoMoviePhysicsSheetMechanics.density(sheet);
    assert.deepEqual(own, AutoMoviePhysicsSheetMechanics.density(structuredClone(sheet)));
    if (height > 0) assert.equal(acceptedProperty(own), 1 / height);
    else {
      assert.ok(!own.success);
      assert.equal(own.value, null);
      assert.deepEqual(own.errors.map(({ kind, value }) => [kind, value]), [["range", 0]]);
    }
  }
});

test("reports every load, panel, gravity and hold out of range together, in one order", () => {
  const sheet = { mass: 1, carried: 0, forms: [{ area: 1 }], gravity: 10, bend: 1 };
  const none = { mass: 1, spread: 0, points: [], triangles: new Uint32Array(0) };
  for (const [result, fields] of [
    [AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, mass: -1 }), ["mass"]],
    [AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, carried: -1 }), ["carried"]],
    [AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, mass: 0 }), ["total load"]],
    [AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, forms: [] }), ["area of all panels"]],
    [AutoMoviePhysicsSheetMechanics.cellLength({ bend: -1, mass: -1, carried: -1, gravity: 0, forms: [{ area: 0 }, { area: 1 }, { area: -1 }] }),
      ["bend", "mass", "carried", "gravity", "area of panel 0", "area of panel 2"]],
    [AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, gravity: 0, hold: { width: -1, breadth: 0 } }), ["gravity", "width of the hold", "breadth along the hold"]],
    [AutoMoviePhysicsSheetMechanics.density(none), ["surface area"]],
    [AutoMoviePhysicsSheetMechanics.density({ ...none, mass: -1, spread: -1 }), ["mass", "spread", "surface area"]],
  ] as const) {
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.deepEqual(result.errors.map(({ kind }) => kind), fields.map(() => "range"));
    result.errors.forEach(({ reason }, at) => assert.ok(reason.startsWith(`${fields[at]!} is `), reason));
  }
  // Without stiffness no length is left, which is a limit of the law and no fault.
  assert.equal(acceptedProperty(AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, bend: 0 })), 0);
});

test("all loads set the length of the cells but only distributed loads add to areal density", () => {
  const mass: number = 1;
  const sheet = {
    mass, carried: 3, forms: [{ area: 0.5 }, { area: 1.5 }], gravity: 10, bend: 20, hold: { width: 2, breadth: 2 },
  };
  const length: number = estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength(sheet));
  // The bend at the hold is narrower here than the one around the load, and it is as narrow for 4 kg of bare sheet.
  assert.equal(length, estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, mass: 4, carried: 0 })));
  assert.ok(length < estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, carried: 0 })));
  assert.equal(acceptedProperty(AutoMoviePhysicsSheetMechanics.density({
    mass,
    spread: 0.5,
    points: [{ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
    triangles: Uint32Array.of(0, 1, 2),
  })), 0.75);
});

test("sizes a sheet by its narrowest bend, down to a share of its side and never above half its bending length", () => {
  // A square metre of 1 N that hangs by a side bends there within the root of its stiffness.
  const sheet = { bend: 0.0128, mass: 0.1, carried: 0, forms: [{ area: 1 }], gravity: 10, hold: { width: 1, breadth: 1 } };
  const cellOf = (given: Partial<typeof sheet>): number => estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, ...given }));
  const hung: number = cellOf({});
  assert.ok(nclose((50 * hung * hung) / 0.0128 ** 0.5, 1, 1e-12));
  assert.ok(nclose(hung / cellOf({ bend: 0.0128 / 16 }), 2, 1e-12));
  // 0.4 N at a corner bends it within a quarter of a turn times the stiffness over that force.
  const loaded: number = cellOf({ mass: 0.06, carried: 0.04 });
  assert.ok(nclose((50 * loaded * loaded) / ((Math.PI / 2) * 0.032), 1, 1e-12));
  // However narrow the bend around a load is, no cell has to be shorter than this.
  assert.ok(nclose(cellOf({ bend: 8e-4, mass: 0.06, carried: 1 }), 1 / 68, 1e-12));
  // A limp sheet folds within twice the cell, whose cube times 1 N/m² is the stiffness.
  assert.ok(nclose((2 * cellOf({ bend: 8e-6 })) ** 3 / 8e-6, 1, 1e-12));
});

test("sizes a sheet by the width of its hold, and serves every tension where none is given", () => {
  const free = { bend: 0.0128, mass: 0.1, carried: 0, forms: [{ area: 1 }], gravity: 10 };
  const cellOf = (width: number, breadth: number): number => estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...free, hold: { width, breadth } }));
  const quarter: number = (Math.PI / 2) * 0.0128;
  // A triangle held over the last quarter of its breadth, where it runs out to a corner, has a sixteenth of its area below.
  assert.ok(nclose((50 * cellOf(0.25, 1) ** 2) / (quarter / (15 / 16)), 1, 1e-12));
  // A hold much narrower than the bend is a point, from which the whole weight spreads.
  assert.ok(nclose((50 * cellOf(0, 1) ** 2) / quarter, 1, 1e-12));
  assert.equal(cellOf(0.02, 1), cellOf(0, 1));
  // In a narrow strip it has no room to spread.
  assert.ok(nclose((50 * cellOf(0.01, 0.01) ** 2) / (0.0128 * 0.01) ** 0.5, 1, 1e-12));
  assert.equal(cellOf(0, 0.01), cellOf(0.01, 0.01));
  // A hold that reaches beyond the sheet holds no more of it.
  assert.equal(cellOf(1.5, 1), cellOf(1, 1));
  assert.ok(cellOf(0.25, 1) < cellOf(1, 1));

  const unknown: number = estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength(free));
  assert.ok(nclose(unknown, 1 / 68, 1e-12) && unknown < cellOf(0, 1));
  // Four panels may close to a ball, which reaches less far than one flat panel of their area.
  const joined: number = estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...free, forms: Array.from({ length: 4 }, () => ({ area: 1 })) }));
  assert.ok(nclose(joined / unknown, (4 / Math.PI) ** 0.5, 1e-12));
});

test("the measured support interval distinguishes a central half from an end half", () => {
  const sheet = { bend: 0.0128, mass: 0.1, carried: 0, gravity: 10, forms: [{ area: 0.5 }] };
  const hold = { width: 0.5, breadth: 1, depth: 1, start: 0 };
  const size = (): number => estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, hold }));
  const end = size();
  // Cut a triangle whose depth rises linearly from 0 to 1. At the end
  // the strip covers a similar triangle of quarter area. From 1/8 to
  // 5/8 it covers a trapezoid of area 3/16, and in the centre half the area.
  for (const [start, outside] of [[0, 3 / 4], [1 / 8, 5 / 8], [1 / 4, 1 / 2], [3 / 8, 5 / 8], [1 / 2, 3 / 4]] as const) {
    hold.start = start;
    const equivalent = estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({
      ...sheet, mass: sheet.mass * (1 - outside), carried: sheet.mass * outside,
      hold: { width: 1, breadth: 1 },
    }));
    assert.ok(nclose(size(), equivalent, 1e-12), String(start));
  }
  hold.start = 0;
  assert.equal(size(), end);
  assert.equal(end, estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, hold: { width: 0.5, breadth: 1 } })));
});

test("a placed weight beyond a clipped hold pulls harder at the nearer end in either direction", () => {
  const sheet = { bend: 0.0625, mass: 0, carried: 0.125, gravity: 8, forms: [{ area: 1 }] };
  const hold = { width: 0.25, breadth: 1, start: 0.125, centre: 0.25 };
  const size = (): number => estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, hold }));
  const balanced = size();
  // About the left end a 1 N weight at 7/8 m has moment 3/4 N m.
  // The right end needs 3 N upwards and the left 2 N downwards.
  const expected = Math.sqrt(0.02 * (Math.PI / 2) * sheet.bend / 3);
  hold.centre = 0.875;
  assert.ok(nclose(size(), expected, 1e-12));
  assert.ok(size() < balanced);
  hold.start = 0.625;
  hold.centre = 0.125;
  assert.ok(nclose(size(), expected, 1e-12));
  hold.start = 0.125;
  hold.centre = 0.25;
  assert.equal(size(), balanced);
});

test("a line with one quarter pulling down needs twice the mean traction in either direction", () => {
  const sheet = { bend: 0.08, mass: 0.125, carried: 0, gravity: 8, forms: [{ area: 1 }] };
  const width: number = 4 / 7;
  // A uniform 1 N square rests on the first 4/7 of its side. The first
  // seventh takes -0.5 N and the next three take 1.5 N. Their moment
  // about zero is -0.5/14 + 1.5*5/14 = 0.5 N m. No lower peak suffices.
  const traction: number = 0.5 * 7;
  const target: number = Math.sqrt(0.02 * Math.sqrt(sheet.bend / traction));
  const size = (start: number): number => estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({
    ...sheet, hold: { width, breadth: 1, start, centre: 0.5, depth: 1 },
  }));
  assert.ok(nclose(size(0), target, 1e-12));
  assert.ok(nclose(size(1 - width), target, 1e-12));
  assert.ok(size((1 - width) / 2) > target);
});

test("the end pair excludes the strip supported directly below a level line", () => {
  const sheet = { bend: 0.0625, mass: 0.0625, carried: 0.0625, gravity: 8, forms: [{ area: 1 }] };
  const hold = { width: 0.25, breadth: 1, start: 0, depth: 1, centre: 0.75 };
  // Half a newton at 1 m and half a newton spread uniformly from 0 to 1 m.
  // Only the outer 3/4 of the spread weight contributes to the end pair.
  const moment = 0.5 + (0.5 * 0.75) * 0.625;
  const expected = Math.sqrt(0.02 * (Math.PI / 2) * sheet.bend / (moment / 0.25));
  for (const scale of [1, 2 ** -900, 2 ** 900]) {
    const actual = estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({
      ...sheet, hold, bend: sheet.bend * scale, gravity: sheet.gravity * scale,
    }));
    assert.ok(nclose(actual, expected, 1e-12), String(scale));
  }
});

test("a tiny grip balances a tiny weight even when the reciprocal of the weight overflows", () => {
  // A very small force at one metre and an equally short grip give a
  // one-newton reaction. Its reciprocal weight alone is out of range.
  const tiny = 2 ** -1060;
  const actual = estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({
    bend: 0.0625, mass: 0, carried: 1, gravity: tiny, forms: [{ area: 1 }],
    hold: { start: 0, width: tiny, breadth: 1, centre: 1 },
  }));
  assert.ok(nclose(actual, Math.sqrt(0.02 * (Math.PI / 2) * 0.0625), 1e-12));
});

test("a mass centre needs a positive clipped interval and must lie on the panel projection", () => {
  const sheet = { bend: 0, mass: 1, carried: 0, gravity: 10, forms: [{ area: 1 }] };
  const hold = { width: 0.25, breadth: 1, centre: 0.5 };
  for (const invalid of [hold, { ...hold, start: 0, width: 0 }, { ...hold, start: 0, centre: -1 }]) {
    const refused = AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, hold: invalid });
    assert.ok(!refused.success);
    assert.deepEqual(refused.errors.map(({ kind, value }) => [kind, value]), [["range", invalid.centre]]);
  }
  const centre = 1 + Number.EPSILON;
  const bad = AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, gravity: 0, hold: { ...hold, start: 1, centre } });
  assert.ok(!bad.success);
  assert.deepEqual(bad.errors.map(({ value }) => value), [0, 1, centre]);
  assert.equal(acceptedProperty(AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, hold: { ...hold, start: 0, centre: 1 } })), 0);
});

test("peak strip weight reflects transverse depth and stops at twice the mean on a convex panel", () => {
  const sheet = { bend: 0.0128, mass: 0.1, carried: 0, gravity: 10, forms: [{ area: 0.5 }] };
  const hold = { width: 1, breadth: 1 };
  const cell = (depth: number): number => estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, hold: { ...hold, depth } }));
  const control = (mass: number): number => estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, mass, hold }));
  // The strip beside the deep end of a trapezoid of depths 1/4 and
  // 3/4 has 1.5 times the mean weight. A triangle reaches twice the mean.
  assert.equal(cell(0.5), control(0.1));
  assert.ok(nclose(cell(0.75), control(0.15), 1e-12));
  assert.ok(nclose(cell(1), control(0.2), 1e-12));
  assert.equal(cell(2), cell(1));
  assert.equal(cell(0.5), control(0.1));
});

test("a clipped hold refuses an overrun and reports unrelated faults before measuring the load", () => {
  const sheet = { bend: 0.0128, mass: 0.1, carried: 0, gravity: 10, forms: [{ area: 1 }] };
  const hold = { width: 0.75, breadth: 1, depth: 1, start: 0.25 };
  const original = estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, hold }));
  hold.start += Number.EPSILON / 4;
  const wrong = AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, hold });
  assert.ok(!wrong.success);
  assert.equal(wrong.value, null);
  assert.deepEqual(wrong.errors.map(({ kind, value }) => [kind, value]), [["range", hold.start]]);
  const failed = AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, gravity: 0, hold: { ...hold, depth: -1 } });
  assert.ok(!failed.success);
  assert.deepEqual(failed.errors.map(({ value }) => value), [0, -1, hold.start]);
  const invalid = AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, hold: { ...hold, start: -1, depth: 0 } });
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map(({ value }) => value), [-1, 0]);
  hold.start = 0.25;
  assert.equal(estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, hold })), original);
});

test("sixteen folded squares fit inside a smaller span than the same panels laid flat, in either frame", () => {
  const rise: number = 1 / 64;
  const run: number = Math.sqrt(1 - rise * rise);
  const outline: readonly IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 1 }, { x: 0, y: 0, z: 1 },
  ];
  const folded = Array.from({ length: 16 }, (_, i): AutoMovieGeometrySheetMeshOperations.ISheetForm => ({
    origin: { x: (i % 2) * run, y: i * rise, z: 0 },
    along: { x: i % 2 ? -run : run, y: rise, z: 0 },
    across: { x: 0, y: 0, z: 1 },
    outline, area: 1, thickness: 0.0001,
  }));
  const turn = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: (3 * x - 4 * z) / 5, y, z: (4 * x + 3 * z) / 5,
  });
  const rotated = folded.map((form) => ({
    ...form, origin: turn(form.origin), along: turn(form.along), across: turn(form.across),
  }));
  const flat = folded.map((form, i) => ({
    ...form, origin: { x: i, y: 0, z: 0 }, along: { x: 1, y: 0, z: 0 },
  }));
  const cell = (forms: readonly AutoMovieGeometrySheetMeshOperations.ISheetForm[]): number =>
    estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ forms, bend: 10, mass: 16, carried: 0, gravity: 10 }));
  // Opposite corners of the containing box are at most this far apart.
  const diagonal: number = AutoMovieGeometryMath.hypot(run, 16 * rise, 1);
  const laid: number = cell(folded);
  assert.ok(68 * laid <= diagonal + 1e-12 && 68 * laid >= 1 - 1e-12, String(68 * laid));
  assert.ok(nclose(cell(rotated), laid, 1e-12));
  assert.ok(nclose(cell(flat) * 68, Math.sqrt(16 / Math.PI), 1e-12));
  assert.equal(cell(folded), laid);
  let reads = 0;
  const forms = folded.map((form) => ({
    ...form,
    get origin() { ++reads; return form.origin; },
  }));
  // A free bending length of 0.01 m already limits the cells to 5 mm,
  // below even one panel's 1/68 m. Measuring the joined span cannot help.
  const limp = estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ forms, bend: 1e-5, mass: 16, carried: 0, gravity: 10 }));
  assert.ok(nclose(limp, 0.005, 1e-12));
  assert.equal(reads, 0);
  assert.equal(cell(forms), laid);
  assert.ok(reads > 0);
});

test("a load in a 45 degree corner has the same force per radian as twice that load at a square corner", () => {
  const corner = (x: number, z: number): IAutoMovieVector3 => ({ x, y: 0, z });
  const square = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
  const triangle = [corner(0, 0), corner(1, 0), corner(0, 1)];
  const panel = { area: 1, outline: square };
  const props = { forms: [panel], bend: 0.032, mass: 0.06, carried: 0.04, gravity: 10 };
  for (const width of [1, 0.5, 0]) {
    const request = { ...props, hold: { width, breadth: 1 } };
    const before = estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength(request));
    const doubled = estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...request, gravity: 20 }));
    // At half width the corner also takes the load beside the hold. At zero
    // width it bears the entire weight, as assumed for a slanted support.
    assert.ok(doubled < before);
    panel.area = 0.5;
    for (panel.outline of [triangle, [...triangle].reverse(), triangle.map(({ x, z }) => corner(4 - z, x - 2))]) {
      const measured = estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength(request));
      assert.ok(nclose(measured, doubled, 1e-12), `${width} m hold gave ${measured} m instead of ${doubled} m`);
    }
    panel.area = 1;
    panel.outline = square;
    assert.equal(estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength(request)), before);
  }
});

test("a change of time units preserves the bend around a load and a narrow or slanted hold", () => {
  const sheet = { forms: [{ area: 4096 }], mass: 3 / 32, carried: 1 / 32 };
  for (const width of [64, 32, 0]) {
    const cell = (scale: number, pull: number): number => estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({
      ...sheet, bend: 16 * scale, gravity: pull * scale, hold: { width, breadth: 64 },
    }));
    const ordinary: number = cell(1, 128);
    // A change of time units scales both stiffness and gravity. A steady
    // acceleration instead doubles the force and halves its radial length.
    for (const scale of [Number.MIN_VALUE, 2 ** 1016])
      assert.ok(nclose(cell(scale, 128), ordinary, 1e-12), `${width} m hold at scale ${scale}`);
    assert.ok(nclose(cell(1, 256) * Math.SQRT2, ordinary, 1e-12));
  }
});

test("only a concentrated load or reaction needs the corner angles, even on joined panels", () => {
  let reads = 0;
  const forms = Array.from({ length: 2 }, () => ({
    area: 0.5,
    get outline() {
      ++reads;
      return [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }];
    },
  }));
  const props = { forms, bend: 0.032, mass: 0.1, carried: 0, gravity: 10 };
  const level = { ...props, hold: { width: 1, breadth: 1 } };
  const full = estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength(level));
  const unknown = estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength(props));
  assert.ok(unknown < full);
  assert.equal(estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...props, mass: 0.06, carried: 0.04 })), unknown);
  assert.equal(acceptedProperty(AutoMoviePhysicsSheetMechanics.cellLength({ ...level, carried: 1, bend: 0 })), 0);
  assert.ok(estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...level, carried: 1, bend: 1e-9 })) < unknown);
  assert.equal(reads, 0);
  const loaded = estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...level, mass: 0.06, carried: 0.04 }));
  assert.ok(loaded < full);
  assert.equal(reads, forms.length);
});

test("never gives longer cells for a narrower hold, a stronger pull or a load that gathers", () => {
  const sheet = { bend: 0.0128, mass: 0.1, carried: 0, forms: [{ area: 1 }], gravity: 10, hold: { width: 1, breadth: 1 } };
  const cellOf = (given: Partial<typeof sheet>): number => estimatedSpacing(AutoMoviePhysicsSheetMechanics.cellLength({ ...sheet, ...given }));
  const falls = (cells: readonly number[]): void => {
    for (const [index, cell] of cells.entries()) assert.ok(index === 0 || cell <= cells[index - 1]!, cells.join());
    assert.ok(cells.at(-1)! < cells[0]!);
  };
  // A level hold that a motion slants counts as a point there, so the cells laid at rest are too long for it.
  falls([1, 0.9, 0.5, 0.25, 0.1, 0.02, 0].map((width) => cellOf({ hold: { width, breadth: 1 } })));
  falls([5, 10, 20, 40, 80, 1e6].map((gravity) => cellOf({ gravity })));
  falls([0, 0.25, 0.5, 0.75, 1].map((share) => cellOf({ mass: 0.1 * (1 - share), carried: 0.1 * share })));
  // Beside a narrow hold the load pulls at its end together with what stands out of the sheet.
  const beside: number = cellOf({ mass: 0.05, carried: 0.05, hold: { width: 0.5, breadth: 1 } });
  assert.ok(nclose((50 * beside * beside) / ((Math.PI / 2) * (0.0128 / 0.875)), 1, 1e-12));
});
