import type { IAutoMovieStagingBody, IAutoMovieStagingNumber, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../internal/statement/onPart";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkManner } from "../../internal/test/staging/checkManner";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { placeBox } from "../../internal/test/staging/placeBox";
import { playActs } from "../../internal/test/staging/playActs";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import type { AutoMovieMotionWhen } from "../act/AutoMovieMotionWhen";
import { AutoMovieMotionForce } from "./AutoMovieMotionForce";

useStageCompiler();

const world = { type: "world" } as const;
const SECOND = 0.001001;
const xOf = (who: checkManner.Who): number => (who === "named" ? 0 : 3);

/** A free body of 2 kg whose place follows from Newton's second law. */
const box = (id: checkManner.Who): IAutoMovieStagingBody => placeBox({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, at: { x: xOf(id), y: 5, z: 0 } });
const placeOf = (played: Required<IPlayedActs>, who: checkManner.Who, second: number): IAutoMovieVector3 => played.frame(who, null, second).position;

/** Metres per second along +Z from 1.5 s to 2 s, where nothing acts any more. */
const speedOf = (played: Required<IPlayedActs>, who: checkManner.Who): number => (placeOf(played, who, 2).z - placeOf(played, who, 1.5).z) / 0.5;

/** An even push of 2 m/s^2 at a size of 1 has given its size times twice its seconds as the speed. */
function goesAsPushed(played: Required<IPlayedActs>, who: checkManner.Who, act: string): void {
  const end = played.second(`${who} ${act}/end`);
  assertNear(placeOf(played, who, end).z, (speedOf(played, who) * end) / 2, `${who} has gone half as far as at its last speed`, 0.003);
}

const SPAN = { size: { mean: 0.6, spread: 0.2, error: 0.01 }, lasts: { mean: 1, spread: 0.3, error: SECOND } };

describe("AutoMovieMotionForce under a manner", (): void => {
  test("a manner draws the size and the length of the push that it names", (): void => {
    checkManner({
      seconds: 2, gravity: 0, body: box, drawn: SPAN,
      act: (who, { size, lasts }) => [AutoMovieMotionForce.push({ id: `${who} pushes`, from: STAGE_START, at: onPart(who, "middle"), in: world, force: { x: 0, y: 0, z: 4 }, size, lasts })],
      read: (played, who) => {
        const lasts = played.second(`${who} pushes/end`);
        return { size: speedOf(played, who) / 2 / lasts, lasts };
      },
      holds: (played, who) => goesAsPushed(played, who, "pushes"),
    });
  });

  test("a manner draws the moment of the jolt that it names, and its momentum is the same", (): void => {
    checkManner({
      seconds: 2, gravity: 0, body: box, drawn: { waits: { mean: 0.6, spread: 0.3, error: SECOND } },
      act: (who, { waits }) => [{
        type: "group",
        id: `${who} hits`,
        statements: [
          { type: "instant", id: "comes", bounds: [{ after: STAGE_START, least: waits, most: waits }] },
          AutoMovieMotionForce.jolt({ id: "jolt", from: { type: "instant", id: "comes" }, at: onPart(who, "middle"), in: world, impulse: { x: 0, y: 0, z: 3 } }),
        ],
      }],
      read: (played, who) => ({ waits: played.second(`${who} hits/jolt/begin`) }),
      holds: (played, who) => {
        const begin = played.second(`${who} hits/jolt/begin`);
        assertNear(played.second(`${who} hits/jolt/end`), begin, `${who} is hit at one moment`);
        assertNear(placeOf(played, who, begin).z, 0, `${who} waits`);
        assertNear(speedOf(played, who), 1.5, `speed of ${who}`, 0.005);
      },
    });
  });

  test("a manner draws the length of the line that it names and how long it holds", (): void => {
    const hook = (who: checkManner.Who): IAutoMovieVector3 => ({ x: xOf(who), y: 5.5, z: 0 });
    checkManner({
      seconds: 2.4, body: box, drawn: { length: { mean: 1, spread: 0.2, error: 0.002 }, lasts: { mean: 1.8, spread: 0.2, error: SECOND } },
      act: (who, { length, lasts }) => [AutoMovieMotionForce.pull({ id: `${who} hangs`, from: STAGE_START, a: worldAt(hook(who)), b: onPart(who, "middle"), length, stretch: null, lasts })],
      read: (played, who) => ({ length: distanceOf(placeOf(played, who, 1.5), hook(who)), lasts: played.second(`${who} hangs/end`) }),
      holds: (played, who) => {
        const [end, length] = [played.second(`${who} hangs/end`), distanceOf(placeOf(played, who, 1.5), hook(who))];
        for (const share of [0.1, 0.5, 0.8, 1]) assert.ok(distanceOf(placeOf(played, who, share * end), hook(who)) <= length + 0.002, `${who} is within its line at ${share} of its time`);
        assert.ok(distanceOf(placeOf(played, who, 2.4), hook(who)) > length + 0.05, `${who} falls when it is let go`);
      },
    });
  });

  test("a manner draws the size of the wind that it names and how long it blows", (): void => {
    // So heavy that it stays far slower than the wind, whose push grows with the square of its speed.
    const heavy = (id: checkManner.Who): IAutoMovieStagingBody => placeBox({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 200, at: { x: xOf(id), y: 5, z: 0 } });
    const blows = (who: checkManner.Who, size: IAutoMovieStagingNumber, lasts: AutoMovieMotionWhen) => AutoMovieMotionForce.immerse({
      id: `${who} drifts`, from: STAGE_START, lasts,
      fluid: { on: { bodies: [who] }, surface: worldAt({ x: 0, y: 0, z: 0 }), bounded: false, density: 1.2, viscosity: 0.00002, flow: { x: 0, y: 0, z: 10 }, size },
    });
    const whole: number = speedOf(playActs({ seconds: 2, gravity: 0, bodies: [heavy("named")], statements: [blows("named", 1, 1)] }), "named");
    checkManner({
      seconds: 2, gravity: 0, body: heavy, drawn: { size: { mean: 1, spread: 0.4, error: 0.01 }, lasts: { mean: 1, spread: 0.3, error: SECOND } },
      act: (who, { size, lasts }) => [blows(who, size, lasts)],
      read: (played, who) => {
        const lasts = played.second(`${who} drifts/end`);
        return { size: Math.sqrt(speedOf(played, who) / lasts / whole), lasts };
      },
      holds: (played, who) => assert.ok(speedOf(played, who) > 0, `${who} goes with the wind`),
    });
  });

  test("a manner draws the size and the length of the field that it names", (): void => {
    checkManner({
      seconds: 2, gravity: 0, body: box, drawn: SPAN,
      act: (who, { size, lasts }) => [AutoMovieMotionForce.draw({ id: `${who} is drawn`, from: STAGE_START, lasts, field: { on: { bodies: [who] }, in: world, even: { x: 0, y: 0, z: 2 }, size } })],
      read: (played, who) => {
        const lasts = played.second(`${who} is drawn/end`);
        return { size: speedOf(played, who) / 2 / lasts, lasts };
      },
      holds: (played, who) => goesAsPushed(played, who, "is drawn"),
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
