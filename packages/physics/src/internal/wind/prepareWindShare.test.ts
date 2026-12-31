import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve, IAutoMovieWind } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMoviePhysicsInfluenceMeasuring } from "../../services/AutoMoviePhysicsInfluenceMeasuring";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { prepareStream } from "../influence/prepareStream";
import { prepareWindField } from "./prepareWindField";

/** The factor of the mean speed by the way along it, the height and the second. */
type Factor = (along: number, height: number, second: number) => number;
type Share = Pick<IAutoMovieWind, "shear" | "gusts">;

describe("prepareWindShare", () => {
  it("grows by the power of the height for the air and for a stream, and leaves none at the ground", () => {
    for (const [name, prepare] of USERS) {
      const factor: Factor = prepare({ shear: { height: 2, exponent: 0.5 } });
      // The square root of the height over 2 metres.
      for (const [height, expected] of [[8, 2], [2, 1], [0.5, 0.5], [0, 0], [-3, 0]] as const)
        near(factor(7, height, 3), expected, 1e-15, `${name} at ${height}`);
      const gusty: Factor = prepare({ shear: { height: 2, exponent: 0.5 }, gusts: GUSTS });
      for (const height of [0, -3]) near(gusty(7, height, 3), 0, 0, `${name} with gusts at ${height}`);
    }
  });

  it("carries the gusts along with the mean and stretches them with their length", () => {
    for (const [name, prepare] of USERS) {
      const factor: Factor = prepare({ gusts: GUSTS });
      const longer: Factor = prepare({ gusts: { ...GUSTS, length: 2 * GUSTS.length } });
      let changes: number = 0;
      for (const along of [-4, 0, 1.3, 11])
        for (const second of [0, 0.7, 2.5]) {
          const here: number = factor(along, 1, second);
          // What stands here now has gone on by the mean speed later.
          near(factor(along + SPEED * 0.4, 1, second + 0.4), here, 1e-11, `${name} later`);
          near(longer(2 * along, 1, 2 * second), here, 1e-11, `${name} twice as long`);
          changes = Math.max(changes, Math.abs(factor(along, 1, second + 0.4) - here));
        }
      assert.ok(changes > 0.01, `${name} stands still`);
    }
  });

  it("gives the air and a stream one factor in any order of the seconds", () => {
    const share: Share = { shear: { height: 3, exponent: 0.2 }, gusts: GUSTS };
    const [air, stream] = USERS.map(([, prepare]) => prepare(share));
    const asked = [0, 2.5, 0, 0.7, 2.5].flatMap((second) =>
      [-4, 1.3, 11].map((along) => [along, 2, second] as const));
    for (const [along, height, second] of asked) {
      // A reader that was asked nothing else before.
      const fresh: number = USERS[1]![1](share)(along, height, second);
      assert.ok(Object.is(stream!(along, height, second), fresh));
      near(air!(along, height, second), fresh, 1e-11, `at ${along}, ${second}`);
    }
  });

  it.each([4, 8])("draws the gusts of one fluid once for %i bodies, which feel what each feels alone", (count) => {
    let draws: number = 0;
    const law: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid = {
      type: "fluid", statement: 7, during: INTERVAL, size: null, surface: WORLD, bounded: false,
      on: Array.from({ length: count }, (_, body) => body),
      density: 1.2, viscosity: 0, flow: { x: SPEED, y: 0, z: 0 },
      gusts: { intensity: 0.2, length: 30, get seed(): string { ++draws; return "one"; } },
    };
    const ask = (bodies: readonly number[]): AutoMoviePhysicsInfluenceMeasuring.IMeasured => {
      const measured = AutoMoviePhysicsInfluenceMeasuring.measure({
        bodies: bodies.map((body) => ({ body, links: [{
          mass: 4, centre: ZERO, flow: { drag: 1 }, moves: null,
          solids: [{ kind: "sphere", id: "ball", material: "wood", radius: 0.1, transform: { position: ZERO, rotation: STILL } }],
        }] })),
        roots: bodies.map((body) => ({ place: curve("place", [body, 1, 0]), attitude: ATTITUDE })),
        laws: [law], gravity: { x: 0, y: -GRAVITY, z: 0 }, interval: INTERVAL, tolerance: TOLERANCE,
      });
      assert.ok(measured.success);
      return measured.value;
    };
    const together = ask(law.on);
    assert.equal(draws, 1);
    draws = 0;
    const alone = law.on.map((body) => ask([body]));
    // The control draws again for each body.
    assert.equal(draws, count);

    assert.deepEqual(together.applied.map(({ body }) => body), law.on);
    for (const [index, { force }] of together.applied.entries())
      for (const second of [0, 0.35, 1, 1.9]) {
        const [one, own] = [force, alone[index]!.applied[0]!.force].map((from) => {
          const out: Float64Array = new Float64Array(3);
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(from, second, "right", out);
          return out;
        });
        assert.ok(own![0]! > 0);
        // Both curves keep the tolerance, a share of the weight.
        for (const axis of [0, 1, 2]) near(one![axis]!, own![axis]!, 2 * TOLERANCE * 4 * GRAVITY, `body ${index}`);
      }
  });
});

const SPEED: number = 5;
/** The mean flow, of a length of 5. */
const FLOW = { x: 3, y: 0, z: -4 };
const GUSTS: IAutoMovieWind.IGusts = { intensity: 0.25, length: 4, seed: "north" };

/** Everything that prepares the shared law, each read as the factor of its mean speed. */
const USERS: readonly (readonly [name: string, prepare: (share: Share) => Factor])[] = [
  ["the air", (share) => {
    const field = prepareWindField({ mean: FLOW, ...share });
    return (along, y, second) => {
      const { x, z } = field.at({ x: (3 * along) / SPEED, y, z: (-4 * along) / SPEED }, second);
      return (x * FLOW.x + z * FLOW.z) / (SPEED * SPEED);
    };
  }],
  ["a stream", ({ shear, gusts }) => {
    const factor = prepareStream({
      flow: FLOW,
      ...(shear && { shear: { reference: shear.height, exponent: shear.exponent } }),
      ...(gusts && { gusts }),
    });
    assert.ok(factor);
    return factor;
  }],
];

const TOLERANCE: number = 0.0001;
const GRAVITY: number = 9.80665;
const INTERVAL = { start: 0, end: 2 };
const ZERO = { x: 0, y: 0, z: 0 };
const STILL = { x: 0, y: 0, z: 0, w: 1 };
const ATTITUDE: IAutoMovieStagedCurve = curve("attitude", [0, 0, 0, 1]);
const WORLD: AutoMoviePhysicsInfluencePreparing.IFrame = {
  type: "moves", move: { place: curve("place", [0, 0, 0]), attitude: ATTITUDE },
};

/** A curve that keeps its values. */
function curve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
  return {
    kind,
    width: values.length as 1 | 3 | 4,
    times: Float64Array.of(INTERVAL.start, INTERVAL.end),
    coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
  };
}

function near(actual: number, expected: number, error: number, about: string): void {
  assert.ok(Math.abs(actual - expected) <= error, `${about}: ${actual} is not ${expected}`);
}
