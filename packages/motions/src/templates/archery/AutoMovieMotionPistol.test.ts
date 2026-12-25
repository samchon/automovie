import { AutoMovieArchetypeHandgun } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieStagingGroup } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertMirrored } from "../../internal/test/staging/assertMirrored";
import { placeModel } from "../../internal/test/staging/placeModel";
import { placePerson } from "../../internal/test/staging/placePerson";
import { playActs } from "../../internal/test/staging/playActs";
import { limbsOf } from "../../internal/whole-body/limbsOf";
import { AutoMovieMotionPosture } from "../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionPistol } from "./AutoMovieMotionPistol";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";

useStageCompiler();

/** An act with a pistol of one person who fires it with the one hand and with the other. */
function onBoth(act: (side: AutoMovieBodySide) => IAutoMovieStagingGroup) {
  const person = placePerson({ id: "a", person: "m-average", at: ORIGIN });
  const gun = placeModel({ declaration: AutoMovieArchetypeHandgun.create({ id: "gun", frame: "fullSize", model: "g17", gripDepth: 0.05, triggerTravel: 0.012 }, 1), at: ORIGIN });
  const plays = (side: AutoMovieBodySide) => playActs({
    seconds: 2, bodies: [{ ...person.body, fixed: true }, gun.body], declarations: [person.declaration, gun.declaration],
    statements: [act(side), AutoMovieMotionPosture.show({ id: "shut", from: STAGE_START, bends: [{ coordinate: { body: "gun", of: "slide" }, value: 0 }], arrives: 0, lasts: null })],
  });
  return { left: plays("left"), right: plays("right") };
}

const GRIPS = { primary: { radius: 0.019, round: 65 }, support: { radius: 0.036, round: 100, x: -0.012 } } as const;
const KICK: AutoMovieMotionPistol.IKick = { move: { x: 0, y: 0.01, z: -0.02 }, turn: { x: -8, y: 0, z: 0 }, rises: 0.05, returns: 0.25 };
const CLOSING: AutoMovieMotionPistol.IClosing = { handArrives: 0.1, handCloses: 0.2, supportCloses: 0.2, looksArrives: 0.5, indexArrives: 0.2 };
const START = { from: STAGE_START, body: "a", gun: "gun", grips: GRIPS, reach: limbsOf("a").arm(0.75), arrives: 0.6, tolerance: 2, closing: CLOSING } as const;

describe("A pistol in both hands", (): void => {
  test.each(["aim", "highReady", "lowReady"] as const)("is carried in %s by either hand, one the mirror image of the other", (how): void => {
    const carriage: AutoMovieMotionPistol.Carriage = how === "aim" ? "aim" : AutoMovieMotionPistol.READY_CARRIAGES[how];
    assertMirrored(onBoth((side) => AutoMovieMotionPistol.carry({ ...START, id: "raises", side, how: carriage })), [["raises/shown", "gun", () => "sight"]]);
  });

  test("is fired by either hand and comes back on the mark, one the mirror image of the other", (): void => {
    assertMirrored(onBoth((side) => AutoMovieMotionPistol.fire({
      ...START, id: "fires", side, travel: 0.012, lock: 0.01, breaks: 0.3, recovers: 0.32, stays: 0.1, trigger: { meets: 0.1, releases: 0.15 }, kick: KICK, shots: [],
    })), [["fires/break", "gun", () => "sight"], ["fires/end", "gun", () => "sight"]]);
  });
});
