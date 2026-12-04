import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanReach,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeHumanKeys } from "../../internal/prepared-tracks/placeHumanKeys";
import { prepareFitHumanLimbKey } from "../../internal/prepared-tracks/prepareFitHumanLimbKey";
import { prepareHumanCurve } from "../../internal/prepared-tracks/prepareHumanCurve";
import { radiansHumanCurve } from "../../internal/prepared-tracks/radiansHumanCurve";
import { createWardrobeRefusal } from "../../internal/apparel/hands/createWardrobeRefusal";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import type {
  IHumanClosedCollarRemovalCourse as IRemovalCourse,
} from "../apparel/overhead/IHumanClosedCollarRemovalCourse";
import type { IHumanThreadMeasure } from "../apparel/overhead/IHumanThreadMeasure";
import * as humanFrameScope from "../../internal/reference-frames/humanFrameScope";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import {
  prepareHumanClosedCollarRemovalCourse as course,
} from "../apparel/hands/prepareHumanClosedCollarRemovalCourse";

/** Take custody at the neck and lift the collar without changing its attitude. */
export function prepareHumanReachRemoveClosedCollar<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IThread<Instant>,
  times: IHumanThreadMeasure,
): IAutoMovieMotionHumanPreparedPart {
  const { garment, phases, held }: typeof props = props;
  const route: IRemovalCourse = course(context, props, times.opening);
  const radius: number = certifyLift(garment, route);
  const grip: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanGrip.on(
    context,
    {
      phases,
      side: held!.hand,
      target: route.target,
      time: props.times.opening,
      take: true,
      recourse: [],
      stages: [
        {
          type: "goal",
          start: props.times.clear,
          ...(times.clear === times.end ? {} : { end: "end" as Instant }),
          goal: {
            effector: { type: "held", prop: garment },
            target: { type: "world", transform: route.raised },
            track: "frozen",
            align: "frame",
            freedom: { type: "fixed" },
          },
        },
      ],
    },
  );
  // The retained hold owns custody from closure. Keep the contact for film
  // checks without publishing a second carrying span for the same hand.
  return {
    ...grip,
    tracks: grip.tracks.flatMap((track): IAutoMovieMotionHumanPreparedTrack[] =>
      track.type === "limb" && track.limb === `${held!.hand}Arm`
        ? [
            { ...track, end: times.opening },
            prepareLiftWrist(context, track, route, times, radius),
          ]
        : [track],
    ),
    contacts: grip.contacts.map(
      (contact: IAutoMovieMotionHumanPreparedContact): IAutoMovieMotionHumanPreparedContact =>
        contact.kind === "grip" && contact.support.kind === "prop" && contact.support.subject === garment
          ? {
              ...contact,
              support: { ...contact.support, point: held!.site, carries: false },
            }
          : contact,
    ),
    events: [...grip.events, { name: "collarClear", time: times.clear }],
  };
}

/** Keep the displayed wrist on the cast's fixed-attitude path. */
function prepareLiftWrist(
  context: IAutoMovieMotionHumanActionContext,
  track: IAutoMovieMotionHumanPreparedLimb,
  route: IRemovalCourse,
  times: IHumanThreadMeasure,
  radius: number,
): IAutoMovieMotionHumanPreparedLimb {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const { opening, clear }: IHumanThreadMeasure = times;
  const side = track.limb === "rightArm" ? "right" : "left";
  const hand = humanFrameScope.prepareLink(body, `${side}Hand`);
  const elbow = humanFrameScope.prepareLink(body, `${side}LowerArm`);
  const posture = prepareHumanBeneath(context)(opening);
  const prior = prepareLayPreparedLimb(body, track);
  const captured: IAutoMovieRigidTransform = hand(prior(opening, [], posture));
  const offset: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(captured)(route.seated);
  const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    route.raised.position,
    route.seated.position,
  );
  const path = prepareHumanCurve({
    type: "vector",
    keys: [
      { type: "stop", time: opening, value: captured.position },
      {
        type: "stop",
        time: clear,
        value: AutoMovieEngineVector3.add(captured.position, shift),
      },
    ],
  });
  const turn = prepareHumanCurve({
    type: "rotation",
    keys: [{ type: "stop", time: opening, value: captured.rotation }],
  });
  const position = prepareReadPreparedVector(path);
  const fit = prepareFitHumanLimbKey({
    body,
    limb: track.limb,
    command: "AutoMovieMotionHumanReach.thread",
    ...(context.work === undefined ? {} : { work: context.work }),
  });
  const swivel = prepareReadPreparedScalar(track.swivel);
  const twist = prepareReadPreparedScalar(track.twist);
  const prepared: Map<number, ILiftKey> = new Map(
    [opening, clear].map((time: number): [number, ILiftKey] => [
      time,
      {
        swivel: swivel(time) * 180 / Math.PI,
        twist: twist(time) * 180 / Math.PI,
      },
    ]),
  );
  function key(time: number, index: number): ILiftKey {
    const known: ILiftKey | undefined = prepared.get(time);
    if (known !== undefined) return known;
    const seed = fit(
      {
        type: "pass",
        time,
        pose: context.entry.pose,
        goal: {
          point: position(time),
          rotation: captured.rotation,
          bend: elbow(prior(time, [], posture)).position,
          elbow: "placed",
          freedom: { type: "fixed" },
          reach: "exact",
        },
      },
      index,
    );
    const made: ILiftKey = { swivel: seed.swivel, twist: seed.twist ?? 0 };
    prepared.set(time, made);
    return made;
  }
  function curve(keys: readonly number[], name: keyof ILiftKey): IAutoMovieMotionHumanPreparedLimb["swivel"] {
    return radiansHumanCurve(
      prepareHumanCurve({
        type: "scalar",
        angle: true,
        keys: keys.map((time, index) => ({
          type: time === opening || time === clear ? "stop" : "pass",
          time,
          value: key(time, index)[name],
        })),
      }),
    );
  }
  function lift(keys: readonly number[]): IAutoMovieMotionHumanPreparedLimb {
    return {
      ...track,
      start: opening,
      position: path,
      rotation: turn,
      swivel: curve(keys, "swivel"),
      twist: curve(keys, "twist"),
    };
  }
  // The original stop keys fix the wrist's position. Refine its elbow and
  // forearm curves where the displayed wrist hits a ROM limit between them.
  function error(candidate: IAutoMovieMotionHumanPreparedLimb): (time: number) => number {
    const lay = prepareLayPreparedLimb(body, candidate);
    return (time: number): number => {
      const shown: IAutoMovieRigidTransform = hand(lay(time, [], posture));
      const prop: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(shown)(
        offset,
      );
      const expected: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        route.seated.position,
        AutoMovieEngineVector3.subtract(position(time), captured.position),
      );
      const angle: number = AutoMovieEngineQuaternion.angle(
        prop.rotation,
        route.seated.rotation,
      );
      return (AutoMovieEngineVector3.distance(prop.position, expected) +
        2 * radius * Math.sin(angle / 2)) / AutoMovieEngineFilmTolerance.REFINEMENT;
    };
  }
  const keys: readonly number[] = placeHumanKeys({
    times: [opening, clear],
    error: (seconds) => error(lift(seconds)),
  });
  const fitted: IAutoMovieMotionHumanPreparedLimb = lift(keys);
  const measured: (time: number) => number = error(fitted);
  const missed: number | undefined = keys.find((time) => measured(time) > 1);
  if (missed !== undefined)
    throw createWardrobeRefusal("reach", { second: missed, limb: track.limb },
      "the wrist cannot retain the collar's fixed attitude on its lift");
  return fitted;
}

interface ILiftKey {
  swivel: number;
  twist: number;
}

/** Bound the rigid sweep and its wrist fit's allowed positional drift. */
function certifyLift(garment: string, { shapes, colliders, seated, raised }: IRemovalCourse): number {
  const floor: number = -AutoMovieEngineFilmTolerance.RIGID;
  const gap: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjk> =
    AutoMovieEnginePhysics.preparePhysicalShapeGjk(floor);
  const obstacles: readonly AutoMovieEnginePhysicsGjkTypes.ISolid[] = colliders.flatMap(
    ({ pose, shapes }) =>
      shapes.map(
        (shape: IAutoMoviePhysicalShape): AutoMovieEnginePhysicsGjkTypes.ISolid =>
          AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape)(pose),
      ),
  );
  let radius: number = 0;
  for (const shape of shapes) {
    const read: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid> =
      AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape);
    const swept: AutoMovieEnginePhysicsGjkTypes.ISolid = AutoMovieEnginePhysics.physicalShapeGjkCast(
      read(seated),
      read(raised),
      AutoMovieEngineFilmTolerance.REFINEMENT,
    );
    if (obstacles.some((other: AutoMovieEnginePhysicsGjkTypes.ISolid): boolean => gap(swept, other).lower < floor))
      throw createWardrobeRefusal("reach", garment, "the collar rim cannot clear the displayed head or upper body during removal");
    const { min, max }: IAutoMoviePhysicalShapeBounds.IResult =
      AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(ORIGIN);
    radius = Math.max(radius, Math.hypot(
      Math.max(-min.x, max.x), Math.max(-min.y, max.y), Math.max(-min.z, max.z),
    ));
  }
  return radius;
}

const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
