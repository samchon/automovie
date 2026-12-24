import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerLocation,
  IAutoMovieInstantReference,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieStagingGroup,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionContact,
  AutoMovieMotionExchange,
  AutoMovieMotionPosture,
  AutoMovieMotionReach,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { sdkBody } from "./internal/sdkBody";
import { sdkFrames } from "./internal/sdkFrames";
import { sdkPlay } from "./internal/sdkPlay";
import { sdkStage } from "./internal/sdkStage";
import { sdkStand } from "./internal/sdkStand";
import { sdkWalk } from "./internal/sdkWalk";

/**
 * An SDK consumer composes shipped acts of two persons through the package
 * entries alone.
 *
 * Scenarios:
 *
 * 1. Two persons face each other 1.3 m apart. `a` stands for half a second,
 *    walks 0.5 m, lays both palms together before the chest and then offers a
 *    hand. Each act begins at a moment of the one before it.
 * 2. `b` listens from the third beat of a 90 bpm score on and does not take the
 *    hand: the head is shaken while the hand is offered, and nothing joins the
 *    two bodies.
 * 3. `a` breathes beneath all of it, and the palms stay on each other.
 * 4. Every state is the same in forward, reverse and shuffled order, nothing is
 *    found that is not as declared, and the real-time ratio is printed.
 */
export function test_sdk_motion_compose(): void {
  const { moment, near, on, stood, UNSTATED } = sdkFrames;
  const location: IAutoMovieCompilerLocation = {
    file: "test_sdk_motion_compose.ts",
    line: 43,
    column: 1,
  };
  const within: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
  const beat: number = (2 * 60) / 90;
  // A vertical palm halfway between both, whose fingers point at the partner.
  const offered: IAutoMovieRigidTransform = {
    position: { x: -0.12, y: 1.1, z: 0.9 },
    rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
  };
  const hangs = (side: AutoMovieHumanSide) => ({
    end: on("a", `${side}Palm`),
    target: stood(on("a", `${side}Palm`), moment("closes/end")),
    arrives: 0.5,
    stance: UNSTATED,
  });
  const turnsHead = (
    id: string,
    from: IAutoMovieInstantReference,
    axis: string,
    degrees: readonly number[],
  ): IAutoMovieStagingGroup => {
    const [first, ...others] = [0, ...degrees, 0].map((
      value,
      index,
    ): AutoMovieMotionPosture.IPlay.IKey =>
      ({ when: index === 0 ? 0 : 0.3, values: [{ of: "head", axis, value }] }));
    return AutoMovieMotionPosture.play({
      id,
      location,
      from,
      body: "b",
      pace: { type: "keyed" },
      keys: [first!, ...others],
    });
  };

  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const staging: IAutoMovieStaging = sdkStage(compiler, {
      id: "sdk-compose", location, end: moment("offers/end", 0.3),
      people: [
        { human: sdkBody("a"), at: { x: 0, z: 0 } },
        { human: sdkBody("b"), at: { x: 0, z: 1.3, facing: 180 } },
      ],
      statements: [
        { type: "instant", id: "beat", location, at: { type: "second", second: beat } },
        AutoMovieMotionPosture.layOver({
          id: "breathes", location, from: moment("start"), lasts: null, ramp: 1,
          on: [{ type: "coordinate", coordinate: { body: "a", of: "chest", axis: "flexion" }, factor: -1 }],
          law: { type: "wave", period: 4, sines: [{ amplitude: 1, phase: 0 }] },
        }),
        sdkStand("a", location, moment("closes/begin")),
        sdkStand("b", location, null),
        sdkWalk({
          id: "closes", person: "a", location, from: moment("start", 0.5),
          at: { x: 0, z: 0 }, metres: 0.5, steps: 2, seconds: 0.55, within,
        }),
        turnsHead("listens", moment("beat"), "abduction", [8, 8]),
        AutoMovieMotionContact.rest({
          id: "palms", location, from: moment("closes/end"), arrives: 0.5, lasts: 0.3,
          a: on("a", "leftPalm"),
          // The fingers of both hands point the same way.
          b: on("a", "rightPalm"),
          hold: near(20), stance: UNSTATED,
        }),
        // The left palm looks to the right with its fingers up, a hand's length before the chest.
        AutoMovieMotionReach.bring({
          id: "raises", location, from: moment("palms/begin"), arrives: moment("palms/contact"), stays: moment("palms/end"),
          end: on("a", "leftPalm"),
          target: { type: "offset", from: on("a", "chest"), by: { position: { x: 0, y: 0, z: 0.25 }, rotation: { x: -0.5, y: 0.5, z: 0.5, w: 0.5 } } },
          hold: near(20), stance: UNSTATED,
        }),
        AutoMovieMotionReach.bring({ ...hangs("left"), id: "lowers", location, from: moment("palms/end") }),
        AutoMovieMotionExchange.handshake({
          id: "offers", location, from: moment("palms/end"), arrives: 0.5,
          answer: { type: "refuses", dwell: 1 },
          offers: {
            end: on("a", "rightPalm"), target: { type: "offset", from: { type: "world" }, by: offered },
            arrives: 0.5, hold: near(15), stance: UNSTATED,
          },
          receives: UNSTATED, bearings: [], balanced: [], returns: [hangs("right")],
        }),
        turnsHead("refuses", moment("offers/contact"), "twist", [15, -15]),
      ],
    });
    const played: sdkPlay.IPlayed = sdkPlay(
      "walk, touch, breath, score and a refused offer",
      compiler,
      staging,
    );
    const near6 = (
      left: string,
      right: string | number,
      message: string,
    ): void => {
      const other: number = typeof right === "number"
        ? right
        : played.second(right);
      assert.ok(Math.abs(played.second(left) - other) <= 1e-6, message);
    };
    near6("closes/begin", 0.5, "The stand is cut after half a second");
    near6("listens/begin", beat, "The listener starts on the beat");
    near6("palms/begin", "closes/end", "The gesture follows the walk");
    near6("raises/arrival", "palms/contact", "Both palms arrive together");
    near6("offers/begin", "palms/end", "The offer follows the gesture");
    near6(
      "refuses/begin",
      "offers/contact",
      "The answer comes with the offered hand",
    );
    const order: readonly number[] = ["begin", "contact", "leaves", "end"].map(
      (name) => played.second(`offers/${name}`),
    );
    assert.deepEqual(
      order,
      [...order].sort((a, b) => a - b),
    );
    assert.equal(new Set(order).size, order.length);

    // The palms are on each other, and later one of them is offered alone.
    const distance = (a: IAutoMovieVector3, b: IAutoMovieVector3): number => Math.hypot(
      a.x - b.x,
      a.y - b.y,
      a.z - b.z,
    );
    const palm = (
      person: string,
      side: AutoMovieHumanSide,
      id: string,
    ): IAutoMovieVector3 =>
      played.place(person, `${side}Palm`, played.second(id)).position;
    assert.ok(
      distance(palm("a", "left", "palms/contact"), palm("a", "right", "palms/contact")) <= within,
    );
    assert.ok(
      distance(palm("a", "right", "offers/contact"), offered.position) <= within,
    );
    assert.ok(
      distance(palm("b", "right", "offers/begin"), palm("b", "right", "offers/leaves")) <= 0.05,
      "The partner keeps the hand down",
    );
    const [one, other] = ["a", "b"].map((person) =>
      played.motion.bodies.findIndex(({ id }) => id === person),
    );
    assert.ok(!played.motion.relations.some(({ a, b }) =>
      a.type === "fixed" && b.type === "fixed" && [[one, other], [other, one]].some((
        [left, right],
      ) => a.body === left && b.body === right),
    ), "Nothing joins both persons");
  } finally {
    compiler.close();
  }
}
