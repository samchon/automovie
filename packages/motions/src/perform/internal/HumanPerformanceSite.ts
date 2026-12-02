import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPerformanceObject } from "./HumanPerformanceObject";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { findHumanProp } from "./findHumanProp";

/*
 * A named point of a prop as a world frame at a film second: where the prop
 * itself places a part it moves (`IAutoMovieMotionHumanProp.point`, a pedal on
 * its crank, a stirrup on a trotting horse), with the performance's
 * articulation state at that second composed on it, its rotation the part's
 * own or else the prop's; otherwise the prop's displayed frame composed with
 * the point's own frame on the externally posed material (the same state
 * composed on it), the driven articulation, or the rest model. A contact planted on a moving part is held in that part's
 * frame. A point the prop names without a frame keeps the prop's own rotation.
 * Parameter self: The performance.
 * Parameter subject: The prop.
 * Parameter id: The point's name.
 * Parameter frame: The action's displayed prop reader when it has a carrier view.
 * Returns: At film seconds, the point's world frame, metres.
 * When the prop or its point is unknown.
 */
export function prepareHumanPerformanceSite(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
  id: string,
  frame?: (t: number) => IAutoMovieRigidTransform,
): (t: number) => IAutoMovieRigidTransform {
  const prop: IAutoMovieMotionHumanProp | undefined = findHumanProp(
    self,
    subject,
  )?.prop;
  if (prop === undefined)
    return (): never => {
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "support",
        value: subject,
        reason: `no prop ${subject} is in the performance`,
        fix: "name a prop of the performance",
      });
    };
  const rest: IAutoMovieAffordance | undefined = named(prop.affordances, id);
  const stated: IAutoMovieVector3 | undefined = prop.points[id]?.point;
  const moves: ReturnType<NonNullable<typeof prop.point>> | undefined =
    prop.point?.(id);
  const displayed: ReturnType<typeof HumanPerformanceRead.prepareProp> =
    HumanPerformanceRead.prepareProp(self, subject);
  const state: ReturnType<typeof HumanPerformanceObject.prepareState> =
    HumanPerformanceObject.prepareState(self, prop);
  const driven: ReturnType<typeof HumanPerformanceObject.prepareDriven> =
    HumanPerformanceObject.prepareDriven(self, prop);
  return (t: number): IAutoMovieRigidTransform => {
    const world: IAutoMovieRigidTransform = frame?.(t) ?? displayed(t);
    // A part the prop itself moves (a pedal on its crank, a stirrup on a
    // trotting horse) is where the prop places it, in the world, with the
    // articulations the performance has moved composed on it.
    const placed: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
      moves?.(t, state(t));
    if (placed !== undefined)
      return {
        position: placed.point,
        rotation: AutoMovieEngineQuaternion.normalize(
          placed.rotation ?? world.rotation,
        ),
      };
    const external: IAutoMovieMotionHumanProp.IPosed | undefined =
      prop.poseAt?.(t, state(t));
    const posed: readonly IAutoMovieAffordance[] | undefined =
      external?.affordances ?? driven(t)?.affordances;
    const site: IAutoMovieAffordance | undefined =
      posed === undefined ? rest : named(posed, id);
    const translation: IAutoMovieVector3 | undefined =
      site?.frame.translation ?? (external === undefined ? stated : undefined);
    if (translation === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "point",
        value: id,
        reason: `the prop ${subject} names no point ${id}`,
        fix: "name one of the prop's own points",
      });
    const turn: IAutoMovieQuaternion = site?.frame.rotation ?? {
      x: 0,
      y: 0,
      z: 0,
      w: 1,
    };
    return {
      position: AutoMovieEngineVector3.add(
        world.position,
        AutoMovieEngineQuaternion.rotateVector(world.rotation, translation),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(world.rotation, turn),
      ),
    };
  };
}

/*
 * The affordance a point names.
 */
function named(
  affordances: readonly IAutoMovieAffordance[] | undefined,
  id: string,
): IAutoMovieAffordance | undefined {
  return affordances?.find((a: IAutoMovieAffordance): boolean => a.id === id);
}
