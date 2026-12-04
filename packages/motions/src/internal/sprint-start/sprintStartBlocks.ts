import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/prepareHumanFootPivotPlacement";
import type { IPlacedSprintStartBlocks } from "./IPlacedSprintStartBlocks";
import { SPRINT_BLOCK_LATERAL_FRACTION } from "./SPRINT_BLOCK_LATERAL_FRACTION";

/** Read and admit the two placed block faces and the chosen lead foot. */
export function sprintStartBlocks(
  context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
  subject: string,
  preferred: AutoMovieHumanSide | undefined,
): IPlacedSprintStartBlocks {
  const read: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const placed: IAutoMovieRigidTransform = read.frame(context.offset);
  function refuse(reason: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "on",
      value: subject,
      reason,
      fix: "place a starting block with its front and rear pedals facing up the runner's lane",
    });
  }
  const ahead: IAutoMovieVector3 = humanFrameForward(context.entry.posture.yaw);
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    { x: 0, y: 1, z: 0 },
    ahead,
  );
  function plate(id: OfPlateId): IPlate {
    const affordance = read.prop.affordances?.find(
      (item): boolean => item.id === id,
    );
    if (affordance?.kind !== "pedal")
      return refuse(`the block needs a pedal affordance named ${id}`);
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      placed.rotation,
      affordance.frame.rotation,
    );
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      {
        x: 0,
        y: 1,
        z: 0,
      },
    );

    // The sole presses a face that leans back toward the runner: its
    // normal points up and forward, with little component across.
    const forward: number = AutoMovieEngineVector3.dot(up, ahead);
    if (
      up.y <= 0 ||
      forward <= 0 ||
      Math.abs(AutoMovieEngineVector3.dot(up, across)) >=
        forward * SPRINT_BLOCK_LATERAL_FRACTION
    )
      return refuse(`the ${id} plate must face forward and upward in the lane`);
    // The face's lower edge: half its depth down the face from its
    // centre, along the frame's Z turned to point down the slope.
    const slope: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      {
        x: 0,
        y: 0,
        z: 1,
      },
    );
    const down: IAutoMovieVector3 =
      slope.y < 0 ? slope : AutoMovieEngineVector3.scale(slope, -1);
    return {
      point: AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          placed.position,
          AutoMovieEngineQuaternion.rotateVector(
            placed.rotation,
            affordance.frame.translation,
          ),
        ),
        AutoMovieEngineVector3.scale(down, (affordance.depth ?? 0) / 2),
      ),
      yaw: (Math.atan2(up.x, up.z) * 180) / Math.PI,
      pitch: (-Math.atan2(Math.hypot(up.x, up.z), up.y) * 180) / Math.PI,
    };
  }
  const plates: Record<OfPlatesEntry, IPlate> = {
    front: plate("front"),
    rear: plate("rear"),
  };

  // The front plate sits ahead of the rear one and to one side of the
  // rail; that side is the front foot's.
  const between: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    plates.front.point,
    plates.rear.point,
  );
  const lateral: number = AutoMovieEngineVector3.dot(between, across);
  if (
    AutoMovieEngineVector3.dot(between, ahead) <= 0 ||
    Math.abs(lateral) <= 1e-6
  )
    return refuse(
      "the front plate must sit ahead of the rear plate on the other side of the rail",
    );
  const front: AutoMovieHumanSide = lateral > 0 ? "left" : "right";
  if (preferred !== undefined && preferred !== front)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "front",
      value: preferred,
      reason: `the placed front plate is on the runner's ${front}`,
      feasible: { kind: "alternatives", values: [front] },
      fix: `set front to ${front} for this block placement`,
    });
  function foot(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanFoot.IPlacement {
    const on: IPlate = side === front ? plates.front : plates.rear;
    return prepareHumanFootPivotPlacement(context.body, side, {
      type: "socket",
      socket: "ball",
    })(on.point, on.yaw, on.pitch);
  }
  return { front, feet: { left: foot("left"), right: foot("right") } };
}

/**
 * The alternatives of `OfPlatesEntry`'s site.
 */
type OfPlatesEntry = "front" | "rear";

/**
 * The alternatives of `OfPlateId`'s site.
 */
type OfPlateId = "front" | "rear";

/**
 * The alternatives of `OfContext`'s site.
 */
type OfContext = "body" | "entry" | "prop" | "offset";

/**
 * One plate face in world space.
 */
interface IPlate {
  /*
   * The middle of the face's lower edge, where the ball of the foot rests with
   * the toes on the track, world metres.
   */
  point: IAutoMovieVector3;

  /*
   * The heading of the face normal's horizontal part, degrees about +Y.
   */
  yaw: number;

  /*
   * The sole's pitch that lays it on the face, degrees, positive toes up: a
   * face leaning back gives a negative pitch, the heel higher than the toes.
   */
  pitch: number;
}
