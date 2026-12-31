import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeGesturer } from "../../../internal/test/staging/placeGesturer";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionExpression } from "./AutoMovieMotionExpression";
import { AutoMovieMotionGesture } from "./AutoMovieMotionGesture";
import { AutoMovieMotionSign } from "./AutoMovieMotionSign";

useStageCompiler();

const { actOf, aside, placed, secondOf, span } = checkVaried;
type Who = checkVaried.Who;
type Played = Required<IPlayedActs>;

const start = (who: Who) => ({ id: actOf(who), from: STAGE_START, body: who }) as const;
/** A head and two hands that hang in the air. */
const gesturer = (who: Who) => ({ ...aside(who, placeGesturer(who)), fixed: true });
const placeOf = (played: Played, who: Who, part: string | null, moment: string): IAutoMovieVector3 => played.frame(who, part, secondOf(played, who, moment), "left").position;

/** Metres by which a part has gone since the begin. */
const gone = (played: Played, who: Who, part: string | null, moment: string): number =>
  distanceOf(placeOf(played, who, part, moment), played.frame(who, part, 0).position);

/** A number that is read off a channel or a joint at a moment. */
const shown = (mean: number, spread: number, error: number, moment: string, of: string, axis?: string): checkVaried.INumber =>
  ({ mean, spread, error, read: (played, who) => played.value(who, of, secondOf(played, who, moment), axis) });

describe("Bodies that express something under a manner", (): void => {
  test("a manner draws when strokes come and how long they stand, and each reaches its place", (): void => {
    const PLACES = [["stroke0", { x: 0, y: 0.95, z: 0.5 }], ["left0", { x: 0, y: 0.95, z: 0.5 }], ["stroke1", { x: 0.2, y: 1, z: 0.5 }], ["end", { x: 0.1, y: 0.8, z: 0.4 }]] as const;
    const goes = (who: Who, place: IAutoMovieVector3) => ({ end: onPart(who, "tip"), target: worldAt(placed(who, place)), stance: UNSTATED });
    checkVaried({
      seconds: 3.5, gravity: 0, body: (who) => placeReacher({ id: who, length: 0.5, at: placed(who, ORIGIN) }),
      numbers: { first: span(0.8, "begin", "stroke0"), stays: span(0.6, "stroke0", "left0"), next: span(0.6, "left0", "stroke1"), returns: span(0.6, "left1", "end") },
      cut: ["left0", "stroke1", "tip"],
      act: (who, { first, stays, next, returns }, stop) => [AutoMovieMotionGesture.gesture({
        ...stop, id: actOf(who), from: STAGE_START, stance: UNSTATED, aims: [], returns: [{ ...goes(who, PLACES[3][1]), arrives: returns }],
        strokes: [
          { arrives: first, lasts: stays, places: [goes(who, PLACES[0][1])], shape: [], shakes: [] },
          { arrives: next, lasts: 0, places: [goes(who, PLACES[2][1])], shape: [], shakes: [] },
        ],
      })],
      holds: (played, who) => {
        const joins = ["stroke0", "left0", "stroke1", "end"].map((beat) => actOf(who) + "/" + beat);
        assertActJoins(played, who, ["tip"], joins);
        for (const [moment, place] of PLACES) assertNear(distanceOf(placeOf(played, who, "tip", moment), placed(who, place)), 0, `${who} at ${moment}`);
      },
    });
  });

  test("a manner draws when a face comes, stays and goes, and how strongly a channel of it shows", (): void => {
    checkVaried({
      seconds: 2, body: gesturer,
      numbers: { rises: span(0.3, "begin", "shown"), holds: span(0.8, "shown", "leaves"), falls: span(0.3, "leaves", "gone") },
      cut: ["begin", "shown", "head"],
      act: (who, beats, stop) => [AutoMovieMotionExpression.show({ ...start(who), ...stop, ...beats, face: { shows: { mouthSmileLeft: 0.8 } }, intensity: 0.5 })],
      holds: (played, who) => {
        const joins = ["shown", "leaves", "gone"].map((beat) => actOf(who) + "/" + beat);
        assertActJoins(played, who, ["head"], joins);
        for (const [moment, weight] of [["begin", 0], ["shown", 0.4], ["leaves", 0.4], ["gone", 0]] as const)
          assertNear(played.value(who, "mouthSmileLeft", secondOf(played, who, moment)), weight, `the mouth of ${who} at ${moment}`, 0.001);
      },
    });
  });

  test.each([0.2, 0.08])("a manner draws when lids begin to blink, with a gap of %d s between passes", (gap): void => {
    checkVaried({
      seconds: 1.5, body: gesturer,
      numbers: {
        starts: { mean: 0.25, spread: 0.08, error: 0.001001, read: (played, who) => secondOf(played, who, "begin") },
      },
      act: (who, { starts }) => [AutoMovieMotionExpression.blink({
        id: actOf(who), from: { ...STAGE_START, offset: starts }, body: who,
        blinks: { count: 2, gap, close: 0.08, dwell: 0.04, open: 0.1 },
      })],
      holds: (played, who) => {
        const joins = ["begin", "end"].map((beat) => actOf(who) + "/" + beat);
        assertActJoins(played, who, ["head"], joins);
        const begin = secondOf(played, who, "begin");
        const period = 0.22 + gap;
        assertNear(secondOf(played, who, "end") - begin, 2 * period, `${who} blinks twice`, 0.002);
        for (const lid of ["eyeBlinkLeft", "eyeBlinkRight"]) {
          for (const pass of [0, period]) {
            assertNear(played.value(who, lid, begin + pass), 0, `${who} ${lid} open at pass ${pass}`, 0.001);
            assertNear(played.value(who, lid, begin + pass + 0.08), 1, `${who} ${lid} shut at pass ${pass}`, 0.001);
            assertNear(played.value(who, lid, begin + pass + 0.12), 1, `${who} ${lid} dwells shut at pass ${pass}`, 0.001);
            assertNear(played.value(who, lid, begin + pass + 0.22), 0, `${who} ${lid} reopens at pass ${pass}`, 0.001);
          }
        }
      },
    });
  });

  test("a manner changes both blink periods without moving the opening or changing the lid sequence", (): void => {
    checkVaried({
      seconds: 1.4, body: gesturer,
      numbers: { period: span(0.4, "begin", "end", 2) },
      act: (who, { period }) => [AutoMovieMotionExpression.blink({
        ...start(who),
        blinks: { count: 2, gap: 0.1, close: 0.1, dwell: 0.1, open: 0.1, period },
      })],
      holds: (played, who) => {
        const joins = ["end"].map((beat) => actOf(who) + "/" + beat);
        assertActJoins(played, who, ["head"], joins);
        assertNear(secondOf(played, who, "begin"), 0, "the onset stays fixed", 1e-12);
        const end: number = secondOf(played, who, "end");
        for (const lid of ["eyeBlinkLeft", "eyeBlinkRight"]) {
          for (const [eighth, value] of [0, 1, 1, 0, 0, 1, 1, 0, 0].entries())
            assertNear(played.value(who, lid, end * eighth / 8), value, `${who} ${lid} at eighth ${eighth}`, 0.001);
        }
      },
    });
  });

  test("a manner draws what the postures of a face show and when, and the face comes back to rest", (): void => {
    checkVaried({
      seconds: 2, body: gesturer,
      numbers: { comes: span(0.4, "begin", "key1"), goes: span(0.6, "key1", "key2"), smile: shown(0.5, 0.2, 0.001, "key1", "mouthSmileLeft"), nod: shown(12, 4, 0.1, "key1", "head", "flexion") },
      cut: ["begin", "key1", "head"],
      act: (who, { comes, goes, smile, nod }, stop) => [AutoMovieMotionExpression.play({
        ...start(who), ...stop, pace: { type: "keyed" },
        keys: [
          { when: 0, shows: { mouthSmileLeft: 0, "head.flexion": 0 } }, { when: comes, shows: { mouthSmileLeft: smile, "head.flexion": nod } },
          { when: goes, shows: { mouthSmileLeft: 0, "head.flexion": 0 } },
        ],
      })],
      holds: (played, who) => {
        const joins = ["key1", "key2"].map((beat) => actOf(who) + "/" + beat);
        assertActJoins(played, who, ["head"], joins);
        for (const moment of ["key0", "key2", "end"]) {
          const second = secondOf(played, who, moment);
          assertNear(played.value(who, "mouthSmileLeft", second), 0, `the mouth of ${who} at ${moment}`, 0.001);
          assertNear(played.value(who, "head", second, "flexion"), 0, `the head of ${who} at ${moment}`, 0.1);
        }
      },
    });
  });

  test("a manner draws when a sign stands and how long, and the hand rises and goes home all the same", (): void => {
    checkVaried({
      seconds: 1.8, body: gesturer, numbers: { arrives: span(0.4, "begin", "shown"), lasts: span(0.5, "shown", "leaves") },
      act: (who, beats) => [AutoMovieMotionSign.give({ ...start(who), side: "right", sign: "thumbUp", face: null, times: { passes: 0, cycle: 0.5, keep: 1, overlap: 0, ...beats, back: 0.4 } })],
      holds: (played, who) => rises(played, who, ["shown", "leaves"], 0.15),
    });
  });

  test("a manner draws when the signs of a phrase stand and how long, and the hand rises and goes home all the same", (): void => {
    const lifted = (up: number) => ({
      near: { lead: { at: { from: "chest", surface: "Palm" as const, out: 0.3, up, ahead: 0.5, fingers: { x: 0, y: 1, z: 0.2 }, palm: { x: 0, y: 0, z: 1 } } } }, times: { arrives: 0, lasts: 0 },
    });
    checkVaried({
      seconds: 3, body: gesturer,
      numbers: { first: span(0.5, "begin", "shown0"), stays: span(0.3, "shown0", "leaves0"), second: span(0.5, "leaves0", "shown1"), rests: span(0.3, "shown1", "leaves1") },
      act: (who, { first, stays, second, rests }) => [AutoMovieMotionSign.phrase({
        ...start(who), side: "right",
        signs: [
          { sign: lifted(0), times: { passes: 0, cycle: 0.4, keep: 1, overlap: 0, arrives: first, lasts: stays, back: null } },
          { sign: lifted(0.4), times: { passes: 0, cycle: 0.4, keep: 1, overlap: 0, arrives: second, lasts: rests, back: 0.5 } },
        ],
      })],
      holds: (played, who) => {
        rises(played, who, ["shown0", "leaves0", "shown1", "leaves1"], 0.1);
        const [low, high] = ["shown0", "shown1"].map((moment) => placeOf(played, who, "rightPalm", moment).y) as [number, number];
        assert.ok(high > low + 0.1, `the last sign of ${who} is higher than ${low}: ${high}`);
      },
    });
  });

  test("a manner draws when a hand points and how long, and it points at the thing all the same", (): void => {
    const target = { x: 0.4, y: 1.4, z: 2 };
    checkVaried({
      seconds: 1.8, body: gesturer, numbers: { arrives: span(0.4, "begin", "stroke0"), lasts: span(0.4, "stroke0", "left0") },
      act: (who, beats) => [AutoMovieMotionSign.point({ ...start(who), ...beats, side: "right", with: "index", toward: worldAt(placed(who, target)), back: 0.4, within: { aim: 4 } })],
      holds: (played, who) => {
        rises(played, who, ["stroke0", "left0"], 0.1);
        for (const moment of ["stroke0", "left0"]) {
          const { position, rotation: { x, y, z, w } } = played.frame(who, "rightIndexTip", secondOf(played, who, moment), "left");
          const goal = placed(who, target);
          const way = { x: goal.x - position.x, y: goal.y - position.y, z: goal.z - position.z };
          const along = 2 * (x * y - z * w) * way.x + (1 - 2 * (x * x + z * z)) * way.y + 2 * (y * z + x * w) * way.z;
          const miss = (AutoMovieGeometryMath.acos(Math.min(1, along / AutoMovieGeometryMath.hypot(way.x, way.y, way.z))) * 180) / Math.PI;
          assert.ok(miss <= 4.5, `${who} points ${miss} degrees beside it at ${moment}`);
        }
      },
    });
  });

  test("a manner draws when a size is shown and how long, and the palms stand that far apart all the same", (): void => {
    checkVaried({
      seconds: 2.4, body: gesturer,
      numbers: { arrives: span(0.5, "begin", "stroke0"), changes: span(0.5, "left0", "stroke1"), lasts: span(0.4, "stroke1", "left1") },
      act: (who, { arrives, changes, lasts }) => [AutoMovieMotionSign.size({
        ...start(who), metres: 0.25, to: { metres: 0.45, arrives: changes }, fingers: "flat", place: { up: 0.1, ahead: 0.45 }, arrives, lasts, back: 0.4,
      })],
      holds: (played, who) => {
        for (const [moment, metres] of [["stroke0", 0.25], ["stroke1", 0.45], ["left1", 0.45]] as const)
          assertNear(distanceOf(placeOf(played, who, "leftPalm", moment), placeOf(played, who, "rightPalm", moment)), metres, `the palms of ${who} at ${moment}`, 0.03);
        for (const palm of ["leftPalm", "rightPalm"]) assertNear(gone(played, who, palm, "end"), 0, `${palm} of ${who} is home`, 0.003);
      },
    });
  });
});

/** Whether the right hand is up at the moments and home at the end. */
function rises(played: Played, who: Who, moments: readonly string[], least: number): void {
  const stood = played.frame(who, "rightPalm", 0).position.y;
  for (const moment of moments) {
    const { y } = placeOf(played, who, "rightPalm", moment);
    assert.ok(y > stood + least, `the hand of ${who} is at ${y} at ${moment}, and was at ${stood}`);
  }
  assertNear(gone(played, who, "rightPalm", "end"), 0, `the hand of ${who} is home`, 0.003);
}
