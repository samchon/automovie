import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidCarrierSample,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineStationHermite,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindowSocketSelection,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { contactWindowSocket } from "../../law/internal/contactWindowSocket";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareReadHumanLimbSeed } from "../../posture/internal/prepareReadHumanLimbSeed";

/*
 * A dismount's material-frame custody up to the instant it leaves support.
 */
export namespace HumanMountOffSupports {
  /*
   * A prepared world frame, frozen at the actual release for flight.
   */
  export interface IFrame extends IRate {
    /*
     * The last held pose, on the exact release second.
     */
    readonly end: IAutoMovieRigidTransform;

    /*
     * The world frame at an action second.
     */
    at(t: number): IAutoMovieRigidTransform;
  }

  /*
   * The goal while the foot bears, and its world placement on departing.
   */
  export interface IFoot extends IRate {
    /*
     * The last supported foot goal.
     */
    readonly end: Foot;

    /*
     * The goal at an action second.
     */
    at(t: number): Foot;
  }

  /* A held entry foot and the exact socket declared on its support. */
  export interface IContactFoot extends IFoot {
    readonly contact: IAutoMovieMotionHumanEntryState.ISupport;
  }

  /*
   * The dismount's already-authored world trajectory receives this offset.
   */
  export type Offset = (t: number) => IAutoMovieRigidTransform;

  /*
   * Prepare a named entry plant from its displayed ankle and knee. The raw
   * goal supplies the material ball socket, and the displayed joints supply
   * the branch the solver actually chose.
   */
  export function prepareFeet(
    context: Context,
    off: (side: AutoMovieHumanSide) => number,
  ): Partial<Record<AutoMovieHumanSide, IContactFoot>> {
    const { body, entry, offset: start }: Context = context;
    const held: IAutoMovieMotionHumanEntryState.ISupport[] = [];
    const requested: AutoMovieHumanoidBone[] = [];
    for (const side of ["left", "right"] as const) {
      const bearing: IAutoMovieMotionHumanEntryState.ISupport | undefined =
        entry.supports.find(
          (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean => {
            if (
              contact.part !== `${side}Foot` ||
              contact.kind !== "plant" ||
              contact.support.kind !== "prop" ||
              contact.support.point === undefined
            )
              return false;
            const socket:
              | IAutoMovieMotionHumanContactWindowSocketSelection
              | undefined = contactWindowSocket(contact.socket);
            return (
              (socket?.type === "named" && socket.name === "ball") ||
              socket?.type === "point"
            );
          },
        );
      if (bearing === undefined || !entry.feet[side].planted) continue;
      held.push(bearing);
      // Each side is visited once, so its lower leg is requested once.
      requested.push(side === "left" ? "leftLowerLeg" : "rightLowerLeg");
    }
    const out: Partial<Record<AutoMovieHumanSide, IContactFoot>> = {};
    if (requested.length === 0) return out;
    const bones: IAutoMovieResolvedBones = preparePoseBones(
      body,
      requested,
    )(entry.pose);
    for (const bearing of held) {
      if (bearing.support.kind !== "prop") continue;
      const prop: ReturnType<Context["prop"]> = context.prop(
        bearing.support.subject,
      );
      const name: string | undefined = bearing.support.point;
      const socket:
        | IAutoMovieMotionHumanContactWindowSocketSelection
        | undefined = contactWindowSocket(bearing.socket);
      if (
        socket?.type === "point" &&
        !prop.prop.affordances?.some(
          (site) => site.id === name && site.kind === "stirrup",
        )
      )
        continue;
      const side: AutoMovieHumanSide =
        bearing.part === "leftFoot" ? "left" : "right";
      const displayed: IAutoMovieMotionHumanEntryState.IFoot = entry.feet[side];
      const knee: IAutoMovieResolvedBone | undefined =
        bones[
          side === "left"
            ? AutoMovieEngineBoneIndex.leftLowerLeg
            : AutoMovieEngineBoneIndex.rightLowerLeg
        ];
      if (knee === undefined) continue;
      const frame: IFrame | undefined = prepareMaterial(
        prop,
        name,
        start,
        off(side),
        {
          position: displayed.ankle,
          rotation: displayed.rotation,
        },
      );
      if (frame === undefined) continue;
      const limb: "leftLeg" | "rightLeg" =
        side === "left" ? "leftLeg" : "rightLeg";
      const seed: IAutoMovieSwivelSeed | null = prepareReadHumanLimbSeed(
        body,
        limb,
      )(entry.pose);
      out[side] = {
        ...prepareFoot(
          {
            point: displayed.ankle,
            rotation: displayed.rotation,
            bend: knee.worldPosition,
            contact:
              socket?.type === "point"
                ? socket.point
                : (entry.posture.limbs[limb]?.contact ??
                  prepareHumanFootOffset(body, side, "ball")()),
            planted: true,
            ...(seed === null ? {} : { seed }),
          },
          frame,
        ),
        contact: bearing,
      };
    }
    return out;
  }

  /*
   * Read the named material when one is declared. A stationary interval is
   * borrowed only when the original rigid carrier proves the whole hold.
   */
  export function prepareMaterial(
    prop: IAutoMovieMotionHumanPropReader,
    name: string | undefined,
    start: number,
    release: number,
    world: IAutoMovieRigidTransform,
  ): IFrame | undefined {
    const read: Read | undefined =
      name === undefined ? prop.frame.bind(prop) : prop.prepareSite?.(name);
    if (read === undefined) return undefined;
    const fixed: boolean =
      name === undefined &&
      (AutoMovieEngineRigidCarrierSample.holds(prop.prop)?.some(
        (hold: AutoMovieEngineRigidCarrierSample.IHold): boolean =>
          hold.contains(start) && hold.contains(start + release),
      ) ??
        false);
    return prepareFrame(read, start, release, world, fixed);
  }

  /*
   * Keep a displayed pose in the material's coordinates until release. The
   * actual release is prepared once, so a free pose never reads the carrier.
   */
  export function prepareFrame(
    read: Read,
    start: number,
    release: number,
    world: IAutoMovieRigidTransform,
    fixed: boolean = false,
  ): IFrame {
    if (fixed || release <= 0)
      return { end: world, velocity: STILL, spin: STILL, at: () => world };
    const local: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareRelative(read(start))(world);
    function at(t: number): IAutoMovieRigidTransform {
      return t <= 0
        ? world
        : AutoMovieEngineRigidTransform.prepareCompose(read(start + t))(local);
    }
    const end: IAutoMovieRigidTransform = at(release);
    // The same left-sided derivative as motion entry, using only the named
    // material while it still bore the body. No request crosses release.
    const h: number = Math.min(
      AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep(),
      release / 2,
    );
    const near: IAutoMovieRigidTransform = at(release - h);
    const far: IAutoMovieRigidTransform = at(release - 2 * h);
    function rate(
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      return AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(AutoMovieEngineVector3.scale(a, 4), b),
        1 / (2 * h),
      );
    }
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      end.rotation,
    );
    function delta(other: IAutoMovieRigidTransform): IAutoMovieVector3 {
      return AutoMovieEngineVector3.scale(
        AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
          AutoMovieEngineQuaternion.multiply(other.rotation, inverse),
        ),
        -1,
      );
    }
    const velocity: IAutoMovieVector3 = rate(
      AutoMovieEngineVector3.subtract(end.position, near.position),
      AutoMovieEngineVector3.subtract(end.position, far.position),
    );
    return {
      end,
      velocity,
      spin: rate(delta(near), delta(far)),
      at: (t: number): IAutoMovieRigidTransform =>
        t >= release ? end : at(t),
    };
  }

  /*
   * Follow the held ankle's full rotation with its knee and leave the ball
   * socket and the measured swivel branch in their owning ankle coordinates.
   */
  export function prepareFoot(goal: Foot, held: IFrame): IFoot {
    const bend: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(goal.rotation),
      AutoMovieEngineVector3.subtract(goal.bend, goal.point),
    );
    function place(ankle: IAutoMovieRigidTransform): Foot {
      return {
        ...goal,
        point: ankle.position,
        rotation: ankle.rotation,
        bend: AutoMovieEngineVector3.add(
          ankle.position,
          AutoMovieEngineQuaternion.rotateVector(ankle.rotation, bend),
        ),
      };
    }
    const first: IAutoMovieRigidTransform = held.at(0);
    const end: Foot = held.end === first ? goal : place(held.end);
    return {
      end,
      velocity: held.velocity,
      spin: held.spin,
      at: (t: number): Foot => {
        if (t <= 0) return goal;
        const ankle: IAutoMovieRigidTransform = held.at(t);
        return ankle === held.end ? end : place(ankle);
      },
    };
  }

  /*
   * Add the outgoing material's measured motion to a stationary-ended flight
   * curve. The quintic's first derivative is one at release and its value
   * and derivatives are zero at the destination, so the floor is unaltered.
   */
  export function prepareDeparture(
    rate: IRate,
    span: number,
  ): Offset | undefined {
    const speed: number =
      AutoMovieEngineVector3.length(rate.spin) /
      AutoMovieEngineQuaternion.DEG2RAD;
    if (
      span <= 0 ||
      (AutoMovieEngineVector3.dot(rate.velocity, rate.velocity) === 0 &&
        speed === 0)
    )
      return undefined;
    const turn: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
      AutoMovieEngineQuaternion.prepareAxisAngle(rate.spin);
    const weights = AutoMovieEngineStationHermite.prepareWeights(span, 0, true);
    return (t: number): IAutoMovieRigidTransform => {
      const u: number = Math.min(1, Math.max(0, t / span));
      const weight: number = weights(u)[1]!;
      return {
        position: AutoMovieEngineVector3.scale(rate.velocity, weight),
        rotation: turn(speed * weight),
      };
    };
  }

  /*
   * A stationary frame has neither linear nor angular motion.
   */
  const STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  /*
   * A measured world twist at the exact outgoing support boundary.
   */
  interface IRate {
    /*
     * Linear velocity, world metres per second.
     */
    readonly velocity: IAutoMovieVector3;

    /*
     * Angular velocity, world radians per second.
     */
    readonly spin: IAutoMovieVector3;
  }

  /*
   * A support's world frame at a film second.
   */
  type Read = (film: number) => IAutoMovieRigidTransform;

  /*
   * A planted foot's exact world goal, including its complete orientation.
   */
  type Foot = IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion };

  /*
   * The source pose and named material readers of the dismount.
   */
  type Context = Pick<
    IAutoMovieMotionHumanActionContext,
    "body" | "entry" | "prop" | "offset"
  >;
}
