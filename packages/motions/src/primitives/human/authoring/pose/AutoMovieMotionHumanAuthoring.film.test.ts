import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionHumanPartInput, IAutoMovieMotionHumanPlay } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { actingDuring, actingEvent } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { here } from "../../../../internal/test/here";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanReach } from "../reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanAuthoring as Authoring } from "./AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanTrunk } from "./AutoMovieMotionHumanTrunk";

const session = motionSession.file();
const location = here();
const SITE = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
const REACH: IAutoMovieMotionHumanPartInput = { type: "input", operation: "reachArm", name: "reach" };

/** The right palm goes to a place while the knees bend under it. */
function crouchReach(degrees: number, y: number, reach: IAutoMovieMotionHumanPartInput): IAutoMovieMotionHumanPlay {
  return {
    name: "crouchReach",
    law: {
      type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "trunkCrouch", name: "crouch" }, reach], policy: {},
    },
    binding: {
      timing: { phases: ["lower", "held", "rise"].map((name) => ({ name, length: 0.8, fixed: true })) },
      operands: {
        crouch: AutoMovieMotionHumanTrunk.crouch<string>({
          start: "lower", end: "end", rise: { start: "lower", end: "held" }, fall: { start: "rise", end: "end" },
          depth: { type: "knee", degrees }, pitch: 15,
        }),
        reach: AutoMovieMotionHumanReach.arm<string>({
          side: "right", back: "end",
          stages: [{
            type: "goal", start: "held", end: "rise",
            goal: {
              effector: { type: "hand", side: "right", surface: "palm" }, align: "frame",
              target: { type: "world", transform: { position: { x: -0.2, y, z: 0.4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
            },
          }],
        }),
      },
    },
  };
}

function played(name: string, body: string, play: IAutoMovieMotionHumanPlay, promises: readonly IMotionFeaturePromise[]): string[] {
  return playHumanOperand.feature({
    name: `authoring-over-${name}-${body}`, location, performers: [{ subject: "a", body }], promises,
    composition: AutoMovieMotionHumanChain.subject("a").play({ id: "act", location, ...play }),
  }, session);
}

test("a hand laid over a crouch stays on its place in the world while the hips sink", () => {
  for (const body of ["m-average", "f-small"])
    for (const [degrees, y] of [[40, 1], [60, 0.9]] as const)
      assert.deepEqual(played(`${degrees}`, body, crouchReach(degrees, y, Authoring.over(REACH, ["crouch"])), [
        {
          type: "apart", a: { type: "socket", socket: "palmRight" }, b: { type: "world", point: { x: -0.2, y, z: 0.4 } },
          during: actingDuring("held", "rise"), maximum: 2 * SITE,
        },
        {
          type: "travel", measure: "height", point: { type: "joint", bone: "hips" },
          from: actingEvent("start"), to: actingEvent("held"), maximum: -0.03,
        },
      ]), [], `${degrees} ${body}`);
});

test("a part over one that the act does not have is refused", () => {
  assert.notDeepEqual(played("nothing", "m-average", crouchReach(40, 1, Authoring.over(REACH, ["kneel"])), []), []);
});
