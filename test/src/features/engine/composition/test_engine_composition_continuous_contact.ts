import { AutoMovieEngineCompositionContact } from "@automovie/engine";
import type {
  IAutoMovieMotionInterval,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieResolveContactEvents,
  IAutoMovieResolveContactEventsAffinePath,
  IAutoMovieResolveContactEventsContinuousUnresolved,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Orders contact proofs by their physical times and returns caller pair slots.
 *
 * Scenarios:
 * 1. Opposite pair orientations give opposite normals at the same exact entry.
 *    Recurring windows, an opening window and a closing query own distinct ties.
 * 2. Missing coverage at or before the first proved hit prevents publication.
 *    Later missing coverage and later activation leave earlier ties available.
 * 3. Distinct affine roots with the same enclosing seconds remain unordered.
 * 4. Invalid eligibility, path binding and query times give located refusals.
 * 5. Two subgrid rigid entries require disjoint brackets to order their hits.
 */
export function test_engine_composition_continuous_contact(): void {
  const full: IAutoMovieMotionInterval = { start: 0, end: 1 };
  const moving: IAutoMovieResolveContactEventsAffinePath = affine(0, 2, full);
  const held: IAutoMovieResolveContactEventsAffinePath = affine(2, 0, full);
  const props: AutoMovieEngineCompositionContact.IContinuousProps = {
    shapes: [sphere(0), sphere(1), sphere(2), sphere(3), sphere(4)],
    pairs: [
      { a: 1, b: 0, windows: [{ start: 0.25, end: 1 }] },
      { a: 0, b: 3, windows: [{ start: 0.75, end: 1 }] },
      {
        a: 0,
        b: 2,
        windows: [
          { start: 0, end: 0.25 },
          { start: 0.375, end: 1 },
        ],
      },
      { a: 0, b: 4, windows: [{ start: 0.5, end: 1 }] },
    ],
  };
  const binding = AutoMovieEngineCompositionContact.prepareContinuous(props);
  if (!binding.success) throw new Error("Expected distinct active pairs.");

  let reads: number = 0;
  const late: IAutoMovieResolveContactEvents.IContinuousPath = {
    type: "rigid",
    speed: [{ ...full, speed: 0 }],
    at: (): IAutoMovieRigidTransform => {
      ++reads;
      return pose(2);
    },
  };
  const paths: readonly IAutoMovieResolveContactEvents.IContinuousPath[] = [
    moving,
    held,
    held,
    late,
    held,
  ];
  const reader = binding.value.preparePaths(paths);
  if (!reader.success) throw new Error("Expected covered sphere paths.");
  const first = reader.value.first(full);
  if (first.type !== "hits")
    throw new Error("Expected exact simultaneous entry.");
  TestValidator.equals(
    "caller slots despite activation order",
    [0, 2, 3],
    first.hits.map((hit) => hit.pair),
  );
  TestValidator.predicate(
    "dyadic contact and oriented surface points",
    first.time === 0.5 &&
      first.hits.every(
        (hit, index) =>
          hit.contact === (index === 2 ? "initial-touch" : "crossing") &&
          hit.bracket.start === 0.5 &&
          hit.bracket.end === 0.5 &&
          hit.time === first.time &&
          hit.witness !== undefined &&
          nclose(hit.witness.pointA.x, 1.5, 1e-12) &&
          nclose(hit.witness.pointB.x, 1.5, 1e-12) &&
          nclose(hit.witness.normal.x, index === 0 ? -1 : 1, 1e-12),
      ),
  );
  TestValidator.equals(
    "right endpoint excluded",
    "clear",
    reader.value.first({ start: 0, end: 0.5 }).type,
  );
  const terminal = reader.value.terminal(0.5);
  TestValidator.predicate(
    "closing ownership excludes a pair opening at the terminal second",
    terminal.type === "hits" &&
      terminal.time === 0.5 &&
      terminal.hits.length === 2 &&
      terminal.hits[0]?.pair === 0 &&
      terminal.hits[1]?.pair === 2 &&
      terminal.hits.every((hit) => hit.contact === "terminal-touch"),
  );
  TestValidator.equals(
    "late candidate pose reads before earliest entry",
    0,
    reads,
  );
  const later = reader.value.first({ start: 0.75, end: 1 });
  TestValidator.predicate(
    "late pair is eligible at its exact start",
    later.type === "hits" && later.hits.some((hit) => hit.pair === 1),
  );
  TestValidator.equals("late candidate pose reads at activation", 1, reads);
  const replay = reader.value.first(full);
  TestValidator.predicate(
    "query order has no effect",
    replay.type === "hits" &&
      replay.time === first.time &&
      replay.hits.length === 3 &&
      reads === 1,
  );

  const faster = binding.value.preparePaths([
    affine(0, 4, full),
    held,
    held,
    late,
    held,
  ]);
  if (!faster.success)
    throw new Error("Expected new affine path on the same slots.");
  const duringGap = faster.value.first({ start: 0.25, end: 0.375 });
  TestValidator.predicate(
    "a pair that would touch at the start is inactive between its windows",
    duringGap.type === "hits" &&
      duringGap.time === 0.25 &&
      duringGap.hits.length === 1 &&
      duringGap.hits[0]?.pair === 0 &&
      duringGap.hits[0]?.contact === "initial-touch",
  );

  const short: IAutoMovieResolveContactEventsAffinePath = affine(2, 0, {
    start: 0,
    end: 0.375,
  });
  const partial = binding.value.preparePaths([
    moving,
    short,
    held,
    late,
    short,
  ]);
  if (!partial.success)
    throw new Error("Expected partially covered sphere paths.");
  const coverage = partial.value.first(full);
  if (coverage.type !== "unresolved")
    throw new Error(`Expected unresolved coverage, got ${coverage.type}.`);
  TestValidator.equals<IAutoMovieResolveContactEventsContinuousUnresolved>(
    "earlier and equal coverage issues suppress the hit",
    {
      success: false,
      type: "unresolved",
      issues: [
        { pair: 0, window: { start: 0.375, end: 1 }, reason: "coverage" },
        { pair: 3, window: { start: 0.5, end: 1 }, reason: "coverage" },
      ],
    },
    coverage,
  );
  const after = binding.value.preparePaths([
    moving,
    affine(4, 0, { start: 0, end: 0.625 }),
    held,
    late,
    held,
  ]);
  if (!after.success)
    throw new Error("Expected partially covered sphere paths.");
  const accepted = after.value.first(full);
  TestValidator.predicate(
    "coverage after earliest contact can wait",
    accepted.type === "hits" &&
      accepted.time === 0.5 &&
      accepted.hits.length === 2 &&
      accepted.hits[0]?.pair === 2 &&
      accepted.hits[1]?.pair === 3,
  );

  const near = AutoMovieEngineCompositionContact.prepareContinuous({
    shapes: [sphere(0, 1), sphere(1, 2 ** -55), sphere(2, 2 ** -54)],
    pairs: [
      { a: 0, b: 1, windows: [full] },
      { a: 0, b: 2, windows: [full] },
    ],
  });
  if (!near.success) throw new Error("Expected the two nondegenerate casts.");
  const nearPaths = near.value.preparePaths([moving, held, held]);
  if (!nearPaths.success) throw new Error("Expected affine paths.");
  // Entry is (2 - (1 + target radius)) / 2. Both distinct roots lie
  // strictly between the preceding binary64 second and 0.5.
  const bracket: IAutoMovieMotionInterval = { start: 0.5 - 2 ** -54, end: 0.5 };
  const order = nearPaths.value.first(full);
  if (order.type !== "unresolved")
    throw new Error(`Expected unresolved ordering, got ${order.type}.`);
  TestValidator.equals<IAutoMovieResolveContactEventsContinuousUnresolved>(
    "a shared rounded bracket is no tie proof",
    {
      success: false,
      type: "unresolved",
      issues: [
        { pair: 0, window: bracket, reason: "ordering" },
        { pair: 1, window: bracket, reason: "ordering" },
      ],
    },
    order,
  );

  const rigidPairs = AutoMovieEngineCompositionContact.prepareContinuous({
    shapes: [sphere(0), sphere(1), sphere(2)],
    pairs: [
      { a: 0, b: 1, windows: [full] },
      { a: 0, b: 2, windows: [full] },
    ],
  });
  if (!rigidPairs.success) throw new Error("Expected two sphere pairs.");
  const lateral: number = 15 / 16;
  const centre: number = 13 / 64;
  const speed: number = 128;
  const rigid: IAutoMovieResolveContactEvents.IContinuousPath = {
    type: "rigid",
    speed: [{ ...full, speed }],
    at: (t: number): IAutoMovieRigidTransform => ({
      ...pose(0),
      position: { x: speed * (t - centre), y: lateral, z: 0 },
    }),
  };
  const firstEntry: number = centre - Math.sqrt(1 - lateral ** 2) / speed;
  const maximumBracket: number = 1e-7;
  for (const offset of [2 ** -34, 1 / 64]) {
    const placed = rigidPairs.value.preparePaths([
      rigid,
      affine(0, 0, full),
      affine(offset, 0, full),
    ]);
    if (!placed.success) throw new Error("Expected covered rigid paths.");
    const result = placed.value.first(full, maximumBracket);
    if (offset === 1 / 64) {
      TestValidator.predicate(
        "disjoint rigid brackets publish the earliest pair alone",
        result.type === "hits" &&
          result.hits.length === 1 &&
          result.hits[0]?.pair === 0 &&
          nclose(result.time, firstEntry, maximumBracket),
      );
    } else {
      // A fixed x offset delays the entry by exactly offset / speed.
      TestValidator.predicate(
        "overlapping rigid brackets remain unordered",
        result.type === "unresolved" &&
          result.issues.length === 2 &&
          result.issues.every(
            ({ pair, reason, window }, i): boolean =>
              pair === i && reason === "ordering" &&
              window.start <= firstEntry + (pair * offset) / speed &&
              firstEntry + (pair * offset) / speed <= window.end,
          ),
      );
    }
  }

  const duplicate = AutoMovieEngineCompositionContact.prepareContinuous({
    ...props,
    pairs: [...props.pairs, { a: 0, b: 1, windows: [full] }],
  });
  TestValidator.predicate(
    "reversed duplicate pair",
    !duplicate.success &&
      duplicate.type === "pair" &&
      duplicate.axis === "pairs[4]",
  );
  const overlap = AutoMovieEngineCompositionContact.prepareContinuous({
    ...props,
    pairs: [{ a: 0, b: 1, windows: [full, { start: 0.75, end: 2 }] }],
  });
  TestValidator.predicate(
    "overlapping activity refuses",
    !overlap.success &&
      overlap.type === "times" &&
      overlap.axis === "pairs[0].windows[1].start",
  );
  const count = binding.value.preparePaths([moving]);
  TestValidator.predicate(
    "missing path slots refuse",
    !count.success && count.type === "count" && count.value === 1,
  );
  const malformed = binding.value.preparePaths([
    affine(0, 2, { start: 1, end: 0 }),
    held,
    held,
    late,
    held,
  ]);
  TestValidator.predicate(
    "malformed affine path refuses",
    !malformed.success &&
      malformed.type === "path" &&
      malformed.axis === "pairs[0].b.interval",
  );
  TestValidator.equals(
    "finite empty search",
    "clear",
    reader.value.first({ start: 0.5, end: 0.5 }).type,
  );
  TestValidator.equals(
    "reversed search",
    "times",
    reader.value.first({ start: 1, end: 0 }).type,
  );
  TestValidator.equals(
    "nonfinite terminal second",
    "times",
    reader.value.terminal(Infinity).type,
  );
}

function sphere(
  index: number,
  radius: number = 0.5,
): IAutoMoviePhysicalShapeSphere {
  return {
    id: `sphere-${index}`,
    kind: "sphere",
    material: "solid",
    radius,
    transform: pose(0),
  };
}

function affine(
  x: number,
  speed: number,
  interval: IAutoMovieMotionInterval,
): IAutoMovieResolveContactEventsAffinePath {
  return {
    type: "affine",
    interval,
    origin: pose(x),
    velocity: { x: speed, y: 0, z: 0 },
  };
}

function pose(x: number): IAutoMovieRigidTransform {
  return { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}
