import { AutoMovieArchetypeHandgun } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { onPart } from "../../internal/statement/onPart";
import { shifted } from "../../internal/statement/shifted";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertMirrored } from "../../internal/test/staging/assertMirrored";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeModel } from "../../internal/test/staging/placeModel";
import { placePerson } from "../../internal/test/staging/placePerson";
import { playActs } from "../../internal/test/staging/playActs";
import { worldAt } from "../../internal/test/staging/worldAt";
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

  test("carry observes sight placement, eyes, toward, reach, and arrives", (): void => {
    const person = placePerson({ id: "a", person: "m-average", at: ORIGIN });
    const gun = placeModel({ declaration: AutoMovieArchetypeHandgun.create({ id: "gun", frame: "fullSize", model: "g17", gripDepth: 0.05, triggerTravel: 0.012 }, 1), at: ORIGIN });
    const target = { x: 0.2, y: 1.5, z: 5 };
    const played = playActs({
      seconds: 1.5, bodies: [{ ...person.body, fixed: true }, gun.body], declarations: [person.declaration, gun.declaration],
      statements: [
        AutoMovieMotionPistol.carry({ ...START, id: "raises", side: "right", how: "aim", toward: worldAt(target), reach: limbsOf("a").arm(0.72), arrives: 0.5 }),
        AutoMovieMotionPosture.show({ id: "shut", from: STAGE_START, bends: [{ coordinate: { body: "gun", of: "slide" }, value: 0 }], arrives: 0, lasts: null }),
      ],
    });
    assertNear(played.second("raises/shown"), 0.5, "arrives sets shown");
    assertNear(played.second("raises/end"), 0.5, "end equals shown");
    const eye = played.frame("a", "rightEye", 0.5).position;
    const sight = played.frame("gun", "sight", 0.5).position;
    const arm = distanceOf(played.frame("a", "rightUpperArm", 0).position, played.frame("a", "rightLowerArm", 0).position)
      + distanceOf(played.frame("a", "rightLowerArm", 0).position, played.frame("a", "rightHand", 0).position);
    assertNear(distanceOf(eye, sight), 0.72 * arm, "sight distance matches reach from eye", 0.04);
    assert.ok(sight.z > eye.z + 0.25, "sight lies ahead along line toward mark");
  });

  test("fire observes break, launch, kick, bullet shot, and return to mark", (): void => {
    const person = placePerson({ id: "a", person: "m-average", at: ORIGIN });
    const gun = placeModel({ declaration: AutoMovieArchetypeHandgun.create({ id: "gun", frame: "fullSize", model: "g17", gripDepth: 0.05, triggerTravel: 0.012 }, 1), at: ORIGIN });
    const { start: _bulletStart, ...bullet } = placeBox({ id: "bullet", half: { x: 0.004, y: 0.004, z: 0.008 }, mass: 0.008, at: ORIGIN });
    const played = playActs({
      seconds: 2, gravity: 0,
      bodies: [{ ...person.body, fixed: true }, gun.body, bullet], declarations: [person.declaration, gun.declaration],
      statements: [
        AutoMovieMotionPistol.fire({
          ...START, id: "fires", side: "right", travel: 0.012, lock: 0.02, breaks: 0.3, recovers: 0.32, stays: 0.1,
          trigger: { meets: 0.1, releases: 0.15 }, kick: KICK,
          shots: [{
            grip: {
              a: shifted(onPart("gun", "mouth"), { y: -0.008 }), b: onPart("bullet", "middle"), lead: 1,
              hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
              end: { over: 0, speed: 20, speedTolerance: 0.5 },
            },
            thing: onPart("bullet", "middle"),
            leaves: null,
          }],
        }),
        AutoMovieMotionPosture.show({ id: "shut", from: STAGE_START, bends: [{ coordinate: { body: "gun", of: "slide" }, value: 0 }], arrives: 0, lasts: null }),
      ],
    });
    const shown: number = played.second("fires/shown");
    const brk: number = played.second("fires/break");
    const launch: number = played.second("fires/launch");
    const end: number = played.second("fires/end");
    assertNear(shown, 0.6, "shown");
    assertNear(brk, 0.9, "break");
    assertNear(launch, 0.92, "launch");
    assert.ok(end > launch + (KICK.rises as number), "end follows recoil recovery");
    const atBreak = played.frame("gun", "sight", brk).position;
    const atPeak = played.frame("gun", "sight", launch + (KICK.rises as number)).position;
    const atEnd = played.frame("gun", "sight", end).position;
    assert.ok(distanceOf(atPeak, atBreak) > 0.005, "pistol kicks away from aimed mark at recoil peak");
    assertNear(distanceOf(atEnd, atBreak), 0, "pistol returns on the mark at end", 0.015);
    assert.ok(played.frame("bullet", "middle", launch + 0.1).position.z > played.frame("bullet", "middle", launch).position.z + 1.5, "shot leaves muzzle after launch");
  });
});
