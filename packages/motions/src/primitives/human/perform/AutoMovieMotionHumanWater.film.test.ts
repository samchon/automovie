import type { IAutoMovieMotionHumanWater } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { actingAt, actingEvent } from "../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePromise } from "../../../executable/cases/feature/IMotionFeaturePromise";
import { here } from "../../../internal/test/here";
import { humanBasePlay } from "../../../internal/test/motions/humanBasePlay";
import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanChain } from "../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanWater as Water } from "./AutoMovieMotionHumanWater";

const session = motionSession.file();
const location = here();
const BODIES = ["m-average", "f-small"] as const;
const HIPS = { type: "joint", bone: "hips" } as const;
const AHEAD = { x: 0, y: 0, z: 1 } as const;

/** A person who stood under water level is carried by the water from the first second. */
function carried(
  name: string,
  body: string,
  props: Omit<IAutoMovieMotionHumanWater.IImmersed<string>, "start" | "end">,
  promises: readonly IMotionFeaturePromise[],
  seconds: number = 2,
): string[] {
  return playHumanOperand.feature({
    name: `water-${name}-${body}`, location, performers: [{ subject: "a", body }], promises,
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "act", location,
      ...humanBasePlay(Water.immersed<string>({ ...props, start: "start", end: "end" }), [
        { name: "water", length: seconds, fixed: true, event: false },
      ]),
    }),
  }, session);
}

/** Metres ahead at the end of the water's time. */
function goesAhead(range: IMotionFeaturePromise.IRange): IMotionFeaturePromise {
  return { type: "travel", point: HIPS, along: AHEAD, from: actingEvent("start"), to: actingEvent("end"), ...range };
}

test("a body left to the water lies at its surface, wherever that stands", () => {
  for (const body of BODIES)
    for (const surface of [1, 1.3])
      assert.deepEqual(carried(`float-${surface}`, body, { water: { surface } }, [
        ...(["hips", "chest"] as const).map((bone): IMotionFeaturePromise => ({
          type: "past", point: { type: "joint", bone }, of: { type: "world", point: { x: 0, y: surface, z: 0 } },
          along: { x: 0, y: 1, z: 0 }, during: actingAt("end"), minimum: -0.25, maximum: 0.1,
        })),
        { type: "contact", part: "leftFoot", open: false, during: actingAt("end") },
        { type: "contact", part: "rightFoot", open: false, during: actingAt("end") },
      ]), [], `${surface} ${body}`);
});

test("water without weight and a speed backwards are refused", () => {
  assert.notDeepEqual(carried("weightless", "m-average", { water: { surface: 1, density: 0 } }, []), []);
  assert.notDeepEqual(carried("backwards", "m-average", { water: { surface: 1 }, speed: -1 }, []), []);
});

test("a glide goes on head first, slower and slower, and comes to a stop when it is told", () => {
  for (const body of BODIES) {
    for (const speed of [1, 1.6])
      assert.deepEqual(carried(`glide-${speed}`, body, { water: { surface: 1.2 }, speed }, [
        // Drag takes some of the way that the first speed alone would make in two seconds.
        goesAhead({ minimum: 0.25 * speed * 2, maximum: 0.9 * speed * 2 }),
      ]), [], `${speed} ${body}`);
    assert.deepEqual(carried("stop", body, { water: { surface: 1.2 }, speed: 1, stop: true }, [
      goesAhead({ minimum: 0.1, maximum: 1 }),
      {
        type: "travel", point: HIPS, to: actingEvent("end"),
        from: { type: "share", from: actingEvent("start"), to: actingEvent("end"), share: 0.95 }, maximum: 0.02,
      },
    ]), [], body);
  }
});

test("one stroke from rest drives the body ahead, and farther with fins on the feet", () => {
  for (const body of BODIES) {
    assert.deepEqual(carried("stroke", body, { water: { surface: 1.2 }, stroke: "breaststroke" }, [goesAhead({ minimum: 0.2, maximum: 2.5 })]), [], body);
    assert.deepEqual(carried("fins", body, { water: { surface: 1.2, fins: 0.06 }, stroke: "breaststroke" }, [goesAhead({ minimum: 0.4, maximum: 3.5 })]), [], body);
  }
});
