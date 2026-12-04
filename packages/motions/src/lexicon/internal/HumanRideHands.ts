import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEngineRigidCarrierSample,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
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

import { seated } from "../../everyday/internal/seated";
import { HumanMountReach } from "./HumanMountReach";
import { HumanMountRider } from "./HumanMountRider";
import type { IHumanRideHandsHandle } from "./IHumanRideHandsHandle";
import type { IHumanRideHandsHands } from "./IHumanRideHandsHands";
import type { IPreparedRideReinPalm } from "./IPreparedRideReinPalm";
import { closeRideHandGrips } from "./closeRideHandGrips";
import { crossRideReinGrip } from "./crossRideReinGrip";
import { measureRidePalmDepth } from "./measureRidePalmDepth";
import { prepareFixedSeatGripPosture } from "./prepareFixedSeatGripPosture";
import { prepareFixedSeatGripReach } from "./prepareFixedSeatGripReach";
import { prepareFixedSeatWorkingPostures } from "./prepareFixedSeatWorkingPostures";
import { readRideHandles } from "./readRideHandles";
import { sideRideGrips } from "./sideRideGrips";

/*
 * Read the hands of a ride.
 * Parameter context: The ride's context, for the body, the start and the hands
 * asked.
 * Parameter on: The support's subject id.
 * Parameter support: The support.
 * Parameter riding: The seated posture the ride is entered with.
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
  riding: IAutoMovieMotionHumanPosture,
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
  const bearing: IAutoMovieVector3 = seated.prepareSocket(context.body)(riding);
  const rooted: ReturnType<typeof seated.prepareRoot> = seated.prepareRoot(
    context.body,
  );
  const bow: (degrees: number) => IAutoMovieMotionHumanPosture = fixedSeat
    ? (degrees: number): IAutoMovieMotionHumanPosture => {
        if (degrees === 0) return riding;
        const angles: Pick<IAutoMovieMotionHumanPosture, OfBowAngles> = {
          yaw: riding.yaw,
          pitch: riding.pitch + degrees,
          roll: riding.roll,
        };
        return {
          ...riding,
          ...angles,
          root: rooted(bearing, angles),
        };
      }
    : (degrees: number): IAutoMovieMotionHumanPosture =>
        degrees === 0 ? riding : HumanMountRider.leant(riding, degrees);
  // The hands that hold, left first, each with its handle.
  const held: IHeld[] = [];
  if (handles.left !== undefined)
    held.push({ side: "left", left: true, handle: handles.left });
  if (handles.right !== undefined)
    held.push({ side: "right", left: false, handle: handles.right });
  const holding: AutoMovieHumanSide[] = held.map(
    ({ side }: IHeld): AutoMovieHumanSide => side,
  );

  // Each round riding handle's palm depth on a fixed seat, measured once.
  const depths: Partial<Record<AutoMovieHumanSide, number>> =
    measureRidePalmDepth.handles(context.body, handles, holding, fixedSeat);
  if (depths.left !== undefined) handles.left!.palmDepth = depths.left;
  if (depths.right !== undefined) handles.right!.palmDepth = depths.right;

  const reach: (
    points: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  ) => number = HumanMountReach.prepareReach(
    context.body,
    fixedSeat ? ROWING : undefined,
  )(riding, holding, bow);
  const wrist = HumanMountRider.prepareWrist(context.body);

  const seat: IAutoMovieAffordance | undefined =
    fixedSeat && holding.length === 2
      ? support.prop.affordances?.find(
          (a: IAutoMovieAffordance): boolean => a.id === context.params.seat,
        )
      : undefined;
  const check: ReturnType<typeof prepareFixedSeatGripReach> =
    seat === undefined
      ? undefined
      : prepareFixedSeatGripReach(context.body, riding, seat, origin);

  // What a hand holds, where the support has it at a film second: the point and its normal, and the axis a handle is wrapped about, its frame's +X, carried with the support.
  function prepareGripAt(
    source: IHumanRideHandsHandle,
  ): (
    film: number,
    frame: IAutoMovieRigidTransform,
    sample?: AutoMovieEngineRigidCarrierSample.IRead,
  ) => HumanRideHands.IMaterialGrip {
    const { id, rest, affordance } = source;
    const partAt:
      | ReturnType<NonNullable<typeof support.prop.point>>
      | undefined = support.prop.point?.(id);
    const radius: number | undefined =
      affordance?.aperture === undefined ? undefined : affordance.aperture / 2;
    const materialHandle: boolean = fixedSeat &&
      affordance?.kind === "handle" &&
      affordance.rides !== undefined &&
      affordance.symmetry === "round" &&
      radius !== undefined;
    return (
      film: number,
      frame: IAutoMovieRigidTransform,
      sample?: AutoMovieEngineRigidCarrierSample.IRead,
    ): HumanRideHands.IMaterialGrip => {
      const placed: IAutoMovieTransform | undefined = sample?.point(id);
      const part: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
      placed === undefined
        ? partAt?.(film, support.state?.(film) ?? {})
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
      const material: boolean = materialHandle && part?.rotation !== undefined;
      return {
      ...(material ? { palmDepth: source.palmDepth } : {}),
      ...(source.reinPalm === undefined ? {} : { reinPalm: source.reinPalm }),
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
      ...(radius === undefined ? {} : { radius }),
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
    };
  }

  // The seat's own reader, where the support publishes its contacts' frames.
  const seatAt: ReturnType<NonNullable<typeof support.prop.point>> | undefined =
    seat === undefined ? undefined : support.prop.point?.(seat.id);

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
          ? wrist(riding, {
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
        seatAt === undefined
          ? undefined
          : (): IAutoMovieRigidTransform | undefined => {
              const current:
                | IAutoMovieMotionHumanProp.IPlacedPoint
                | undefined = seatAt(heldAt, support.state?.(heldAt) ?? {});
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

  const lean: (
    grips: Grips,
    frame: IAutoMovieRigidTransform,
    heldAt?: number,
  ) => number =
    holding.length === 0
      ? (): number => 0
      : (
          grips: Grips,
          frame: IAutoMovieRigidTransform,
          heldAt?: number,
        ): number => reach(wristPoints(grips, frame, heldAt));

  // Each grip keeps the side the fingers closed over when taken. A
  // world-forward sign test at every stroke could flip the hand on an oar.
  const gripReaders = held.map(({ left, handle }) => ({
    left,
    at: prepareGripAt(handle),
  }));
  const prepareGripsAt = (
    across: IAcross,
    crossed: ICrossed,
  ): ((
    film: number,
    frame: IAutoMovieRigidTransform,
    sample?: AutoMovieEngineRigidCarrierSample.IRead,
  ) => Grips) => {
    const readers: IReader[] = gripReaders.map(
      ({ left, at }): IReader => ({
        left,
        at,
        across: left ? across.left : across.right,
        cross: left ? crossed.left : crossed.right,
      }),
    );
    return (
      film: number,
      frame: IAutoMovieRigidTransform,
      sample?: AutoMovieEngineRigidCarrierSample.IRead,
    ): Grips => {
      const grips: Grips = {};
      for (const reader of readers) {
        const grip: HumanRideHands.IMaterialGrip = reader.at(
          film,
          frame,
          sample,
        );
        const handed: HumanRideHands.IMaterialGrip =
          reader.across === undefined && reader.cross === undefined
            ? grip
            : { ...grip, across: reader.across, cross: reader.cross };
        if (reader.left) grips.left = handed;
        else grips.right = handed;
      }
      return grips;
    };
  };

  // Each holding hand's fingers are closed once on the support's own colliders where it stands when the ride begins (`closeRideHandGrips`).

  const begun: Grips = prepareGripsAt({}, {})(context.offset, origin);
  const across: IAcross = sideRideGrips(begun, riding);
  for (const { left } of held) {
    const handed: IAutoMovieMotionHumanMountRider.IHoldGrip["across"] = left
      ? across.left
      : across.right;
    if (handed === undefined) continue;
    if (left) begun.left = { ...begun.left!, across: handed };
    else begun.right = { ...begun.right!, across: handed };
  }
  // The angle each rein crosses its palm at, chosen once where the hold begins (`crossRideReinGrip`), kept for every second after.
  // The lean the reins are crossed on, read where the hold begins.
  const reaching: IAutoMovieMotionHumanPosture | undefined = held.some(
    ({ left, handle }: IHeld): boolean =>
      handle.reinPalm !== undefined &&
      (left ? begun.left : begun.right)?.axis !== undefined,
  )
    ? bow(lean(begun, origin))
    : undefined;
  let shownLeft: boolean = false;
  let shownRight: boolean = false;
  if (shown !== undefined)
    for (const side of shown.holding)
      if (side === "left") shownLeft = true;
      else shownRight = true;
  let leftCross: number | undefined;
  let rightCross: number | undefined;
  for (const { side, left, handle } of held) {
    const grip: HumanRideHands.IMaterialGrip | undefined = left
      ? begun.left
      : begun.right;
    if (
      handle.reinPalm === undefined ||
      grip?.axis === undefined ||
      reaching === undefined
    )
      continue;
    const cross: number = crossRideReinGrip(
      context.body,
      side,
      reaching,
      grip,
      handle.reinPalm.frame,
      (left ? shownLeft : shownRight) ? shown : undefined,
    );
    if (left) {
      leftCross = cross;
      begun.left = { ...grip, cross };
    } else {
      rightCross = cross;
      begun.right = { ...grip, cross };
    }
  }
  const gripsAt = prepareGripsAt(across, {
    left: leftCross,
    right: rightCross,
  });
  let working: ReturnType<typeof prepareFixedSeatGripPosture>;
  let alternatives: ReturnType<ReturnType<typeof prepareFixedSeatWorkingPostures>>;
  if (
    check !== undefined &&
    seat !== undefined &&
    context.params.duration >= take
  ) {
    const heldAt: number = context.offset + take;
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
    working = prepareFixedSeatGripPosture(
      context.body,
      riding,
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
      alternatives = prepareFixedSeatWorkingPostures(context.body)(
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
  const worked: NonNullable<typeof working> | undefined = working;
  const posture: (
    grips: Grips,
    frame: IAutoMovieRigidTransform,
    taken: number,
    heldAt?: number,
  ) => IAutoMovieMotionHumanPosture =
    worked === undefined
      ? (
          grips: Grips,
          frame: IAutoMovieRigidTransform,
          taken: number,
          heldAt?: number,
        ): IAutoMovieMotionHumanPosture =>
          bow(lean(grips, frame, heldAt) * taken)
      : (
          grips: Grips,
          frame: IAutoMovieRigidTransform,
          taken: number,
          heldAt?: number,
        ): IAutoMovieMotionHumanPosture => {
          const points: WristPoints = wristPoints(grips, frame, heldAt);
          if (points.left === undefined || points.right === undefined)
            return bow(reach(points) * taken);
          const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
            worked.shift,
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
            joints: { ...at.joints, ...worked.joints(degrees, taken, points) },
          };
        };
  const ids: Partial<Record<AutoMovieHumanSide, string>> = {};
  const declared: Partial<Record<AutoMovieHumanSide, IAutoMovieAffordance>> =
    {};
  for (const { left, handle } of held) {
    if (left) ids.left = handle.id;
    else ids.right = handle.id;
    if (handle.affordance === undefined) continue;
    if (left) declared.left = handle.affordance;
    else declared.right = handle.affordance;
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
    reinPalm?: IPreparedRideReinPalm;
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
    holding: readonly AutoMovieHumanSide[];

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
 * A hand that holds: its side, whether it is the left and its handle.
 */
interface IHeld {
  side: AutoMovieHumanSide;
  left: boolean;
  handle: IHumanRideHandsHandle;
}

/*
 * A hold's reader and the side of the axis its fingers keep.
 */
interface IReader {
  left: boolean;
  at: (
    film: number,
    frame: IAutoMovieRigidTransform,
    sample?: AutoMovieEngineRigidCarrierSample.IRead,
  ) => HumanRideHands.IMaterialGrip;
  across: NonNullable<IAutoMovieMotionHumanMountRider.IHoldGrip["across"]> | undefined;
  cross: number | undefined;
}

/*
 * The side of the axis each hand's fingers lie on, once taken.
 */
type IAcross = Partial<
  Record<
    AutoMovieHumanSide,
    NonNullable<IAutoMovieMotionHumanMountRider.IHoldGrip["across"]>
  >
>;

/*
 * The angle each rein crosses its palm at, degrees, chosen where the hold
 * begins.
 */
interface ICrossed {
  left?: number | undefined;
  right?: number | undefined;
}

/*
 * Each hand's current, complete support-relative hold.
 */
type Grips = Partial<Record<AutoMovieHumanSide, HumanRideHands.IMaterialGrip>>;
