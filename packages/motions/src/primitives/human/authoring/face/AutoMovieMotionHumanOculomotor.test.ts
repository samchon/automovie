import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionHumanPlay, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  actingAt, actingEvent, actingOrder, actingRests, actingShows,
} from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { here } from "../../../../internal/test/here";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { lasts } from "../../../../internal/test/motions/lasts";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanOculomotor as Eyes } from "./AutoMovieMotionHumanOculomotor";

const session = motionSession.file();
const location = here();
const BODIES = ["m-average", "f-small"] as const;

function played(
  name: string,
  body: IMotionFeatureCase.IPerformer["body"],
  play: IAutoMovieMotionHumanPlay,
  promises: readonly IMotionFeaturePromise[],
): string[] {
  return playHumanOperand.feature({
    name: `${name}-${body}`, location, performers: [{ subject: "a", body }],
    composition: AutoMovieMotionHumanChain.subject("a").play({ id: "act", location, ...play }),
    promises,
  }, session);
}

/** Both eyes look at a place within the angle a film may be off by. */
function aimed(point: IAutoMovieVector3, ...events: readonly string[]): readonly IMotionFeaturePromise[] {
  return (["leftEye", "rightEye"] as const).map((bone) => ({
    type: "aim", bone, at: { type: "world", point }, during: actingAt(...events),
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
  }));
}

function target(position: IAutoMovieVector3) {
  return { type: "world", transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } } } as const;
}

describe("AutoMovieMotionHumanOculomotor", () => {
  test("a blink shuts the lids as far, as long and as often as it states", () => {
    const LIDS = { eyeBlinkLeft: 0.8, eyeBlinkRight: 0.8 };
    for (const body of BODIES) {
      const { close, dwell, open } = Eyes.BLINKS.slow;
      assert.deepEqual(played("blink-slow", body, Eyes.blink(Eyes.BLINKS.slow), [
        lasts(actingEvent("start"), actingEvent("blink1Shut"), close),
        lasts(actingEvent("blink1Shut"), actingEvent("blink1Open"), dwell),
        lasts(actingEvent("blink1Open"), actingEvent("end"), open),
        actingShows("eyeBlinkLeft", "blink1Shut", 0.9), actingShows("eyeBlinkRight", "blink1Open", 0.9),
        actingRests("eyeBlinkLeft", "end"),
      ]), [], body);
      assert.deepEqual(played("blink-flutter", body, Eyes.blink({
        kind: "flutter", close: 0.1, dwell: 0.05, open: 0.1, gap: 0.2, count: 4, lids: LIDS,
      }), [
        actingOrder("blink1Shut", "blink1Gap", "blink2Shut", "blink3Shut", "blink4Shut"),
        // One closure and the gap after it.
        lasts(actingEvent("blink1Shut"), actingEvent("blink2Shut"), 0.45),
        ...[1, 2, 3, 4].map((n) => actingShows("eyeBlinkLeft", `blink${n}Shut`, 0.75)),
        { type: "show", channel: "eyeBlinkLeft", maximum: 0.81, during: actingAt("blink4Shut") },
        actingRests("eyeBlinkLeft", "blink1Gap"), actingRests("eyeBlinkRight", "end"),
      ]), [], body);
    }
  });

  test("a wink shuts the eye of its side and leaves the other open", () => {
    for (const body of BODIES)
      for (const [side, own, other] of [
        ["left", "eyeBlinkLeft", "eyeBlinkRight"], ["right", "eyeBlinkRight", "eyeBlinkLeft"],
      ] as const)
        assert.deepEqual(played(`wink-${side}`, body, Eyes.blink({ ...Eyes.BLINKS.wink, side }), [
          actingShows(own, "blink1Shut", 0.9),
          { type: "show", channel: other, maximum: 0.2, during: actingAt("blink1Shut") },
          actingRests(own, "end"),
        ]), [], `${side} ${body}`);
  });

  test("the eyes go to a target on either side and stay on it, the head still or coming after", () => {
    for (const body of BODIES)
      for (const x of [1.2, -1.2]) {
        const point: IAutoMovieVector3 = { x, y: 1.5, z: 2 };
        const head = (minimum: number, maximum: number): IMotionFeaturePromise => ({
          type: "bend", bone: "head", axis: "twist", since: actingEvent("start"), during: actingAt("back"), minimum, maximum,
        });
        assert.deepEqual(played(`saccade-eyes-${x}`, body, Eyes.saccade({ mode: "eyeOnly", target: target(point), hold: 1, back: 0.4 }), [
          ...aimed(point, "back"), head(-0.5, 0.5), lasts(actingEvent("start"), actingEvent("back"), 1),
        ]), [], `${x} ${body}`);
        assert.deepEqual(played(`saccade-head-${x}`, body, Eyes.saccade({ mode: "eyeLeadHead", target: target(point), hold: 1.5, back: 0.6 }), [
          ...aimed(point, "back"), x > 0 ? head(2, 60) : head(-60, -2),
        ]), [], `${x} ${body}`);
      }
  });

  test("a glimpse comes back and rests, with the blink that carried it", () => {
    const point: IAutoMovieVector3 = { x: 0.8, y: 1.5, z: 2 };
    for (const body of BODIES)
      assert.deepEqual(played("glimpse", body, Eyes.saccade({
        mode: "glimpseAndReturn", target: target(point), hold: 0.6, back: 0.4, rest: 0.6, blink: Eyes.BLINKS.natural,
      }), [
        actingOrder("blink1Shut", "back", "home"), ...aimed(point, "back"),
        actingShows("eyeBlinkLeft", "blink1Shut", 0.9), lasts(actingEvent("home"), actingEvent("end"), 0.6),
        ...(["leftEye", "rightEye"] as const).map((bone): IMotionFeaturePromise => ({
          type: "bend", bone, axis: "twist", since: actingEvent("start"), during: actingAt("home", "end"), minimum: -1, maximum: 1,
        })),
      ]), [], body);
  });

  test("a closure or a stay of less than no time is refused", () => {
    const point: IAutoMovieVector3 = { x: 0.8, y: 1.5, z: 2 };
    assert.notDeepEqual(played("blink-backwards", "m-average", Eyes.blink({ ...Eyes.BLINKS.slow, close: -0.1 }), [actingRests("eyeBlinkLeft", "end")]), []);
    assert.notDeepEqual(played("saccade-backwards", "m-average", Eyes.saccade({
      mode: "eyeOnly", target: target(point), hold: -1, back: 0.4,
    }), aimed(point, "back")), []);
  });
});
