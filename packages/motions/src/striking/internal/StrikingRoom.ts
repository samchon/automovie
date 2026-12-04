import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanWeaponGirthArmRadii } from "../../compose/internal/humanWeaponGirthArmRadii";
import { prepareHumanWeaponGirth } from "../../compose/internal/prepareHumanWeaponGirth";
import { prepareHumanWeaponPosed } from "../../compose/internal/prepareHumanWeaponPosed";
import { HumanObstacle } from "../../perform/internal/HumanObstacle";
import { prepareHumanCollidersReading } from "../../posture/internal/prepareHumanCollidersReading";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { StrikingStance } from "./StrikingStance";
import { StrikingTarget } from "./StrikingTarget";

/*
 * The room a striker has to close on another person: how far its body may
 * travel along a line before its arms, held as they are, meet the other body. A
 * strike steps in until its arm reaches, and where the other body stands nearer
 * than that step (a guard held forward of the target, a taller person's arms
 * above a shorter one's), the step would walk the striker's guard into it; the
 * step is bounded by the space in front of the striker, not only by the
 * stance.
 *
 * Each arm is swept as the points of its three capsules (the upper arm, the
 * forearm and the fist, the capsules the performance resolves contacts on,
 * humanWeaponPosed): the ends and the middle of each, with that
 * capsule's radius. A point swept a distance `d` along the line covers the
 * segment from it to `d` further on, whose signed distance to the other body's
 * colliders only falls as `d` grows, so the first `d` at which the swept point
 * touches is found by bisection. The arms lead a guard, so they meet the other
 * body first; the trunk and the legs behind them are not swept.
 *
 * A step back, before a target nearer than the arm's band, has room too
 * (behind): the scene's solids behind the feet bound it as the other
 * person bounds a step in.
 *
 * A feint has room of its own: it stops short of the other person's guard
 * (feint), so the defender bites on a fist that never touches.
 */
export namespace StrikingRoom {
  /*
   * What the room is measured between.
   */
  export interface IProps {
    /*
     * The striker's body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The striker's posed bones, world frame.
     */
    bones: IAutoMovieResolvedBones;

    /*
     * The other person's body.
     */
    other: IAutoMovieMotionHumanBody;

    /*
     * The other person's posed bones, world frame.
     */
    others: IAutoMovieResolvedBones;

    /*
     * The horizontal unit line the striker travels along.
     */
    line: IAutoMovieVector3;

    /*
     * The farthest travel asked, metres; positive.
     */
    limit: number;
  }

  /*
   * A sampled point of a striking limb and its girth there.
   */
  export interface ISample {
    /*
     * The point, world metres.
     */
    point: IAutoMovieVector3;

    /*
     * The limb's radius there, metres.
     */
    radius: number;
  }

  /*
   * A feint's wrist path toward its target, as the share of the committed
   * punch's way it may show.
   */
  export interface IFeint {
    /*
     * The share of the way the feint declares, in (0, 1).
     */
    declared: number;

    /*
     * The point aimed at, world metres.
     */
    aimed: IAutoMovieVector3;

    /*
     * The wrist at the launch, world metres.
     */
    origin: IAutoMovieVector3;

    /*
     * The committed punch's wrist at its contact, world metres.
     */
    end: IAutoMovieVector3;

    /*
     * The fist's reach past the wrist, metres.
     */
    reach: number;

    /*
     * The horizontal unit line toward the target.
     */
    line: IAutoMovieVector3;

    /*
     * Film second of the launch.
     */
    launch: number;
  }

  /*
   * How far the striker may travel along the line before an arm meets the other
   * body, at most the limit.
   * Parameter props: The two bodies, the line and the limit.
   * Returns: A reader of metres in `[0, limit]`, zero when an arm already
   * touches, at the striker's posed bones and the other person's.
   */
  export function prepareAlong(
    props: Omit<IProps, "bones" | "others">,
  ): (
    bones: IAutoMovieResolvedBones,
    others: IAutoMovieResolvedBones,
  ) => number {
    const radii: ReturnType<typeof humanWeaponGirthArmRadii> =
      humanWeaponGirthArmRadii(props.body);
    const reading: ReturnType<typeof prepareHumanCollidersReading> =
      prepareHumanCollidersReading(props.other);
    const posed: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHumanWeaponPosed>
    > = {
      left: prepareHumanWeaponPosed(props.body, "left"),
      right: prepareHumanWeaponPosed(props.body, "right"),
    };
    // Each arm capsule's girth along its axis.
    const girths: ReturnType<typeof prepareHumanWeaponGirth>[] = radii.map(
      (radius): ReturnType<typeof prepareHumanWeaponGirth> =>
        prepareHumanWeaponGirth(radius),
    );
    return (
      bones: IAutoMovieResolvedBones,
      others: IAutoMovieResolvedBones,
    ): number => {
      const geometry: ReturnType<typeof reading> = reading(others);
      // Read both arm axes before distance queries so missing frames still fail first.
      const axes: readonly [IAutoMovieVector3[], IAutoMovieVector3[]] = [
        posed.left(bones),
        posed.right(bones),
      ];
      function gap(
        point: IAutoMovieVector3,
        radius: number,
        distance: number,
      ): number {
        return (
          geometry.segment(
            point,
            AutoMovieEngineVector3.add(
              point,
              AutoMovieEngineVector3.scale(props.line, distance),
            ),
          ).distance - radius
        );
      }
      const samples: ISample[] = [];
      for (const ends of axes)
        for (let segment: number = 0; segment < radii.length; segment++)
          for (const ratio of SHARES)
            samples.push({
              point: AutoMovieEngineVector3.prepareLerp(
                ends[segment]!,
                ends[segment + 1]!,
              )(ratio),
              radius: girths[segment]!(ratio),
            });
      return room(samples, gap, props.limit);
    };
  }

  /*
   * The room a limb has to travel along a line: the least distance, within a
   * limit, at which any sample's swept gap closes, bisected inside the room
   * left; none when a sample already touches.
   * Parameter samples: The limb's sampled points and girths.
   * Parameter gap: The clearance of a sample swept a distance along the line.
   * Parameter limit: The room sought, metres.
   * Returns: The room, metres.
   */
  export function room(
    samples: readonly ISample[],
    gap: (point: IAutoMovieVector3, radius: number, distance: number) => number,
    limit: number,
  ): number {
    let room: number = limit;
    for (const { point, radius } of samples) {
      if (gap(point, radius, room) > 0) continue;
      if (gap(point, radius, 0) <= 0) return 0;
      room = AutoMovieEngineMath.bracketedBisection(
        (distance: number): boolean => gap(point, radius, distance) <= 0,
        room,
        0,
        room / 2 ** HALVINGS,
      );
    }
    return room;
  }

  /*
   * A strike's room toward its target, as the strike reads it one look-back
   * before its launch (StrikingTarget.LOOK): the room toward the person
   * it aims at, up to one stance length (the longest step a strike takes), or
   * no bound for a target that is not a person.
   * Parameter context: The striker's action context.
   * Parameter target: What the strike aims at.
   * Parameter line: The horizontal unit line of the step.
   * Returns: A reader of metres, or infinity for a target that is not a person,
   * at the striker's bones at the launch, world frame, and the film second of
   * the launch.
   */
  export function prepareAhead(
    context: Pick<IAutoMovieMotionHumanActionContext, AheadContext>,
    target: IAutoMovieMotionTarget,
    line: IAutoMovieVector3,
  ): (bones: IAutoMovieResolvedBones, launch: number) => number {
    if (target.kind !== "person") return (): number => Infinity;
    const other: IAutoMovieMotionHumanPerformerReader = context.performer(
      target.subject,
    );
    const along: ReturnType<typeof prepareAlong> = prepareAlong({
      body: context.body,
      other: other.body,
      line,
      limit: StrikingStance.length(context.body),
    });
    const otherAt = other.prepareBones(other.body.colliders.bones);
    return (bones: IAutoMovieResolvedBones, launch: number): number =>
      along(bones, otherAt(launch - StrikingTarget.LOOK));
  }

  /*
   * How far a striker may step back along the line before a heel meets one of
   * the scene's solids, at most one stance length (the longest step a strike
   * takes).
   * Parameter context: The striker's action context.
   * Parameter line: The horizontal unit line toward the target; the step back runs
   * along its opposite.
   * Returns: A reader of metres in `[0, stance length]`, at where the feet
   * stand at the launch.
   */
  export function prepareBehind(
    context: Pick<IAutoMovieMotionHumanActionContext, BehindContext>,
    line: IAutoMovieVector3,
  ): (
    feet: Readonly<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
    >,
  ) => number {
    const limit: number = StrikingStance.length(context.body);
    const back: IAutoMovieVector3 = AutoMovieEngineVector3.scale(line, limit);
    const size: IAutoMovieMotionHumanObstacle.INeed = {
      breadth: context.body.measure.chestBreadth,
      height: context.body.measure.stature,
    };
    const heels: readonly [
      AutoMovieHumanSide,
      ReturnType<ReturnType<typeof prepareHumanFootPoint>>,
    ][] = [
      ["left", prepareHumanFootPoint(context.body, "left", "heel")()],
      ["right", prepareHumanFootPoint(context.body, "right", "heel")()],
    ];
    return (
      feet: Readonly<
        Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
      >,
    ): number => {
      let room: number = limit;
      for (const [side, heelAt] of heels) {
        const heel: IAutoMovieVector3 = heelAt(feet[side]);
        // The scene's solids as they stand at this read.
        const block: IAutoMovieMotionHumanObstacle.IBlock | null =
          HumanObstacle.prepareBlocking(
            context.obstacles(),
            size,
          )(heel, AutoMovieEngineVector3.subtract(heel, back));
        if (block !== null) room = Math.min(room, block.distance);
      }
      return room;
    };
  }

  /*
   * How deep a feint is shown, as a share of the way from the launch to the
   * committed punch's wrist: the declared share, but never into a person's
   * guard. The guard's depth is the farthest that person's hands and forearms
   * stand toward the striker from the aimed point one look-back before the
   * launch, and the fist keeps clear of it by its own reach past the wrist and
   * the two forearms' radii (derived: the surfaces that would otherwise
   * touch).
   * Parameter context: The striker's action context.
   * Parameter target: What the feint aims at.
   * Returns: A reader of the share, in `[0, declared]`, at the feint's path;
   * the declared share for a target that is not a person or a path with no
   * travel along the line.
   */
  export function prepareFeint(
    context: Pick<IAutoMovieMotionHumanActionContext, FeintContext>,
    target: IAutoMovieMotionTarget,
  ): (feint: IFeint) => number {
    if (target.kind !== "person") return (feint: IFeint): number => feint.declared;
    const other: IAutoMovieMotionHumanPerformerReader = context.performer(
      target.subject,
    );
    const girth: number =
      context.body.measure.forearmRadius + other.body.measure.forearmRadius;
    const guards: readonly number[] = [
      AutoMovieEngineBoneIndex.leftHand,
      AutoMovieEngineBoneIndex.rightHand,
      AutoMovieEngineBoneIndex.leftLowerArm,
      AutoMovieEngineBoneIndex.rightLowerArm,
    ];
    const guardAt = other.prepareBones(GUARD);
    return (feint: IFeint): number => {
      const theirs: IAutoMovieResolvedBones = guardAt(
        feint.launch - StrikingTarget.LOOK,
      );
      const guard: number = Math.max(
        0,
        ...guards.map((bone: number): number =>
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(
              feint.aimed,
              theirs[bone]!.worldPosition,
            ),
            feint.line,
          ),
        ),
      );
      return share(feint, guard, girth);
    };
  }

  /*
   * How far a feint may run before it meets the guard: the share of its whole
   * way out that stays clear of the farthest guarding hand or forearm by the
   * reach and both forearms' girth, no more than declared.
   * Parameter feint: The feint's declared share, aim, ends, reach and line.
   * Parameter guard: How far the guard stands out along the line from the aim,
   * metres.
   * Parameter girth: Both forearms' radii, metres.
   * Returns: The share, 0 to the declared.
   */
  export function share(feint: IFeint, guard: number, girth: number): number {
    const whole: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(feint.end, feint.origin),
      feint.line,
    );
    if (whole <= 1e-6) return feint.declared;
    const clear: number =
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(feint.aimed, feint.origin),
        feint.line,
      ) -
      guard -
      feint.reach -
      girth;
    return Math.min(feint.declared, Math.max(0, clear / whole));
  }

  /*
   * The original proximal/midpoint/distal sample order, shared as immutable
   * geometry.
   */
  const SHARES: readonly number[] = [0, 0.5, 1];
  /*
   * The bisection's halvings: a 0.4 m stance step over 2^14 is under 0.03 mm.
   */
  const HALVINGS: number = 14;
}

/*
 * The alternatives of `FeintContext`'s site.
 */
type FeintContext = "body" | "performer";

/*
 * The alternatives of `BehindContext`'s site.
 */
type BehindContext = "body" | "obstacles";

/*
 * The alternatives of `AheadContext`'s site.
 */
type AheadContext = "body" | "performer";

/*
 * A feint reads only the four actual guard joints and their required ancestry.
 */
const GUARD: readonly AutoMovieHumanoidBone[] = [
  "leftHand",
  "rightHand",
  "leftLowerArm",
  "rightLowerArm",
];
