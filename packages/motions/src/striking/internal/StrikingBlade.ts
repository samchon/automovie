import {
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
  IAutoMovieVector3,
  IAutoMovieResolvedBone,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { prepareHumanTrunkResolve } from "../../compose/internal/prepareHumanTrunkResolve";
import { resolveHumanTrunk } from "../../compose/internal/resolveHumanTrunk";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { StrikingAdvance } from "./StrikingAdvance";
import { StrikingBladeTraced } from "./StrikingBladeTraced";
import { StrikingBladeOnPath } from "./StrikingBladeOnPath";
import { StrikingHeld } from "./StrikingHeld";
import { StrikingSupport } from "./StrikingSupport";
import { humanLimbReference } from "../../posture/internal/humanLimbReference";
import { HUMAN_TRUNK_POSE_CHEST } from "../../compose/internal/HUMAN_TRUNK_POSE_CHEST";
import { motionClockThrough } from "../../compose/internal/motionClockThrough";
import { humanHeldGrip } from "../../compose/internal/humanHeldGrip";
import { humanHeldHold } from "../../compose/internal/humanHeldHold";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";

/*
 * The stroke of a held tool, shared by every blade and firearm action: the tool
 * is taken from where the hand holds it to a ready pose, carried along a path
 * to its decisive pose, kept there and returned, while the feet stay or the
 * leading foot steps or lunges under it.
 *
 * The action states only tool poses (hand frames built by
 * StrikingHeld.hand); this owns the time trajectory and the body. The clock
 * is a phrase with the standard instants: the tool leaves the entry hold for
 * the ready pose by `ready`, runs its path from `strokeStart`, is at its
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
    travel: number = StrikingAdvance.travel(context, advance),
  ): IAutoMovieVector3 {
    return resolveHumanTrunk(
      context.body,
      advance === "none"
        ? context.entry.posture
        : StrikingAdvance.stood(context, side, line, travel, null),
    ).get(`${side}UpperArm`)!.worldPosition;
  }

  /*
   * A posture with the trunk twisted about its own axis, the chest taking the
   * larger share, as `humanTrunkPoseTurn` splits it.
   * Parameter posture: The posture.
   * Parameter degrees: The twist added, positive toward the performer's left.
   * Returns: The posture with the chest's and the spine's twist added.
   */
  export function turned(
    posture: IAutoMovieMotionHumanPosture,
    degrees: number,
  ): IAutoMovieMotionHumanPosture {
    if (degrees === 0) return posture;
    function add(
      bone: TurnedAddBone,
      share: number,
    ): readonly [number, number, number] {
      const held: readonly [number, number, number] = posture.joints[bone] ?? [
        0, 0, 0,
      ];
      return [held[0], held[1], held[2] + share * degrees];
    }
    return {
      ...posture,
      joints: {
        ...posture.joints,
        chest: add("chest", HUMAN_TRUNK_POSE_CHEST),
        spine: add("spine", 1 - HUMAN_TRUNK_POSE_CHEST),
      },
    };
  }

  /*
   * Plan a stroke.
   * Parameter context: The action's context.
   * Parameter stroke: The stroke.
   * Parameter along: Whether the recovery draws the tool back along its path to the
   * path's start, its guard, and keeps it there, for a stroke whose path
   * keeps one basin of the arm; back to the entry hold when absent.
   * Returns: The plan, whose decisive instant is `stroke`.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext,
    stroke: IAutoMovieMotionHumanStrikingBlade.IStroke,
    along?: boolean,
  ): IAutoMovieMotionHumanActionPlan {
    const { tool, clock }: IAutoMovieMotionHumanStrikingBlade.IStroke = stroke;
    const body: IAutoMovieMotionHumanBody = context.body;
    const duration: number = clock.duration;
    const other: AutoMovieHumanSide = tool.side === "left" ? "right" : "left";
    const trunkBones: ReadonlySet<AutoMovieHumanoidBone> =
      new Set<AutoMovieHumanoidBone>(["chest", `${tool.side}UpperArm`]);
    const trunkAt: ReturnType<typeof prepareHumanTrunkResolve> = (
      posture: IAutoMovieMotionHumanPosture,
      resolution?: Parameters<typeof resolveHumanTrunk>[3],
    ): ReturnType<typeof resolveHumanTrunk> =>
      resolveHumanTrunk(body, posture, undefined, resolution, trunkBones);
    const handBones: ReadonlySet<AutoMovieHumanoidBone> =
      new Set<AutoMovieHumanoidBone>([`${tool.side}Hand`]);
    const elbowBones: ReadonlySet<AutoMovieHumanoidBone> =
      new Set<AutoMovieHumanoidBone>([`${tool.side}LowerArm`]);
    const base: IAutoMovieMotionHumanActionPlan = StrikingAdvance.base(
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

    // The hand as displayed at the entry, kept relative to the root so it
    // travels with an advance.
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
      body,
      context.entry.pose,
      undefined,
      handBones,
    );
    const held: IAutoMovieMotionHumanStrikingHeld.IHandFrame = {
      point: AutoMovieEngineVector3.subtract(
        HumanHand.frame(body, bones, tool.side, "grip").point,
        context.entry.posture.root,
      ),
      rotation: bones.get(`${tool.side}Hand`)!.worldRotation,
    };
    const fingers: IAutoMovieMotionHumanPosture["joints"] =
      tool.prop === undefined
        ? HumanHandShape(tool.side, "fist")
        : (StrikingHeld.holds(context, tool)[0]?.fingers ?? {});
    const supportingFingers: IAutoMovieMotionHumanPosture["joints"] =
      stroke.support === null ? {} : HumanHandShape(other, "fist");
    const preparedGoal: ReturnType<typeof StrikingHeld.prepareGoal> =
      StrikingHeld.prepareGoal(context, tool, stroke.back);
    function goalFor(
      at: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    ): IAutoMovieHumanLimbGoal {
      return preparedGoal(at, { x: 0, y: 0, z: 0 });
    }

    // How far the tool is from the entry hold to its path, in [0, 1].
    function present(seconds: number): number {
      return stroke.stay
        ? clock.progress("start", "ready", seconds)
        : clock.envelope(["start", "ready"], ["relax", "end"], seconds);
    }
    function shoulderOf(
      posture: IAutoMovieMotionHumanPosture,
      read?: () => ReturnType<typeof resolveHumanTrunk>,
    ): IAutoMovieVector3 {
      return (read?.() ?? trunkAt(posture)).get(`${tool.side}UpperArm`)!
        .worldPosition;
    }

    // The holding shoulder where the stroke starts and where it lands.
    const ends: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
      shoulderOf(base.posture(0)),
      shoulderOf(turned(base.posture(clock.at("stroke")), stroke.turn ?? 0)),
    ];
    function borne(): readonly [IAutoMovieVector3, IAutoMovieVector3] {
      return ends;
    }
    function progressAt(seconds: number): number {
      return (
        stroke.stop *
        motionClockThrough(
          clock,
          ["strokeStart", "stroke", "strokeEnd"],
          seconds,
        )
      );
    }
    // The stroke's family (`IStroke.family`): the planner chooses a value per
    // axis for the holding arm, and every frame of the stroke reads the path
    // of that choice; until it has chosen, the stroke's own path, the
    // family's preferred member.
    const family: IAutoMovieMotionHumanStrikingBlade.IFamily | undefined =
      stroke.family;
    let taken: readonly number[] | undefined;
    // The member last read, kept while the planner reads one choice across
    // the stroke's instants; a search over many choices keeps none of them.
    let last: IMember | undefined;
    function member(values: readonly number[] | undefined): typeof onPath {
      if (family === undefined || values === undefined) return onPath;
      const key: string = values.join(",");
      if (last?.key !== key)
        last = {
          key,
          path: StrikingBladeOnPath({
            stroke: { ...stroke, path: family.path(values) },
            shoulderOf,
            borne,
          }),
        };
      return last.path;
    }
    function frame(
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
      read?: () => ReturnType<typeof resolveHumanTrunk>,
      values: readonly number[] | undefined = taken,
    ): IAutoMovieMotionHumanStrikingHeld.IHandFrame {
      const weight: number = present(seconds);
      const pathOf: typeof onPath = member(values);

      // A stroke recovered to its guard draws the tool back the way it came,
      // from where the stroke left it to the path's start, the on-guard
      // line it attacked from, and keeps it there: the recovery of a fencing
      // attack ends on guard, not in the hold the blade was taken up in.
      if (along === true && weight < 1 && seconds > clock.at("relax"))
        return pathOf(
          posture,
          seconds,
          read,
          progressAt(clock.at("relax")) * weight,
        );
      const at: IAutoMovieMotionHumanStrikingHeld.IHandFrame = pathOf(
        posture,
        seconds,
        read,
        progressAt(seconds),
      );
      if (weight >= 1) return at;
      return {
        point: AutoMovieEngineVector3.lerp(
          AutoMovieEngineVector3.add(posture.root, held.point),
          at.point,
          weight,
        ),
        rotation: AutoMovieEngineQuaternion.slerp(
          held.rotation,
          at.rotation,
          weight,
        ),
      };
    }

    // The tool's frame at a progress along its path at a second, carried
    // with the advance and a followed target.
    const onPath: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
      read: (() => ReturnType<typeof resolveHumanTrunk>) | undefined,
      progress: number,
    ) => IAutoMovieMotionHumanStrikingHeld.IHandFrame = StrikingBladeOnPath({
      stroke,
      shoulderOf,
      borne,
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
    let prepared: IBladeAnchor | undefined;
    function carried(
      posture: IAutoMovieMotionHumanPosture,
      hint: IAutoMovieVector3,
      read?: () => ReturnType<typeof resolveHumanTrunk>,
    ): IAutoMovieVector3 {
      const bones: ReturnType<typeof resolveHumanTrunk> =
        read?.() ?? trunkAt(posture);
      return AutoMovieEngineVector3.add(
        bones.get(`${tool.side}UpperArm`)!.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          bones.get("chest")!.worldRotation,
          hint,
        ),
      );
    }
    function anchor(): IBladeAnchor {
      // A stroke that starts from the pose the previous action holds keeps
      // that arm: its elbow's hint, carried on the chest as it stood, and
      // its reference, so the same pose is the same arm at the boundary.
      const entered: IAutoMovieHumanLimbGoal | undefined =
        stroke.kept === true
          ? context.entry.posture.limbs[`${tool.side}Arm`]
          : undefined;
      if (entered?.reference !== undefined) {
        const at: ReturnType<typeof resolveHumanTrunk> = trunkAt(
          context.entry.posture,
        );
        return {
          reference: entered.reference,
          hint: AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.inverse(at.get("chest")!.worldRotation),
            AutoMovieEngineVector3.subtract(
              entered.bend,
              at.get(`${tool.side}UpperArm`)!.worldPosition,
            ),
          ),
        };
      }
      const decisive: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
        stroke.path(stroke.stop, clock.at("stroke"));
      const stood: IAutoMovieMotionHumanPosture = StrikingSupport.posture(
        body,
        turned(base.posture(clock.at("stroke")), stroke.turn ?? 0),
        tool,
        decisive,
        stroke.support,
      );
      const goal: IAutoMovieHumanLimbGoal = goalFor(decisive);
      // The arm at the decisive pose, its elbow left to the body
      // (`StrikingHeld.goal`): the elbow it takes there is the hint carried
      // on the chest, and its solution the stroke's reference.
      const resolution: IAutoMoviePoseResolution.Getter =
        prepareHumanPoseResolution();
      const posed: IAutoMoviePose = resolveHumanPosture(
        body,
        {
          ...stood,
          limbs: {
            ...stood.limbs,
            [`${tool.side}Arm`]: {
              ...goal,
              bend: AutoMovieMotionHumanBend.hang(body, stood, tool.side),
            },
          },
        },
        undefined,
        {},
        resolution,
      ).pose;
      const elbow: IAutoMovieVector3 = poseBones(
        body,
        posed,
        resolution(),
        elbowBones,
      ).get(`${tool.side}LowerArm`)!.worldPosition;
      const bones: ReturnType<typeof resolveHumanTrunk> = trunkAt(
        stood,
        resolution,
      );
      return {
        reference: humanLimbReference(posed, `${tool.side}Arm`),
        hint: AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(bones.get("chest")!.worldRotation),
          AutoMovieEngineVector3.subtract(
            elbow,
            bones.get(`${tool.side}UpperArm`)!.worldPosition,
          ),
        ),
      };
    }
    return {
      duration,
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
      hands: stroke.support === null ? [tool.side] : [tool.side, other],
      prepare: (): void => {
        base.prepare?.();
        prepared = anchor();
      },
      posture: (
        seconds: number,
        _channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
        source?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
        projection?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[3],
      ): IAutoMovieMotionHumanPosture => {
        const t: number = Math.min(duration, Math.max(0, seconds));
        const resolution: IAutoMoviePoseResolution.Getter =
          prepareHumanPoseResolution(source);
        const posture: IAutoMovieMotionHumanPosture = turned(
          base.posture(t, undefined, resolution, projection),
          (stroke.turn ?? 0) * present(t),
        );
        function read(): ReturnType<typeof resolveHumanTrunk> {
          return trunkAt(posture, resolution);
        }
        const at: IAutoMovieMotionHumanStrikingHeld.IHandFrame = frame(
          posture,
          t,
          read,
        );
        const arm: IBladeAnchor = prepared ?? anchor();
        const bend: IAutoMovieVector3 = carried(posture, arm.hint, read);
        const reference: IAutoMovieHumanLimbGoal["reference"] = {
          ...arm.reference,
          weight: present(t),
        };
        function goalAt(
          frameAt: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
        ): IAutoMovieHumanLimbGoal {
          return { ...goalFor(frameAt), bend, reference };
        }
        const goal: IAutoMovieHumanLimbGoal = goalAt(at);
        const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
          ...posture.limbs,
          [`${tool.side}Arm`]:
            family === undefined
              ? goal
              : {
                  ...goal,
                  family: {
                    key: family.key,
                    axes: family.axes,
                    choose: (values: readonly number[]): void => {
                      taken = [...values];
                    },
                    at: (values: readonly number[]): IAutoMovieHumanLimbGoal =>
                      goalAt(frame(posture, t, read, values)),
                  },
                },
        };
        if (stroke.support !== null) {
          limbs[`${other}Arm`] = StrikingSupport.goal(
            body,
            posture,
            tool,
            at,
            stroke.support,
          );
        }
        return {
          ...posture,
          joints: {
            ...posture.joints,
            ...fingers,
            ...supportingFingers,
          },
          limbs,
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
    return StrikingBladeTraced(plan, context, stroke, travel);
  }
}

/*
 * The family member a stroke last read (`IStroke.family`).
 */
interface IMember {
  /*
   * Its values, joined.
   */
  key: string;

  /*
   * Its path, read as the stroke's own is.
   */
  path: ReturnType<typeof StrikingBladeOnPath>;
}

/*
 * The alternatives of `TurnedAddBone`'s site.
 */
type TurnedAddBone = "chest" | "spine";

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
