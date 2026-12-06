import { AutoMovieArchetypeKeyboard } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBrace,
  IAutoMovieMotionHumanCrouch,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanGetUp,
  IAutoMovieMotionHumanKneel,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanRest,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionHumanSit,
  IAutoMovieMotionTargetPoint,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanFloor,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanTerrain,
} from "@automovie/motions";

import { rest } from "../../../../../packages/motions/src/internal/rest-placement/rest";
import { motionHumanLawSweep } from "../motions/motionHumanLawSweep";
import { popliteal as seatedPopliteal } from "../../../../../packages/motions/src/internal/seated-placement/seated/popliteal";
import { template as riseTemplate } from "../../../../../packages/motions/src/internal/floor-support/recovery/rise/template";

const S: typeof motionHumanLawSweep = motionHumanLawSweep;

/**
 * A keyboard whose home row stands at standing elbow height a forearm and half
 * a hand ahead of the shoulders, its typist's side toward the body.
 */
function keyboard(a: IAutoMovieMotionHumanBody): IAutoMovieMotionHumanProp {
  const board: ReturnType<typeof AutoMovieArchetypeKeyboard.create> =
    AutoMovieArchetypeKeyboard.create({
      kind: "keyboard",
    });
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    { x: 0, y: 1, z: 0 },
  )(180);
  return AutoMovieMotionHumanObject.prop("keyboard", board, {
    type: "rigid",
    position: AutoMovieEngineVector3.subtract(
      {
        x: 0,
        y: a.measure.shoulderHeight - a.measure.upperArm - 0.005,
        z:
          a.rest[AutoMovieEngineBoneIndex.rightUpperArm]!.z +
          a.measure.forearm +
          0.5 * a.measure.hand,
      },
      AutoMovieEngineQuaternion.rotateVector(
        turn,
        board.affordance("homeRow").frame.translation,
      ),
    ),
    rotation: turn,
  });
}

/** A chair under the body: its popliteal height, 0.1 m behind the heels. */
function seat(a: IAutoMovieMotionHumanBody): IAutoMovieMotionHumanSeated.ISeat {
  return {
    at: {
      x: 0,
      y: seatedPopliteal(a),
      z: a.rest[AutoMovieEngineBoneIndex.leftFoot]!.z - 0.1,
    },
    yaw: 0,
    depth: 0.45,
  };
}

/** Sitting down on the chair for half a second. */
function sitting(
  a: IAutoMovieMotionHumanBody,
  back?: IAutoMovieMotionHumanSit.IParams["back"],
): ReturnType<typeof S.chain> {
  const chair: IAutoMovieMotionHumanSeated.ISeat = seat(a);
  return S.chain().play({
    name: "sit",
    template: AutoMovieMotionHumanEveryday.sit,
    params: {
      seat: back === "lean" ? { ...chair, back: 0.5 } : chair,
      hold: 0.5,
      ...(back === undefined ? {} : { back }),
    },
  });
}

/**
 * The stages of the laws that reshape the body where it stands: looking,
 * gesturing, resting the hands, bracing, bending, crouching, kneeling, lying
 * down, moving across supports, getting up from the floor, sitting, shifting on
 * a seat, rising and typing.
 *
 * A look and a pointing gesture aim at a point 1 m to the side and 2 m ahead at
 * shoulder height. A bend reaches for a point 0.15 m to the hand's side, at the
 * heights and distances of the everyday captures: 0.6 shanks above the ankle
 * 0.45 m ahead for a stoop, 0.2 shanks 0.3 m ahead for a semi squat, and the
 * floor 0.3 m ahead for a squat. The chair is as high as the body's popliteal
 * height, with a 0.5 m backrest for the row that leans back (a backless seat
 * gives nothing to lean on, and the law refuses it). The keyboard stands at
 * standing elbow height a forearm and half a hand ahead of the shoulders
 * (ANSI/HFES 100-2007).
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the family and every staging choice with its source.
 * @evidence contracts/development/design.md#principled-representation One stage per law, keyed by the law's name, each asking the row for the parameters it can set.
 * @evidence contracts/development/design.md#minimal-and-owned-surface Fourteen laws, the ones performed in place.
 * @evidence contracts/development/design.md#prohibited-design-shortcuts A row that needs a companion parameter (a face region needs the face-touching gesture) states it; nothing else is special-cased.
 */
export const MOTION_HUMAN_LAW_STAGES_POSTURE: Readonly<
  Record<string, motionHumanLawSweep.Stage>
> = {
  look: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene =>
    S.solo(
      a,
      S.chain().play({
        name: "look",
        template: AutoMovieMotionHumanEveryday.look,
        params: {
          target: S.point(
            1,
            a.measure.shoulderHeight,
            2,
          ) as IAutoMovieMotionTargetPoint,
          ...(S.set(pick, "recruit", "cue") as Partial<
            Pick<IAutoMovieMotionHumanLook.IParams, "recruit" | "cue">
          >),
        },
      }),
    ),
  gesture: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene => {
    const { kind, region, hand } = S.set(
      pick,
      "kind",
      "region",
      "hand",
    ) as Partial<IAutoMovieMotionHumanGesture.IParams>;
    const gesture: IAutoMovieMotionHumanGesture.IParams["kind"] =
      kind ?? (region === undefined ? "wave" : "touchFace");
    return S.solo(
      a,
      S.chain().play({
        name: "gesture",
        template: AutoMovieMotionHumanEveryday.gesture,
        params: {
          kind: gesture,
          ...(region === undefined ? {} : { region }),
          ...(gesture === "point"
            ? {
                target: S.point(
                  1,
                  a.measure.shoulderHeight,
                  2,
                ) as IAutoMovieMotionTargetPoint,
              }
            : {}),
          ...(hand === undefined ? {} : { hand }),
        },
      }),
    );
  },
  rest: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene => {
    const place = pick("place") as IAutoMovieMotionHumanRest.Place | undefined;
    return S.solo(
      a,
      S.chain().play({
        name: "rest",
        template: rest,
        params: {
          // The thinking pose puts one hand under the other's elbow while
          // that hand is at the chin.
          ...(place === undefined
            ? {}
            : place === "elbowSupport"
              ? { left: place, right: "chinRest" }
              : { left: place, right: place }),
          hold: 1,
        },
      }),
    );
  },
  brace: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene =>
    S.solo(
      a,
      S.chain().play({
        name: "brace",
        template: AutoMovieMotionHumanEveryday.brace,
        params: {
          target: S.point(0, 1.2, 2) as IAutoMovieMotionTargetPoint,
          ...(S.set(pick, "kind") as Pick<
            IAutoMovieMotionHumanBrace.IParams,
            "kind"
          >),
        },
      }),
    ),
  bend: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene => {
    const strategy: string | undefined = pick("strategy");
    const hand: string | undefined = pick("hand");
    const x: number = 0.15 * S.sign(hand);
    const low: number = a.measure.ankleHeight;
    const toward: object =
      strategy === "squat"
        ? S.point(x, 0, 0.3)
        : strategy === "semiSquat"
          ? S.point(x, low + 0.2 * a.measure.shank, 0.3)
          : S.point(x, low + 0.6 * a.measure.shank, 0.45);
    return S.solo(
      a,
      S.chain().act("bend", {
        target: toward,
        ...(strategy === undefined ? {} : { strategy }),
        ...(hand === undefined ? {} : { hand }),
      }),
    );
  },
  crouch: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene =>
    S.solo(
      a,
      S.chain().play({
        name: "crouch",
        template: AutoMovieMotionHumanEveryday.crouch,
        params: {
          hold: 0.5,
          ...(S.set(pick, "depth", "heels") as Pick<
            IAutoMovieMotionHumanCrouch.IParams,
            "depth" | "heels"
          >),
        },
      }),
    ),
  kneel: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene =>
    S.solo(
      a,
      S.chain().play({
        name: "kneel",
        template: AutoMovieMotionHumanEveryday.kneel,
        params: {
          hold: 0.5,
          ...(S.set(pick, "kind", "knee") as Pick<
            IAutoMovieMotionHumanKneel.IParams,
            "kind" | "knee"
          >),
        },
      }),
    ),
  lieDown: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene =>
    S.solo(
      a,
      S.chain().play({
        name: "lieDown",
        template: AutoMovieMotionHumanFloor.lieDown,
        params: S.set(pick, "kind") as IAutoMovieMotionHumanLieDown.IParams,
      }),
    ),
  support: (
    _pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene =>
    S.solo(
      a,
      S.chain().play({
        name: "support",
        template: AutoMovieMotionHumanTerrain.support,
        params: {
          stances: [
            {
              contacts: [
                { part: "leftFoot", kind: "bear" },
                { part: "rightFoot", kind: "bear" },
              ],
            },
            {
              contacts: [
                { part: "leftFoot", kind: "bear" },
                { part: "rightFoot", kind: "bear" },
                { part: "leftHand", kind: "bear" },
                { part: "rightHand", kind: "bear" },
              ],
            },
            {
              contacts: [
                { part: "leftFoot", kind: "bear" },
                { part: "rightFoot", kind: "bear" },
              ],
            },
          ],
        },
      }),
    ),
  getUp: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene =>
    S.solo(
      a,
      S.chain()
        .play({
          name: "lieDown",
          template: AutoMovieMotionHumanFloor.lieDown,
          params: { kind: "supine", hold: 0.3 },
        })
        .play({
          name: "getUp",
          template: AutoMovieMotionHumanFloor.getUp,
          params: S.set(pick, "pattern") as IAutoMovieMotionHumanGetUp.IParams,
        }),
    ),
  sit: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene =>
    S.solo(
      a,
      sitting(a, pick("back") as IAutoMovieMotionHumanSit.IParams["back"]),
    ),
  shift: (
    _pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene =>
    S.solo(a, sitting(a).act("shift", { by: 0.12 })),
  rise: (
    _pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene =>
    S.solo(
      a,
      sitting(a).play({ name: "rise", template: riseTemplate, params: {} }),
    ),
  typeText: (
    _pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene =>
    S.solo(
      a,
      S.chain().play({
        name: "typeText",
        template: AutoMovieMotionHumanEveryday.typeText,
        params: { keyboard: "keyboard", text: "hello world" },
      }),
      [keyboard(a)],
    ),
};
