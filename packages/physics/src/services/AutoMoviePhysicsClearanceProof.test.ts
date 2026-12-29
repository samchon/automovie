import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigSolid, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "./AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceProof } from "./AutoMoviePhysicsClearanceProof";

describe("The distance of solids over time", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const ball = (radius: number): AutoMoviePhysicsClearancePreparing.ILink => ({
    parent: -1, line: null,
    solids: [{ kind: "sphere", id: "ball", material: "stone", radius, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }],
  });
  const prepare = (links: readonly AutoMoviePhysicsClearancePreparing.ILink[]): AutoMoviePhysicsClearancePreparing.IPrepared => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links });
    assert.ok(prepared.success);
    return prepared.value;
  };
  /** The second ball stands 0.5 metres beside the straight way of the first one. */
  const pass = (gap: number, speed: number): AutoMoviePhysicsClearanceProof.IAnswer => {
    const answer = AutoMoviePhysicsClearanceProof.prove({
      bodies: prepare([ball(0.1), ball(0.2)]), pairs: [{ type: "apart", a: 0, b: 1, gap }],
      domain: [{ from: 0, to: 2 }], slack: 0.001, resolution: Float64Array.of(0.001), until: "whole", most: 10000,
      place: (at, out) => out.set([speed * ((at[0] ?? 0) - 1), 0, 0, 0, 0, 0, 1, 0, 0.5, 0, 0, 0, 0, 1]),
      vary: (from, to, out) => out.set([speed * ((to[0] ?? 0) - (from[0] ?? 0)), 0, 0, 0, 0, 0]),
    });
    assert.ok(answer.success);
    const [first] = answer.value;
    assert.ok(first);
    return first;
  };

  test("a passage that is wide enough is proven", (): void => {
    const answer = pass(0.19, 4);
    assert.equal(answer.type, "clear");
    assert.ok(answer.least <= 0.2 && answer.least >= 0.189);
    assert.equal(answer.spans.length, 0);
  });

  test("a passage that is too narrow is found at its nearest place, however fast it is", (): void => {
    for (const speed of [4, 400]) {
      const answer = pass(0.25, speed);
      assert.equal(answer.type, "below");
      const [span] = answer.spans;
      assert.ok(span?.worst && Math.abs((span.worst.at[0] ?? 0) - 1) < 0.01);
      assert.ok(Math.abs(span.worst.distance - 0.2) < 0.001);
      // The centres are then 0.55 metres apart, so the ball is 0.2291 metres before the middle.
      assert.ok(Math.abs((span.from[0] ?? 0) - (1 - 0.2291 / speed)) < 0.005);
    }
  });

  test("a pose that is not admitted neither breaks a gap nor proves one", (): void => {
    const ask = (admitted: number, narrow: number = 0): AutoMoviePhysicsClearanceProof.IAnswer | undefined => {
      const answer = AutoMoviePhysicsClearanceProof.prove({
        bodies: prepare([ball(0.1), ball(0.2)]), pairs: [{ type: "apart", a: 0, b: 1, gap: 0.25 }],
        domain: [{ from: 0, to: 2 }], slack: 0.001, resolution: Float64Array.of(0.001), until: "whole", most: 10000,
        place: (at, out) => out.set([4 * ((at[0] ?? 0) - 1), 0, 0, 0, 0, 0, 1, 0, 0.5, 0, 0, 0, 0, 1]),
        vary: (from, to, out) => out.set([4 * ((to[0] ?? 0) - (from[0] ?? 0)), 0, 0, 0, 0, 0]),
        empty: (from, to) => (from[0] ?? 0) >= admitted || (to[0] ?? 0) - (from[0] ?? 0) < narrow,
      });
      assert.ok(answer.success);
      return answer.value[0];
    };
    // The balls come too near between 0.94 and 1.06.
    assert.equal(ask(2)?.type, "below");
    assert.equal(ask(0.5)?.type, "clear");
    assert.equal(ask(0)?.type, "undecided");
    // Only the halves show that nothing is admitted. The whole has said nothing until then.
    assert.equal(ask(3, 2)?.type, "undecided");
    assert.deepEqual(ask(3, 2)?.spans, []);
  });

  test("a motion without a bound is not tested", (): void => {
    const answer = AutoMoviePhysicsClearanceProof.prove({
      bodies: prepare([ball(0.1), ball(0.2)]), pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
      domain: [{ from: 0, to: 1 }], slack: 0.001, resolution: Float64Array.of(0.001), until: "whole", most: 100,
      place: (_, out) => out.set([5, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]),
      vary: (_from, _to, out) => out.fill(Infinity),
    });
    assert.ok(answer.success);
    assert.equal(answer.value[0]?.type, "untested");
  });

  // From here on the poses lie in one plane: a link stands at x, y and is turned about z.
  type Place = readonly [x: number, y: number, angle: number];
  const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const lay = (out: Float64Array, places: readonly Place[]): void =>
    out.set(places.flatMap(([x, y, angle]) => [x, y, 0, 0, 0, Math.sin(angle / 2), Math.cos(angle / 2)]));
  const at = (x: number, y: number, rotation: IAutoMovieQuaternion = still): { position: IAutoMovieVector3; rotation: IAutoMovieQuaternion } =>
    ({ position: { x, y, z: 0 }, rotation });
  /** Turns the own axis of a rod from y to x. */
  const LEVEL: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
  const rod = (radius: number, from: number, to: number): IAutoMovieRigSolid =>
    ({ kind: "capsule", id: "rod", material: "stone", radius, halfLength: (to - from) / 2, transform: at((from + to) / 2, 0, LEVEL) });
  const sphere = (radius: number, x: number = 0, y: number = 0): IAutoMovieRigSolid => ({ kind: "sphere", id: "ball", material: "stone", radius, transform: at(x, y) });
  const block = (x: number, y: number, z: number): IAutoMovieRigSolid => ({ kind: "box", id: "block", material: "stone", halfExtents: { x, y, z }, transform: at(0, 0) });
  const link = (solids: readonly IAutoMovieRigSolid[], parent: number = -1, line: IAutoMovieVector3 | null = null): AutoMoviePhysicsClearancePreparing.ILink => ({ parent, line, solids });
  const ask = (props: AutoMoviePhysicsClearanceProof.IProps): readonly AutoMoviePhysicsClearanceProof.IAnswer[] => {
    const answer = AutoMoviePhysicsClearanceProof.prove(props);
    assert.ok(answer.success);
    return answer.value;
  };
  const one = (props: AutoMoviePhysicsClearanceProof.IProps): AutoMoviePhysicsClearanceProof.IAnswer => {
    const [first] = ask(props);
    assert.ok(first);
    return first;
  };
  /** One movement over a second or more, with how many poses it took. */
  const film = (
    links: readonly AutoMoviePhysicsClearancePreparing.ILink[], gap: number, to: number,
    pose: (time: number) => readonly Place[], move: (time: number) => readonly number[],
    more: Partial<AutoMoviePhysicsClearanceProof.IProps> = {},
  ): { readonly answer: AutoMoviePhysicsClearanceProof.IAnswer; readonly poses: number } => {
    let poses: number = 0;
    const answer = one({
      bodies: prepare(links), pairs: [{ type: "apart", a: links.length - 2, b: links.length - 1, gap }], domain: [{ from: 0, to }], slack: 0.001,
      resolution: Float64Array.of(0.001), until: "whole", most: 100000,
      place: (time, out) => {
        poses += 1;
        lay(out, pose(time[0] ?? 0));
      },
      vary: (from, until, out) => out.set(move((until[0] ?? 0) - (from[0] ?? 0))), ...more,
    });
    return { answer, poses };
  };

  /** A rod of 1 metre turns by half a round about its end. A ball stands 1.2 metres from the axis. */
  const sweep = (gap: number, scale: number = 1, carrier: (time: number) => number = () => 0, ride: number = 0): ReturnType<typeof film> =>
    film(
      [link([]), link([rod(0.05 * scale, 0.05 * scale, scale)], 0, Z), link([sphere(0.1 * scale)], 0)], gap * scale, 1,
      (time) => [[carrier(time), 0, 0], [carrier(time), 0, Math.PI * (time - 0.5)], [carrier(time) + 1.2 * scale, 0, 0]],
      (time) => [ride * time, 0, 0, 0, Math.PI * time, 0, 0, 0, 0], { slack: 0.001 * scale },
    );

  test("bounds moving affine capsule enclosures after path edits and undo", () => {
    const bodies = () => {
      const center = { x: 0, y: 0, z: 0 };
      // A unit ball enclosed by the cube has support excess sqrt(3) - 1.
      return prepare([ball(0.1), link([{
        kind: "hull", id: "crown", material: "stone", transform: at(0, 0),
        points: [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => ({ x, y, z })))),
        affineCapsule: { a: center, b: center, radii: { x: 1, y: 1, z: 1 }, excess: 0.75 },
      }])]);
    };
    const shared = bodies();
    for (const [height, expected] of [
      [2, "clear"], [0.95, "undecided"], [0, "below"], [0.95, "undecided"], [2, "clear"],
    ] as const) {
      const cross = (prepared: AutoMoviePhysicsClearancePreparing.IPrepared) => {
        let poses = 0;
        const answer = one({
          bodies: prepared,
          pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
          domain: [{ from: 0, to: 1 }],
          slack: 0.001, resolution: Float64Array.of(1 / 32), until: "whole", most: 65,
          place: (time, out) => {
            ++poses;
            lay(out, [[4 * time[0]! - 2, height, 0], [0, 0, 0]]);
          },
          vary: (from, to, out) => out.set([4 * (to[0]! - from[0]!), 0, 0, 0, 0, 0]),
        });
        return { answer, poses };
      };
      const actual = cross(shared);
      assert.deepEqual(actual, cross(bodies()));
      assert.equal(actual.answer.type, expected);
      assert.ok(actual.poses <= 65);
      if (expected === "clear") assert.deepEqual(actual.answer.spans, []);
      else if (expected === "undecided") {
        assert.ok(actual.answer.spans.length > 0);
        assert.ok(actual.answer.spans.every((span) => span.worst === null));
      } else {
        const breach = actual.answer.spans.find((span) => span.worst !== null)?.worst;
        assert.ok(breach && breach.distance < 0 && Math.abs(4 * breach.at[0]! - 2) < 1.1);
      }
    }
  });

  test("a rod that turns past a ball comes as near as their sizes say", (): void => {
    assert.equal(sweep(0.047).answer.type, "clear");
    const { answer } = sweep(0.053);
    assert.equal(answer.type, "below");
    const [span] = answer.spans;
    assert.ok(span?.worst && Math.abs(span.worst.distance - 0.05) < 1e-3 && Math.abs((span.worst.at[0] ?? 0) - 0.5) < 0.02);
    assert.ok(Math.abs(span.worst.normal.x - 1) < 0.01);
    assert.ok(answer.least <= 0.05 && answer.least >= 0.048);
  });

  test("a carrier of both changes neither the answer nor the number of poses", (): void => {
    const [resting, moved] = [sweep(0.047), sweep(0.047, 1, (time) => 50 * time * time * time - 20 * time, 170)];
    assert.equal(moved.answer.type, resting.answer.type);
    assert.equal(moved.poses, resting.poses);
  });

  test("all lengths a hundred times as large or as small give the same answer in as many poses", (): void => {
    for (const gap of [0.047, 0.053]) {
      const first = sweep(gap);
      for (const scale of [0.01, 100]) {
        const other = sweep(gap, scale);
        assert.equal(other.answer.type, first.answer.type);
        assert.ok(Math.abs(other.poses - first.poses) <= 2);
        assert.ok(Math.abs(other.answer.least / scale - first.answer.least) < 1e-9);
      }
    }
  });

  test("a grain that flies through a thin plate is found at its second", (): void => {
    for (const crossing of [0.1234567, 0.5, 0.87654]) {
      const { answer } = film(
        [link([sphere(0.0005)]), link([block(0.0005, 1, 1)])], 0, 1,
        (time) => [[10 * (time - crossing), 0.3, 0], [0, 0, 0]], (time) => [10 * time, 0, 0, 0, 0, 0], { slack: 0.0002, resolution: Float64Array.of(1e-5) },
      );
      assert.equal(answer.type, "below");
      assert.ok(Math.abs((answer.spans[0]?.worst?.at[0] ?? 0) - crossing) < 1e-4);
    }
  });

  test("the first touch of a fall comes at the second of the formula, and all before it is proven", (): void => {
    for (const [height, radius] of [[1, 0.1], [5, 0.02], [0.3, 0.25]] as const) {
      const { answer } = film(
        [link([sphere(radius)]), link([block(3, 0.5, 3)])], 0, 1.5,
        (time) => [[0, height - 4.905 * time * time, 0], [0, -0.5, 0]], () => [],
        { until: "first", vary: (from, to, out) => out.set([4.905 * ((to[0] ?? 0) ** 2 - (from[0] ?? 0) ** 2), 0, 0, 0, 0, 0]) },
      );
      const touch: number = Math.sqrt((height - radius) / 4.905);
      const [span] = answer.spans;
      assert.equal(answer.spans.length, 1);
      assert.ok(span?.worst && (span.from[0] ?? 0) >= touch - 0.001 && (span.worst.at[0] ?? 9) <= Math.sqrt((height - radius + 0.001) / 4.905) + 0.001);
      assert.ok(Math.abs(span.worst.normal.y + 1) < 1e-9);
      assert.equal(answer.least, -Infinity);
    }
  });

  test("a box that tumbles lands on the corner that is lowest", (): void => {
    const [spin, start, height] = [5, 0.4, 2];
    const lowest = (time: number): number =>
      height - 4.905 * time * time - 0.1 * Math.abs(Math.sin(start + spin * time)) - 0.2 * Math.abs(Math.cos(start + spin * time));
    let landing: number = 0;
    while (lowest(landing) > 0) landing += 1e-5;
    const { answer } = film(
      [link([block(0.2, 0.1, 0.1)]), link([block(3, 0.5, 3)])], 0, 1,
      (time) => [[0, height - 4.905 * time * time, start + spin * time + Math.PI / 2], [0, -0.5, 0]], () => [],
      { until: "first", vary: (from, to, out) => out.set([4.905 * ((to[0] ?? 0) ** 2 - (from[0] ?? 0) ** 2), spin * ((to[0] ?? 0) - (from[0] ?? 0)), 0, 0, 0, 0]) },
    );
    assert.ok(Math.abs((answer.spans[0]?.worst?.at[0] ?? 0) - landing) < 0.002);
  });

  /** Where a rate that is positive at `from` and negative at `to`, with one change of sign between them, is 0. */
  const turningPoint = (rate: (time: number) => number, from: number, to: number): number => {
    assert.ok(rate(from) > 0 && rate(to) < 0);
    let [low, high]: [number, number] = [from, to];
    for (let round: number = 0; round < 60; ++round) {
      const middle: number = (low + high) / 2;
      if (rate(middle) > 0) low = middle;
      else high = middle;
    }
    return low;
  };

  test("an arm that slides after it has turned is nearest at the end, or where its tip turns back", (): void => {
    // The tip is r = 1 + 2 t metres from the axis at the angle u = 1.2 - t, so x = r cos u and x' = 2 cos u + r sin u.
    const x = (time: number): number => (1 + 2 * time) * Math.cos(1.2 - time);
    // Until t = 1 both terms are positive, so x is greatest at the end: 3 cos 0.2.
    // From t = 1.2 on x'' = 4 sin u - r cos u is negative, so x' falls from 2 to 2 cos 0.8 - 5 sin 0.8 and x has one greatest value between.
    const back: number = turningPoint((time) => 2 * Math.cos(1.2 - time) + (1 + 2 * time) * Math.sin(1.2 - time), 1.2, 2);
    assert.ok(back > 1.2 && back < 2 && x(back) > Math.max(x(1), x(2)));
    for (const [until, nearest, wall] of [[1, 1, 3.4], [2, back, 4]] as const) {
      const least: number = wall - 0.05 - x(nearest);
      const ask = (gap: number): AutoMoviePhysicsClearanceProof.IAnswer => film(
        [link([sphere(0.05)]), link([block(0.1, 5, 1)])], gap, until,
        (time) => [[x(time), (1 + 2 * time) * Math.sin(1.2 - time), 1.2 - time], [wall + 0.1, 0, 0]],
        (time) => [2 * time, time, 1 + 2 * until, 0, 0, 0],
      ).answer;
      assert.equal(ask(least - 0.002).type, "clear");
      const missed = ask(least + 0.002);
      assert.equal(missed.type, "below");
      const worst = missed.spans.flatMap((span) => span.worst === null ? [] : [span.worst]).reduce((a, b) => b.distance < a.distance ? b : a);
      assert.ok(worst.distance >= least - 1e-9 && worst.distance <= least + 0.001, `read ${worst.distance} of ${least}`);
      // The place that was read has the distance that the formula gives there.
      assert.ok(Math.abs(worst.distance - (wall - 0.05 - x(worst.at[0]!))) < 1e-9);
      assert.ok(missed.least <= least + 1e-9);
    }
  });

  /** Two rods of 0.3 and 0.25 metres with a joint between them, which goes past the edge of a block. */
  const first = (time: number): number => -1.2 + 1.1 * time;
  const second = (time: number): number => first(time) + 0.4 + 1.3 * time * time;
  const joint = (time: number): readonly [number, number] => [0.3 * Math.cos(first(time)), 0.3 * Math.sin(first(time))];
  const bent = (which: number, gap: number, rates: boolean): ReturnType<typeof film> => film(
    [link([rod(0.04, 0, 0.3)], -1, Z), link([rod(0.03, 0, 0.25)], 0, Z), link([block(0.2, 0.3, 0.5)])], gap, 1,
    (time) => [[0, 0, first(time)], [...joint(time), second(time)], [0.68, -0.35, 0]], () => [], {
      pairs: [{ type: "apart", a: which, b: 2, gap }],
      vary: (from, to, out) => out.set([0, 1.1 * ((to[0] ?? 0) - (from[0] ?? 0)), 0, 0, 1.3 * ((to[0] ?? 0) ** 2 - (from[0] ?? 0) ** 2), 0, 0, 0, 0]),
      ...(rates ? { bend: (_from: number, to: number, out: Float64Array): void => out.set([0, 0, 1.1, 0, 0, 0, 2.6 * to, 2.6, 0, 0, 0, 0]) } : {}),
    },
  );

  test("a bent chain past the edge of a block, with and without speeds", (): void => {
    // The block fills x > 0.48 and y < -0.05, so its edge is the point (0.48, -0.05) of the plane, 0.4826 metres from the axis at the angle
    // atan(-0.05 / 0.48) = -0.104. The first rod is 0.3 long and passes that angle, so no point of it comes nearer than its tip does there.
    const edge: number = Math.atan2(-0.05, 0.48);
    assert.ok(first(0) < edge && first(1) > edge);
    const lengthwise: number = Math.hypot(0.48, 0.05) - 0.3 - 0.04;

    // No point of the second rod lies further along x than its joint or its tip, so it goes into the block by no more than the tip goes past 0.48.
    // The tip goes on along x while 0.33 sin a + 0.25 b' sin b is negative. Where b is negative both terms are, and behind that both rise.
    const back: number = turningPoint((time) => -0.33 * Math.sin(first(time)) - 0.25 * (1.1 + 2.6 * time) * Math.sin(second(time)), 0, 1);
    const [x, y]: readonly number[] = [0, 1].map((axis) => joint(back)[axis]! + 0.25 * [Math.cos, Math.sin][axis]!(second(back)));
    // Up, out over the edge, the way is longer than back along x.
    assert.ok(x! > 0.48 && -0.05 - y! > x! - 0.48);
    const across: number = 0.48 - x! - 0.03;

    for (const [which, value, second] of [[0, lengthwise, (edge + 1.2) / 1.1], [1, across, back]] as const) {
      const answers = (gap: number): readonly AutoMoviePhysicsClearanceProof.IAnswer[] => {
        const [plain, sharp] = [bent(which, gap, false), bent(which, gap, true)];
        assert.ok(sharp.poses <= plain.poses);
        return [plain.answer, sharp.answer];
      };
      for (const { type, least } of [...answers(value - 0.003), ...answers(value)]) {
        assert.equal(type, "clear");
        assert.ok(least <= value + 1e-4);
      }
      for (const { type, least, spans } of answers(value + 0.003)) {
        assert.equal(type, "below");
        assert.ok(least <= value + 1e-4);
        const worst = spans.flatMap((span) => span.worst === null ? [] : [span.worst]).reduce((a, b) => b.distance < a.distance ? b : a);
        assert.ok(worst.distance >= value - 1e-9 && worst.distance <= value + 0.001, `read ${worst.distance} of ${value}`);
        assert.ok(Math.abs(worst.at[0]! - second) < 0.1, `at ${worst.at[0]} for ${second}`);
      }
    }
  });

  test("two flat sides that slide along each other need fewer poses when speeds are known", (): void => {
    const slide = (rates: boolean, gap: number): ReturnType<typeof film> => film(
      [link([block(0.1, 0.1, 0.1)]), link([block(2, 0.1, 1)])], gap, 1, (time) => [[time - 0.5, 0.2, 0], [0, 0, 0]], (time) => [time, 0, 0, 0, 0, 0],
      rates ? { bend: (_from, _to, out) => out.set([1, 0, 0, 0, 0, 0, 0, 0]) } : {},
    );
    // The sides touch all the time.
    for (const [gap, type] of [[0, "clear"], [-0.01, "clear"], [0.01, "below"]] as const) {
      const [plain, sharp] = [slide(false, gap), slide(true, gap)];
      assert.deepEqual([plain.answer.type, sharp.answer.type], [type, type]);
      // Known speeds tell that both sides stay level, and a bound on the way alone does not.
      if (gap === 0) assert.ok(sharp.poses < plain.poses);
    }
  });

  test("two sliding boxes have disjoint times of overlap along different axes", (): void => {
    // The centres are offset along z even at closest approach. Projecting along
    // their difference there does not separate the tall boxes.
    const slide = (sum: number) => {
      let poses = 0;
      const answer = one({
        bodies: prepare([link([block(0.5, 0.5, 5)]), link([block(0.5, 0.5, 5)])]),
        pairs: [{ type: "apart", a: 0, b: 1, gap: 0.1 }],
        domain: [{ from: 0, to: 1 }], slack: 0.001, resolution: Float64Array.of(0.001), until: "whole", most: 1000,
        place: (time, out) => {
          ++poses;
          const x = 8 * time[0]! - 3;
          out.set([0, 0, 0, 0, 0, 0, 1, x, sum - x, 3, 0, 0, 0, 1]);
        },
        vary: (from, to, out) => out.set([0, 0, 0, 8 * Math.SQRT2 * (to[0]! - from[0]!), 0, 0]),
        bend: (_from, _to, out) => out.set([0, 0, 0, 0, 8 * Math.SQRT2, 0, 0, 0]),
      });
      return { poses, answer: answer.type };
    };
    assert.deepEqual(slide(2.4), { poses: 2, answer: "clear" });
    const hit = slide(2);
    assert.equal(hit.answer, "below");
    assert.ok(hit.poses > 2);
  });

  test("when the poses are used up it is undecided and says where", (): void => {
    const { answer } = film(
      [link([sphere(0.1)]), link([sphere(0.1)])], 0, 1, (time) => [[4 * time - 2, 0.25, 0], [0, 0, 0]], (time) => [4 * time, 0, 0, 0, 0, 0], { most: 3 },
    );
    assert.equal(answer.type, "undecided");
    assert.ok(answer.spans.length > 0 && answer.reason !== null);
    assert.equal(answer.least, -Infinity);
  });

  test("answers stand in the order of the pairs, and a bare link is named", (): void => {
    const bodies = prepare([link([sphere(0.1)]), link([sphere(0.1)]), link([sphere(0.2)]), link([])]);
    const pairs: readonly AutoMoviePhysicsClearanceProof.IPair[] = [
      { type: "apart", a: 0, b: 1, gap: 0.05 }, { type: "apart", a: 0, b: 2, gap: 0 }, { type: "apart", a: 0, b: 3, gap: 0 }, { type: "apart", a: 1, b: 2, gap: 0 },
    ];
    const answers = (list: readonly AutoMoviePhysicsClearanceProof.IPair[]): readonly AutoMoviePhysicsClearanceProof.IAnswer[] => ask({
      bodies, pairs: list, domain: [{ from: 0, to: 1 }], slack: 0.001, resolution: Float64Array.of(0.001), until: "whole", most: 10000,
      place: (time, out) => lay(out, [[2 * (time[0] ?? 0) - 1, 0, 0], [0, 0.3, 0], [0, -0.2, 0], [0, 0, 0]]),
      vary: (from, to, out) => out.set([2 * ((to[0] ?? 0) - (from[0] ?? 0)), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
    });
    const straight = answers(pairs);
    assert.deepEqual(straight.map(({ type }) => type), ["clear", "below", "untested", "clear"]);
    assert.match(straight[2]?.reason ?? "", /3/);
    assert.deepEqual(answers([...pairs].reverse()).map(({ pair, ...rest }) => ({ ...rest, pair: 3 - pair })).reverse(), straight);
  });

  test("a ball on an arm stays inside a box until its angle takes it to the wall", (): void => {
    // The ball reaches 0.5 sin(angle) + 0.1, and the wall is at 0.4.
    for (const [until, type] of [[Math.asin(0.6) - 0.01, "clear"], [Math.asin(0.6) + 0.01, "below"]] as const) {
      const { answer } = film(
        [link([sphere(0.1, 0, -0.5)], -1, Z), link([block(0.4, 1, 1)])], 0, until, (time) => [[0, 0, time], [0, 0, 0]], (time) => [0, time, 0, 0, 0, 0],
        { pairs: [{ type: "inside", a: 0, b: 1, gap: 0 }] },
      );
      assert.equal(answer.type, type);
      if (type === "below") assert.ok(Math.abs((answer.spans[0]?.worst?.normal.x ?? 0) - 1) < 1e-9);
    }
  });

  test("a surface of triangles is no less a wall than a solid", (): void => {
    const corners: readonly number[] = [-0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, -0.5, -0.5, 0.5, -0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5, -0.5, -0.5, -0.5, -0.5, -0.5];
    const shell = (closed: boolean): IAutoMovieRigSolid => ({
      kind: "mesh", id: "shell", material: "stone", closed, transform: at(0, 0), positions: Float64Array.from(corners),
      indices: Uint32Array.of(0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 2, 6, 7, 2, 7, 3, 1, 5, 6, 1, 6, 2, 3, 7, 4, 3, 4, 0),
    });
    const fall = (solid: IAutoMovieRigSolid, gap: number, stone: IAutoMovieRigSolid = sphere(0.1)): AutoMoviePhysicsClearanceProof.IAnswer =>
      film([link([stone]), link([solid])], gap, 1, (time) => [[time - 0.5, 0.7 - 0.05 * time, 0], [0, 0, 0]], (time) => [Math.hypot(1, 0.05) * time, 0, 0, 0, 0, 0]).answer;
    // At the end of the way the ball is 0.05 above the shell.
    for (const [gap, type] of [[0.047, "clear"], [0.053, "below"]] as const)
      for (const solid of [block(0.5, 0.5, 0.5), shell(true), shell(false)]) assert.equal(fall(solid, gap).type, type);
    // Without a radius nothing tells a passage through an open surface from a touch.
    const open = fall(shell(false), 0, block(0.1, 0.1, 0.1));
    assert.equal(open.type, "untested");
    assert.match(open.reason ?? "", /shell/);
    // A flat block stands 0.03 deep in one side or in the opposite one. A gap that admits 0.01 of it is broken, and no answer may promise less depth.
    const sink = (solid: IAutoMovieRigSolid, side: number, gap: number): AutoMoviePhysicsClearanceProof.IAnswer =>
      film([link([block(0.1, 0.1, 0.1)]), link([solid])], gap, 1, (time) => [[0.002 * time, 0.57 * side, 0], [0, 0, 0]], (time) => [0.002 * time, 0, 0, 0, 0, 0]).answer;
    for (const solid of [block(0.5, 0.5, 0.5), shell(true)])
      for (const side of [1, -1]) {
        assert.equal(sink(solid, side, -0.01).type, "below");
        assert.equal(sink(solid, side, -0.05).type, "clear");
        assert.ok(sink(solid, side, -0.05).least <= -0.03 + 1e-9);
      }
  });

  test("a round solid that turns in its own axis is as near as at rest", (): void => {
    // A drum of radius 0.1 turns 1000 radians in a second, or not at all, beside a wall at 0.12.
    const drum: IAutoMovieRigSolid = {
      kind: "cylinder", id: "drum", material: "stone", radius: 0.1, halfLength: 0.05,
      transform: at(0, 0, { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }),
    };
    const spin = (gap: number, along: number, rate: number = 1000): ReturnType<typeof film> => film(
      [link([drum], -1, Z), link([block(0.1, 3, 1)])], gap, 1, (time) => [[0, along * time, rate * time], [0.22, 0, 0]], (time) => [along * time, rate * time, 0, 0, 0, 0],
      { bend: (_from, _to, out) => out.set([along, 0, rate, 0, 0, 0, 0, 0]) },
    );
    for (const along of [0, 1]) {
      assert.equal(spin(0.015, along).answer.type, "clear");
      assert.equal(spin(0.015, along).poses, spin(0.015, along, 0).poses);
      assert.equal(spin(0.025, along).answer.type, "below");
      // Identical drum motion without a turning axis (`line: null`) cannot certify axial symmetry
      // and must retain full spin (strictly more poses than the axial control).
      const unaligned = film(
        [link([drum], -1, null), link([block(0.1, 3, 1)])],
        0.015,
        1,
        (time) => [[0, along * time, 1000 * time], [0.22, 0, 0]],
        (time) => [along * time, 1000 * time, 0, 0, 0, 0],
        { bend: (_from, _to, out) => out.set([along, 0, 1000, 0, 0, 0, 0, 0]) },
      );
      assert.ok(unaligned.poses > spin(0.015, along).poses);
    }
  });

  /** Heights over a square of 4 metres, with this many samples along x and along z. */
  const relief = (columns: number, rows: number, height: (x: number, z: number) => number): IAutoMovieRigSolid => {
    const [spacingX, spacingZ]: readonly [number, number] = [4 / (columns - 1), 4 / (rows - 1)];
    return {
      kind: "terrain", id: "ground", material: "earth",
      ground: {
        kind: "ground", spaceId: "field", surfaceId: "field", key: "field", holes: [], boundary: [{ x: -2, z: -2 }, { x: 2, z: -2 }, { x: 2, z: 2 }, { x: -2, z: 2 }],
        rule: {
          kind: "heightfield", originX: -2, originZ: -2, spacingX, spacingZ, columns, rows,
          samples: Array.from({ length: columns * rows }, (_, index) => height((index % columns) * spacingX - 2, Math.floor(index / columns) * spacingZ - 2)),
        },
      },
    };
  };

  test("a ball along a slope of heights keeps its distance", (): void => {
    const steep: number = Math.hypot(0.5, 1);
    for (const [gap, type] of [[0.047, "clear"], [0.053, "below"]] as const) {
      const { answer } = film(
        [link([sphere(0.1)]), link([relief(5, 5, (x) => 0.5 * x)])], gap, 1,
        (time) => [[2 * time - 1, 0.5 * (2 * time - 1) + 0.15 * steep, 0], [0, 0, 0]], (time) => [2 * steep * time, 0, 0, 0, 0, 0],
      );
      assert.equal(answer.type, type);
    }
  });

  test("a block that rests on a ridge is no deeper than the ridge stands out", (): void => {
    // The ridge runs along z at the height 0.5 and has no corner under the block. It stands 0.01 into it.
    const rest = (gap: number): AutoMoviePhysicsClearanceProof.IAnswer => film(
      [link([block(0.2, 0.1, 0.2)]), link([relief(3, 2, (x) => 0.5 - 0.25 * Math.abs(x))])], gap, 1, () => [[0, 0.59, 0], [0, 0, 0]], () => [0, 0, 0, 0, 0, 0],
    ).answer;
    assert.equal(rest(-0.02).type, "clear");
    assert.notEqual(rest(-0.005).type, "clear");
  });

  /** An arm of two parts of 1 metre each. A ball of 0.05 is at its tip. */
  const reach = (gap: number, bend: readonly [number, number], more: Partial<AutoMoviePhysicsClearanceProof.IProps> = {}): AutoMoviePhysicsClearanceProof.IAnswer => one({
    bodies: prepare([link([], -1, Z), link([sphere(0.05, 1)], 0, Z), link([sphere(0.1)])]), pairs: [{ type: "apart", a: 1, b: 2, gap }],
    domain: [{ from: -0.5, to: 0.7 }, { from: bend[0], to: bend[1] }], slack: 0.001, resolution: Float64Array.of(0.001, 0.001), until: "whole", most: 100000,
    place: (q, out) => lay(out, [[0, 0, q[0] ?? 0], [Math.cos(q[0] ?? 0), Math.sin(q[0] ?? 0), (q[0] ?? 0) + (q[1] ?? 0)], [2.3, 0, 0]]),
    vary: (from, to, out) => out.set([0, (to[0] ?? 0) - (from[0] ?? 0), 0, 0, (to[1] ?? 0) - (from[1] ?? 0), 0, 0, 0, 0]), ...more,
  });

  test("over the ranges of two joints the least distance is that of the stretched arm", (): void => {
    assert.equal(reach(0.147, [-0.4, 0.6]).type, "clear");
    const answer = reach(0.153, [-0.4, 0.6]);
    assert.equal(answer.type, "below");
    const worst = answer.spans.flatMap((span) => span.worst === null ? [] : [span.worst]).reduce((least, next) => next.distance < least.distance ? next : least);
    assert.ok(Math.abs(worst.distance - 0.15) < 2e-3 && Math.abs(worst.at[0] ?? 1) < 0.1 && Math.abs(worst.at[1] ?? 1) < 0.1);
    // Bent by 0.5 at least, the tip reaches the third side of a triangle.
    const third: number = 2.3 - 2 * Math.cos(0.25) - 0.15;
    assert.equal(reach(third - 0.003, [0.5, 1]).type, "clear");
    assert.equal(reach(third + 0.003, [0.5, 1]).type, "below");
  });

  test("a common translation cannot hide a breach at the far end of a slide", (): void => {
    const bodies = prepare([ball(0.055), ball(0.055)]);
    const d = 0.1201171875, h = 1 / 1024;
    const { sin, cos } = AutoMovieGeometryMath;
    for (const x of [0, 1099511627776]) for (const turn of [0, 0.001]) for (const gap of [0.0093, 0.0092]) {
      let poses = 0;
      const answer = one({
        bodies, pairs: [{ type: "apart", a: 0, b: 1, gap }],
        domain: [{ from: -h, to: h }, { from: -turn, to: turn }],
        resolution: Float64Array.of(h / 64, h / 64), slack: 0.0001, until: "whole", most: 256,
        place: (q, out) => {
          ++poses;
          out.set([
            x + q[0]!, 0, 0, 0, 0, 0, 1, x + d, 0, 0, 0, 0, sin(q[1]! / 2), cos(q[1]! / 2),
          ]);
        },
        vary: (from, to, out) => out.set([
          (x + to[0]!) - (x + from[0]!), 0, 0, 0, to[1]! - from[1]!, 0,
        ]),
      });
      assert.equal(answer.type, gap > 0.0092 ? "below" : "clear");
      if (gap > 0.0092) assert.ok(answer.least < 0.0092);
      assert.ok(poses > 0 && poses <= 256);
    }
  });

  test("the projected travel of two hinges proves the tip stays 20 mm from the wall", (): void => {
    const bodies = prepare([link([], -1, Z), link([sphere(0.05, 0.4)], 0, Z), link([block(0.1, 3, 3)])]);
    const radian = Math.PI / 180;
    const count = (slack: number, gap: number): number => {
      let poses = 0;
      const answer = one({
        bodies, pairs: [{ type: "apart", a: 1, b: 2, gap }],
        domain: [{ from: -60 * radian, to: 50 * radian }, { from: -60 * radian, to: 70 * radian }],
        slack, resolution: Float64Array.of(slack / 4, slack / 4), until: "whole", most: 12000,
        place: (q, out) => {
          ++poses;
          const a = q[0]!, b = q[1]!;
          const { sin, cos } = AutoMovieGeometryMath;
          out.set([
            0, 0, 0, 0, 0, sin(a / 2), cos(a / 2),
            0.5 * cos(a), 0.5 * sin(a), 0, 0, 0, sin((a + b) / 2), cos((a + b) / 2),
            1.07, 0, 0, 0, 0, 0, 1,
          ]);
        },
        vary: (from, to, out) => out.set([0, to[0]! - from[0]!, 0, 0, to[1]! - from[1]!, 0, 0, 0, 0]),
      });
      assert.equal(answer.type, gap > 0.02 ? "below" : "clear");
      assert.ok(answer.least <= 0.02 + Number.EPSILON && answer.least >= 0.02 - slack);
      return poses;
    };
    const counts = [0.001, 0.0005, 0.00025].map((slack) => count(slack, 0.02));
    assert.ok(counts[0]! > 0 && counts[2]! < 1000, String(counts));
    assert.ok(counts.slice(1).every((poses, index) => poses < 1.2 * counts[index]!), String(counts));
    assert.ok(count(0.0005, 0.025) < 1000);
  });

  test("boxes without an admitted pose are left out", (): void => {
    // The sum of both joints stays above 0.5, so the arm is never straight.
    const sum = { empty: (_from: Float64Array, to: Float64Array): boolean => (to[0] ?? 0) + (to[1] ?? 0) < 0.5 };
    assert.equal(reach(0.153, [-0.4, 0.6], sum).type, "clear");
    const none = reach(0.153, [-0.4, 0.6], { empty: () => true });
    assert.equal(none.type, "undecided");
    assert.equal(none.spans.length, 0);
  });

  test("a closed loop leaves only the poses that it can have", (): void => {
    // A slider follows the x of a pin on a crank of 1 metre whose angle runs from 0.5 to 1.5.
    const away = (closed: boolean, from: number = 0, more: Partial<AutoMoviePhysicsClearanceProof.IProps> = {}): AutoMoviePhysicsClearanceProof.IAnswer => one({
      bodies: prepare([link([], -1, Z), link([sphere(0.05)]), link([sphere(0.05)])]), pairs: [{ type: "apart", a: 1, b: 2, gap: 0.3 }],
      domain: [{ from: 0.5, to: 1.5 }, { from, to: 1.2 }], slack: 0.001, resolution: Float64Array.of(0.0001, 0.0001), until: "whole", most: 200000,
      place: (q, out) => lay(out, [[0, 0, q[0] ?? 0], [q[1] ?? 0, 0, 0], [1.4, 0, 0]]),
      vary: (from, to, out) => out.set([0, (to[0] ?? 0) - (from[0] ?? 0), 0, (to[1] ?? 0) - (from[1] ?? 0), 0, 0, 0, 0, 0]),
      ...(closed ? { closed: [{
        type: "measured", a: 0, b: 1, gap: 0, ballA: { centre: { x: 1, y: 0, z: 0 }, radius: 0 }, ballB: { centre: { x: 0, y: 0, z: 0 }, radius: 0 },
        read: (places) => Math.abs((places[7] ?? 0) - Math.cos(2 * Math.atan2(places[5] ?? 0, places[6] ?? 1))),
      }] } : {}), ...more,
    });
    // The pin comes to cos 0.5 = 0.878 at most, and there 0.422 are left.
    assert.equal(away(false).type, "below");
    assert.equal(away(true).type, "clear");
    const asked: number[] = [];
    const closing = away(true, 0, { close: (q, open) => {
      asked.push(open);
      return Float64Array.of(q[0] ?? 0, Math.cos(q[0] ?? 0));
    } });
    assert.deepEqual([closing.type, closing.reason], ["clear", null]);
    // A loop counts as closed within a tenth of the slack, and who closes it hears that number.
    assert.ok(asked.every((open) => Math.abs(open - 0.0001) < 1e-12));
    const beyond = (more: number): AutoMoviePhysicsClearanceProof.IAnswer => away(true, Math.cos(0.5) + more, {
      close: (q) => Float64Array.of(q[0] ?? 0, Math.max(Math.cos(0.5) + more, Math.cos(q[0] ?? 0))),
    });
    assert.deepEqual([beyond(0.00005).type, beyond(0.00005).reason], ["clear", null]);
    // The last boxes are 2^-14 long. In the one at 0.5 the pin moves by sin 0.5 for each radian and is bounded by 1, so it
    // rules out a slider only from (1 - sin 0.5) / 2^15 = 0.000016 beyond that tenth on. One at 0.000005 is left, and no pose closes the loop.
    const missed = beyond(0.000105);
    assert.equal(missed.type, "clear");
    assert.match(missed.reason ?? "", /No admitted pose/);
    // A slider that begins at 1 never meets the pin. The first box is too large to show it, and no answer may call that clear.
    assert.equal(away(true, 1).type, "undecided");
    assert.deepEqual(away(true, 1).spans, []);
  });

  test("a pose that closes a loop within its tenth is a breach only beyond that tenth", (): void => {
    // A slider is held at 1 by the loop, and its ball is 0.3 from the other one there.
    const held = (gap: number): AutoMoviePhysicsClearanceProof.IAnswer => one({
      bodies: prepare([link([], -1, Z), link([sphere(0.05)]), link([sphere(0.05)])]), pairs: [{ type: "apart", a: 1, b: 2, gap }],
      domain: [{ from: 0.5, to: 1.5 }, { from: 0, to: 1 }], slack: 0.001, resolution: Float64Array.of(0.00001, 1), until: "whole", most: 200000,
      place: (q, out) => lay(out, [[0, 0, 0], [q[0] ?? 0, 0, 0], [1.4, 0, 0]]),
      vary: (from, to, out) => out.set([0, 0, 0, (to[0] ?? 0) - (from[0] ?? 0), 0, 0, 0, 0, 0]),
      closed: [{
        type: "measured", a: 0, b: 1, gap: 0, ballA: { centre: { x: 1, y: 0, z: 0 }, radius: 0 }, ballB: { centre: { x: 0, y: 0, z: 0 }, radius: 0 },
        read: (places) => Math.abs((places[7] ?? 0) - 1),
      }],
    });
    // Short by less than the slack in every pose that counts as closed.
    assert.equal(held(0.3008).type, "clear");
    // Short by 0.00098 with the loop closed, and by up to 0.00108 where it is open by its tenth. That is neither shown to be kept nor a breach.
    assert.equal(held(0.30098).type, "undecided");
    // Short by 0.002 with the loop closed.
    assert.equal(held(0.302).type, "below");
  });

  test("what is no request is told with its place, and the nearest one is answered", (): void => {
    const bodies = prepare([ball(0.1), ball(0.1)]);
    const apart: AutoMoviePhysicsClearanceProof.IPair = { type: "apart", a: 0, b: 1, gap: 0 };
    const tell = (more: Partial<AutoMoviePhysicsClearanceProof.IProps>, segment: string): readonly AutoMoviePhysicsClearanceProof.IAnswer[] => {
      const answer = AutoMoviePhysicsClearanceProof.prove({
        bodies, pairs: [apart], domain: [{ from: 0, to: 1 }], place: (_, out) => out.set([0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1]), vary: (_, __, out) => out.fill(0),
        slack: 0.001, resolution: Float64Array.of(0.001), until: "whole", most: 10, ...more,
      });
      assert.ok(!answer.success);
      assert.deepEqual(answer.errors.map(({ segments }) => segments[0]), [segment]);
      return answer.value;
    };
    // The two balls stand 0.8 m apart all the time.
    const two = { domain: [{ from: 0, to: 1 }, { from: 0, to: 1 }], resolution: Float64Array.of(1, 1) };
    for (const [more, segment] of [
      [{ slack: 0 }, "slack"], [{ domain: [{ from: 1, to: 0 }] }, "domain"], [{ resolution: Float64Array.of(0) }, "resolution"], [{ ...two, until: "first" }, "until"], [{ ...two, until: "each" }, "until"],
    ] as const) assert.deepEqual(tell(more, segment).map(({ type }) => type), ["clear"]);
    // A pair that names nothing is untested, and the one beside it is proven.
    assert.deepEqual(tell({ pairs: [{ ...apart, b: 7 }, apart] }, "pairs").map(({ type }) => type), ["untested", "clear"]);
  });

  test("a pair with a broken solid is untested, however far it stands", (): void => {
    const torn: AutoMoviePhysicsClearancePreparing.ILink = { parent: -1, line: null, solids: [{
      kind: "mesh", id: "torn", material: "stone", closed: true, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      positions: Float64Array.of(0, 0, 0, 0.1, 0, 0, 0, 0.1, 0), indices: Uint32Array.of(0, 1, 2),
    }] };
    const { value: bodies } = AutoMoviePhysicsClearancePreparing.prepare({ links: [ball(0.1), torn, ball(0.1)] });
    const answer = AutoMoviePhysicsClearanceProof.prove({
      bodies, pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }, { type: "apart", a: 0, b: 2, gap: 0 }], domain: [{ from: 0, to: 1 }],
      place: (_, out) => out.set([0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, -1, 0, 0, 0, 0, 0, 1]), vary: (_, __, out) => out.fill(0),
      slack: 0.001, resolution: Float64Array.of(0.001), until: "whole", most: 10,
    });
    assert.deepEqual(answer.value.map(({ type }) => type), ["untested", "clear"]);
    assert.match(answer.value[0]?.reason ?? "", /torn/);

    // When both links of an untested pair are broken, both link reasons are preserved.
    const badA: AutoMoviePhysicsClearancePreparing.ILink = { parent: -1, line: null, solids: [{ kind: "sphere", id: "badA", material: "stone", radius: -0.1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }] };
    const badB: AutoMoviePhysicsClearancePreparing.ILink = { parent: -1, line: null, solids: [{ kind: "sphere", id: "badB", material: "stone", radius: -0.2, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }] };
    const bothBroken = AutoMoviePhysicsClearancePreparing.prepare({ links: [badA, badB] });
    assert.equal(bothBroken.success, false);
    const provedBoth = AutoMoviePhysicsClearanceProof.prove({
      bodies: bothBroken.value,
      pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
      domain: [{ from: 0, to: 1 }],
      place: (_, out) => out.set([0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1]),
      vary: (_, __, out) => out.fill(0),
      slack: 0.001,
      resolution: Float64Array.of(0.001),
      until: "whole",
      most: 10,
    });
    assert.equal(provedBoth.value[0]?.type, "untested");
    assert.match(provedBoth.value[0]?.reason ?? "", /badA/);
    assert.match(provedBoth.value[0]?.reason ?? "", /badB/);
  });

  test("honors exact pose budgets for most = 1, 2, 3, coincident endpoints, and unresolved hidden crossings", (): void => {
    const bodies = prepare([ball(0.1), ball(0.1)]);
    // Hidden crossing at t = 0.5: endpoints at t = 0 and t = 1 are clear (x = ±1), midpoint overlaps (x = 0).
    const hidden = (most: number, domain: readonly AutoMoviePhysicsClearanceProof.IRange[]) => {
      let calls: number = 0;
      const result = AutoMoviePhysicsClearanceProof.prove({
        bodies,
        pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
        domain,
        slack: 0.001,
        resolution: Float64Array.of(0.01),
        until: "whole",
        most,
        place: (at, out) => {
          ++calls;
          const t: number = at[0] ?? 0;
          const x: number = Math.abs(2 * t - 1);
          out.set([x, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]);
        },
        vary: (from, to, out) => out.set([2 * ((to[0] ?? 0) - (from[0] ?? 0)), 0, 0, 0, 0, 0]),
      });
      assert.ok(result.success);
      return { answer: result.value[0]!, calls };
    };

    for (const most of [1, 2, 3]) {
      const { answer, calls } = hidden(most, [{ from: 0, to: 1 }]);
      assert.ok(calls <= most, `most=${most} used ${calls} calls`);
      if (most < 3) {
        assert.equal(answer.type, "undecided");
        assert.equal(answer.spans.length, 1);
        assert.equal(answer.spans[0]!.from[0], 0);
        assert.equal(answer.spans[0]!.to[0], 1);
        assert.equal(answer.spans[0]!.worst, null);
      } else {
        // At most = 3 the midpoint (t = 0.5) is placed and detects the breach.
        assert.equal(answer.type, "below");
      }
    }

    // Coincident endpoints [0, 0] cost exactly one place call and prove clear.
    const point = hidden(1, [{ from: 0, to: 0 }]);
    assert.equal(point.calls, 1);
    assert.equal(point.answer.type, "clear");
  });

  test("finds two disjoint breaches on [0, 1] with whole, earliest only with first, and second when first is excluded", (): void => {
    const bodies = prepare([link([sphere(0.02)]), link([sphere(0.02)])]);
    const place = (at: Float64Array, out: Float64Array): void => {
      const t: number = at[0] ?? 0;
      const x: number = Math.abs(t - 0.5) - 0.25; // zero at t = 0.25 and t = 0.75; 0.25 at endpoints and -0.25 at midpoint!
      out.set([x, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]);
    };
    const vary = (from: Float64Array, to: Float64Array, out: Float64Array): void => {
      out.set([Math.abs((to[0] ?? 0) - (from[0] ?? 0)), 0, 0, 0, 0, 0]);
    };
    const common = {
      bodies,
      pairs: [{ type: "apart" as const, a: 0, b: 1, gap: 0 }],
      domain: [{ from: 0, to: 1 }],
      slack: 0.001,
      resolution: Float64Array.of(0.002),
      most: 50_000,
      place,
      vary,
    };

    // 1. whole: returns both disjoint breach spans near 0.25 and 0.75.
    const whole = AutoMoviePhysicsClearanceProof.prove({ ...common, until: "whole" });
    assert.ok(whole.success);
    const ansWhole = whole.value[0]!;
    assert.equal(ansWhole.type, "below");
    assert.equal(ansWhole.spans.length, 2, `expected 2 disjoint breaches, got ${ansWhole.spans.length}`);
    assert.ok(ansWhole.spans[0]!.from[0]! < 0.25 && ansWhole.spans[0]!.to[0]! > 0.25);
    assert.ok(ansWhole.spans[1]!.from[0]! < 0.75 && ansWhole.spans[1]!.to[0]! > 0.75);
    // Re-evaluate each worst witness at its admitted time.
    const scratch = new Float64Array(14);
    for (const sp of ansWhole.spans) {
      assert.ok(sp.worst !== null);
      place(sp.worst.at, scratch);
      const exactDist: number = Math.abs(scratch[0]!) - 0.04;
      assert.ok(Math.abs(sp.worst.distance - exactDist) < 1e-9);
    }

    // 2. first: returns only the earliest breach span inside [0.21, 0.29].
    const first = AutoMoviePhysicsClearanceProof.prove({ ...common, until: "first" });
    assert.ok(first.success);
    const ansFirst = first.value[0]!;
    assert.equal(ansFirst.type, "below");
    assert.equal(ansFirst.spans.length, 1);
    assert.ok(ansFirst.spans[0]!.from[0]! >= 0.2 && ansFirst.spans[0]!.to[0]! <= 0.3, `first span [${ansFirst.spans[0]!.from[0]}, ${ansFirst.spans[0]!.to[0]}]`);
    assert.ok(ansFirst.spans[0]!.worst !== null && ansFirst.spans[0]!.worst.distance < 0);

    // 3. Excluding the first crossing via `empty` finds the second crossing inside [0.71, 0.79].
    const secondOnly = AutoMoviePhysicsClearanceProof.prove({
      ...common,
      until: "first",
      empty: (_from, to) => (to[0] ?? 0) <= 0.4,
    });
    assert.ok(secondOnly.success);
    const ansSecond = secondOnly.value[0]!;
    assert.equal(ansSecond.type, "below");
    assert.equal(ansSecond.spans.length, 1);
    assert.ok(ansSecond.spans[0]!.from[0]! >= 0.7 && ansSecond.spans[0]!.to[0]! <= 0.8, `second span [${ansSecond.spans[0]!.from[0]}, ${ansSecond.spans[0]!.to[0]}]`);
    assert.ok(ansSecond.spans[0]!.worst !== null && ansSecond.spans[0]!.worst.distance < 0);
  });

  describe("two breaches of different depth", (): void => {
    const [SPEED, SLACK] = [0.9, 0.001];
    /** Two balls of 0.1 m come near each other at 1.1 s and at 3.1 s, and part at one speed. */
    const dips = (depths: readonly [number, number], domain: AutoMoviePhysicsClearanceProof.IRange): AutoMoviePhysicsClearanceProof.IAnswer => one({
      bodies: prepare([ball(0.1), ball(0.1)]), pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }], domain: [domain], slack: SLACK,
      resolution: Float64Array.of(0.0001), until: "each", most: 10_000,
      place: (time, out) => lay(out, [[0, 0, 0], [0.2 + Math.min(...depths.map((depth, k) => SPEED * Math.abs(time[0]! - NEAREST[k]!) - depth)), 0, 0]]),
      vary: (from, to, out) => out.set([0, 0, 0, SPEED * (to[0]! - from[0]!), 0, 0]),
    });
    const NEAREST = [1.1, 3.1] as const;

    test.each([[[0.15, 0.03]], [[0.03, 0.15]]] as const)("each is told with its own deepest place and its borders: %j", (depths): void => {
      const { type, spans } = dips(depths, { from: 0, to: 4 });
      assert.equal(type, "below");
      assert.equal(spans.length, 2);
      for (const [k, { from, to, least, worst, missed }] of spans.entries()) {
        const depth: number = depths[k]!;
        assert.ok(worst !== null);
        // What is read lies above the true depth, and what is proven below it. The slack is all that parts them.
        assert.ok(worst.distance >= -depth - 1e-9 && worst.distance <= -depth + SLACK, `read ${worst.distance} of ${-depth}`);
        assert.ok(least <= -depth + 1e-9 && least >= -depth - SLACK, `proven ${least} of ${-depth}`);
        assert.ok(Math.abs(worst.at[0]! - NEAREST[k]!) <= SLACK / SPEED);
        // The gap is missed by more than the slack this long before and after.
        const reach: number = (depth - SLACK) / SPEED;
        for (const [border, side] of [[from[0]!, -1], [to[0]!, 1]] as const) {
          const beyond: number = side * (border - NEAREST[k]!) - reach;
          assert.ok(beyond >= 0 && beyond <= SLACK / SPEED + 0.0001, `border ${border}`);
        }
        assert.deepEqual(missed, { from: null, to: null });
      }
    });

    test("a cut through a breach shows on both of its sides that the breach goes on", (): void => {
      const [cut] = NEAREST;
      const before = dips([0.15, 0.03], { from: 0, to: cut });
      const behind = dips([0.15, 0.03], { from: cut, to: 4 });
      const cornersOf = ({ spans }: AutoMoviePhysicsClearanceProof.IAnswer) => spans.map(({ missed: { from, to } }) =>
        [from, to].map((breach) => breach && breach.at[0]));
      assert.deepEqual(cornersOf(before), [[null, cut]]);
      assert.deepEqual(cornersOf(behind), [[cut, null], [null, null]]);
      // The pose at the cut is the deepest one of both sides.
      for (const breach of [before.spans[0]!.missed.to, behind.spans[0]!.missed.from])
        assert.ok(Math.abs(breach!.distance + 0.15) <= 1e-9);
    });

    test("both are found behind a time in which the pair stays at its limit", (): void => {
      // For 1 s one ball rolls aside at the least distance that is let pass, which no step proves or refutes.
      const [radius, gap, slack, dip, resolution] = [1 / 16, 1 / 32, 1 / 64, 1 / 128, 0.001];
      const hits = [1.5, 1.8] as const;
      const distance = (second: number): number =>
        gap - slack + Math.min(slack, Math.max(0, second - 1), ...hits.map((hit) => Math.abs(second - hit) - dip));
      const { type, spans } = one({
        bodies: prepare([ball(radius), ball(radius)]), pairs: [{ type: "apart", a: 0, b: 1, gap }], domain: [{ from: 0, to: 2 }], slack,
        resolution: Float64Array.of(resolution), until: "each", most: 8_000,
        place: ([second], out) => lay(out, [[0, 0, 0], [2 * radius + distance(second!), 0, 0]]),
        vary: (from, to, out) => out.set([0, 0, 0, to[0]! - from[0]!, 0, 0]),
      });
      assert.equal(type, "below");
      const [open, breaches] = [spans.filter(({ worst }) => worst === null), spans.filter(({ worst }) => worst !== null)];
      assert.ok(open.length > 0 && open.every(({ to }) => to[0]! <= 1 + resolution));
      assert.equal(breaches.length, hits.length);
      for (const [k, { from, to, worst }] of breaches.entries()) {
        const hit: number = hits[k]!;
        assert.ok(Math.abs(worst!.at[0]! - hit) <= resolution && Math.abs(worst!.distance - distance(hit)) <= resolution);
        for (const [border, side] of [[from[0]!, -1], [to[0]!, 1]] as const)
          assert.ok(Math.abs(border - hit - side * dip) <= resolution, `border ${border}`);
      }
    });
  });

  test("reuses grounds and workspace across prepare() calls, isolates re-entrant proofs, and keeps static common-ancestor cancellation under shapes", (): void => {
    // 1. prepare() reuses prepared parts across repeated proofs and isolates re-entrant proofs.
    const bodies = prepare([ball(0.1), ball(0.1), ball(0.1)]);
    const prepareGrounds = AutoMoviePhysicsClearanceProof.prepare();
    const ask = prepareGrounds(bodies);
    let nestedCalled: boolean = false;
    const baseAsked = (
      pairA: number,
      pairB: number,
      onPlace?: () => void,
    ): AutoMoviePhysicsClearanceProof.IAsked => ({
      pairs: [{ type: "apart", a: pairA, b: pairB, gap: 0.05 }],
      domain: [{ from: 0, to: 1 }],
      slack: 0.01,
      resolution: Float64Array.of(0.01),
      until: "first",
      most: 64,
      place: ([t], out) => {
        onPlace?.();
        lay(out, [
          [0, 0, 0],
          [0.5 + 0.1 * t!, 0, 0],
          [1.2, 0, 0],
        ]);
      },
      vary: ([a], [b], out) => out.set([0, 0, 0, 0.1 * (b! - a!), 0, 0, 0, 0, 0]),
    });
    const outer = ask(
      baseAsked(0, 1, () => {
        if (!nestedCalled) {
          nestedCalled = true;
          const inner = ask(baseAsked(1, 2));
          assert.equal(inner.success, true);
          assert.equal(inner.value[0]!.type, "clear");
        }
      }),
    );
    assert.equal(outer.success, true);
    assert.equal(outer.value[0]!.type, "clear");
    assert.equal(nestedCalled, true);

    // Adding a newly demanded equal-capacity link (0-2) reuses the existing workspace without rebuilding.
    const repeat = ask(baseAsked(0, 2));
    assert.equal(repeat.success, true);
    assert.equal(repeat.value[0]!.type, "clear");

    // 2. Static pair under common carrier retains common-ancestor cancellation even when
    //    `shapes` is supplied for an unrelated dynamic link; repeated immutable solids array
    //    references avoid solid rebuilds.
    const carrierBodies = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [] }, // 0: moving carrier
        { parent: 0, line: null, solids: ball(0.1).solids }, // 1: static child A
        { parent: 0, line: null, solids: ball(0.1).solids }, // 2: static child B
        { parent: -1, line: null, solids: ball(0.1).solids }, // 3: unrelated dynamic link
      ],
    });
    assert.equal(carrierBodies.success, true);
    let dynTransformReads: number = 0;
    const dynTf = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const dynSolid: AutoMoviePhysicsClearancePreparing.ILink["solids"][number] = {
      kind: "sphere",
      id: "dyn-ball",
      material: "stone",
      radius: 0.1,
      get transform() {
        ++dynTransformReads;
        return dynTf;
      },
    };
    const sharedDynList = [dynSolid] as const;
    let staticPoses: number = 0;
    const withShapes = AutoMoviePhysicsClearanceProof.prove({
      bodies: carrierBodies.value,
      pairs: [{ type: "apart", a: 1, b: 2, gap: 0.05 }],
      domain: [{ from: 0, to: 1 }],
      slack: 0.01,
      resolution: Float64Array.of(0.01),
      until: "first",
      most: 64,
      place: ([t], out) => {
        ++staticPoses;
        const x: number = 100 * t!;
        lay(out, [
          [x, 0, 0],
          [x, 0, 0],
          [x + 0.5, 0, 0],
          [0, 5, 0],
        ]);
      },
      vary: ([a], [b], out) =>
        out.set([100 * (b! - a!), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      shapes: {
        solids: (link) => (link === 3 ? sharedDynList : null),
        change: (link, from, to) => (link === 3 ? 0.5 * (to[0]! - from[0]!) : 0),
      },
    });
    assert.equal(withShapes.success, true);
    assert.equal(withShapes.value[0]!.type, "clear");
    // Common-ancestor cancellation keeps poses to 1 (invariant clear: zero relative motion!).
    assert.ok(staticPoses <= 2, `static pair under shapes took ${staticPoses} poses instead of <= 2`);

    // Repeated identical array reference on dynamic link builds the solid once (bounded reads).
    dynTransformReads = 0;
    const dynProof = AutoMoviePhysicsClearanceProof.prove({
      bodies: carrierBodies.value,
      pairs: [{ type: "apart", a: 1, b: 3, gap: 0.05 }],
      domain: [{ from: 0, to: 1 }],
      slack: 0.01,
      resolution: Float64Array.of(0.05),
      until: "first",
      most: 64,
      place: ([t], out) => {
        lay(out, [
          [0, 0, 0],
          [0, 0, 0],
          [0.5, 0, 0],
          [0, 0.5 + 0.5 * t!, 0],
        ]);
      },
      vary: ([a], [b], out) =>
        out.set([0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5 * (b! - a!), 0, 0]),
      shapes: {
        solids: (link) => (link === 3 ? sharedDynList : null),
        change: (link, from, to) => (link === 3 ? 0.5 * (to[0]! - from[0]!) : 0),
      },
    });
    assert.equal(dynProof.success, true);
    assert.equal(dynProof.value[0]!.type, "clear");
    const firstDynReads: number = dynTransformReads;
    assert.ok(firstDynReads > 0 && firstDynReads <= 6);

    // 3. N=8 vs 2N=16 pair-ball packing allocates a single contiguous pair-ball buffer,
    //    not N separate Float64Array(8) buffers.
    const OrigFloat64 = globalThis.Float64Array;
    for (const count of [8, 16]) {
      const manyBodies = prepare([
        ball(0.1),
        ...Array.from({ length: count }, () => ball(0.1)),
      ]);
      const manyPairs = Array.from({ length: count }, (_, i) => ({
        type: "apart" as const,
        a: 0,
        b: i + 1,
        gap: 0.05,
      }));
      let eightSlotAllocs: number = 0;
      let firstAllocation: string | undefined;
      (globalThis as { Float64Array: typeof Float64Array }).Float64Array = new Proxy(OrigFloat64, {
        construct(target, argArray, newTarget) {
          const inst = Reflect.construct(target, argArray, newTarget) as Float64Array;
          if (inst.length === 8) {
            ++eightSlotAllocs;
            firstAllocation ??= new Error().stack;
          }
          return inst;
        },
      });
      let res: ReturnType<typeof AutoMoviePhysicsClearanceProof.prove>;
      try {
        res = AutoMoviePhysicsClearanceProof.prove({
          bodies: manyBodies,
          pairs: manyPairs,
          domain: [{ from: 0, to: 1 }],
          slack: 0.01,
          resolution: Float64Array.of(0.05),
          until: "first",
          most: 64,
          place: (_at, out) => {
            out.fill(0);
            out[6] = 1;
            for (let i: number = 1; i <= count; ++i) {
              out[7 * i] = 1 + i;
              out[7 * i + 6] = 1;
            }
          },
          vary: (_a, _b, out) => out.fill(0),
        });
      } finally {
        (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigFloat64;
      }
      assert.equal(res.success, true);
      assert.equal(eightSlotAllocs, 0, `N=${count}: must not allocate per-pair Float64Array(8)\n${firstAllocation}`);
    }
  });
});
