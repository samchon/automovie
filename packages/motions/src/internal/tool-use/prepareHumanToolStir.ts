import { AutoMovieEngineRigidTransform, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanToolWork } from "./IHumanToolWork";

/** Place the stirring circle between the vessel floor and rim. */
export function prepareHumanToolStir(stir: IStir): IHumanToolWork {
  const { subject, inside, rim, frame } = stir;
  if ((inside.width ?? 0) <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "on",
      value: subject,
      reason: `${subject}'s inside declares no width to stir in`,
      fix: "give the vessel's inside its width, as createVessel does",
    });
  const place = AutoMovieEngineRigidTransform.preparePoint(frame);
  const floor: IAutoMovieVector3 = place(inside.frame.translation);
  const top: number = place(rim.frame.translation).y;
  const depth: number = (top - floor.y) / 2;
  if (stir.length <= depth)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "prop",
      value: stir.length,
      feasible: { kind: "range", minimum: depth, maximum: null, unit: "m" },
      reason: `the spoon reaches ${stir.length.toFixed(3)} m from its grip, short of the ${depth.toFixed(3)} m from ${subject}'s rim to the stirring depth`,
      fix: "stir with a longer spoon, or a shallower vessel",
    });
  const radius: number = Math.min(stir.forearm / 3, inside.width! / 4);
  return {
    on: AutoMovieEngineVector3.subtract(
      { x: floor.x, y: floor.y + depth, z: floor.z },
      AutoMovieEngineVector3.scale(stir.forward, radius),
    ),
    radius,
  };
}

/** Vessel geometry and reach needed for the stirring circle. */
interface IStir {
  /**
   * The vessel's name.
   */
  subject: string;

  /**
   * The vessel's declared inside: its floor and width.
   */
  inside: Pick<IAutoMovieAffordance, "frame" | "width">;

  /**
   * The vessel's declared rim.
   */
  rim: Pick<IAutoMovieAffordance, "frame">;

  /**
   * The vessel's world frame.
   */
  frame: IAutoMovieRigidTransform;

  /**
   * The performer's forward.
   */
  forward: IAutoMovieVector3;

  /**
   * The spoon's reach from its grip to its face, metres.
   */
  length: number;

  /**
   * The performer's forearm, metres.
   */
  forearm: number;
}
