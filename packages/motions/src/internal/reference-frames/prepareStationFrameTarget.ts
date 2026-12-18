import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetStation,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { offset as seatedOffset } from "../seated-placement/seated/offset";
import { AIM_ROLL_SINE } from "./AIM_ROLL_SINE";
import type { EntityStage } from "./EntityStage";
import type { HumanFrameAtResult } from "./HumanFrameAtResult";
import { IDENTITY } from "./IDENTITY";
import { humanFrameTurn } from "./humanFrameTurn";
import { prepareDerivedFrameTarget } from "./prepareDerivedFrameTarget";
import { readHumanFrameProp } from "./readHumanFrameProp";

/**
 * Find where the performer's root stands, kneels or sits to use a site.
 *
 * Standing, the hand works a forearm and a hand ahead of the body, as Grandjean
 * places the working area of relaxed arms. Two sites used at once lie across the
 * body, the left hand's on its left.
 *
 * @param stage Binds a target that this one names.
 *
 * @see Grandjean, E. (1988). Fitting the Task to the Man, 4th ed. Taylor and
 *   Francis.
 */
export function prepareStationFrameTarget(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetStation,
  stage: (target: IAutoMovieMotionFrameTarget) => EntityStage,
): EntityStage {
  const { entity, site, other, posture }: IAutoMovieMotionFrameTargetStation =
    target;
  if (posture === "seat")
    return prepareDerivedFrameTarget(
      [stage({ type: "site", entity, site })],
      () => {
        const seated: IAutoMovieRigidTransform = {
          position: seatRoot(context, target),
          rotation: IDENTITY,
        };
        return ([seat]: readonly IAutoMovieRigidTransform[]): ReturnType<HumanFrameAtResult> => ({
          success: true,
          value: AutoMovieCoreRigidTransform.prepareCompose(seat!)(seated),
        });
      },
    );
  const { body, entry }: typeof context = context;
  const reach: number = body.measure.forearm + body.measure.hand;
  const height: number =
    Math.min(entry.feet.left.ankle.y, entry.feet.right.ankle.y) -
    body.measure.ankleHeight +
    body.measure.hipHeight -
    (posture === "kneel" ? body.measure.shank : 0);
  return prepareDerivedFrameTarget(
    [site, ...(other === undefined ? [] : [other])].map(
      (each: string): EntityStage =>
        stage({ type: "site", entity, site: each }),
    ),
    () =>
      (
        [first, second]: readonly IAutoMovieRigidTransform[],
        film: number,
      ): ReturnType<HumanFrameAtResult> => {
        const away: IAutoMovieVector3 = second === undefined
          ? leave(first!)
          : crossed(first!.position, second.position);
        const length: number = AutoMovieCoreVector3.length(away);
        if (length === 0)
          return refuseHumanMotion({
            kind: "affordance",
            axis: "target.other",
            value: other,
            performer: context.subject,
            reason: "the two sites lie one above the other, so no side of them is the front",
            fix: "name two sites that lie beside each other",
          }, film);
        const middle: IAutoMovieVector3 = second === undefined
          ? first!.position
          : AutoMovieCoreVector3.scale(
              AutoMovieCoreVector3.add(first!.position, second.position),
              0.5,
            );
        const root: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
          middle,
          away,
          reach / length,
        );
        return {
          success: true,
          value: {
            position: { ...root, y: height },
            rotation: humanFrameTurn(
              (Math.atan2(-away.x, -away.z) * 180) / Math.PI,
            ),
          },
        };
      },
  );
}

/**
 * The level direction from a site to who uses it.
 *
 * It is the way the site faces. One that faces straight up or down is used from
 * its +Z, as a flat surface is read.
 */
function leave({ rotation }: IAutoMovieRigidTransform): IAutoMovieVector3 {
  const out: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
  const { x, z }: IAutoMovieVector3 =
    Math.hypot(out.x, out.z) < AIM_ROLL_SINE
      ? AutoMovieCoreQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 })
      : out;
  return { x, y: 0, z };
}

/** The level direction to who has the first place on the left and the other on the right. */
function crossed(
  left: IAutoMovieVector3,
  right: IAutoMovieVector3,
): IAutoMovieVector3 {
  return { x: left.z - right.z, y: 0, z: right.x - left.x };
}

/**
 * The root's place in a seat's frame.
 *
 * The seat socket rests so far behind the front edge that the knees stand 5 cm
 * ahead of it, and 2 cm inside a shallower seat. Both are provisional. The thighs
 * rise above the socket by what they hang below it at rest.
 */
function seatRoot(
  context: IAutoMovieMotionHumanActionContext,
  { entity, site }: IAutoMovieMotionFrameTargetStation,
): IAutoMovieVector3 {
  const { body }: typeof context = context;
  const socket: IAutoMovieVector3 = seatedOffset(body);
  const hip: IAutoMovieVector3 = body.rest[AutoMovieCoreBoneIndex.leftUpperLeg]!;
  const depth: number | undefined = readHumanFrameProp(
    context,
    entity,
  )?.prop.affordances?.find(
    ({ id }: IAutoMovieAffordance): boolean => id === site,
  )?.depth;
  const back: number = Math.min(
    body.measure.thigh - KNEE_AHEAD + hip.z - socket.z,
    depth === undefined ? Infinity : depth - EDGE_INSIDE,
  );
  return AutoMovieCoreVector3.subtract(
    {
      x: 0,
      y: Math.max(0, socket.y - (hip.y - body.measure.thighRadius)),
      z: -back,
    },
    socket,
  );
}

/** How far the knees stand ahead of the seat's front edge, metres. */
const KNEE_AHEAD = 0.05;

/** How far inside a shallow seat's back the socket stays, metres. */
const EDGE_INSIDE = 0.02;
