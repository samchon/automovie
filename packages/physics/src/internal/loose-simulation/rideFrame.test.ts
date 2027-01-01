import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseLoad } from "./ILooseLoad";
import { createState } from "./createState";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { rideFrame } from "./rideFrame";
import { tellImpulseDrift } from "./tellImpulseDrift";

type Triple = readonly [number, number, number];
type ILed = AutoMoviePhysicsLooseSimulation.ILed;
type IProps = AutoMoviePhysicsLooseSimulation.IProps;

/** A body on the middle of a plate whose top goes through the origin, and how that plate goes. */
interface IRide {
  /** Half of its sides, metres. */
  readonly half: Triple;
  readonly mass: number;
  readonly friction: number;

  /** Whether it is a ball of half that height instead of a box. */
  readonly round?: boolean;

  /** Whether the plate rises towards x by three on four, instead of lying level. */
  readonly slopes?: boolean;

  /** Metres per second and per second squared of the plate. */
  readonly speed?: Triple;
  readonly gain?: Triple;

  /** Attitude of the plate about y instead of a way, by the angle in radians as a cubic of the second. */
  readonly turn?: { readonly angle: readonly [number, number, number]; readonly radius: number };

  /** Metres that count as nothing, and metres per second squared of the weight. */
  readonly distance?: number;
  readonly gravity?: number;

  /** Seconds, one picture unless told. */
  readonly end?: number;

  /** Others that lead. */
  readonly beside?: readonly ILed[];
}

const G: number = 9.81;
const FRAME: number = 1 / 60;
const zero = { x: 0, y: 0, z: 0 }, still = { x: 0, y: 0, z: 0, w: 1 };

/** A slope of three on four has the sine 3/5 and the cosine 4/5, so half of its angle has 1/√10 and 3/√10. */
const SLOPE: readonly [number, number, number, number] = [0, 0, 1 / Math.sqrt(10), 3 / Math.sqrt(10)];

describe("a body that is carried by what bears it", (): void => {
  function curve(kind: IAutoMovieStagedCurve["kind"], rows: readonly (readonly number[])[]): IAutoMovieStagedCurve {
    return {
      kind, width: rows.length as 3 | 4, times: Float64Array.of(0, 100),
      coefficients: Float64Array.from(rows.flatMap((row) => [0, 1, 2, 3].map((k) => row[k] ?? 0))),
    };
  }
  function goes(place: Triple, speed: Triple = [0, 0, 0], gain: Triple = [0, 0, 0], attitude: readonly number[] = [0, 0, 0, 1]): ILed["move"] {
    return {
      place: curve("place", place.map((value, k) => [value, speed[k]!, gain[k]! / 2])),
      attitude: curve("attitude", attitude.map((value) => [value])),
    };
  }
  /** The sine and the cosine of half the angle by their series, exact to the fourth power of a small turn. */
  function turns([, rate, gain]: readonly [number, number, number]): ILed["move"] {
    const [p, q]: readonly [number, number] = [rate / 2, gain / 4];
    return {
      place: curve("place", [[0], [0], [0]]),
      attitude: curve("attitude", [[0], [0, p, q, -(p * p * p) / 6], [0], [1, 0, -(p * p) / 2, -p * q]]),
    };
  }
  function solid(id: string, [x, y, z]: Triple, height: number, round: boolean = false): IAutoMovieRigSolid {
    const common = { id, material: "wood", transform: { position: { x: 0, y: height, z: 0 }, rotation: still } };
    return round ? { kind: "sphere", radius: y, ...common } : { kind: "box", halfExtents: { x, y, z }, ...common };
  }
  function lead(body: number, half: Triple, height: number, move: ILed["move"]): ILed {
    return { body, link: 0, material: { id: "wood", friction: 0.5, restitution: 0 }, solid: solid("led", half, height), move };
  }
  function momentsOf({ half: [x, y, z], mass, round = false }: IRide): Triple {
    const ball: number = 0.4 * mass * y * y;
    return round ? [ball, ball, ball] :[(mass * (y * y + z * z)) / 3, (mass * (x * x + z * z)) / 3, (mass * (x * x + y * y)) / 3];
  }
  function props(ride: IRide): IProps {
    const { half, mass, friction, round, slopes, speed, gain, turn, distance = 0.001, gravity = G, end = FRAME, beside = [] } = ride;
    const moments: Triple = momentsOf(ride);
    const wide: number = 100 * Math.max(...half);
    return {
      bodies: [{
        body: 0, loose: [], pieces: null, shape: [{ second: 0, centre: zero, inertia: Float64Array.of(...moments, 0, 0, 0), inner: zero }],
        rig: {
          rig: {
            type: "rig", id: "box", materials: [{ id: "wood", friction: 0.5, restitution: 0 }],
            links: [{ id: "root", solids: [solid("box", half, 0, round)], mass: { mass, centre: zero, moments: { x: moments[0], y: moments[1], z: moments[2] }, products: zero } }],
          },
          digest: "box", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
          coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
        },
      }],
      led: [lead(9, [wide, half[1], wide], -half[1], turn ? turns(turn.angle) : goes([0, 0, 0], speed, gain, slopes ? SLOPE : undefined)), ...beside],
      holds: [], changes: [], laws: [],
      contacts: [{
        statement: 7, during: { start: -1, end: 100 }, resists: null, breaks: null, response: { friction, restitution: 0, stated: true, compliance: null },
        a: [{ body: 0, link: null, loose: null }], b: [{ body: 9, link: null, loose: null }],
      }],
      gravity: { x: 0, y: -gravity, z: 0 }, tolerance: { distance, angle: 0.1, time: 0.001 }, interval: { start: 0, end }, start: [], most: 1e12,
    };
  }
  /** Ride one frame from a place on the plate, with the speed of the plate there unless another is told. */
  function read(ride: IRide, own: readonly number[] = ride.speed ?? [0, 0, 0], lift: number = 0): ILooseFrame | null {
    const given: IProps = props(ride);
    const one = prepareLoose(createFindingReport("rideFrame"), given);
    const [radius, rate]: readonly [number, number] = ride.turn ? [ride.turn.radius, ride.turn.angle[1]] : [0, 0];
    const height: number = ride.half[1] + lift;
    const [x, y]: readonly [number, number] = ride.slopes ? [-0.6 * height, 0.8 * height] : [radius, height];
    const rigids: Float64Array = Float64Array.of(
      x, y, 0, ...(ride.slopes ? SLOPE : [0, 0, 0, 1]), own[0]!, own[1]!, own[2]! - rate * radius, 0, rate, 0,
    );
    const none: Float64Array = new Float64Array(0);
    const state = createState(one, { places: none, speeds: none, rigids, turns: none }, 0, one.rest);
    return rideFrame(one, prepareSpan(one, 0, given.interval.end, state), state, 0, given.interval.end, { left: 1e9 });
  }
  function near(found: number, wanted: number, most: number, what: string): void {
    assert.ok(Math.abs(found - wanted) <= most, `${what}: ${found} instead of ${wanted}`);
  }
  /** What the plate receives in the only step, and the state of the box behind it. */
  function borne(ride: IRide): { readonly load: ILooseLoad; readonly state: Float64Array } {
    const frame: ILooseFrame | null = read(ride);
    assert.ok(frame && frame.steps.length === 1);
    const load = frame.steps[0]!.loads.find(({ rigid }) => rigid < 0);
    assert.ok(load);
    return { load, state: frame.state.rigids };
  }
  /** Moment of a load about a place. */
  function about({ force: [x, y, z], moment = [0, 0, 0], point }: ILooseLoad, place: ArrayLike<number>): Triple {
    const [a, b, c]: readonly number[] = point.map((value, axis) => value - place[axis]!);
    return [moment[0] + b! * z - c! * y, moment[1] + c! * x - a! * z, moment[2] + a! * y - b! * x];
  }

  test("fixed support reactions retain the incoming tangential drift", () => {
    const box: IRide = { half: [0.1, 0.1, 0.1], mass: 2, friction: 0.5 };
    for (const speed of [0, -0.0005, 0.0005]) {
      const frame = read(box, [speed, 0, 0]);
      assert.ok(frame);
      const step = frame.steps[0]!;
      assert.deepEqual(step.balance, { far: 0, reach: FRAME / 2, rate: FRAME });
      const history = tellImpulseDrift(frame.one, [frame], frame.states[0]!.rigids);
      assert.ok(history && step.hits.length);
      // The stationary plate balances gravity but gives no horizontal
      // impulse. The transported centre keeps v*h while the pose stays.
      for (const hit of step.hits) {
        const error = history.get(hit);
        assert.ok(error !== undefined && error !== null);
        near(error, Math.abs(speed) * FRAME, 1e-14, "reaction drift");
      }
    }
    const moving = read({ ...box, speed: [1, 0, 0] });
    assert.ok(moving);
    assert.equal(moving.steps[0]!.balance, undefined);
  });

  test("a box goes with a plate that brakes and hands it its weight and its momentum", (): void => {
    const [mass, start, brake]: Triple = [2, 1.5, -0.914];
    for (const [half, x, z] of [
      [[0.1, 0.1, 0.1], 1, 0], [[0.1, 0.1, 0.1], -1, 0], [[0.15, 0.1, 0.05], 0, 1], [[0.15, 0.1, 0.05], 0, -1],
    ] as const) {
      const along = (size: number): Triple => [size * x, 0, size * z];
      const { load, state } = borne({ half, mass, friction: 0.5, speed: along(start), gain: along(brake) });
      const way: Triple = along(start * FRAME + (brake * FRAME * FRAME) / 2);
      for (const axis of [0, 1, 2]) {
        near(state[axis]!, way[axis]! + (axis === 1 ? half[1] : 0), 1e-15, `place ${axis}`);
        near(state[7 + axis]!, along(start + brake * FRAME)[axis]!, 1e-15, `speed ${axis}`);
        near(load.force[axis]!, axis === 1 ? -mass * G : -mass * along(brake)[axis]!, 1e-10, `load ${axis}`);
        near(about(load, state)[axis]!, 0, 1e-10, `moment ${axis}`);
      }
      assert.deepEqual([...state.subarray(3, 7)], [0, 0, 0, 1]);
      assert.ok(state.subarray(10).every((value) => value === 0));
      near(load.point[1]!, 0, 1e-12, "height of the touch");
    }
  });

  test("a box stays while the force lies in the friction cone and runs through its foot", (): void => {
    // It slides from the friction times the weight on, and tips from half its side over the height of its middle on.
    for (const [half, friction, share] of [
      [[0.1, 0.1, 0.1], 0.5, 0.5], [[0.05, 0.2, 0.08], 1, 0.25], [[0.3, 0.1, 0.3], 0.1, 0.1],
    ] as const)
      for (const direction of [1, -1])
        // Metres, then millimetres.
        for (const unit of [1, 1000]) {
          const scaled: Triple = [half[0] * unit, half[1] * unit, half[2] * unit];
          const stays = (part: number): boolean => read({
            half: scaled, mass: 3, friction, gain: [direction * part * share * G * unit, 0, 0], gravity: G * unit, distance: 0.001 * unit,
          }) !== null;
          assert.deepEqual([stays(0.97), stays(1.03)], [true, false], `${half} at ${friction} by ${direction} in ${unit}`);
        }
  });

  test("a box lifts off a plate that falls away faster than it does", (): void => {
    for (const [half, mass] of [[[0.1, 0.1, 0.1], 2], [[0.3, 0.05, 0.2], 11]] as const) {
      const stays = (part: number): boolean => read({ half, mass, friction: 0.5, gain: [0, -part * G, 0] }) !== null;
      assert.deepEqual([stays(-1), stays(0.97), stays(1.03)], [true, true, false], `${half}`);
    }
  });

  test("a box stays on a slope between the pushes at which it slides down and up", (): void => {
    // While the plate gains s times the weight towards its lower side, which is that of -x, it pushes the box up its
    // slope by m g (3 - 4 s) / 5 and off its face by m g (4 + 3 s) / 5. Their share is the friction of one half at
    // s = 2 / 11, and that against the other way at s = 2.
    const stays = (share: number): boolean =>
      read({ half: [0.1, 0.1, 0.1], mass: 2, friction: 0.5, slopes: true, gain: [-share * G, 0, 0] }) !== null;
    assert.deepEqual([0, 0.97 * 2 / 11, 1.03 * 2 / 11, 0.97 * 2, 1.03 * 2].map(stays), [false, false, true, true, false]);
  });

  test("a ball goes with a plate that rises and not with one that goes sideways", (): void => {
    // Its one point gives no moment, so any push to the side rolls it.
    const ball: IRide = { half: [0.1, 0.1, 0.1], round: true, mass: 0.3, friction: 0.5 };
    const { load, state } = borne({ ...ball, speed: [0, 0.5, 0], gain: [0, 2, 0] });
    near(state[1]!, 0.1 + 0.5 * FRAME + FRAME * FRAME, 1e-15, "height");
    near(load.force[1], -0.3 * (G + 2), 1e-10, "push");
    for (const share of [0.01, -0.01]) assert.equal(read({ ...ball, gain: [share * G, 0, 0] }), null, `${share}`);
  });

  test("a box on a turntable gets the pull towards its middle, up to the friction", (): void => {
    const [mass, radius, friction]: Triple = [2, 0.5, 0.5];
    const rate: number = 2;
    const { load, state } = borne({ half: [0.1, 0.1, 0.1], mass, friction, turn: { angle: [0, rate, 0], radius } });
    near(state[0]!, radius * AutoMovieGeometryMath.cos(rate * FRAME), 1e-8, "x");
    near(state[2]!, -radius * AutoMovieGeometryMath.sin(rate * FRAME), 1e-8, "z");
    near(state[4]!, AutoMovieGeometryMath.sin((rate * FRAME) / 2), 1e-8, "attitude");
    // The mean of a pull that turns by the angle of a frame lies in the middle of it.
    const [half, pull]: readonly [number, number] = [(rate * FRAME) / 2, mass * rate * rate * radius];
    near(load.force[0], pull * AutoMovieGeometryMath.cos(half) * (AutoMovieGeometryMath.sin(half) / half), 1e-4, "push outward");
    near(load.force[2], -pull * AutoMovieGeometryMath.sin(half) * (AutoMovieGeometryMath.sin(half) / half), 1e-4, "push along");
    near(load.force[1], -mass * G, 1e-10, "weight");
    const stays = (part: number): boolean => read({
      half: [0.1, 0.1, 0.1], mass, friction, turn: { angle: [0, Math.sqrt((part * friction * G) / radius), 0], radius },
    }) !== null;
    assert.deepEqual([stays(0.95), stays(1.05)], [true, false]);
    const reversed = borne({ half: [0.1, 0.1, 0.1], mass, friction, turn: { angle: [0, -rate, 0], radius } });
    near(reversed.load.force[0], load.force[0], 1e-4, "same centripetal force");
    near(reversed.load.force[2], -load.force[2], 1e-4, "reversed tangential component");
    near(reversed.state[2]!, -state[2]!, 1e-8, "reversed displacement");
  });

  test("a turning carrier receives the change of both linear momentum components and the weight", () => {
    const mass = 3, radius = 0.25;
    for (const rate of [1, -1, 0, 1]) {
      const { state, load } = borne({
        half: [0.15, 0.1, 0.08], mass, friction: 0.5, turn: { angle: [0, rate, 0], radius },
      });
      // The centre starts at (radius, height, 0), moving along -z for positive yaw.
      near(load.force[0] * FRAME, -mass * state[7]!, 1e-10, "radial impulse");
      near(load.force[1] * FRAME, -mass * (state[8]! + G * FRAME), 1e-10, "vertical impulse");
      near(load.force[2] * FRAME, -mass * (state[9]! + rate * radius), 1e-10, "tangential impulse");
    }
  });

  test("a table that begins to turn takes a box along by the twist of its friction", (): void => {
    const [half, mass, friction] = [[0.1, 0.1, 0.1] as const, 2, 0.5] as const;
    const inertia: number = momentsOf({ half, mass, friction })[1];
    // All four corners push across their lever.
    const greatest: number = (friction * mass * G * AutoMovieGeometryMath.hypot(half[0], half[2])) / inertia;
    const gain: number = greatest / 4;
    const { load, state } = borne({ half, mass, friction, turn: { angle: [0, 0, gain], radius: 0 } });
    near(about(load, state)[1], -inertia * gain, 1e-4 * inertia * gain, "twist");
    const stays = (part: number): boolean =>
      read({ half, mass, friction, turn: { angle: [0, 0, part * greatest], radius: 0 } }) !== null;
    assert.deepEqual([stays(0.9), stays(1.1)], [true, false]);
    assert.deepEqual([stays(-0.9), stays(-1.1), stays(0.9)], [true, false, true]);
    const reverse = borne({ half, mass, friction, turn: { angle: [0, 0, -gain], radius: 0 } });
    near(about(reverse.load, reverse.state)[1], inertia * gain, 1e-4 * inertia * gain, "opposite twist");
  });

  test("what moves otherwise, touches nothing or may meet something else is not carried", (): void => {
    const ride: IRide = { half: [0.1, 0.1, 0.1], mass: 2, friction: 0.5, speed: [1, 0, 0] };
    assert.ok(read(ride));
    assert.equal(read(ride, [1.1, 0, 0]), null, "another speed");
    assert.equal(read(ride, [1, 0, 0], 0.002), null, "above the plate");
    // Two millimetres are less than the box may fall in a frame, so the wall counts as near even at rest.
    const walled: IRide = { ...ride, beside: [lead(8, [0.1, 0.1, 0.1], 0, goes([0.202, 0.1, 0]))] };
    assert.equal(read(walled), null, "towards a wall that stands");
    assert.ok(read({ ...walled, speed: [0, 0, 0] }), "beside a wall, all at rest");
  });

  test("a box that is set free on a plate that brakes stays upright at its place", (): void => {
    const [start, brake, end]: Triple = [1.5, -0.914, 0.5];
    for (const direction of [1, -1]) {
      const found = AutoMoviePhysicsLooseSimulation.simulate({
        ...props({ half: [0.1, 0.1, 0.1], mass: 2, friction: 0.5, speed: [direction * start, 0, 0], gain: [direction * brake, 0, 0], end }),
        start: [{ part: { body: 0, link: null, loose: null }, places: Float64Array.of(0, 0.1, 0, 0, 0, 0, 1), speeds: Float64Array.of(direction * start, 0, 0, 0, 0, 0), rest: null, memory: new Float64Array(0) }],
      });
      assert.ok(found.success);
      const { end: [last], pieces: [root] } = found.value;
      near(last!.places[0]!, direction * (start * end + (brake * end * end) / 2), 1e-12, "way");
      assert.ok(root!.attitude);
      assert.ok(root!.attitude.coefficients.every((value, k) => value === (k % 16 === 12 ? 1 : 0)), "no turn at any second");
    }
  });

  test("common-plane support hull handles tipping, rotating platforms, steps, angled walls, and degenerate line/point contacts (#8097)", (): void => {
    // 1. Multi-piece rotating turntable: common-plane hull validates all pieces across the ride
    // and still rejects just above the friction/tipping threshold.
    const turntableStay = read({
      half: [0.1, 0.1, 0.1],
      mass: 2,
      friction: 0.5,
      end: 0.25,
      turn: { angle: [0, 1.8, 0], radius: 0.5 },
    });
    assert.ok(turntableStay !== null && turntableStay.steps.length >= 2);
    const turntableSlip = read({
      half: [0.1, 0.1, 0.1],
      mass: 2,
      friction: 0.5,
      end: 0.25,
      turn: { angle: [0, Math.sqrt((1.05 * 0.5 * G) / 0.5), 0], radius: 0.5 },
    });
    assert.equal(turntableSlip, null);

    // 2. Stepped support (two coplanar normals at different heights > SETTLED * distance):
    // common-plane hull must reject non-coplanar contacts and delegate cleanly to general support region.
    const makeCompositeRide = (
      solids: readonly IAutoMovieRigSolid[],
      gainX: number,
      plateMove: ILed["move"] = goes([0, 0, 0], [0, 0, 0], [gainX, 0, 0]),
      extraLed: readonly ILed[] = [],
    ): ILooseFrame | null => {
      const mass: number = 2;
      const moments: Triple = [(mass * 0.08) / 3, (mass * 0.08) / 3, (mass * 0.08) / 3];
      const given: IProps = {
        bodies: [{
          body: 0,
          loose: [],
          pieces: null,
          shape: [{ second: 0, centre: zero, inertia: Float64Array.of(...moments, 0, 0, 0), inner: zero }],
          rig: {
            rig: {
              type: "rig",
              id: "composite",
              materials: [{ id: "wood", friction: 0.5, restitution: 0 }],
              links: [{
                id: "root",
                solids: [...solids],
                mass: { mass, centre: zero, moments: { x: moments[0], y: moments[1], z: moments[2] }, products: zero },
              }],
            },
            digest: "composite",
            links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
            coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
          },
        }],
        led: [lead(9, [10, 0.5, 10], -0.5, plateMove), ...extraLed],
        holds: [],
        changes: [],
        laws: [],
        contacts: [{
          statement: 7,
          during: { start: -1, end: 100 },
          resists: null,
          breaks: null,
          response: { friction: 0.5, restitution: 0, stated: true, compliance: null },
          a: [{ body: 0, link: null, loose: null }],
          b: [{ body: 9, link: null, loose: null }],
        }],
        gravity: { x: 0, y: -G, z: 0 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: FRAME },
        start: [],
        most: 1e12,
      };
      const one = prepareLoose(createFindingReport("rideFrame-8097"), given);
      const rigids: Float64Array = Float64Array.of(0, 0.1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
      const none: Float64Array = new Float64Array(0);
      const state = createState(one, { places: none, speeds: none, rigids, turns: none }, 0, one.rest);
      return rideFrame(one, prepareSpan(one, 0, FRAME, state), state, 0, FRAME, { left: 1e9 });
    };

    // Degenerate 2-point line contact (two spheres on y = 0 at z = +-0.1): hull has < 3 vertices,
    // stays under vertical acceleration, tips/rolls under sideways X acceleration!
    const twoBalls: readonly IAutoMovieRigSolid[] = [
      { kind: "sphere", id: "b1", material: "wood", radius: 0.1, transform: { position: { x: 0, y: 0, z: -0.1 }, rotation: still } },
      { kind: "sphere", id: "b2", material: "wood", radius: 0.1, transform: { position: { x: 0, y: 0, z: 0.1 }, rotation: still } },
    ];
    assert.ok(makeCompositeRide(twoBalls, 0) !== null, "two-ball line contact stays under pure gravity");
    assert.equal(makeCompositeRide(twoBalls, 0.2 * G), null, "two-ball line contact tips perpendicular to its line");

    // Non-coplanar step (lower foot at y = 0 on carrier 9, upper foot at y = 0.05 on raised step of same carrier 9):
    const steppedSolids: readonly IAutoMovieRigSolid[] = [
      { kind: "box", id: "lowFoot", material: "wood", halfExtents: { x: 0.08, y: 0.1, z: 0.1 }, transform: { position: { x: -0.1, y: 0, z: 0 }, rotation: still } },
      { kind: "box", id: "highFoot", material: "wood", halfExtents: { x: 0.08, y: 0.075, z: 0.1 }, transform: { position: { x: 0.1, y: 0.025, z: 0 }, rotation: still } },
    ];
    const stepPlate: ILed = {
      body: 9,
      link: 0,
      material: { id: "wood", friction: 0.5, restitution: 0 },
      solid: { kind: "box", id: "step", material: "wood", halfExtents: { x: 1, y: 0.025, z: 10 }, transform: { position: { x: 1.02, y: 0.025, z: 0 }, rotation: still } },
      move: goes([0, 0, 0], [0, 0, 0], [0, 0, 0]),
    };
    assert.ok(makeCompositeRide(steppedSolids, 0, goes([0, 0, 0]), [stepPlate]) !== null, "stepped contacts stay under gravity");
    assert.equal(makeCompositeRide(steppedSolids, 0.6 * G, goes([0, 0, 0], [0, 0, 0], [0.6 * G, 0, 0]), [{ ...stepPlate, move: goes([0, 0, 0], [0, 0, 0], [0.6 * G, 0, 0]) }]), null, "stepped contacts slip above friction cone");

    // Handle / angled-normal wall (vertical floor normal + horizontal side-wall normal on same carrier 9):
    const wallLed: ILed = {
      body: 9,
      link: 0,
      material: { id: "wood", friction: 0.5, restitution: 0 },
      solid: { kind: "box", id: "sidewall", material: "wood", halfExtents: { x: 0.1, y: 0.5, z: 10 }, transform: { position: { x: -0.2, y: 0.5, z: 0 }, rotation: still } },
      move: goes([0, 0, 0], [0, 0, 0], [0.8 * G, 0, 0]),
    };
    const boxSolid: IAutoMovieRigSolid = { kind: "box", id: "crate", material: "wood", halfExtents: { x: 0.1, y: 0.1, z: 0.1 }, transform: { position: zero, rotation: still } };
    // Pushed into its +X backing wall at 0.8g > 0.5g friction: flat floor alone slips, angled wall holds it!
    assert.equal(makeCompositeRide([boxSolid], 0.8 * G), null, "flat floor slips at 0.8g");
    assert.ok(makeCompositeRide([boxSolid], 0.8 * G, goes([0, 0, 0], [0, 0, 0], [0.8 * G, 0, 0]), [wallLed]) !== null, "floor + backing wall holds at 0.8g via general support region");
  });
});
