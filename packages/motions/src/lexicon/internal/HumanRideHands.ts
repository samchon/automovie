import {
  AutoMovieEngineQuaternion,
  type AutoMovieEngineRigidCarrierSample,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRide,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { seated as seatSocket } from "../../everyday/internal/seated";
import { HumanMountReach } from "./HumanMountReach";
import { HumanMountRider } from "./HumanMountRider";
import type { IHumanRideHandsHandle } from "./IHumanRideHandsHandle";
import type { IHumanRideHandsHands } from "./IHumanRideHandsHands";
import { closeRideHandGrips } from "./closeRideHandGrips";
import { crossRideReinGrip } from "./crossRideReinGrip";
import { fixedSeatGripPosture } from "./fixedSeatGripPosture";
import { fixedSeatGripReach } from "./fixedSeatGripReach";
import { fixedSeatWorkingPostures } from "./fixedSeatWorkingPostures";
import { measureRidePalmDepth } from "./measureRidePalmDepth";
import { readRideHandles } from "./readRideHandles";
import { sideRideGrips } from "./sideRideGrips";

/*
 * Read the hands of a ride.
 * Parameter context: The ride's context, for the body, the start and the hands
 * asked.
 * Parameter on: The support's subject id.
 * Parameter support: The support.
 * Parameter seated: The seated posture the ride is entered with.
 * Parameter origin: The support's frame when the ride begins.
 * Parameter take: Seconds a hand takes to reach what it holds.
 * Parameter shown: For a law entered with hands already holding: the pose displayed
 * where the plan begins and the hands that hold there. Each such rein keeps
 * the crossing it is displayed with (`crossRideReinGrip`); none when every
 * hand takes its hold.
 * Returns: The hands.
 * When a hand names a point the support lacks, the
 * support declares no colliders to close on, or no crossing of a rein the
 * hand takes lies within its arm's ranges.
 */
export function HumanRideHands(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>,
  on: string,
  support: IAutoMovieMotionHumanPropReader,
  seated: IAutoMovieMotionHumanPosture,
  origin: IAutoMovieRigidTransform,
  take: number,
  shown?: HumanRideHands.IShown,
): IHumanRideHandsHands {
  const handles: Partial<Record<AutoMovieHumanSide, IHumanRideHandsHandle>> =
    readRideHandles(context.body, on, support, context.params.hands);

  const base = context.entry.base;
  const fixedSeat: boolean =
    base.kind === "seated" && base.seat?.workingSeat === true;
  // In fixed-seat rowing most thorax inclination comes from the pelvic
  // swing (Agius et al. 2023, §4.1), about the seat that stays planted.
  const bearing: IAutoMovieVector3 = seatSocket.socket(context.body, seated);
  function bow(degrees: number): IAutoMovieMotionHumanPosture {
    if (degrees === 0) return seated;
    if (!fixedSeat) return HumanMountRider.leant(seated, degrees);
    const angles: Pick<IAutoMovieMotionHumanPosture, OfBowAngles> = {
      yaw: seated.yaw,
      pitch: seated.pitch + degrees,
      roll: seated.roll,
    };
    return {
      ...seated,
      ...angles,
      root: seatSocket.root(context.body, bearing, angles),
    };
  }
  const holding: AutoMovieHumanSide[] = (["left", "right"] as const).filter(
    (side: AutoMovieHumanSide): boolean => handles[side] !== undefined,
  );

  // Each round riding handle's palm depth on a fixed seat, measured once.
  measureRidePalmDepth.handles(context.body, handles, holding, fixedSeat);

  const reach: (
    points: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  ) => number = HumanMountReach.reach(
    context.body,
    seated,
    holding,
    bow,
    fixedSeat ? ROWING : undefined,
  );

  const seat: IAutoMovieAffordance | undefined =
    fixedSeat && holding.length === 2
      ? support.prop.affordances?.find(
          (a: IAutoMovieAffordance): boolean => a.id === context.params.seat,
        )
      : undefined;
  const check: ReturnType<typeof fixedSeatGripReach> =
    seat === undefined
      ? undefined
      : fixedSeatGripReach(context.body, seated, seat, origin);

  // What a hand holds, where the support has it at a film second: the point and its normal, and the axis a handle is wrapped about, its frame's +X, carried with the support.
  function gripAt(
    held: IHumanRideHandsHandle,
    film: number,
    frame: IAutoMovieRigidTransform,
    sample?: AutoMovieEngineRigidCarrierSample.IRead,
  ): HumanRideHands.IMaterialGrip {
    const { id, rest, affordance } = held;
    const placed: IAutoMovieTransform | undefined = sample?.point(id);
    const part: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
      placed === undefined
        ? support.prop.point?.(id, film, support.state?.(film) ?? {})
        : {
            point: placed.translation,
            rotation: placed.rotation,
            normal: AutoMovieEngineQuaternion.rotateVector(placed.rotation, {
              x: 0,
              y: 1,
              z: 0,
            }),
          };
    const handle: IAutoMovieQuaternion | undefined =
      part?.rotation ??
      (affordance === undefined
        ? undefined
        : AutoMovieEngineQuaternion.multiply(
            frame.rotation,
            affordance.frame.rotation,
          ));
    const material: boolean =
      fixedSeat &&
      part?.rotation !== undefined &&
      affordance?.kind === "handle" &&
      affordance.rides !== undefined &&
      affordance.symmetry === "round" &&
      affordance.aperture !== undefined;
    return {
      ...(material ? { palmDepth: held.palmDepth } : {}),
      ...(held.reinPalm === undefined ? {} : { reinPalm: held.reinPalm }),
      ...(held.cross === undefined ? {} : { cross: held.cross }),
      point:
        part?.point ??
        AutoMovieEngineVector3.add(
          frame.position,
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, rest.point),
        ),
      normal:
        part?.normal ??
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, rest.normal),

      // The grip's own radius, half the width across it the object states.
      ...(affordance?.aperture === undefined
        ? {}
        : { radius: affordance.aperture / 2 }),
      ...(handle === undefined
        ? {}
        : {
            axis: AutoMovieEngineQuaternion.rotateVector(handle, {
              x: 1,
              y: 0,
              z: 0,
            }),
          }),
    };
  }

  // The lean for what the hands hold at a second: carried back into the frame the rider sat down in, where the circles of `reach` were read.
  type WristPoints = Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>;
  function wristPoints(
    grips: Grips,
    frame: IAutoMovieRigidTransform,
    heldAt?: number,
  ): WristPoints {
    const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      origin.rotation,
      AutoMovieEngineQuaternion.inverse(frame.rotation),
    );
    const points: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {};
    for (const side of holding) {
      const grip: HumanRideHands.IMaterialGrip | undefined = grips[side];
      if (grip === undefined) continue;
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        origin.position,
        AutoMovieEngineQuaternion.rotateVector(
          back,
          AutoMovieEngineVector3.subtract(grip.point, frame.position),
        ),
      );
      points[side] =
        fixedSeat || grip.reinPalm !== undefined
          ? HumanMountRider.wrist(context.body, seated, {
              ...grip,
              point,
              normal: AutoMovieEngineQuaternion.rotateVector(back, grip.normal),
              axis:
                grip.axis === undefined
                  ? undefined
                  : AutoMovieEngineQuaternion.rotateVector(back, grip.axis),
            }).point
          : point;
    }
    if (
      heldAt !== undefined &&
      check !== undefined &&
      seat !== undefined &&
      points.left !== undefined &&
      points.right !== undefined
    )
      check(
        points.left,
        points.right,
        support.prop.point === undefined
          ? undefined
          : (): IAutoMovieRigidTransform | undefined => {
              const current:
                | IAutoMovieMotionHumanProp.IPlacedPoint
                | undefined = support.prop.point!(
                seat.id,
                heldAt,
                support.state?.(heldAt) ?? {},
              );
              if (current?.rotation === undefined) return undefined;
              return {
                position: AutoMovieEngineVector3.add(
                  origin.position,
                  AutoMovieEngineQuaternion.rotateVector(
                    back,
                    AutoMovieEngineVector3.subtract(
                      current.point,
                      frame.position,
                    ),
                  ),
                ),
                rotation: AutoMovieEngineQuaternion.multiply(
                  back,
                  current.rotation,
                ),
              };
            },
      );
    return points;
  }

  function lean(
    grips: Grips,
    frame: IAutoMovieRigidTransform,
    heldAt?: number,
  ): number {
    return holding.length === 0 ? 0 : reach(wristPoints(grips, frame, heldAt));
  }

  // Each grip keeps the side the fingers closed over when taken. A
  // world-forward sign test at every stroke could flip the hand on an oar.
  const across: Partial<
    Record<
      AutoMovieHumanSide,
      NonNullable<IAutoMovieMotionHumanMountRider.IHoldGrip["across"]>
    >
  > = {};
  function gripsAt(
    film: number,
    frame: IAutoMovieRigidTransform,
    sample?: AutoMovieEngineRigidCarrierSample.IRead,
  ): Grips {
    const grips: Grips = {};
    for (const side of holding) {
      const grip: IAutoMovieMotionHumanMountRider.IHoldGrip = gripAt(
        handles[side]!,
        film,
        frame,
        sample,
      );
      const handed: IAutoMovieMotionHumanMountRider.IHoldGrip["across"] =
        across[side];
      grips[side] = handed === undefined ? grip : { ...grip, across: handed };
    }
    return grips;
  }

  // Each holding hand's fingers are closed once on the support's own colliders where it stands when the ride begins (`closeRideHandGrips`).

  const begun: Grips = gripsAt(context.start, origin);
  Object.assign(across, sideRideGrips(begun, seated));
  for (const side of holding)
    if (across[side] !== undefined)
      begun[side] = { ...begun[side]!, across: across[side] };
  // The angle each rein crosses its palm at, chosen once where the hold begins (`crossRideReinGrip`), kept by its handle for every second after.
  // The lean the reins are crossed on, read where the hold begins.
  const reaching: IAutoMovieMotionHumanPosture | undefined = holding.some(
    (side: AutoMovieHumanSide): boolean =>
      handles[side]!.reinPalm !== undefined && begun[side]?.axis !== undefined,
  )
    ? bow(lean(begun, origin))
    : undefined;
  for (const side of holding) {
    const handle: IHumanRideHandsHandle = handles[side]!;
    const grip: HumanRideHands.IMaterialGrip | undefined = begun[side];
    if (
      handle.reinPalm === undefined ||
      grip?.axis === undefined ||
      reaching === undefined
    )
      continue;
    handle.cross = crossRideReinGrip(
      context.body,
      side,
      reaching,
      grip,
      handle.reinPalm,
      shown?.holding.has(side) === true ? shown : undefined,
    );
    begun[side] = { ...grip, cross: handle.cross };
  }
  let working: ReturnType<typeof fixedSeatGripPosture>;
  let alternatives: ReturnType<typeof fixedSeatWorkingPostures>;
  if (
    check !== undefined &&
    seat !== undefined &&
    context.params.duration >= take
  ) {
    const heldAt: number = context.start + take;
    const heldFrame: IAutoMovieRigidTransform = support.frame(heldAt);
    const points: WristPoints = wristPoints(
      gripsAt(heldAt, heldFrame),
      heldFrame,
      heldAt,
    );
    const seatFrame: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.add(
        origin.position,
        AutoMovieEngineQuaternion.rotateVector(
          origin.rotation,
          seat.frame.translation,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        origin.rotation,
        seat.frame.rotation,
      ),
    };
    working = fixedSeatGripPosture(
      context.body,
      seated,
      bearing,
      seatFrame,
      reach(points),
      points,
    );
    const design: typeof working = working;
    if (
      design !== undefined &&
      points.left &&
      points.right &&
      !context.params.feet
    ) {
      const wrists: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
        left: points.left,
        right: points.right,
      };
      const shifted: number = reach({
        left: AutoMovieEngineVector3.subtract(wrists.left, design.shift),
        right: AutoMovieEngineVector3.subtract(wrists.right, design.shift),
      });
      alternatives = fixedSeatWorkingPostures(
        context.body,
        (degree: number): IAutoMovieMotionHumanPosture => {
          const base: IAutoMovieMotionHumanPosture = bow(degree);
          return {
            ...base,
            root: AutoMovieEngineVector3.add(base.root, design.shift),
            joints: { ...base.joints, ...design.joints(degree, 1, wrists) },
          };
        },
        origin,
        shifted,
        wrists,
      );
    }
  }
  function posture(
    grips: Grips,
    frame: IAutoMovieRigidTransform,
    taken: number,
    heldAt?: number,
  ): IAutoMovieMotionHumanPosture {
    if (working === undefined) return bow(lean(grips, frame, heldAt) * taken);
    const points: WristPoints = wristPoints(grips, frame, heldAt);
    if (points.left === undefined || points.right === undefined)
      return bow(reach(points) * taken);
    const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      working.shift,
      taken,
    );
    const degrees: number =
      reach({
        left: AutoMovieEngineVector3.subtract(points.left, shift),
        right: AutoMovieEngineVector3.subtract(points.right, shift),
      }) * taken;
    const at: IAutoMovieMotionHumanPosture = bow(degrees);
    return {
      ...at,
      root: AutoMovieEngineVector3.add(at.root, shift),
      joints: { ...at.joints, ...working.joints(degrees, taken, points) },
    };
  }
  const ids: Partial<Record<AutoMovieHumanSide, string>> = {};
  const declared: Partial<Record<AutoMovieHumanSide, IAutoMovieAffordance>> =
    {};
  for (const side of holding) {
    ids[side] = handles[side]!.id;
    if (handles[side]!.affordance !== undefined)
      declared[side] = handles[side]!.affordance;
  }
  const closures: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanPosture["joints"]>
  > = closeRideHandGrips(
    context.body,
    on,
    support,
    bow(lean(begun, origin)),
    begun,
    ids,
    declared,
    origin,
  );
  return {
    posture,
    gripsAt,
    closures,
    ...(alternatives === undefined ? {} : { alternatives }),
  };
}

/*
 * The hands of a ride (`HumanRide`): the support's points they are told to
 * hold, checked against the support, the trunk's lean that brings them in
 * reach, where each point is at a film second, and the fingers closed on the
 * support's own colliders where the ride begins.
 */
export namespace HumanRideHands {
  /*
   * Material-aware round handles and rein contacts over the ride's ordinary
   * hold geometry.
   */
  export interface IMaterialGrip
    extends IAutoMovieMotionHumanMountRider.IHoldGrip {
    /*
     * Metres from the palm centreline to its skin at the authored holding
     * station.
     */
    palmDepth?: number;
    /*
     * A rein meets the body's actual wrist-relative palm surface.
     */
    reinPalm?: IAutoMovieMotionHumanHand.IFrame;
    /*
     * Degrees a rein's hold turns about its outward normal from fingers square
     * across the line: the angle the line crosses the fist at
     * (`crossRideReinGrip`); none holds the fingers square.
     */
    cross?: number;
  }

  /*
   * Where a law is entered with hands already holding: the pose displayed
   * there, the hands that hold in it and the posture the law before wrote.
   */
  export interface IShown {
    /*
     * The pose displayed where the plan begins.
     */
    pose: IAutoMoviePose;

    /*
     * The hands that hold in it.
     */
    holding: ReadonlySet<AutoMovieHumanSide>;

    /*
     * The posture the law before wrote there, whose arm goals asked the holding
     * hands' turns.
     */
    posture: IAutoMovieMotionHumanPosture;
  }
}

/*
 * Fixed-seat thorax excursion from finish to catch (Agius et al. 2023, §4.1),
 * degrees.
 */
const ROWING: readonly [number, number] = [-28, 49];

/*
 * The alternatives of `OfBowAngles`'s site.
 */
type OfBowAngles = "yaw" | "pitch" | "roll";

/*
 * Each hand's current, complete support-relative hold.
 */
type Grips = Partial<Record<AutoMovieHumanSide, HumanRideHands.IMaterialGrip>>;
