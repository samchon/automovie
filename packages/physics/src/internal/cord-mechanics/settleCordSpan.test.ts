import { observeWork } from "@automovie/config";
import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";

/** Newtons of a kilogram in every case, unless a case scales it. */
const GRAVITY: number = 10;

// The solver ends within 1e-10 of the length of the cord from the second hold. The limits below
// leave a few times that distance for each metre, and more where the cord is nearly taut.

/** A frame in which a span hangs. */
interface IFrame {
  readonly origin: IAutoMovieVector3;
  readonly along: IAutoMovieVector3;
  readonly up: IAutoMovieVector3;
}
const LEVEL: IFrame = {
  origin: { x: 0, y: 0, z: 0 }, along: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 },
};

const at = ({ origin, along, up }: IFrame, x: number, y: number): IAutoMovieVector3 => ({
  x: origin.x + x * along.x + y * up.x,
  y: origin.y + x * along.y + y * up.y,
  z: origin.z + x * along.z + y * up.z,
});

const apart = (a: IAutoMovieVector3, b: IAutoMovieVector3): number =>
  Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y) + (a.z - b.z) * (a.z - b.z));

function near(own: readonly IAutoMovieVector3[], expected: readonly IAutoMovieVector3[], limit: number): void {
  assert.equal(own.length, expected.length);
  for (const [index, point] of own.entries()) {
    const miss: number = apart(point, expected[index]!);
    assert.ok(miss <= limit, `point ${index} misses by ${miss}`);
  }
}

function settled(props: AutoMoviePhysicsCordMechanics.ISpanProps): AutoMoviePhysicsCordMechanics.ISettledSpan {
  const result = AutoMoviePhysicsCordMechanics.settleSpan(props);
  assert.equal(result.success, true, result.success ? "" : JSON.stringify(result.errors.map(({ reason }) => reason)));
  assert.equal(result.warnings, undefined);
  return result.value;
}

function faults(props: AutoMoviePhysicsCordMechanics.ISpanProps): readonly unknown[] {
  const result = AutoMoviePhysicsCordMechanics.settleSpan(props);
  assert.equal(result.success, false);
  return result.errors.map(({ kind, severity, value }) => [kind, severity, value]);
}

/**
 * Draw a force polygon, which fixes the rest without solving for it.
 *
 * A piece lies along its pull, whose level part `H` is the same everywhere and whose upward
 * part grows at each point by the weight there. So its two parts give the way of the piece,
 * and the masses follow from the growth of the pull.
 */
function polygon(props: {
  readonly frame: IFrame;
  readonly level: number;
  readonly lifts: readonly number[];
  /** Length of each piece under its pull. */
  readonly drawn: readonly number[];
  readonly density: number;
  readonly stretch: number | null;
}): { readonly props: AutoMoviePhysicsCordMechanics.ISpanProps; readonly points: readonly IAutoMovieVector3[] } {
  const { frame, level, lifts, drawn, density, stretch } = props;
  let [x, y]: [number, number] = [0, 0];
  const points: IAutoMovieVector3[] = [at(frame, x, y)];
  const lengths: number[] = [];
  for (const [piece, lift] of lifts.entries()) {
    const pull: number = Math.sqrt(level * level + lift * lift);
    x += (drawn[piece]! * level) / pull;
    y += (drawn[piece]! * lift) / pull;
    points.push(at(frame, x, y));
    lengths.push(drawn[piece]! / (1 + (stretch === null ? 0 : pull / stretch)));
  }
  let way: number = 0;
  const loads: AutoMoviePhysicsCordMechanics.ISpanLoad[] = lengths.slice(1).map((length, piece) => {
    way += lengths[piece]!;
    const own: number = (density * (lengths[piece]! + length)) / 2;
    return { mass: (lifts[piece + 1]! - lifts[piece]!) / GRAVITY - own, at: way, speed: 0 };
  });
  return {
    points,
    props: {
      from: points[0]!, to: points.at(-1)!, lengths, density, stretch, bend: 0, loads,
      gravity: { x: -GRAVITY * frame.up.x, y: -GRAVITY * frame.up.y, z: -GRAVITY * frame.up.z },
    },
  };
}

/** Pulls of 20, 15, 13 and 15 N over pieces of 1.2 m across, with holds at two heights. */
const UNEVEN = { level: 12, lifts: [-16, -9, -5, 9], drawn: [2, 1.5, 1.3, 1.5], density: 0.1 };

describe("A cord at rest under standing loads", (): void => {
  test("lies on the force polygon of its loads in any frame", (): void => {
    const turned: IFrame = {
      origin: { x: 100, y: -20, z: 7 }, along: { x: 0, y: 0.6, z: 0.8 }, up: { x: 1, y: 0, z: 0 },
    };
    for (const frame of [LEVEL, turned]) {
      const drawn = polygon({ ...UNEVEN, frame, stretch: null });
      const { points, places, strays } = settled(drawn.props);
      near(points, [[0, 0], [1.2, -1.6], [2.4, -2.5], [3.6, -3], [4.8, -2.1]].map(([x, y]) => at(frame, x!, y!)), 1e-8);
      near(places, drawn.points.slice(1, -1), 1e-8);
      assert.deepEqual([points[0], points.at(-1)], [drawn.props.from, drawn.props.to]);
      assert.equal(strays, 0);
    }
  });

  test("stretches, also between holds that are farther apart than its own length", (): void => {
    for (const stretch of [100, 20]) {
      const { props, points } = polygon({ ...UNEVEN, frame: LEVEL, stretch });
      near(settled(props).points, points, 1e-8);
    }
    const tight = polygon({ ...UNEVEN, frame: LEVEL, stretch: 20 }).props;
    assert.ok(tight.lengths.reduce((sum, one) => sum + one, 0) < apart(tight.from, tight.to));
  });

  test("hangs nearly taut and nearly folded", (): void => {
    const lifts: readonly number[] = Array.from({ length: 20 }, (_, piece) => piece - 9.3);
    const drawn: readonly number[] = lifts.map(() => 1);
    for (const level of [3e4, 1e-2]) {
      const { props, points } = polygon({ frame: LEVEL, level, lifts, drawn, density: 0.01, stretch: null });
      near(settled(props).points, points, 1e-5);
    }
  });

  test("shares a load within a piece between both of its ends", (): void => {
    const { props, points } = polygon({ ...UNEVEN, frame: LEVEL, stretch: null });
    // 0.4 kg at the middle of the second piece bear on its ends with 0.2 kg each.
    const loads: readonly AutoMoviePhysicsCordMechanics.ISpanLoad[] = [
      { mass: 0.4, at: 2.75, speed: 0 },
      ...props.loads.map((load, index) => index < 2 ? { ...load, mass: load.mass! - 0.2 } : load),
    ];
    const { points: own, places } = settled({ ...props, loads });
    near(own, points, 1e-8);
    near(places.slice(0, 1), [{ x: 1.8, y: -2.05, z: 0 }], 1e-8);

    // The ground that Geometry makes of the points has the height of the load under it.
    const deck = AutoMovieGeometryEnvironment.prepareLoadedDeck({ entryId: "deck", spaceId: "deck", width: 1, nodes: own });
    assert.equal(deck.success, true);
    const ground = deck.value.ground({ spaceId: "deck", x: places[0]!.x, z: 0.2 });
    assert.ok(ground !== null && Math.abs(ground.height - places[0]!.y) <= 1e-12);
  });

  test("sinks under a load where it stands and restores its places after an edit", (): void => {
    const span: AutoMoviePhysicsCordMechanics.ISpanProps = {
      from: { x: 0, y: 0, z: 0 }, to: { x: 9.6, y: 0, z: 0 }, lengths: new Array<number>(10).fill(1),
      density: 2, stretch: null, bend: 0, gravity: { x: 0, y: -GRAVITY, z: 0 }, loads: [],
    };
    const bare = settled(span);
    const walked = (place: number): AutoMoviePhysicsCordMechanics.ISettledSpan =>
      settled({ ...span, loads: [{ mass: 80, at: place, speed: 0 }] });
    const [left, right] = [walked(2.5), walked(7.5)];
    // A load off the middle draws the cord down there and lifts it on the other side.
    assert.ok(left.points[2]!.y < bare.points[2]!.y && left.points[8]!.y > bare.points[8]!.y);
    near(right.points, [...left.points].reverse().map(({ x, y, z }) => ({ x: 9.6 - x, y, z })), 1e-7);
    assert.deepEqual(settled(span), bare);
    // A load on a hold bears on nothing else.
    for (const place of [0, 10]) {
      const held = walked(place);
      near(held.points, bare.points, 1e-7);
      near(held.places, [place === 0 ? span.from : span.to], 1e-12);
    }
  });

  test("draws both sides straight to the holds wherever a heavy load stands", (): void => {
    // Beside 80 kg a cord of 9e-9 kg weighs nothing, so geometry alone gives the place.
    const [count, across]: readonly [number, number] = [9, 8.6];
    const under = (place: number): readonly IAutoMovieVector3[] => settled({
      from: { x: 0, y: 0, z: 0 }, to: { x: across, y: 0, z: 0 }, lengths: new Array<number>(count).fill(1),
      density: 1e-9, stretch: null, bend: 0, gravity: { x: 0, y: -GRAVITY, z: 0 },
      loads: [{ mass: 80, at: place, speed: 0 }],
    }).places;
    // On a point the two sides and the way between the holds are a triangle.
    for (let left: number = 1; left < count; ++left) {
      const right: number = count - left;
      const x: number = (left * left - right * right + across * across) / (2 * across);
      near(under(left), [{ x, y: -Math.sqrt(left * left - x * x), z: 0 }], 1e-7);
    }
    // In the middle of the fifth piece that piece hangs level between two sides of 4 m. This is higher
    // than the straight line between the places on its two ends, which is why a way asks there as well.
    const run: number = (across - 1) / 2;
    const [middle] = under(4.5);
    near([middle!], [{ x: across / 2, y: -Math.sqrt(16 - run * run), z: 0 }], 1e-7);
    assert.ok(middle!.y > under(4)[0]!.y + 0.05 && middle!.y > under(5)[0]!.y + 0.05);
  });

  test("bounds how far a resistance to bending moves it, and scales by its units", (): void => {
    // Four pieces of 1 m over 3.6 m, with 1 N on the outer points and 9 N on the middle one.
    // By symmetry the outer and the inner pieces fall by the angles a and b with
    // cos a + cos b = 1.8, so the rest is the least energy over b alone.
    const rest = (bend: number): readonly IAutoMovieVector3[] => {
      const outer = (b: number): number => Math.acos(1.8 - Math.cos(b));
      const energy = (b: number): number =>
        -11 * Math.sin(outer(b)) - 9 * Math.sin(b) +
        bend * (2 * (1 - Math.cos(outer(b) - b)) + (1 - Math.cos(2 * b)));
      let [low, high]: [number, number] = [0, Math.acos(0.8)];
      for (let round: number = 0; round < 200; ++round) {
        const third: number = (high - low) / 3;
        if (energy(low + third) < energy(high - third)) high -= third;
        else low += third;
      }
      const a: number = outer(low);
      const first: number = Math.cos(a);
      const deep: number = Math.sin(a) + Math.sin(low);
      return [[0, 0], [first, -Math.sin(a)], [1.8, -deep], [3.6 - first, -Math.sin(a)], [3.6, 0]]
        .map(([x, y]) => ({ x: x!, y: y!, z: 0 }));
    };
    const bend: number = 0.05;
    const span: AutoMoviePhysicsCordMechanics.ISpanProps = {
      from: { x: 0, y: 0, z: 0 }, to: { x: 3.6, y: 0, z: 0 }, lengths: [1, 1, 1, 1],
      density: 0.1, stretch: null, bend, gravity: { x: 0, y: -GRAVITY, z: 0 },
      loads: [{ mass: 0.8, at: 2, speed: 0 }],
    };
    const own = settled(span);
    near(own.points, rest(0), 1e-6);
    const moved: number = Math.max(...rest(bend).map((point, index) => apart(point, own.points[index]!)));
    assert.ok(moved > 1e-5 && moved <= own.strays && own.strays < 0.1, `${moved} m against ${own.strays} m`);

    const [l, m, t]: readonly [number, number, number] = [3, 5, 2];
    const soft: AutoMoviePhysicsCordMechanics.ISpanProps = { ...span, stretch: 50 };
    const [plain, scaled] = [settled(soft), settled({
      ...soft, to: { x: 3.6 * l, y: 0, z: 0 }, lengths: soft.lengths.map((length) => length * l),
      density: (0.1 * m) / l, stretch: (50 * m * l) / (t * t), bend: (bend * m * l * l * l) / (t * t),
      gravity: { x: 0, y: (-GRAVITY * l) / (t * t), z: 0 }, loads: [{ mass: 0.8 * m, at: 2 * l, speed: 0 }],
    })];
    near(scaled.points, plain.points.map(({ x, y, z }) => ({ x: x * l, y: y * l, z: z * l })), 1e-7);
    assert.ok(Math.abs(scaled.strays / l - plain.strays) <= 1e-7);
  });

  test("gives the standing state of a moving load beside an open finding", (): void => {
    const { props } = polygon({ ...UNEVEN, frame: LEVEL, stretch: null });
    const moving = AutoMoviePhysicsCordMechanics.settleSpan({
      ...props, loads: props.loads.map((load, index) => index === 1 ? { ...load, speed: -1.4 } : load),
    });
    assert.equal(moving.success, false);
    assert.deepEqual(moving.errors.map(({ kind, severity, value }) => [kind, severity, value]), [["undecided", "error", -1.4]]);
    assert.deepEqual(moving.value, settled(props));
  });

  test("a symmetric coarse taut cord agrees with independent sag and tension at two scales", (): void => {
    for (const scale of [1, 1e-2]) {
      const halfSpan = 0.3 * scale;
      const piece = 0.5 * scale;
      const sag = Math.sqrt(piece * piece - halfSpan * halfSpan);
      const tension = (2 * GRAVITY * piece) / (2 * sag);
      assert.ok(Math.abs(tension - (GRAVITY * piece) / sag) <= 1e-12);
      const props: AutoMoviePhysicsCordMechanics.ISpanProps = {
        from: { x: 0, y: 0, z: 0 }, to: { x: 2 * halfSpan, y: 0, z: 0 },
        lengths: [piece, piece], density: 1e-9 * scale, stretch: null, bend: 0,
        gravity: { x: 0, y: -GRAVITY, z: 0 },
        loads: [{ mass: 2, at: piece, speed: 0 }],
      };
      const result = AutoMoviePhysicsCordMechanics.settleSpan(props);
      assert.equal(result.success, true);
      const { points, places, strays } = result.value;
      assert.equal(strays, 0);
      assert.equal(points.length, 3);
      near(places, [{ x: halfSpan, y: -sag, z: 0 }], 1e-8 * scale);
      near(points, [{ x: 0, y: 0, z: 0 }, { x: halfSpan, y: -sag, z: 0 }, { x: 2 * halfSpan, y: 0, z: 0 }], 1e-8 * scale);
      // Independent force balance at the middle load: each half carries half the weight.
      const weight = 2 * GRAVITY;
      const vertical = tension * (sag / piece);
      assert.ok(Math.abs(2 * vertical - weight) <= 1e-9 * weight);
      const { plain, observed, after, charged, live, stops } = observeWork((work) =>
        AutoMoviePhysicsCordMechanics.settleSpan(props, work));
      assert.deepEqual(observed, plain);
      assert.deepEqual(after, plain);
      assert.equal(live, 0);
      assert.ok(stops.every(([stopped, held]) => stopped && held === 0));
      const passes = (charged["operations"]! - 2 - 1) / 2;
      assert.ok(Number.isInteger(passes) && passes >= 2 && passes <= 32, `${passes} passes`);
      // A moving load reports its input speed separately and leaves the standing rest available.
      const moving = AutoMoviePhysicsCordMechanics.settleSpan({
        ...props, loads: [{ mass: 2, at: piece, speed: -1.4 }],
      });
      assert.equal(moving.success, false);
      assert.deepEqual(moving.errors.map(({ kind, severity, value }) => [kind, severity, value]), [["undecided", "error", -1.4]]);
      assert.deepEqual(moving.value, result.value);
    }
  });

  test("charges its pieces, its loads and each pass over the pieces without changing the rest", (): void => {
    for (const count of [8, 16]) {
      const span: AutoMoviePhysicsCordMechanics.ISpanProps = {
        from: { x: 0, y: 0, z: 0 }, to: { x: 0.9 * count, y: 0, z: 0 }, lengths: new Array<number>(count).fill(1),
        density: 1, stretch: null, bend: 0, gravity: { x: 0, y: -GRAVITY, z: 0 }, loads: [{ mass: 5, at: 2, speed: 0 }],
      };
      const { plain, observed, after, charged, live, stops } = observeWork((work) =>
        AutoMoviePhysicsCordMechanics.settleSpan(span, work));
      assert.ok(plain.success);
      assert.deepEqual(observed, plain);
      assert.deepEqual(after, plain);
      assert.equal(live, 0);
      assert.ok(stops.every(([stopped, held]) => stopped && held === 0));
      // The first charge covers the pieces and the load. Every other one is a whole pass.
      const passes: number = (charged["operations"]! - count - 1) / count;
      assert.ok(Number.isInteger(passes) && passes >= 2, `${passes} passes`);
      // The solver allows 100 rounds of 53 trials. A plain cord needs a few Newton steps.
      assert.ok(passes <= 32, `${passes} passes`);
    }
    // A refused span is read once and never searched.
    const { charged } = observeWork((work) => AutoMoviePhysicsCordMechanics.settleSpan({
      from: { x: 0, y: 0, z: 0 }, to: { x: 1, y: 0, z: 0 }, lengths: [0.5, 0.5],
      density: 1, stretch: null, bend: 0, gravity: { x: 0, y: -GRAVITY, z: 0 }, loads: [],
    }, work));
    assert.deepEqual(charged, { operations: 2 });
  });

  test("has no state without a mass, a slack or a pull", (): void => {
    const span: AutoMoviePhysicsCordMechanics.ISpanProps = {
      from: { x: 0, y: 0, z: 0 }, to: { x: 1, y: 0, z: 0 }, lengths: [1, 1],
      density: 1, stretch: null, bend: 0, gravity: { x: 0, y: -GRAVITY, z: 0 }, loads: [],
    };
    const load: AutoMoviePhysicsCordMechanics.ISpanLoad = { mass: 1, at: 1, speed: 0 };
    assert.equal(settled(span).points.length, 3);
    assert.equal(AutoMoviePhysicsCordMechanics.settleSpan({ ...span, loads: [load, { ...load, mass: null }] }).value, null);
    assert.deepEqual(faults({ ...span, loads: [load, { ...load, mass: null, at: 3, speed: 1 }] }),
      [["missing", "error", 1], ["range", "error", 3]]);
    assert.deepEqual(faults({ ...span, lengths: [0.5, 0.5] }), [["conflict", "error", 1]]);
    assert.deepEqual(faults({ ...span, lengths: [0.4, 0.4], stretch: Infinity }), [["conflict", "error", 0.8]]);
    assert.deepEqual(faults({ ...span, to: { x: 0, y: -1, z: 0 } }), [["conflict", "error", 0]]);
    assert.deepEqual(faults({ ...span, to: { x: 0, y: -3, z: 0 } }), [["conflict", "error", 0], ["conflict", "error", 2]]);
    // A piece of 2 m cannot be pulled straight by one of 0.5 m over 0.5 m.
    assert.deepEqual(faults({ ...span, to: { x: 0.5, y: 0, z: 0 }, lengths: [2, 0.5] }), [["conflict", "error", 2]]);
  });

  test("reports every invalid measurement in input order", (): void => {
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    assert.deepEqual(
      faults({
        from: { x: -Number.MAX_VALUE, y: 0, z: 0 }, to: { x: Number.MAX_VALUE, y: 0, z: 0 },
        lengths: [0], density: 0, stretch: -1, bend: -2, gravity: origin,
        // Without the length of the cord no place on it can be judged.
        loads: [{ mass: -3, at: -4, speed: 0 }],
      }),
      [null, 1, 0, 0, -1, -2, 0, -3].map((value) => ["range", "error", value]),
    );
    const span: AutoMoviePhysicsCordMechanics.ISpanProps = {
      from: origin, to: { x: 1, y: 0, z: 0 }, lengths: [1, 1],
      density: 1, stretch: null, bend: 0, gravity: { x: 0, y: -GRAVITY, z: 0 }, loads: [],
    };
    assert.deepEqual(faults({ ...span, lengths: [Number.MAX_VALUE, Number.MAX_VALUE] }), [["range", "error", null]]);
    assert.deepEqual(faults({ ...span, loads: [1, 1].map((place) => ({ mass: Number.MAX_VALUE, at: place, speed: 0 })) }),
      [["range", "error", null]]);
    assert.deepEqual(faults({ ...span, stretch: Number.MIN_VALUE }), [["range", "error", null]]);
  });
});
