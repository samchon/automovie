import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
  type AutoMovieCoreRigidCarrierSample,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRide,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareRoot as seatedPrepareRoot } from "../../seated-placement/seated/prepareRoot";
import { prepareSocket as seatedPrepareSocket } from "../../seated-placement/seated/prepareSocket";
import { prepareFixedSeatGripPosture } from "../equestrian/prepareFixedSeatGripPosture";
import { prepareFixedSeatGripReach } from "../equestrian/prepareFixedSeatGripReach";
import { prepareFixedSeatWorkingPostures } from "../equestrian/prepareFixedSeatWorkingPostures";
import { HUMAN_MOUNT_RIDER_CENTRE } from "../mount-transfers/HUMAN_MOUNT_RIDER_CENTRE";
import { HUMAN_MOUNT_RIDER_LEAN } from "../mount-transfers/HUMAN_MOUNT_RIDER_LEAN";
import { addHumanSpineFlexion } from "../mount-transfers/addHumanSpineFlexion";
import { prepareHumanMountReachReach } from "../mount-transfers/prepareHumanMountReachReach";
import { prepareHumanMountRiderWrist } from "../mount-transfers/prepareHumanMountRiderWrist";
import type { Grips } from "./HumanRideHands-operations/Grips";
import type { IAcross } from "./HumanRideHands-operations/IAcross";
import type { ICrossed } from "./HumanRideHands-operations/ICrossed";
import type { IHeld } from "./HumanRideHands-operations/IHeld";
import type { IReader } from "./HumanRideHands-operations/IReader";
import type { OfBowAngles } from "./HumanRideHands-operations/OfBowAngles";
import { PELVIC_LEAN } from "./HumanRideHands-operations/PELVIC_LEAN";
import { ROWING } from "./HumanRideHands-operations/ROWING";
import type { IHumanRideHandsHandle } from "./IHumanRideHandsHandle";
import type { IHumanRideHandsHands } from "./IHumanRideHandsHands";
import type { IHumanRideHandsMaterialGrip } from "./IHumanRideHandsMaterialGrip";
import type { IHumanRideHandsShown } from "./IHumanRideHandsShown";
import { SLIDING_SEAT_LAYBACK } from "./SLIDING_SEAT_LAYBACK";
import { closeRideHandGrips } from "./closeRideHandGrips";
import { crossRideReinGrip } from "./crossRideReinGrip";
import { measureRidePalmDepthHandles } from "./measureRidePalmDepthHandles";
import { readRideHandles } from "./readRideHandles";
import { sideRideGrips } from "./sideRideGrips";
import { slidingSeatCatch } from "./slidingSeatCatch";

/**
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
  playback?: ReturnType<typeof AutoMovieCoreRigidCarrierSample.playback>,
  shown?: IHumanRideHandsShown,
): IAutoMovieResult<IHumanRideHandsHands, IAutoMovieMotionError, null> {
  const read: ReturnType<typeof readRideHandles> =
    readRideHandles(
      context.body,
      on,
      support,
      context.params.hands,
      context.offset,
    );
  if (!read.success) return read;
  const handles: Partial<Record<AutoMovieHumanSide, IHumanRideHandsHandle>> = read.value;
  const warnings: IAutoMovieMotionError[] = [...(read.warnings ?? [])];

  const base = context.entry.base;
  const seatDrive: string | undefined = support.prop.affordances?.find(
    (site: IAutoMovieAffordance): boolean => site.id === context.params.seat,
  )?.rides;
  const sliding: boolean = base.kind === "seated" && base.seat?.workingSeat === true &&
    seatDrive !== undefined && support.prop.affordances?.some(
      (site: IAutoMovieAffordance): boolean => site.id === seatDrive && site.kind === "slider",
    ) === true;
  const fixedSeat: boolean =
    base.kind === "seated" && base.seat?.workingSeat === true && !sliding;
  // In fixed-seat rowing most thorax inclination comes from the pelvic
  // swing (Agius et al. 2023, §4.1), about the seat that stays planted.
  const bearing: IAutoMovieVector3 = seatedPrepareSocket(context.body)(riding);
  const station: ReturnType<typeof slidingSeatCatch> = sliding
    ? slidingSeatCatch(context, support, riding, bearing)
    : undefined;
  const rooted: ReturnType<typeof seatedPrepareRoot> = seatedPrepareRoot(
    context.body,
  );
  function pitchAboutSeat(
    source: IAutoMovieMotionHumanPosture,
    degrees: number,
  ): IAutoMovieMotionHumanPosture {
    if (degrees === 0) return source;
    const angles: Pick<IAutoMovieMotionHumanPosture, OfBowAngles> = {
      yaw: source.yaw,
      pitch: source.pitch + degrees,
      roll: source.roll,
    };
    return {
      ...source,
      ...angles,
      root: rooted(bearing, angles),
    };
  }
  const bow: (degrees: number) => IAutoMovieMotionHumanPosture = fixedSeat
    ? (degrees: number): IAutoMovieMotionHumanPosture =>
        pitchAboutSeat(riding, degrees)
    : (degrees: number): IAutoMovieMotionHumanPosture =>
        degrees === 0 ? riding : addHumanSpineFlexion(riding, degrees);
  // The hands that hold, left first, each with its handle.
  const held: IHeld[] = [];
  if (handles.left !== undefined)
    held.push({ side: "left", left: true, handle: handles.left });
  if (handles.right !== undefined)
    held.push({ side: "right", left: false, handle: handles.right });
  const holding: AutoMovieHumanSide[] = held.map(
    ({ side }: IHeld): AutoMovieHumanSide => side,
  );

  // A crossing pair can use the whole grip. Projecting its length onto
  // the palm's transverse axis must still cover the person's hand breadth.
  const crossing: boolean = station !== undefined && held.length === 2 &&
    held.every(({ handle }) => handle.affordance?.symmetry === "round" &&
      handle.affordance.length !== undefined && handle.reinPalm === undefined);
  if (crossing)
    for (const { handle, left } of held) {
      const span: number = handle.affordance!.length!;
      handle.cross =
        (left ? -1 : 1) * Math.acos(Math.min(1, context.body.measure.handBreadth / span)) * 180 / Math.PI;
    }
  const depths: Partial<Record<AutoMovieHumanSide, number>> =
    measureRidePalmDepthHandles(
      context.body,
      handles,
      holding,
      fixedSeat || crossing,
      support.prop,
    );
  if (depths.left !== undefined) handles.left!.palmDepth = depths.left;
  if (depths.right !== undefined) handles.right!.palmDepth = depths.right;

  const reach: (
    points: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  ) => number = prepareHumanMountReachReach(
    context.body,
    fixedSeat ? ROWING : undefined,
  )(riding, holding, bow);
  const wrist = prepareHumanMountRiderWrist(context.body);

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
  ): IReader["at"] {
    const { id, rest, affordance } = source;
    const partAt:
      | ReturnType<NonNullable<typeof support.prop.point>>
      | undefined = support.prop.point?.(id);
    const radius: number | undefined =
      affordance?.aperture === undefined ? undefined : affordance.aperture / 2;
    const materialHandle: boolean = (fixedSeat || crossing) &&
      affordance?.kind === "handle" &&
      affordance.rides !== undefined &&
      affordance.symmetry === "round" &&
      radius !== undefined;
    // Align each wrist's radial offset to the shaft normal. The component
    // along the shaft stays fixed throughout the crossing.
    const roll: number = crossing && source.palmDepth !== undefined && radius !== undefined
      ? Math.atan2(
          HUMAN_MOUNT_RIDER_CENTRE * context.body.measure.hand *
            Math.cos(source.cross! * Math.PI / 180),
          source.palmDepth + radius,
        ) * 180 / Math.PI
      : 0;
    return (
      film: number,
      frame: IAutoMovieRigidTransform,
      sample?: AutoMovieCoreRigidCarrierSample.IRead,
      state?: () => Readonly<Record<string, number>>,
    ): IHumanRideHandsMaterialGrip => {
      const placed: IAutoMovieTransform | undefined = sample?.point(id);
      const part: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
      placed === undefined
        ? partAt?.(film, state?.() ?? support.state?.(film) ?? {})
        : {
            point: placed.translation,
            rotation: placed.rotation,
            normal: AutoMovieCoreQuaternion.rotateVector(placed.rotation, {
              x: 0,
              y: 1,
              z: 0,
            }),
          };
      const handle: IAutoMovieQuaternion | undefined =
      part?.rotation ??
      (affordance === undefined
        ? undefined
        : AutoMovieCoreQuaternion.multiply(
            frame.rotation,
            affordance.frame.rotation,
          ));
      const material: boolean = materialHandle && part?.rotation !== undefined;
      return {
      ...(material ? { palmDepth: source.palmDepth } : {}),
      ...(roll === 0 ? {} : { roll: source.side === "left" ? -roll : roll }),
      ...(source.reinPalm === undefined ? {} : { reinPalm: source.reinPalm }),
      point:
        part?.point ??
        AutoMovieCoreVector3.add(
          frame.position,
          AutoMovieCoreQuaternion.rotateVector(frame.rotation, rest.point),
        ),
      normal:
        part?.normal ??
        AutoMovieCoreQuaternion.rotateVector(frame.rotation, rest.normal),

      // The grip's own radius, half the width across it the object states.
      ...(radius === undefined ? {} : { radius }),
      ...(handle === undefined
        ? {}
        : {
            axis: AutoMovieCoreQuaternion.rotateVector(handle, {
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

  // The two handles and the seat belong to one material observation.
  // A new observation always reads a new articulation, even at the same time.
  function articulation(film: number): () => Readonly<Record<string, number>> {
    let travel: Readonly<Record<string, number>> | undefined;
    return (): Readonly<Record<string, number>> =>
      (travel ??= support.state?.(film) ?? {});
  }

  // The lean for what the hands hold at a second: carried back into the frame the rider sat down in, where the circles of `reach` were read.
  type WristPoints = Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>;
  function entryRotation(
    frame: IAutoMovieRigidTransform,
  ): IAutoMovieQuaternion {
    return AutoMovieCoreQuaternion.multiply(
      origin.rotation,
      AutoMovieCoreQuaternion.inverse(frame.rotation),
    );
  }
  function inEntryFrame(
    point: IAutoMovieVector3,
    frame: IAutoMovieRigidTransform,
    back: IAutoMovieQuaternion,
  ): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(
      origin.position,
      AutoMovieCoreQuaternion.rotateVector(
        back,
        AutoMovieCoreVector3.subtract(point, frame.position),
      ),
    );
  }
  function wristPoints(
    grips: Grips,
    frame: IAutoMovieRigidTransform,
    back: IAutoMovieQuaternion = entryRotation(frame),
  ): WristPoints {
    const points: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {};
    for (const side of holding) {
      const grip: IHumanRideHandsMaterialGrip | undefined = grips[side];
      if (grip === undefined) continue;
      const point: IAutoMovieVector3 = inEntryFrame(grip.point, frame, back);
      // The two-link reach ends at the wrist even on a non-working seat.
      points[side] = wrist(riding, {
        ...grip,
        point,
        normal: AutoMovieCoreQuaternion.rotateVector(back, grip.normal),
        axis:
          grip.axis === undefined
            ? undefined
            : AutoMovieCoreQuaternion.rotateVector(back, grip.axis),
      }).point;
    }
    return points;
  }

  function checkWristPoints(
    points: WristPoints,
    frame: IAutoMovieRigidTransform,
    back: IAutoMovieQuaternion,
    heldAt: number,
    state: () => Readonly<Record<string, number>>,
  ): IAutoMovieResult<null, IAutoMovieMotionError, null> {
    if (
      check === undefined ||
      points.left === undefined ||
      points.right === undefined
    )
      return { success: true, value: null };
    return check(
      points.left,
      points.right,
      heldAt,
      seatAt === undefined
        ? undefined
        : (): IAutoMovieRigidTransform | undefined => {
            const current: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
              seatAt(heldAt, state());
            if (current?.rotation === undefined) return undefined;
            return {
              position: inEntryFrame(current.point, frame, back),
              rotation: AutoMovieCoreQuaternion.multiply(back, current.rotation),
            };
          },
      (point: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieCoreVector3.add(
        frame.position,
        AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.inverse(back),
          AutoMovieCoreVector3.subtract(point, origin.position),
        ),
      ),
    );
  }

  const rowerForward: IAutoMovieVector3 = {
    x: Math.sin((riding.yaw * Math.PI) / 180),
    y: 0,
    z: Math.cos((riding.yaw * Math.PI) / 180),
  };
  let pelvicReach:
    | ((
        points: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
      ) => number)
    | undefined;
  function leaned(
    grips: Grips,
    frame: IAutoMovieRigidTransform,
    taken: number,
    seatOffset?: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPosture {
    if (holding.length === 0 || taken === 0) return riding;
    if (station !== undefined) {
      // On a sliding rowing seat, pitch the trunk back into finish layback
      // when the oar handles draw toward or behind the hips (Agius et al. 2023),
      // while keeping the pelvis rolled for hip flexion at the catch.
      const back: IAutoMovieQuaternion = entryRotation(frame);
      const seatLocal: IAutoMovieVector3 =
        seatOffset === undefined
          ? { x: 0, y: 0, z: 0 }
          : AutoMovieCoreQuaternion.rotateVector(back, seatOffset);
      const seatNow: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.addScaled(bearing, station.shift, taken),
        seatLocal,
      );
      let aheadSum: number = 0;
      let aheadCount: number = 0;
      for (const side of holding) {
        // Layback clears the actual shaft. Rolling the wrist about it must
        // not translate the shaft relative to the sliding seat.
        const grip: IHumanRideHandsMaterialGrip | undefined = grips[side];
        if (grip === undefined) continue;
        const pt: IAutoMovieVector3 = inEntryFrame(grip.point, frame, back);
        aheadSum += AutoMovieCoreVector3.dot(
          AutoMovieCoreVector3.subtract(pt, seatNow),
          rowerForward,
        );
        ++aheadCount;
      }
      const ahead: number = aheadCount > 0 ? aheadSum / aheadCount : 1;
      const chestClear: number = 0.24;
      const layback: number =
        ahead < chestClear
          ? Math.min(
              SLIDING_SEAT_LAYBACK,
              Math.max(
                0,
                (Math.asin(Math.min(0.85, (chestClear - ahead) / 0.42)) * 180) /
                  Math.PI,
              ),
            ) * taken
          : 0;
      const points: WristPoints = wristPoints(grips, frame, back);
      const translation = AutoMovieCoreVector3.subtract(seatNow, bearing);
      for (const side of holding)
        if (points[side] !== undefined)
          points[side] =
            AutoMovieCoreVector3.subtract(points[side], translation);
      const primary: number = reach(points);
      const catchShare: number = Math.max(
        0,
        1 - layback / SLIDING_SEAT_LAYBACK,
      );
      const degrees: number = station.tilt * taken * catchShare;
      const tilted: IAutoMovieMotionHumanPosture = pitchAboutSeat(
        addHumanSpineFlexion(riding, degrees + primary * taken),
        -degrees - layback,
      );
      return {
        ...tilted,
        root: AutoMovieCoreVector3.addScaled(tilted.root, station.shift, taken),
      };
    }
    const points: WristPoints = wristPoints(grips, frame);
    const primary: number = reach(points);
    if (fixedSeat || primary < HUMAN_MOUNT_RIDER_LEAN)
      return bow(primary * taken);
    if (pelvicReach === undefined) {
      const bent: IAutoMovieMotionHumanPosture = addHumanSpineFlexion(
        riding,
        HUMAN_MOUNT_RIDER_LEAN,
      );
      pelvicReach = prepareHumanMountReachReach(context.body, PELVIC_LEAN)(
        bent,
        holding,
        (degrees: number): IAutoMovieMotionHumanPosture =>
          pitchAboutSeat(bent, degrees),
      );
    }
    const extra: number = pelvicReach(points);
    const flexed: IAutoMovieMotionHumanPosture = bow(primary * taken);
    return extra === 0 ? flexed : pitchAboutSeat(flexed, extra * taken);
  }

  // Each grip keeps the side the fingers closed over when taken. A
  // world-forward sign test at every stroke could flip the hand on an oar.
  const gripReaders = held.map(({ left, handle }) => ({
    left,
    at: prepareGripAt(handle),
  }));
  const prepareGripsAt = (
    across: IAcross,
    crossed: ICrossed,
  ): IHumanRideHandsHands["gripsAt"] => {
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
      sample?: AutoMovieCoreRigidCarrierSample.IRead,
      state?: () => Readonly<Record<string, number>>,
    ): Grips => {
      const grips: Grips = {};
      for (const reader of readers) {
        const grip: IHumanRideHandsMaterialGrip = reader.at(
          film,
          frame,
          sample,
          state,
        );
        const handed: IHumanRideHandsMaterialGrip =
          reader.across === undefined && reader.cross === undefined
            ? grip
            : { ...grip, across: reader.across, cross: reader.cross };
        if (handed.roll !== undefined && handed.axis !== undefined)
          handed.normal = AutoMovieCoreQuaternion.rotateVector(
            AutoMovieCoreQuaternion.prepareAxisAngle(handed.axis)(handed.roll), handed.normal,
          );
        if (reader.left) grips.left = handed;
        else grips.right = handed;
      }
      return grips;
    };
  };

  // Each holding hand's fingers are closed once on the support's own colliders where it stands when the ride begins (`closeRideHandGrips`).

  const begun: Grips = prepareGripsAt({}, {})(
    context.offset,
    origin,
    undefined,
    articulation(context.offset),
  );
  const across: IAcross = sideRideGrips(begun, riding);
  for (const { left } of held) {
    const handed: IAutoMovieMotionHumanMountRider.IHoldGrip["across"] = left
      ? across.left
      : across.right;
    if (handed === undefined) continue;
    if (left)
      begun.left =
        { ...begun.left!, across: handed, cross: handles.left?.cross };
    else begun.right =
      { ...begun.right!, across: handed, cross: handles.right?.cross };
  }
  // The angle each rein crosses its palm at, chosen once where the hold begins (`crossRideReinGrip`), kept for every second after.
  // The lean the reins are crossed on, read where the hold begins.
  const reaching: IAutoMovieMotionHumanPosture | undefined = held.some(
    ({ left, handle }: IHeld): boolean =>
      handle.reinPalm !== undefined &&
      (left ? begun.left : begun.right)?.axis !== undefined,
  )
    ? leaned(begun, origin, 1)
    : undefined;
  let shownLeft: boolean = false;
  let shownRight: boolean = false;
  if (shown !== undefined)
    for (const side of shown.holding)
      if (side === "left") shownLeft = true;
      else shownRight = true;
  let leftCross: number | undefined = handles.left?.cross;
  let rightCross: number | undefined = handles.right?.cross;
  for (const { side, left, handle } of held) {
    const grip: IHumanRideHandsMaterialGrip | undefined = left
      ? begun.left
      : begun.right;
    if (
      handle.reinPalm === undefined ||
      grip?.axis === undefined ||
      reaching === undefined
    )
      continue;
    const crossed: ReturnType<typeof crossRideReinGrip> = crossRideReinGrip(
      context.body,
      side,
      reaching,
      grip,
      handle.reinPalm.frame,
      context.offset,
      (left ? shownLeft : shownRight) ? shown : undefined,
    );
    if (!crossed.success)
      return { ...crossed, warnings: [...warnings, ...(crossed.warnings ?? [])] };
    warnings.push(...(crossed.warnings ?? []));
    const cross: number = crossed.value;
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
    const end: number = context.offset + context.params.duration;
    const heldFrame: IAutoMovieRigidTransform = support.frame(heldAt);
    const heldState: ReturnType<typeof articulation> = articulation(heldAt);
    const back: IAutoMovieQuaternion = entryRotation(heldFrame);
    const points: WristPoints = wristPoints(
      gripsAt(heldAt, heldFrame, playback?.sample(heldAt), heldState),
      heldFrame,
      back,
    );
    const entryCheck: ReturnType<typeof checkWristPoints> = checkWristPoints(
      points,
      heldFrame,
      back,
      heldAt,
      heldState,
    );
    if (!entryCheck.success)
      return { ...entryCheck, warnings: [...warnings, ...(entryCheck.warnings ?? [])] };
    if (playback !== undefined || !support.restsThrough?.(end, heldAt)) {
      const seconds: readonly number[] = AutoMovieCoreMotionSampling.prepareWindowSampleTimes(
        heldAt,
        end,
        60,
      );
      for (const film of seconds.slice(1)) {
        const frame: IAutoMovieRigidTransform = support.frame(film);
        const back: IAutoMovieQuaternion = entryRotation(frame);
        const state: ReturnType<typeof articulation> = articulation(film);
        const grips: Grips = gripsAt(
          film,
          frame,
          playback?.sample(film),
          state,
        );
        const points: WristPoints = wristPoints(grips, frame, back);
        const result: ReturnType<typeof checkWristPoints> = checkWristPoints(
          points,
          frame,
          back,
          film,
          state,
        );
        if (!result.success)
          return { ...result, warnings: [...warnings, ...(result.warnings ?? [])] };
      }
    }
    const seatFrame: IAutoMovieRigidTransform = {
      position: AutoMovieCoreVector3.add(
        origin.position,
        AutoMovieCoreQuaternion.rotateVector(
          origin.rotation,
          seat.frame.translation,
        ),
      ),
      rotation: AutoMovieCoreQuaternion.multiply(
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
        left: AutoMovieCoreVector3.subtract(wrists.left, design.shift),
        right: AutoMovieCoreVector3.subtract(wrists.right, design.shift),
      });
      alternatives = prepareFixedSeatWorkingPostures(context.body)(
        (degree: number): IAutoMovieMotionHumanPosture => {
          const base: IAutoMovieMotionHumanPosture = bow(degree);
          return {
            ...base,
            root: AutoMovieCoreVector3.add(base.root, design.shift),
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
    seatOffset?: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanPosture =
    worked === undefined
      ? (
          grips: Grips,
          frame: IAutoMovieRigidTransform,
          taken: number,
          seatOffset?: IAutoMovieVector3,
        ): IAutoMovieMotionHumanPosture => leaned(grips, frame, taken, seatOffset)
      : (
          grips: Grips,
          frame: IAutoMovieRigidTransform,
          taken: number,
        ): IAutoMovieMotionHumanPosture => {
          const points: WristPoints = wristPoints(grips, frame);
          if (points.left === undefined || points.right === undefined)
            return bow(reach(points) * taken);
          const shift: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
            worked.shift,
            taken,
          );
          const degrees: number =
            reach({
              left: AutoMovieCoreVector3.subtract(points.left, shift),
              right: AutoMovieCoreVector3.subtract(points.right, shift),
            }) * taken;
          const at: IAutoMovieMotionHumanPosture = bow(degrees);
          return {
            ...at,
            root: AutoMovieCoreVector3.add(at.root, shift),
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
  const closed: ReturnType<typeof closeRideHandGrips> = closeRideHandGrips(
    context.body,
    on,
    support,
    leaned(begun, origin, 1),
    begun,
    ids,
    declared,
    origin,
    context.offset,
  );
  warnings.push(...(closed.warnings ?? []));
  if (!closed.success) return { ...closed, warnings };
  return {
    success: true,
    value: {
      posture,
      gripsAt,
      closures: closed.value,
      ...(alternatives === undefined ? {} : { alternatives }),
    },
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}

export type { IHumanRideHandsMaterialGrip } from "./IHumanRideHandsMaterialGrip";
