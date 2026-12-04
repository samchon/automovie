import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHighJumpBar } from "./IHighJumpBar";

/** Read the named crossbar's world frame and its authored span when available. */
export function highJumpBar(
  context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
  subject: string,
): IHighJumpBar {
  const read: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const found: IAutoMovieAffordance | undefined = (
    read.prop.affordances ?? []
  ).find((a: IAutoMovieAffordance): boolean => a.id === "bar");
  if (found === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "bar",
      value: subject,
      feasible: {
        kind: "alternatives",
        values: (read.prop.affordances ?? []).map(
          (a: IAutoMovieAffordance): string => a.id,
        ),
      },
      reason: `${subject} declares no crossbar named bar`,
      fix: "give the high jump's crossbar the id bar, as AutoMovieArchetypeHighJump.create does",
    });
  const frame: IAutoMovieRigidTransform = read.frame(context.offset);
  return {
    point: AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        found.frame.translation,
      ),
    ),
    // A bar affordance's length runs along its local +X.
    axis: AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(frame.rotation, found.frame.rotation),
      { x: 1, y: 0, z: 0 },
    ),
    length: found.length ?? undefined,
  };
}

/**
 * The alternatives of `OfContext`'s site.
 */
type OfContext = "prop" | "offset";
