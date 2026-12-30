import type { IAutoMovieStagingBody, IAutoMovieStagingNumber, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { onPart } from "../../internal/statement/onPart";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../internal/test/staging/assertJoined";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { placeBox } from "../../internal/test/staging/placeBox";
import { playActs } from "../../internal/test/staging/playActs";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import type { AutoMovieMotionWhen } from "../act/AutoMovieMotionWhen";
import { AutoMovieMotionForce } from "./AutoMovieMotionForce";

useStageCompiler();

const { actOf, placed, secondOf, span } = checkVaried;
const world = { type: "world" } as const;
const SECOND = 0.001001;

/** A second at which every fall onto a line is over: the longest one takes 0.4 s. */
const TAUT = 0.7;

/** A free body of 2 kg whose place follows from Newton's second law. */
const box = (id: checkVaried.Who): IAutoMovieStagingBody => placeBox({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, at: placed(id, { x: 0, y: 5, z: 0 }) });
const placeOf = (played: Required<IPlayedActs>, who: checkVaried.Who, second: number): IAutoMovieVector3 => played.frame(who, null, second).position;

/** Metres per second along +Z from 1.5 s to 2 s, where nothing acts any more. */
const speedOf = (played: Required<IPlayedActs>, who: checkVaried.Who): number => (placeOf(played, who, 2).z - placeOf(played, who, 1.5).z) / 0.5;

/** An even push of 2 m/s^2 at a size of 1 gives its size times twice its seconds as the speed, and no step of speed at either end. */
function goesAsPushed(played: Required<IPlayedActs>, who: checkVaried.Who): void {
  const end = secondOf(played, who, "end");
  assertNear(placeOf(played, who, end).z, (speedOf(played, who) * end) / 2, `${who} has gone half as far as at its last speed`, 0.003);
  for (const [second, speed] of [[0, 0], [end, speedOf(played, who)]] as const) for (const side of ["left", "right"] as const)
    assertNear(velocityOf(played, who, second, side), speed, `speed of ${who} on the ${side} of ${second}`, 0.005);
}

/** Metres per second along +Z on one side of a moment. */
function velocityOf(played: Required<IPlayedActs>, who: checkVaried.Who, second: number, side: "left" | "right"): number {
  const body = played.reader.read({ second, side, rates: true }).bodies[played.motion.bodies.findIndex(({ id }) => id === who)];
  assert.ok(body?.type === "present" && body.velocities);
  return body.velocities[2]!;
}

const LASTS: checkVaried.INumber = { ...span(1, "begin", "end"), spread: 0.3 };
const SPAN = {
  lasts: LASTS,
  size: { mean: 0.6, spread: 0.2, error: 0.01, read: (played, who) => speedOf(played, who) / 2 / secondOf(played, who, "end") } satisfies checkVaried.INumber,
};

describe("AutoMovieMotionForce under a manner", (): void => {
  test("a manner varies the size and the length of the push that it names", (): void => {
    checkVaried({
      seconds: 2, gravity: 0, body: box, numbers: SPAN,
      act: (who, { size, lasts }) => [AutoMovieMotionForce.push({ id: actOf(who), from: STAGE_START, at: onPart(who, "middle"), in: world, force: { x: 0, y: 0, z: 4 }, size, lasts })],
      holds: goesAsPushed,
    });
  });

  test("a manner varies the moment and the momentum of the jolt that it names", (): void => {
    checkVaried({
      seconds: 2, gravity: 0, body: box,
      numbers: {
        waits: { mean: 0.6, spread: 0.3, error: SECOND, read: (played, who) => secondOf(played, who, "jolt/begin") },
        impulse: { mean: 3, spread: 1, error: 0.01, read: (played, who) => 2 * speedOf(played, who) },
      },
      act: (who, { waits, impulse }) => [{
        type: "group",
        id: actOf(who),
        statements: [
          after("comes", STAGE_START, waits),
          AutoMovieMotionForce.jolt({ id: "jolt", from: at("comes"), at: onPart(who, "middle"), in: world, impulse: { x: 0, y: 0, z: impulse } }),
        ],
      }],
      holds: (played, who) => {
        const begin = secondOf(played, who, "jolt/begin");
        assertNear(secondOf(played, who, "jolt/end"), begin, `${who} is hit at one moment`);
        assertNear(placeOf(played, who, begin).z, 0, `${who} waits`);
        // The momentum arrives at once: none before the moment and all of it behind.
        assertNear(velocityOf(played, who, begin, "left"), 0, `${who} rests before`, 0.001);
        assertNear(velocityOf(played, who, begin, "right"), speedOf(played, who), `${who} has its speed behind`, 0.005);
      },
    });
  });

  test("a manner varies the length of the line that it names and how long it holds", (): void => {
    const hook = (who: checkVaried.Who): IAutoMovieVector3 => placed(who, { x: 0, y: 5.5, z: 0 });
    checkVaried({
      seconds: 2.4, body: box,
      numbers: {
        length: { mean: 1, spread: 0.2, error: 0.002, read: (played, who) => distanceOf(placeOf(played, who, TAUT), hook(who)) },
        lasts: { ...span(1.8, "begin", "end"), spread: 0.2 },
      },
      act: (who, { length, lasts }) => [AutoMovieMotionForce.pull({ id: actOf(who), from: STAGE_START, a: worldAt(hook(who)), b: onPart(who, "middle"), length, stretch: null, lasts })],
      holds: (played, who) => {
        const [end, length] = [secondOf(played, who, "end"), distanceOf(placeOf(played, who, TAUT), hook(who))];
        assert.ok(distanceOf(placeOf(played, who, 0.1), hook(who)) < length, `${who} falls before the line is taut`);
        for (const share of [0.25, 0.5, 0.75, 1])
          assertNear(distanceOf(placeOf(played, who, TAUT + share * (end - TAUT)), hook(who)), length, `${who} hangs at the length at ${share} of its hanging`, 0.005 * length);
        assert.ok(distanceOf(placeOf(played, who, 2.4), hook(who)) > length + 0.05, `${who} falls when it is let go`);
        assertJoined(played, who, [null], [`${actOf(who)}/end`]);
      },
    });
  });

  test("a manner varies the size of the wind that it names and how long it blows", (): void => {
    // So heavy that it stays far slower than the wind, whose push grows with the square of its speed.
    const heavy = (id: checkVaried.Who): IAutoMovieStagingBody => placeBox({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 200, at: placed(id, { x: 0, y: 5, z: 0 }) });
    const blows = (who: checkVaried.Who, size: IAutoMovieStagingNumber, lasts: AutoMovieMotionWhen) => AutoMovieMotionForce.immerse({
      id: actOf(who), from: STAGE_START, lasts,
      fluid: { on: { bodies: [who] }, surface: worldAt({ x: 0, y: 0, z: 0 }), bounded: false, density: 1.2, viscosity: 0.00002, flow: { x: 0, y: 0, z: 10 }, size },
    });
    const whole: number = speedOf(playActs({ seconds: 2, gravity: 0, bodies: [heavy("named")], statements: [blows("named", 1, 1)] }), "named");
    checkVaried({
      seconds: 2, gravity: 0, body: heavy,
      numbers: {
        lasts: LASTS,
        size: { mean: 1, spread: 0.4, error: 0.01, read: (played, who) => Math.sqrt(speedOf(played, who) / secondOf(played, who, "end") / whole) },
      },
      act: (who, { size, lasts }) => [blows(who, size, lasts)],
      holds: (played, who) => {
        assert.ok(speedOf(played, who) > 0, `${who} goes with the wind`);
        assertJoined(played, who, [null], [`${actOf(who)}/end`]);
      },
    });
  });

  test("a manner varies the size and the length of the field that it names", (): void => {
    checkVaried({
      seconds: 2, gravity: 0, body: box, numbers: SPAN,
      act: (who, { size, lasts }) => [AutoMovieMotionForce.draw({ id: actOf(who), from: STAGE_START, lasts, field: { on: { bodies: [who] }, in: world, even: { x: 0, y: 0, z: 2 }, size } })],
      holds: goesAsPushed,
    });
  });
});

describe("AutoMovieMotionForce asked for what cannot be", (): void => {
  const pushed = { id: "acts", from: STAGE_START, at: worldAt({ x: 0, y: 5, z: 0 }), in: world };
  test.each([
    ["push", AutoMovieMotionForce.push({ ...pushed, force: { x: 0, y: 0, z: 4 }, lasts: 1 })],
    ["jolt", AutoMovieMotionForce.jolt({ ...pushed, impulse: { x: 0, y: 0, z: 4 } })],
  ])("a %s at a place of the world names the place, and the body stays", (_, act): void => {
    const { played, errors, warnings } = drawActs({ seconds: 1, gravity: 0, bodies: [box("named")], statements: [act] });
    assert.ok([...errors, ...warnings].some(({ kind, segments }) => kind === "unsupported" && segments.slice(-2).join("/") === "law/at"), JSON.stringify([...errors, ...warnings].map(({ kind, path }) => [kind, path])));
    assertNear(placeOf(played, "named", 1).z, 0, "it stays");
  });

  test("a line shorter than the way between two posts names its length, and both stay", (): void => {
    const post = (id: string, x: number): IAutoMovieStagingBody => placeBox({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, at: { x, y: 1, z: 0 } });
    const { played, errors, warnings } = drawActs({
      seconds: 1, bodies: [post("one", 0), post("two", 2)],
      statements: [AutoMovieMotionForce.pull({ id: "ties", from: STAGE_START, a: onPart("one", "middle"), b: onPart("two", "middle"), length: 1.5, stretch: null, lasts: null })],
    });
    assert.ok([...errors, ...warnings].some(({ kind, segments, value }) => kind === "missed" && segments.slice(-1)[0] === "length" && Math.abs((value as number) - 0.5) < 0.001), JSON.stringify([...errors, ...warnings].map(({ kind, path }) => [kind, path])));
    assertNear(distanceOf(played.frame("one", null, 1).position, played.frame("two", null, 1).position), 2, "they stay");
  });

  test.each([
    ["fluid", AutoMovieMotionForce.immerse({
      id: "acts", from: STAGE_START, lasts: null,
      fluid: { on: { bodies: ["post"] }, surface: worldAt({ x: 0, y: 0, z: 0 }), bounded: false, density: 1.2, viscosity: 0.00002, flow: { x: 0, y: 0, z: 10 } },
    })],
    ["field", AutoMovieMotionForce.draw({ id: "acts", from: STAGE_START, lasts: null, field: { on: { bodies: ["post"] }, in: world, even: { x: 0, y: 0, z: 2 } } })],
  ])("a %s that acts on nothing that can move is told, and the post stays", (_, act): void => {
    const { played, errors, warnings } = drawActs({ seconds: 1, bodies: [placeBox({ id: "post", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, at: { x: 0, y: 1, z: 0 } })], statements: [act] });
    assert.ok([...errors, ...warnings].some(({ kind }) => kind === "missing"), JSON.stringify([...errors, ...warnings].map(({ kind, path }) => [kind, path])));
    assertNear(played.frame("post", null, 1).position.z, 0, "it stays");
  });
});
