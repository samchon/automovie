import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { actingAt, actingDuring, actingEvent, actingPast } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanLook as Look } from "./AutoMovieMotionHumanLook";

const session = motionSession.file();
const BODIES = ["m-average", "f-small"] as const;
const PHASES = [{ name: "turn", length: 0.6 }, { name: "held", length: 0.5, event: true }, { name: "back", length: 0.6, event: true }];
const WINDOW = { start: "start", end: "end", rise: { start: "start", end: "held" }, fall: { start: "back", end: "end" } } as const;

function twist(minimum: number, maximum: number, ...events: readonly string[]): IMotionFeaturePromise {
  return { type: "bend", bone: "head", axis: "twist", since: actingEvent("start"), during: actingAt(...events), minimum, maximum };
}

function aimed(name: string, body: string, position: IAutoMovieVector3, promises: readonly IMotionFeaturePromise[]): string[] {
  return playHumanOperand({
    name: `look-aim-${name}-${body}`, performers: [{ subject: "a", body }], phases: PHASES, promises,
    declare: () => [Look.aim<string>({
      ...WINDOW, effector: { type: "bone", bone: "head" }, axis: { x: 0, y: 0, z: 1 }, root: "neck",
      target: { type: "world", transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    })],
  }, session);
}

test("the head's own line points at a place on either side while it is held, and lets it go", () => {
  for (const body of BODIES) {
    for (const x of [0.8, -0.8]) {
      const point: IAutoMovieVector3 = { x, y: 1.4, z: 1.5 };
      assert.deepEqual(aimed(x > 0 ? "left" : "right", body, point, [
        {
          type: "aim", bone: "head", at: { type: "world", point }, during: actingDuring("held", "back"),
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
        },
        twist(-0.5, 0.5, "end"),
      ]), [], `${x} ${body}`);
    }
    // Nobody looks straight behind with the neck alone.
    assert.notDeepEqual(aimed("behind", body, { x: 0, y: 1.4, z: -1.5 }, [twist(-180, 180, "held")]), [], body);
  }
});

test("an act's look brings both eyes onto a place, with the head coming after as far as it is let, and refuses what is out of sight", () => {
  for (const body of BODIES)
    for (const x of [0.6, -0.6]) {
      const point: IAutoMovieVector3 = { x, y: 1.5, z: 1.5 };
      const looked = (name: string, props: Pick<Parameters<typeof Look.at<string>>[0], "recruit" | "field">, promises: readonly IMotionFeaturePromise[]): string[] => playHumanOperand({
        name: `look-at-${name}-${x > 0 ? "left" : "right"}-${body}`, performers: [{ subject: "a", body }], phases: PHASES, promises,
        declare: () => [Look.at<string>({
          start: "start", end: "end", target: { type: "world", transform: { position: point, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, ...props,
        })],
      }, session);
      const seen = (["leftEye", "rightEye"] as const).map((bone): IMotionFeaturePromise => ({
        type: "aim", bone, at: { type: "world", point }, during: actingDuring("held", "back"), maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
      }));
      assert.deepEqual(looked("eyes", { recruit: "eyes" }, [...seen, twist(-0.5, 0.5, "held")]), [], `${x} ${body}`);
      assert.deepEqual(looked("whole", {}, [...seen, x > 0 ? twist(2, 60, "held") : twist(-60, -2, "held")]), [], `${x} ${body}`);
      // The place stands some 22 degrees to the side.
      assert.notDeepEqual(looked("unseen", { field: 10 }, seen), [], `${x} ${body}`);
    }
});

test("a tilt brings one ear down and turns the head by what is stated beside it", () => {
  for (const body of BODIES)
    for (const toward of ["left", "right"] as const) {
      const tilted = (name: string, roll: number, promises: readonly IMotionFeaturePromise[]): string[] => playHumanOperand({
        name: `look-tilt-${name}-${toward}-${body}`, performers: [{ subject: "a", body }], phases: PHASES, promises,
        declare: () => [Look.tilt<string>({ ...WINDOW, roll, yaw: 12, toward })],
      }, session);
      const [low, high] = toward === "left" ? (["earLeft", "earRight"] as const) : (["earRight", "earLeft"] as const);
      const far = Math.sin(20 * Math.PI / 180) * 0.1;
      assert.deepEqual(tilted("held", 20, [
        actingPast(high, "above", low, actingDuring("held", "back"), far),
        { type: "past", point: { type: "region", region: low }, of: { type: "region", region: high }, along: { x: 0, y: 1, z: 0 }, during: actingAt("start", "end"), minimum: -0.01 },
        toward === "left" ? twist(1, 12.5, "held") : twist(-12.5, -1, "held"),
      ]), [], `${toward} ${body}`);
      assert.notDeepEqual(tilted("past-the-neck", 120, [twist(-180, 180, "held")]), [], `${toward} ${body}`);
    }
});
