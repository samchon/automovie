import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineRigidCarrierSample,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanContactWindowSocketSelection,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRide,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { contactWindowSocket } from "../../law/internal/contactWindowSocket";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { type IAnkleRidePedalFootTurn } from "../../internal/bicycle-transfers/ankleRidePedalFoot";

/*
 * Fit explicitly staged feet to the moving support and verify the displayed
 * soles.
 */
export namespace placeRideFeet {
  /*
   * A named foot bearing uses the same target for pose writing and admission.
   */
  export interface IRideFoot {
    /*
     * The rider's foot that bears.
     */
    side: AutoMovieHumanSide;

    /*
     * The supporting affordance on the carried model.
     */
    id: string;

    /*
     * The ball of the foot in its bone frame, metres.
     */
    contact: IAutoMovieVector3;

    /*
     * Read the support point and its outward normal in world coordinates.
     */
    at(t: number): IAutoMovieMotionHumanProp.IPlacedPoint;
  }

  /*
   * A foot already resting on a part preserves its entry offset during a ride.
   */
  export interface IRidePedal {
    /*
     * The rider's foot on the part.
     */
    side: AutoMovieHumanSide;

    /*
     * The part's point on the carried model.
     */
    id: string;

    /*
     * The point in the world when the ride begins, metres.
     */
    began: IAutoMovieVector3;
  }

  /*
   * A planted mount foot kept in the named stirrup's full material frame.
   */
  export interface IRetained {
    /*
     * The rider's foot that bears.
     */
    side: AutoMovieHumanSide;

    /*
     * The named stirrup on the carrier.
     */
    id: string;

    /*
     * The held foot point, named or relative to its ankle in metres.
     */
    socket: "ball" | IAutoMovieVector3;

    /*
     * Carry the entering goal in the stirrup at the film second.
     */
    at(
      t: number,
      sample?: AutoMovieEngineRigidCarrierSample.IRead,
    ): IAutoMovieHumanLimbGoal;
  }

  /*
   * The entering fit of one foot and the named support it should continue.
   */
  export interface IRetain {
    /*
     * The entry's declared base and active supports.
     */
    entry: Pick<IAutoMovieMotionHumanEntryState, "base" | "supports">;

    /*
     * The foot actually displayed at the cut.
     */
    foot: Pick<
      IAutoMovieMotionHumanEntryState.IFoot,
      "ankle" | "rotation" | "planted"
    >;

    /*
     * The entering leg goal, in world metres.
     */
    goal: IAutoMovieHumanLimbGoal;

    /*
     * The carrier's named material reader.
     */
    support: IAutoMovieMotionHumanPropReader;

    /*
     * The rider's foot that bears.
     */
    side: AutoMovieHumanSide;

    /*
     * The explicitly named support on the carrier.
     */
    id: string;

    /*
     * The film second of the cut.
     */
    start: number;
  }

  /*
   * A ride's acquired, retained stirrup, and part-relative pedal supports.
   */
  export interface ISupports {
    /*
     * Feet already resting on a moving part.
     */
    pedals: IRidePedal[];

    /*
     * Feet acquired onto their named support.
     */
    placed: IRideFoot[];

    /*
     * Feet continuing their entering stirrup fit.
     */
    retained: IRetained[];
  }

  /*
   * Change frames only when an astride entry actually carries the named
   * stirrup's plant. The displayed ankle and its bend keep their relative pose
   * in the stirrup, and the declared contact stays in the ankle's rest frame.
   * Parameter input: The entering foot, goal and support.
   * Returns: A material-relative foot reader when the mount owns the plant.
   */
  export function retain(input: IRetain): IRetained | undefined {
    const { entry, foot, goal, support, side, id, start } = input;
    const prepareSite: IAutoMovieMotionHumanPropReader["prepareSite"] =
      support.prepareSite;
    if (
      entry.base.kind !== "seated" ||
      entry.base.seat?.astride !== true ||
      !foot.planted ||
      goal.on !== undefined ||
      goal.contact === undefined ||
      prepareSite === undefined ||
      !support.prop.affordances?.some(
        (a: IAutoMovieAffordance): boolean =>
          a.id === id && a.kind === "stirrup",
      )
    )
      return undefined;

    const bearing: IAutoMovieMotionHumanEntryState.ISupport | undefined =
      entry.supports.find(
        (entry: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          entry.part === `${side}Foot` &&
          entry.kind === "plant" &&
          entry.support.kind === "prop" &&
          entry.support.subject === support.prop.subject &&
          entry.support.point === id &&
          retainedSocket(entry.socket) !== undefined,
      );
    if (bearing === undefined) return undefined;
    const site = prepareSite.call(support, id);
    const socket: IRetained["socket"] = retainedSocket(bearing.socket)!;
    const contact: IAutoMovieVector3 =
      socket === "ball" ? goal.contact : socket;

    const local: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareRelative(site(start))({
        position: foot.ankle,
        rotation: foot.rotation,
      });
    const bend: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(foot.rotation),
      AutoMovieEngineVector3.subtract(goal.bend, foot.ankle),
    );
    return {
      side,
      id,
      socket,
      at(
        t: number,
        sample?: AutoMovieEngineRigidCarrierSample.IRead,
      ): IAutoMovieHumanLimbGoal {
        const part: IAutoMovieTransform | undefined = sample?.point(id);
        const ankle: IAutoMovieRigidTransform =
          AutoMovieEngineRigidTransform.prepareCompose(
            part === undefined
              ? site(t)
              : { position: part.translation, rotation: part.rotation },
          )(local);
        return {
          ...goal,
          point: ankle.position,
          rotation: ankle.rotation,
          contact,
          bend: AutoMovieEngineVector3.add(
            ankle.position,
            AutoMovieEngineQuaternion.rotateVector(ankle.rotation, bend),
          ),
          planted: true,
        };
      },
    };
  }

  /*
   * Distinguish acquired supports from an existing plant or pedal.
   */
  export function supports(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>,
    support: IAutoMovieMotionHumanPropReader,
  ): ISupports {
    const { feet, on, placeFeet }: IAutoMovieMotionHumanRide.IParams =
      context.params;
    const { limbs }: IAutoMovieMotionHumanPosture = context.entry.posture;
    const pedals: IRidePedal[] = [];
    const placed: IRideFoot[] = [];
    const retained: IRetained[] = [];
    for (const side of ["left", "right"] as const) {
      const id: string | undefined = side === "left" ? feet?.left : feet?.right;
      if (id === undefined) continue;
      const goal: IAutoMovieHumanLimbGoal | undefined =
        side === "left" ? limbs.leftLeg : limbs.rightLeg;
      const rest: IAutoMovieMotionHumanProp.IPointsEntry | undefined =
        support.prop.points[id];
      if (rest === undefined || goal === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "feet",
          value: id,
          feasible: {
            kind: "alternatives",
            values: Object.keys(support.prop.points),
          },
          reason:
            rest === undefined
              ? `${on} has no point ${id} for the ${side} foot`
              : `the ${side} foot rests on nothing of ${on} when the ride begins`,
          fix: "name one of the support's points, and sit with that foot on its rest first",
        });
      if (placeFeet === true) {
        placed.push(placedRideFoot(context, support, side, id, rest));
        continue;
      }
      const held: IRetained | undefined = retain({
        entry: context.entry,
        foot: context.entry.feet[side],
        goal,
        support,
        side,
        id,
        start: context.offset,
      });
      if (held !== undefined) {
        retained.push(held);
        continue;
      }
      const began: IAutoMovieVector3 | undefined = support.prop.point?.(id)?.(
        context.offset,
        support.state?.(context.offset) ?? {},
      )?.point;
      if (began === undefined) continue;
      // The ride keeps the foot where it entered on the part, so the ball
      // must already bear on it: within the bearing tolerance, as `admit`
      // holds a placed sole.
      const gap: number = AutoMovieEngineVector3.distance(
        enteringBall(context, side),
        began,
      );
      if (gap > HUMAN_FOOT_BEARING)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "feet",
          value: gap,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: HUMAN_FOOT_BEARING,
            unit: "m",
          },
          reason: `the ${side} foot's ball rests ${(1000 * gap).toFixed(1)} mm off ${id} of ${on} when the ride begins, and the ride would keep it there`,
          fix: "sit with the ball of that foot on its rest first, on a seat whose rests that leg reaches",
        });
      pedals.push({ side, id, began });
    }
    return { pedals, placed, retained };
  }

  /*
   * Move the displayed ball from its carried pose to the surface, level with
   * its forward slope.
   */
  export function prepareAcquire(
    foot: IRideFoot,
  ): (
    pose: IAutoMovieMotionHumanPosture,
    t: number,
    weight: number,
  ) => IAutoMovieHumanLimbGoal {
    const pitch = AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 1,
      y: 0,
      z: 0,
    });
    return (
      pose: IAutoMovieMotionHumanPosture,
      t: number,
      weight: number,
    ): IAutoMovieHumanLimbGoal => {
      const goal: IAutoMovieHumanLimbGoal = (
        foot.side === "left" ? pose.limbs.leftLeg : pose.limbs.rightLeg
      )!;
      if (weight <= 0) return goal;
      const level: IAutoMovieQuaternion = humanPostureHeading(pose);
      const entry: IAutoMovieQuaternion = goal.rotation ?? level;
      const target: IAutoMovieMotionHumanProp.IPlacedPoint = foot.at(t);
      const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(level),
        target.normal,
      );
      const bearing: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        level,
        pitch((Math.atan2(normal.z, normal.y) * 180) / Math.PI),
      );
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareSlerp(
        entry,
        bearing,
      )(weight);
      const ball: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
        AutoMovieEngineVector3.add(
          goal.point,
          AutoMovieEngineQuaternion.rotateVector(entry, foot.contact),
        ),
        target.point,
      )(weight);
      // The entry seed prescribes a fit for its entering target and rotation.
      const { seed: _seed, ...entering }: IAutoMovieHumanLimbGoal = goal;
      return {
        ...entering,
        point: AutoMovieEngineVector3.subtract(
          ball,
          AutoMovieEngineQuaternion.rotateVector(rotation, foot.contact),
        ),
        contact: foot.contact,
        rotation,
      };
    };
  }

  /*
   * Refuse an exact-support request when the displayed sole cannot meet its
   * named surface.
   */
  export function admit(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>,
    feet: readonly IRideFoot[],
    posture: (t: number) => IAutoMovieMotionHumanPosture,
    start: number,
  ): void {
    const supports = feet.map((foot: IRideFoot) => {
      const socket: IAutoMovieHumanoidSurfaces.IFrame = context.body.surfaces.sockets[
        foot.side === "left" ? "ballLeft" : "ballRight"
      ];
      return { foot, socket, bone: AutoMovieEngineBoneIndex[socket.bone] };
    });
    // Each foot has its own side and so its own socket bone: none repeats.
    const bones: IHumanPoseBones = preparePoseBones(
      context.body,
      supports.map(({ socket }): AutoMovieHumanoidBone => socket.bone),
    );
    const length: number = context.params.duration - start;
    const resolve = prepareResolveHumanPosture(context.body);
    const sampleCount: number = Math.max(1, Math.ceil(length * 24));
    for (let index: number = 0; index <= sampleCount; ++index) {
      const t: number = start + (length * index) / sampleCount;
      const placed: IAutoMovieResolvedBones = bones(resolve(posture(t)).pose);
      const filmT: number = context.offset + t;
      for (const { foot, socket, bone: index } of supports) {
        const bone: IAutoMovieResolvedBone = placed[index]!;
        const shown: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          bone.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            bone.worldRotation,
            socket.point,
          ),
        );
        const gap: number = AutoMovieEngineVector3.distance(
          shown,
          foot.at(filmT).point,
        );
        if (gap > HUMAN_FOOT_BEARING)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "feet",
            value: foot.id,
            feasible: {
              kind: "range",
              minimum: 0,
              maximum: HUMAN_FOOT_BEARING,
              unit: "m",
            },
            reason:
              foot.side +
              " sole misses " +
              foot.id +
              " by " +
              (1000 * gap).toFixed(1) +
              " mm at " +
              t.toFixed(2) +
              " s",
            fix: "use a seat and foot support within the performer's seated reach",
          });
      }
    }
  }

  /*
   * What `reach` reads of a ride: its pedals, how far each turned ankle lies
   * from its hip at a ride second as the seat carries them (cheap, for the
   * search), and the posture the ride samples (exact, for the verdict).
   */
  export interface IReach {
    /*
     * The ride's context.
     */
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>;

    /*
     * Feet resting on a moving part.
     */
    pedals: readonly IRidePedal[];

    /*
     * Each pedal foot's turn at a ride second, in the order of `pedals`, with
     * its ankle's distance from the hip and the straight leg's shortfall.
     */
    turns(t: number): readonly IAnkleRidePedalFootTurn[];

    /*
     * The posture the ride samples at a ride second.
     */
    posture(t: number): IAutoMovieMotionHumanPosture;
  }

  /*
   * Refuse a pedal the leg cannot reach, never stretched.
   *
   * The turned ankle never lies beyond the bent reach (`ankleRidePedalFoot`)
   * unless the foot is pointed as far as it goes and still falls short, so
   * only a stretch above the bent reach can stretch the leg. The ride is read
   * on a 24 per second grid (the rate `admit` reads), one read of the support
   * for every pedal at each instant, and each local high above the bent reach
   * is located by Brent's method (`bracketedMinimum`) within its two
   * neighbouring cells. A stretch the grid misses would have to rise from the
   * bent reach to the straight leg and the bearing tolerance (about 26 mm for
   * an adult leg) within half a cell: a crank of 0.17 m turning at 200 rpm
   * rises at most 16 mm there.
   *
   * Where the farthest high leaves the ankle beyond the straight leg, the
   * posture the ride samples there decides: the posed ankle goal farther from
   * its hip joint than the thigh and shank by more than the bearing tolerance
   * (`HUMAN_FOOT_BEARING`, as `admit` holds a placed sole) is refused with
   * `reach` on `feet`, naming the shortfall. The test is the two-bone chain's
   * (ozz-animation `IKTwoBoneJob`, `SoftenTarget`: a target beyond the chain's
   * length is unreached).
   * Parameter props: The ride's pedals, its cheap turn reader and its posture.
   */
  export function reach(props: IReach): void {
    const { context, pedals } = props;
    const hipsAt = prepareHipJoints(context.body);
    const duration: number = context.params.duration;
    const count: number = Math.max(1, Math.ceil(duration * 24));
    const times: number[] = Array.from(
      { length: count + 1 },
      (_: unknown, i: number): number => (duration * i) / count,
    );
    const grid: (readonly IAnkleRidePedalFootTurn[])[] = times.map(
      (at: number): readonly IAnkleRidePedalFootTurn[] => props.turns(at),
    );
    pedals.forEach((pedal: IRidePedal, p: number): void => {
      function distance(i: number): number {
        return grid[i]![p]!.distance;
      }
      let worst: { at: number; distance: number } | undefined;
      for (let i: number = 0; i <= count; ++i) {
        if (
          distance(i) <= grid[i]![p]!.reach ||
          (i > 0 && distance(i - 1) > distance(i)) ||
          (i < count && distance(i + 1) > distance(i))
        )
          continue;
        const found: AutoMovieEngineMath.IBracketedMinimumResult =
          AutoMovieEngineMath.bracketedMinimum(
            (at: number): number => -props.turns(at)[p]!.distance,
            times[Math.max(0, i - 1)]!,
            times[Math.min(count, i + 1)]!,
            1e-4,
          );
        const peak: { at: number; distance: number } =
          -found.value > distance(i)
            ? { at: found.at, distance: -found.value }
            : { at: times[i]!, distance: distance(i) };
        if (worst === undefined || peak.distance > worst.distance) worst = peak;
      }
      if (worst === undefined) return;
      const modelled: IAnkleRidePedalFootTurn = props.turns(worst.at)[p]!;
      if (modelled.shortfall <= HUMAN_FOOT_BEARING) return;
      const posed: IAutoMovieMotionHumanPosture = props.posture(worst.at);
      const hip: IAutoMovieVector3 = hipsAt(
        posed.root,
        humanPostureHeading(posed),
        posed.joints.hips,
      )[pedal.side];
      const ankle: IAutoMovieVector3 =
        posed.limbs[pedal.side === "left" ? "leftLeg" : "rightLeg"]!.point;
      const far: number = AutoMovieEngineVector3.distance(ankle, hip);
      const shortfall: number = far - modelled.length;
      if (shortfall <= HUMAN_FOOT_BEARING) return;
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "feet",
        value: far,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: modelled.length + HUMAN_FOOT_BEARING,
          unit: "m",
        },
        reason: `the ${pedal.side} leg reaches ${modelled.length.toFixed(3)} m from the hip to the ankle, and on ${pedal.id} at ${worst.at.toFixed(2)} s the ankle lies ${far.toFixed(3)} m from it with the foot pointed down as far as it goes: ${(1000 * shortfall).toFixed(1)} mm short`,
        fix: "lower the seat or bring the pedal nearer, or seat a rider whose legs reach it",
      });
    });
  }

  /*
   * Resolve an explicitly acquired support to its live pedal or tread surface.
   */
  function placedRideFoot(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>,
    support: IAutoMovieMotionHumanPropReader,
    side: AutoMovieHumanSide,
    id: string,
    rest: IAutoMovieMotionHumanProp.IPointsEntry,
  ): IRideFoot {
    const contact: IAutoMovieVector3 = prepareHumanFootOffset(
      context.body,
      side,
      "ball",
    )();
    const surface: IAutoMovieAffordance | undefined =
      support.prop.affordances?.find(
        (item: IAutoMovieAffordance): boolean => item.id === id,
      );
    if (
      surface === undefined ||
      !["pedal", "bar", "stirrup", "surface"].includes(surface.kind)
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "feet",
        value: id,
        feasible: null,
        reason: id + " is not a material foot support",
        fix: "name a pedal, tread, stirrup or bearing surface",
      });
    const pointAt:
      | ReturnType<NonNullable<typeof support.prop.point>>
      | undefined = support.prop.point?.(id);
    return {
      side,
      id,
      contact,
      at(t: number): IAutoMovieMotionHumanProp.IPlacedPoint {
        const point: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
          pointAt?.(t, support.state?.(t) ?? {});
        if (point !== undefined) return point;
        const frame: IAutoMovieRigidTransform = support.frame(t);
        return {
          point: AutoMovieEngineVector3.add(
            frame.position,
            AutoMovieEngineQuaternion.rotateVector(frame.rotation, rest.point),
          ),
          normal: AutoMovieEngineQuaternion.rotateVector(
            frame.rotation,
            rest.normal,
          ),
        };
      },
    };
  }
}

/*
 * The ball of a foot as the ride's entry displays it, world metres.
 */
function enteringBall(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>,
  side: AutoMovieHumanSide,
): IAutoMovieVector3 {
  const socket: IAutoMovieHumanoidSurfaces.IFrame =
    context.body.surfaces.sockets[side === "left" ? "ballLeft" : "ballRight"];
  const bone: IAutoMovieResolvedBone = preparePoseBones(context.body, [socket.bone])(
    context.entry.pose,
  )[AutoMovieEngineBoneIndex[socket.bone]]!;
  return AutoMovieEngineVector3.add(
    bone.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, socket.point),
  );
}

/*
 * The foot point a stirrup holds: the ball by name or a point relative to the
 * ankle; any other sole socket is not held.
 */
function retainedSocket(
  socket: IAutoMovieMotionHumanContactWindow.Socket | undefined,
): placeRideFeet.IRetained["socket"] | undefined {
  const selected:
    | IAutoMovieMotionHumanContactWindowSocketSelection
    | undefined = contactWindowSocket(socket);
  if (selected === undefined) return undefined;
  if (selected.type === "point") return selected.point;
  return selected.name === "ball" ? "ball" : undefined;
}
