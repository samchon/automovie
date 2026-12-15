import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanBody } from "../test/human/motionHumanBody";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareRotation } from "../hand-placement/human-hand/prepareRotation";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import type { ISupportContactForm } from "./ISupportContactForm";
import type { ISupportContactPlaced } from "./ISupportContactPlaced";
import type { SupportContactForm } from "./SupportContactForm";
import { prepareSupportContactForm } from "./prepareSupportContactForm";
import { prepareSupportContactPoints } from "./prepareSupportContactPoints";
import { prepareSupportKeySolved } from "./prepareSupportKeySolved";

describe("prepareSupportKeySolved", () => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const quiet: IAutoMovieMotionHumanPosture = prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0);
  const resolve = prepareResolveHumanPosture(body);
  const world = (posture: IAutoMovieMotionHumanPosture) => body.poseResolution.resolveMap(resolve(posture).pose);
  const sole = (part: "leftFoot" | "rightFoot"): IAutoMovieVector3 => {
    const at: IAutoMovieVector3 = prepareSupportContactPoints(body, [{ contact: { part, kind: "bear" }, at: null }])(quiet)[0]!;
    return { x: at.x, y: 0, z: at.z };
  };
  const pointOf = (contact: IAutoMovieMotionHumanSupport.IContact): IAutoMovieVector3 | null =>
    contact.target !== undefined && contact.target !== "on" && contact.target.kind === "point" ? contact.target.at : null;

  // A grip that states its turn: the fit holds the hand at it; one stating
  // none leaves the turn to the reach.
  test("holds a grip's stated hand turn and leaves an unstated one to the reach", () => {
    const feet: IAutoMovieMotionHumanSupport.IContact[] = (["leftFoot", "rightFoot"] as const).map(
      (part): IAutoMovieMotionHumanSupport.IContact => ({
        part,
        kind: "bear",
        target: { kind: "point", frame: "world", at: sole(part) },
      }),
    );
    const shoulder: IAutoMovieVector3 = world(quiet)[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition;
    // Ahead of the chest, fingers forward and palm down.
    const at: IAutoMovieVector3 = { x: shoulder.x, y: shoulder.y - 0.25, z: shoulder.z + 0.35 };
    const turn: IAutoMovieQuaternion = prepareRotation("right")({ fingers: { x: 0, y: 0, z: 1 }, palm: { x: 0, y: -1, z: 0 } });
    const solve = prepareSupportKeySolved(body, 10);
    const off = (rotation?: IAutoMovieQuaternion): number => {
      const grip: IAutoMovieMotionHumanSupport.IContact = {
        part: "rightHand",
        kind: "grip",
        target: { kind: "point", frame: "world", at },
        ...(rotation === undefined ? {} : { rotation }),
      };
      const posture: IAutoMovieMotionHumanPosture = requireMotionValue(solve(
        quiet,
        quiet,
        [...feet, grip].map((contact, identity) => ({ ...contact, placed: 0, identity, limb: identity })),
        pointOf,
        "grip",
      ));
      return (AutoMovieCoreQuaternion.angle(world(posture)[AutoMovieCoreBoneIndex.rightHand]!.worldRotation, turn) * 180) / Math.PI;
    };
    assert.ok(off(turn) < 1, String(off(turn)));
    assert.ok(off() > 10, String(off()));
  });

  // Lifting the left toes 0.12 m on the right foot alone.
  test("lifts a foot without rolling the body when braced, and rolls it when not", () => {
    const right: IAutoMovieVector3 = sole("rightFoot");
    const toes: IAutoMovieVector3 = world(quiet)[AutoMovieCoreBoneIndex.leftToes]!.worldPosition;
    const swing: IAutoMovieMotionHumanBodyFitTypes.ITarget = {
      bone: "leftToes",
      goal: { x: toes.x, y: toes.y + 0.12, z: toes.z },
      axes: ["x", "y", "z"],
    };
    const lift = (braced: boolean): IAutoMovieMotionHumanPosture =>
      requireMotionValue(prepareSupportKeySolved(body, 10, prepareSupportContactForm(body), braced)(
        quiet,
        quiet,
        [{ part: "rightFoot", kind: "bear", target: { kind: "point", frame: "world", at: right }, identity: 0, placed: 0, limb: 0 }],
        (): IAutoMovieVector3 => right,
        "lift",
        [swing],
        false,
        false,
      ));
    assert.ok(Math.abs(lift(false).roll) > 1);
    const held: IAutoMovieMotionHumanPosture = lift(true);
    assert.ok(nclose(held.roll, quiet.roll));
    assert.ok(Math.abs(world(held)[AutoMovieCoreBoneIndex.leftToes]!.worldPosition.y - swing.goal.y) < 0.01);
  });

  // The last of two feet bears on a region without displayed geometry: the
  // key is refused before any fit target, heel or merit is built from it.
  test("refuses a bearing without geometry before reading any fit target and places each contact once per call", () => {
    const real: SupportContactForm = prepareSupportContactForm(body);
    let forms: number = 0;
    let places: number = 0;
    let targets: number = 0;
    const form: SupportContactForm = (contact) => {
      ++forms;
      const aimed = real(contact);
      return (point) => {
        const prepared: ISupportContactForm = aimed(point);
        return {
          get target(): IAutoMovieMotionHumanBodyFitTypes.ITarget {
            ++targets;
            return prepared.target;
          },
          bearing: contact.part === "leftFoot" ? /^noDisplayedBone$/ : prepared.bearing!,
        };
      };
    };
    const contacts: ISupportContactPlaced[] = (["rightFoot", "leftFoot"] as const).map(
      (part, identity): ISupportContactPlaced => ({
        part,
        kind: "bear",
        target: { kind: "point", frame: "world", at: sole(part) },
        placed: 0,
        identity,
        limb: identity,
      }),
    );
    const solve = prepareSupportKeySolved(body, 10, form);
    for (let call: number = 1; call <= 3; ++call) {
      const refused = solve(
        quiet,
        quiet,
        contacts,
        (contact): IAutoMovieVector3 | null => {
          ++places;
          return pointOf(contact);
        },
        "stand",
      );
      assert.equal(refused.success, false);
      assert.ok(!refused.success && refused.errors[0]!.reason.includes("leftFoot"));
      // Each call places every contact anew; a contact's form may be kept.
      assert.equal(places, 2 * call);
      assert.ok(forms >= 2 && forms <= 2 * call, String(forms));
      assert.equal(targets, 0);
    }
  });
});
