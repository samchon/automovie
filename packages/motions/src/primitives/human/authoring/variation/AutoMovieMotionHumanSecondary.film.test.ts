import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionHumanPulses } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { AutoMovieMotionHumanEveryday } from "../../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { here } from "../../../../internal/test/here";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSecondary as Secondary } from "./AutoMovieMotionHumanSecondary";

const session = motionSession.file();
const location = here();
const ANGLE = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;
const BODIES = ["m-average", "f-small"] as const;
const FILM = 6;

/** A film second. */
function second(at: number): IMotionFeatureCase.IShare {
  return { type: "share", from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" }, share: at / FILM };
}

/** Somebody stands for the whole film under one layer, with both feet planted. */
function standing(
  name: string,
  body: string,
  layer: NonNullable<IMotionFeatureCase.IPerformer["layers"]>[number],
  promises: readonly IMotionFeaturePromise[],
): string[] {
  return playHumanOperand.feature({
    name: `secondary-${name}-${body}`, location, performers: [{ subject: "a", body, layers: [layer] }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "stand", location, ...AutoMovieMotionHumanEveryday.stand({ hold: FILM }),
    }),
    promises: [
      ...(["leftFoot", "rightFoot"] as const).map((part): IMotionFeaturePromise => ({
        type: "contact", part, kind: "plant", open: true, during: { type: "between", from: second(0), to: second(FILM) },
      })),
      ...promises,
    ],
  }, session);
}

/** The chest's flexion at a film second against the film's first. */
function chest(at: number, range: IMotionFeaturePromise.IRange): IMotionFeaturePromise {
  return { type: "bend", bone: "chest", axis: "flexion", since: second(0), during: { type: "at", instants: [second(at)] }, ...range };
}

function sob(amplitude: number, time: number, duration: number): IAutoMovieMotionHumanPulses {
  return {
    name: "sob", time, duration, amplitude,
    pulses: [{
      angles: [{ bone: "chest", x: 8 }],
      pattern: { type: "keys", keys: [{ value: 0 }, { share: 0.5, value: 1 }, { share: 1, value: 0 }] },
    }],
  };
}

test("a display bends the body by its angle times its amplitude in its own time and leaves nothing behind", () => {
  for (const body of BODIES)
    for (const [amplitude, time] of [[1, 1], [0.5, 3]] as const)
      assert.deepEqual(standing(`affect-${amplitude}`, body, Secondary.affect([sob(amplitude, time, 1.2)]), [
        chest(time - 0.1, { minimum: -ANGLE, maximum: ANGLE }),
        chest(time + 0.6, { minimum: 8 * amplitude - ANGLE, maximum: 8 * amplitude + ANGLE }),
        chest(time + 1.3, { minimum: -ANGLE, maximum: ANGLE }),
      ]), [], `${amplitude} ${body}`);
});

test("two displays at once add", () => {
  for (const body of BODIES)
    assert.deepEqual(standing("affect-two", body, Secondary.affect([sob(1, 1, 1.2), sob(0.5, 1, 1.2)]), [
      chest(1.6, { minimum: 12 - ANGLE, maximum: 12 + ANGLE }),
    ]), [], body);
});

test("a display whose keys go back in time is refused", () => {
  assert.notDeepEqual(standing("affect-backwards", "m-average", Secondary.affect([{
    ...sob(1, 1, 1.2),
    pulses: [{
      angles: [{ bone: "chest", x: 8 }],
      pattern: { type: "keys", keys: [{ value: 0 }, { share: 0.6, value: 1 }, { share: 0.3, value: 0.5 }, { share: 1, value: 0 }] },
    }],
  }]), []), []);
});

test("a chest rises and falls at the rate it is given, and deeper and faster under effort", () => {
  for (const body of BODIES) {
    // Ten breaths a minute: one goes in over the first seconds of six and is out at their end.
    assert.deepEqual(standing("breath-calm", body, Secondary.breath({ rate: 10 }), [
      chest(2.5, { maximum: -1 }), chest(FILM, { minimum: -0.25, maximum: 0.25 }),
    ]), [], body);
    assert.deepEqual(standing("breath-quick", body, Secondary.breath({ rate: 20 }), [
      chest(1.25, { maximum: -1 }), chest(3, { minimum: -0.25, maximum: 0.25 }), chest(4.25, { maximum: -1 }),
    ]), [], body);
    assert.deepEqual(standing("breath-spent", body, Secondary.breath({ rate: 10, exertion: [{ end: FILM, level: 1, recovery: 30 }] }), [
      { type: "bend", bone: "chest", axis: "flexion", since: second(0), during: { type: "at", instants: [second(0.6)] }, maximum: -4 },
      chest(1.4, { minimum: -1.5 }),
    ]), [], body);
  }
});

test("an effort that ends before it begins is refused", () => {
  assert.notDeepEqual(standing("breath-backwards", "m-average", Secondary.breath({ exertion: [{ start: 3, end: 1, level: 1 }] }), []), []);
});
