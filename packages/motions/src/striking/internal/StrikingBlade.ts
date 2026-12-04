import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingAdvance,
  IAutoMovieMotionHumanStrikingBlade,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HUMAN_TRUNK_POSE_CHEST } from "../../compose/internal/HUMAN_TRUNK_POSE_CHEST";
import { humanHeldGrip } from "../../compose/internal/humanHeldGrip";
import { humanHeldHold } from "../../compose/internal/humanHeldHold";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { prepareMotionClock } from "../../compose/internal/prepareMotionClock";
import { prepareMotionClockThrough } from "../../compose/internal/prepareMotionClockThrough";
import { prepareResolveHumanTrunk } from "../../compose/internal/prepareResolveHumanTrunk";
import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { prepareHumanLimbReference } from "../../posture/internal/prepareHumanLimbReference";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { prepareStrikingAdvanceBase } from "../../internal/striking-travel/prepareStrikingAdvanceBase";
import { prepareStrikingAdvanceStance } from "../../internal/striking-travel/prepareStrikingAdvanceStance";
import { readStrikingAdvanceTravel } from "../../internal/striking-travel/readStrikingAdvanceTravel";
import { prepareStrikingBladePath } from "../../internal/striking-blade/prepareStrikingBladePath";
import { prepareTracedStrikingBlade } from "../../internal/striking-blade/prepareTracedStrikingBlade";
import { StrikingHeld } from "./StrikingHeld";
import { StrikingHeldGoal } from "./StrikingHeldGoal";
import { prepareStrikingSupportGoal } from "../../internal/striking-held/prepareStrikingSupportGoal";

/*
 * The stroke of a held tool, shared by every blade and firearm action: the tool
 * is taken from where the hand holds it to a ready pose, carried along a path
 * to its decisive pose, kept there and returned, while the feet stay or the
 * leading foot steps or lunges under it.
 *
 * The action states only tool poses (hand frames built by
 * StrikingHeld.prepareHand); this owns the time trajectory and the body. The
 * clock is a phrase with the standard instants: the tool leaves the entry hold
 * for the ready pose by `ready`, runs its path from `strokeStart`, is at its
 * decisive pose at `stroke`, follows through to `strokeEnd`, stays until
 * `relax` and is back in the entry hold at `end`, or, recovered to its guard
 * (`traced`), back at the path's start along the path it came, or stays where
 * the stroke left it for an action that ends in its pose (a guard, a levelled
 * aim).
 *
 * An advance carries the body with the stroke: the leading foot leaves the
 * floor at `strokeStart` and lands at `stroke`, the pelvis travels a share of
 * the foot's travel and sinks until both legs reach their feet, and the foot
 * and the pelvis come back from `relax` to `end` (`StrikingAdvance`).
 */
export namespace StrikingBlade {
  /*
   * The holding arm's shoulder on the body as it stands at an instant of an
   * advance, for a caller that measures its reach.
   * Parameter context: The action's context.
   * Parameter side: The arm.
   * Parameter advance: How the body goes.
   * Parameter line: The horizontal unit line of the advance.
   * Parameter travel: How far the advance carries the leading foot, metres; its
   * full travel when absent.
   * Returns: The shoulder joint at the decisive instant, world metres.
   */
  export function shoulder(
    context: Pick<IAutoMovieMotionHumanActionContext, ShoulderContext>,
    side: AutoMovieHumanSide,
    advance: IAutoMovieMotionHumanStrikingAdvance.Advance,
    line: IAutoMovieVector3,
    travel: number = readStrikingAdvanceTravel(context, advance),
  ): IAutoMovieVector3 {
    return prepareResolveHumanTrunk(context.body)(
      advance === "none"
        ? context.entry.posture
        : prepareStrikingAdvanceStance(context, side, line)(travel, null),
    )[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftUpperArm
        : AutoMovieEngineBoneIndex.rightUpperArm
    ]!.worldPosition;
  }

  /*
   * A posture with the trunk twisted about its own axis, the chest taking the
   * larger share, as `humanTrunkPoseTurn` splits it.
   * Parameter turn: The twist added at a whole ratio, degrees, positive toward
   * the performer's left.
   * Returns: A reader of the posture with the chest's and the spine's twist
   * added, at a posture and the share of the twist it takes, a whole twist when
   * absent.
   */
  export function prepareTurned(
    turn: number,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    ratio?: number,
  ) => IAutoMovieMotionHumanPosture {
    return (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number = 1,
    ): IAutoMovieMotionHumanPosture => {
      const degrees: number = turn * ratio;
      if (degrees === 0) return posture;
      const chest: readonly [number, number, number] = posture.joints.chest ?? [
        0, 0, 0,
      ];
      const spine: readonly [number, number, number] = posture.joints.spine ?? [
        0, 0, 0,
      ];
      return {
        ...posture,
        joints: {
          ...posture.joints,
          chest: [
            chest[0],
            chest[1],
            chest[2] + HUMAN_TRUNK_POSE_CHEST * degrees,
          ],
          spine: [
            spine[0],
            spine[1],
            spine[2] + (1 - HUMAN_TRUNK_POSE_CHEST) * degrees,
          ],
        },
      };
    };
  }

  /*
   * Plan a stroke.
   * Parameter context: The action's context.
   * Parameter stroke: The stroke.
   * Parameter along: Whether the recovery draws the tool back along its path to the
   * path's start, its guard, and keeps it there, for a stroke whose path
   * keeps one basin of the arm; back to the entry hold when absent.
   * Parameter prepareFollow: Prepare a placed target's follow reader after
   * solving the arm's decisive reference.
   * Parameter measure: Bind the provisional anchor for a peak-speed scan.
   * Returns: The plan, whose decisive instant is `stroke`.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext,
    stroke: IAutoMovieMotionHumanStrikingBlade.IStroke,
    along?: boolean,
    prepareFollow?: () => NonNullable<
      IAutoMovieMotionHumanStrikingBlade.IStroke["follow"]
    >,
    measure: boolean = false,
  ): IAutoMovieMotionHumanActionPlan {
    const { tool, clock }: IAutoMovieMotionHumanStrikingBlade.IStroke = stroke;
    const body: IAutoMovieMotionHumanBody = context.body;
    const end: number = clock.end;
    const left: boolean = tool.side === "left";
    const other: AutoMovieHumanSide = left ? "right" : "left";
    const upperArm: number = left
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm;
    const lowerArm: number = left
      ? AutoMovieEngineBoneIndex.leftLowerArm
      : AutoMovieEngineBoneIndex.rightLowerArm;
    const handBone: number = left
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
    // The arm goals of the holding side and of the other.
    function onMine(
      goal: IAutoMovieHumanLimbGoal,
    ): Pick<IAutoMovieMotionHumanPosture["limbs"], "leftArm" | "rightArm"> {
      return left ? { leftArm: goal } : { rightArm: goal };
    }
    function onOther(
      goal: IAutoMovieHumanLimbGoal,
    ): Pick<IAutoMovieMotionHumanPosture["limbs"], "leftArm" | "rightArm"> {
      return left ? { rightArm: goal } : { leftArm: goal };
    }
    const trunkBones: readonly AutoMovieHumanoidBone[] = [
      "chest",
      left ? "leftUpperArm" : "rightUpperArm",
    ];
    const trunkAt: ReturnType<typeof prepareResolveHumanTrunk> =
      prepareResolveHumanTrunk(body, trunkBones);
    const handBones: readonly AutoMovieHumanoidBone[] = [
      left ? "leftHand" : "rightHand",
    ];
    const elbowBones: readonly AutoMovieHumanoidBone[] = [
      left ? "leftLowerArm" : "rightLowerArm",
    ];
    const base: IAutoMovieMotionHumanActionPlan = prepareStrikingAdvanceBase(
      context,
      stroke,
    );
    // A support hand that already holds the same prop (a musket's left hand
    // from the butt to above the lock) keeps its grip through the stroke: a
    // held hand is driven only by an action that grips what it holds.
    const supporting: IAutoMovieMotionHumanHeld.IHeld | undefined =
      stroke.support !== null &&
      tool.held !== undefined &&
      context.entry.holds[other] === tool.held.prop
        ? motionHumanHeld(context, other, tool.held.prop)
        : undefined;
    const support: IAutoMovieMotionHumanStrikingBlade.ISupport | null =
      stroke.support;
    const supportAt:
      | ReturnType<typeof prepareStrikingSupportGoal>
      | undefined =
      support === null ? undefined : prepareStrikingSupportGoal(body, tool);
    const turn: number = stroke.turn ?? 0;
    const turnedBy: ReturnType<typeof prepareTurned> = prepareTurned(turn);
    const strokeAt: number = clock.time("stroke");

    // The hand as displayed at the entry, kept relative to the root so it
    // travels with an advance.
    const bones: IAutoMovieResolvedBones = preparePoseBones(
      body,
      handBones,
    )(context.entry.pose);
    const held: IAutoMovieMotionHumanStrikingHeld.IHandFrame = {
      point: AutoMovieEngineVector3.subtract(
        HumanHand.prepareFrame(body, tool.side, "grip")(bones).point,
        context.entry.posture.root,
      ),
      rotation: bones[handBone]!.worldRotation,
    };
    const fingers: IAutoMovieMotionHumanPosture["joints"] =
      tool.prop === undefined
        ? HumanHandShape(tool.side, "fist")
        : (StrikingHeld.holds(context, tool)[0]?.fingers ?? {});
    const supportingFingers: IAutoMovieMotionHumanPosture["joints"] =
      support === null ? {} : HumanHandShape(other, "fist");
    const goalOf: ReturnType<typeof StrikingHeldGoal.prepare> =
      StrikingHeldGoal.prepare(context, tool, stroke.back);
    // The goal's elbow bend is given at each read.
    const noBend: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

    // How far the tool is from the entry hold to its path, in [0, 1].
    const present: (t: number) => number = stroke.stay
      ? prepareMotionClock(clock, "start", "ready").progress
      : clock.envelope(["start", "ready"], ["relax", "end"]);
    function shoulderOf(
      posture: IAutoMovieMotionHumanPosture,
      read?: () => IAutoMovieResolvedBones,
    ): IAutoMovieVector3 {
      return (read?.() ?? trunkAt(posture))[upperArm]!.worldPosition;
    }

    // The holding shoulder where the stroke starts and where it lands.
    const ends: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
      shoulderOf(base.posture(0)),
      shoulderOf(turnedBy(base.posture(strokeAt))),
    ];
    const through: (t: number) => number = prepareMotionClockThrough(clock, [
      "strokeStart",
      "stroke",
      "strokeEnd",
    ]);
    function progressAt(t: number): number {
      return stroke.stop * through(t);
    }
    // The stroke's family (`IStroke.family`): the planner chooses a value per
    // axis for the holding arm, and every frame of the stroke reads the path
    // of that choice; until it has chosen, the stroke's own path, the
    // family's preferred member.
    const family: IAutoMovieMotionHumanStrikingBlade.IFamily | undefined =
      stroke.family;
    // The member of the choice the planner has made, built where it is made.
    let chosen: typeof onPath | undefined;
    function member(values: readonly number[]): typeof onPath {
      return prepareStrikingBladePath({
        stroke: { ...stroke, path: family!.path(values) },
        shoulderOf,
        borne: ends,
      });
    }
    // A stroke recovered to its guard draws the tool back the way it came,
    // from where the stroke left it to the path's start, the on-guard
    // line it attacked from, and keeps it there: the recovery of a fencing
    // attack ends on guard, not in the hold the blade was taken up in.
    const relaxAt: number = along === true ? clock.time("relax") : 0;
    const recovered: number = along === true ? progressAt(relaxAt) : 0;
    function frame(
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      weight: number,
      read?: () => IAutoMovieResolvedBones,
      values?: readonly number[],
      path: typeof onPath = onPath,
    ): IAutoMovieMotionHumanStrikingHeld.IHandFrame {
      const pathOf: typeof onPath =
        values !== undefined && family !== undefined
          ? member(values)
          : (chosen ?? path);
      if (along === true && weight < 1 && t > relaxAt)
        return pathOf(posture, t, read, recovered * weight);
      const at: IAutoMovieMotionHumanStrikingHeld.IHandFrame = pathOf(
        posture,
        t,
        read,
        progressAt(t),
      );
      if (weight >= 1) return at;
      // The blend runs from the hold at the root of this moment to the path.
      return {
        point: AutoMovieEngineVector3.prepareLerp(
          AutoMovieEngineVector3.add(posture.root, held.point),
          at.point,
        )(weight),
        rotation: AutoMovieEngineQuaternion.prepareSlerp(
          held.rotation,
          at.rotation,
        )(weight),
      };
    }

    // The tool's frame at a progress along its path at a second, carried
    // with the advance and a followed target.
    const onPath: ReturnType<typeof prepareStrikingBladePath> = prepareStrikingBladePath({
      stroke,
      shoulderOf,
      borne: ends,
    });

    // The holding arm's own solution at the decisive pose, the reference of
    // every goal of the stroke, so the fit stays on one side of its choices
    // from the entry hold to the return. Solved when the plan is prepared,
    // on the plan's own base and the target as the placed performance shows
    // it; each read before that solves it cold.
    // The elbow's hint is anchored there too: solved once at the decisive
    // pose and carried on the chest from the shoulder, since a hint solved
    // anew at each instant jumped by 0.24 m inside one 1/48 s step and
    // swapped the arm's configuration by itself.
    const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
      AutoMovieMotionHumanBend.prepareHang(body, tool.side);
    const resolveAt: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const elbowAt: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      elbowBones,
    );
    const referenceAt: ReturnType<typeof prepareHumanLimbReference> =
      prepareHumanLimbReference(left ? "leftArm" : "rightArm");
    function carried(
      posture: IAutoMovieMotionHumanPosture,
      hint: IAutoMovieVector3,
      read?: () => IAutoMovieResolvedBones,
    ): IAutoMovieVector3 {
      const bones: IAutoMovieResolvedBones = read?.() ?? trunkAt(posture);
      return AutoMovieEngineVector3.add(
        bones[upperArm]!.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          bones[AutoMovieEngineBoneIndex.chest]!.worldRotation,
          hint,
        ),
      );
    }
    function anchorKept(): IBladeAnchor | undefined {
      // A stroke that starts from the pose the previous action holds keeps
      // that arm: its elbow's hint, carried on the chest as it stood, and
      // its reference, so the same pose is the same arm at the boundary.
      const entered: IAutoMovieHumanLimbGoal | undefined =
        stroke.kept === true
          ? left
            ? context.entry.posture.limbs.leftArm
            : context.entry.posture.limbs.rightArm
          : undefined;
      if (entered?.reference === undefined) return undefined;
      const at: IAutoMovieResolvedBones = trunkAt(context.entry.posture);
      return {
        reference: entered.reference,
        hint: AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(
            at[AutoMovieEngineBoneIndex.chest]!.worldRotation,
          ),
          AutoMovieEngineVector3.subtract(
            entered.bend,
            at[upperArm]!.worldPosition,
          ),
        ),
      };
    }
    function anchor(source: IAutoMovieMotionHumanActionPlan): IBladeAnchor {
      const decisive: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
        stroke.path(stroke.stop, strokeAt);
      const turnedAt: IAutoMovieMotionHumanPosture = turnedBy(
        source.posture(strokeAt),
      );
      const stood: IAutoMovieMotionHumanPosture =
        supportAt === undefined
          ? turnedAt
          : {
              ...turnedAt,
              limbs: {
                ...turnedAt.limbs,
                ...onOther(supportAt(turnedAt, decisive, support!)),
              },
            };
      const goal: IAutoMovieHumanLimbGoal = goalOf(decisive, noBend);
      const posed: IAutoMoviePose = resolveAt({
        ...stood,
        limbs: {
          ...stood.limbs,
          ...onMine({ ...goal, bend: hang(stood) }),
        },
      }).pose;
      const elbow: IAutoMovieVector3 = elbowAt(posed)[lowerArm]!.worldPosition;
      const bones: IAutoMovieResolvedBones = trunkAt(stood);
      return {
        reference: referenceAt(posed),
        hint: AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(
            bones[AutoMovieEngineBoneIndex.chest]!.worldRotation,
          ),
          AutoMovieEngineVector3.subtract(
            elbow,
            bones[upperArm]!.worldPosition,
          ),
        ),
      };
    }
    const metadata: Omit<IAutoMovieMotionHumanActionPlan, "posture"> = {
      end,
      events: clock.events(),
      contacts: [
        ...base.contacts,
        ...StrikingHeld.grips(tool),
        ...(supporting === undefined ? [] : [humanHeldGrip(supporting)]),
      ],
      contact: stroke.decisive ?? "stroke",
      holds: [
        ...StrikingHeld.holds(context, tool),
        ...(supporting === undefined
          ? []
          : [humanHeldHold(context, supporting)]),
      ],
      ...(tool.wields === undefined ? {} : { wields: tool.wields }),
      hands: support === null ? [tool.side] : [tool.side, other],
    };
    function preparePosture(
      source: IAutoMovieMotionHumanActionPlan,
      referenceArm: () => IBladeAnchor,
      path?: typeof onPath,
    ): IAutoMovieMotionHumanActionPlan["posture"] {
      return (
        asked: number,
        projection?: IAutoMovieMotionHumanPosture.Projection,
      ): IAutoMovieMotionHumanPosture => {
        const t: number = Math.min(end, Math.max(0, asked));
        const weight: number = present(t);
        const posture: IAutoMovieMotionHumanPosture = turnedBy(
          source.posture(t, projection),
          weight,
        );
        function read(): IAutoMovieResolvedBones {
          return trunkAt(posture);
        }
        const at: IAutoMovieMotionHumanStrikingHeld.IHandFrame = frame(
          posture,
          t,
          weight,
          read,
          undefined,
          path,
        );
        const arm: IBladeAnchor = referenceArm();
        const bend: IAutoMovieVector3 = carried(posture, arm.hint, read);
        const reference: IAutoMovieHumanLimbGoal["reference"] = {
          ...arm.reference,
          weight,
        };
        function goalAt(
          frameAt: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
        ): IAutoMovieHumanLimbGoal {
          return { ...goalOf(frameAt, noBend), bend, reference };
        }
        const goal: IAutoMovieHumanLimbGoal = goalAt(at);
        return {
          ...posture,
          joints: {
            ...posture.joints,
            ...fingers,
            ...supportingFingers,
          },
          limbs: {
            ...posture.limbs,
            ...onMine(
              family === undefined
                ? goal
                : {
                    ...goal,
                    family: {
                      key: family.key,
                      axes: family.axes,
                      choose: (values: readonly number[]): void => {
                        chosen = member([...values]);
                      },
                      at: (
                        values: readonly number[],
                      ): IAutoMovieHumanLimbGoal =>
                        goalAt(frame(posture, t, weight, read, values, path)),
                    },
                  },
            ),
            ...(supportAt === undefined
              ? {}
              : onOther(supportAt(posture, at, support!))),
          },
        };
      };
    }
    const keptAnchor: IBladeAnchor | undefined = anchorKept();
    const initialAnchor: IBladeAnchor | undefined =
      keptAnchor ?? (measure ? anchor(base) : undefined);
    return {
      ...metadata,
      posture: preparePosture(
        base,
        (): IBladeAnchor => initialAnchor ?? anchor(base),
      ),
      prepare: (): IAutoMovieMotionHumanActionPlan => {
        const source: IAutoMovieMotionHumanActionPlan =
          base.prepare?.() ?? base;
        const prepared: IBladeAnchor =
          keptAnchor ?? (source === base ? initialAnchor : undefined) ?? anchor(source);
        const path: typeof onPath =
          prepareFollow === undefined
            ? onPath
            : prepareStrikingBladePath({
                stroke: { ...stroke, follow: prepareFollow() },
                shoulderOf,
                borne: ends,
              });
        return {
          ...metadata,
          posture: preparePosture(source, (): IBladeAnchor => prepared, path),
        };
      },
    };
  }

  /*
   * Plan a one-handed stroke with the arm laid as one admitted trajectory
   * (`StrikingBladeTraced`).
   * Parameter context: The action's context.
   * Parameter stroke: The stroke.
   * Parameter travel: The arm's own travel from the entry hold to the guard,
   * metres.
   * Returns: The plan, whose decisive instant is `stroke`, its arm traced.
   * When no arm trajectory meets the trajectory's
   * constraints, as the plan is composed.
   */
  export function traced(
    context: IAutoMovieMotionHumanActionContext,
    stroke: IAutoMovieMotionHumanStrikingBlade.IStroke,
    travel: number,
  ): IAutoMovieMotionHumanActionPlan {
    return prepareTracedStrikingBlade(
      (context, stroke, along) =>
        plan(context, stroke, along, undefined, stroke.support === null),
      context,
      stroke,
      travel,
    );
  }
}

/*
 * The alternatives of `ShoulderContext`'s site.
 */
type ShoulderContext = "body" | "entry";

/*
 * The holding arm's anchor at a stroke's decisive pose: the arm's solution
 * there, and its elbow's hint carried on the chest from the shoulder.
 */
interface IBladeAnchor {
  /*
   * The arm's solution at the decisive pose.
   */
  reference: IAutoMovieHumanLimbReference;

  /*
   * The elbow's hint from the shoulder in the chest's frame, metres.
   */
  hint: IAutoMovieVector3;
}
