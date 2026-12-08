import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../../perform/AutoMovieMotionHumanObject";
import type { IPlate } from "./IPlate";
import type { IPlateFrame } from "./IPlateFrame";
import { plateRefusal } from "./plateRefusal";

/** Bind the stock plate's own articulation projection and its fixed placement. */
export function preparePlate(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionHumanFoot.IPedal["target"],
  articulation: string,
): IPlate {
  if (target.type !== "site" || target.entity === undefined)
    throw plateRefusal("target", target.type, "name a pedal affordance on a fixed prop");
  const subject: string = target.entity;
  const source: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const { prop } = source;
  const affordances: readonly IAutoMovieAffordance[] = prop.affordances ?? [];
  const site: string = target.site;
  const slot: number = affordances.findIndex(
    (a: IAutoMovieAffordance): boolean => a.id === site,
  );
  const plate: IAutoMovieAffordance | undefined = affordances[slot];
  const joint: IAutoMovieAffordance | undefined = affordances.find(
    (a: IAutoMovieAffordance): boolean => a.id === articulation,
  );
  if (
    prop.fixed !== true || prop.motion !== undefined || prop.poseAt !== undefined ||
    plate?.kind !== "pedal" || plate.width === undefined || plate.depth === undefined ||
    plate.width <= 0 || plate.depth <= 0
  )
    throw plateRefusal("target", site, "use a fixed prop with a sized pedal plate");
  if (
    joint === undefined || joint.travel === undefined || joint.travel <= 0 ||
    joint.rides !== undefined || joint.follows !== undefined ||
    !(plate === joint || (plate.rides === joint.id && plate.travel === undefined &&
        plate.follows === undefined && (joint.kind === "hinge" || joint.kind === "slider"))) ||
    AutoMovieEngineAffordanceArticulation.travel(
      affordances,
      source.state?.(context.offset) ?? {},
      joint.id,
    ) !== 0
  )
    throw plateRefusal("articulation", articulation, "use a released pedal drive or the released hinge or slider carrying the plate");
  const project: IAutoMovieMotionHumanProp["articulateSite"] =
    AutoMovieMotionHumanObject.articulateSite(prop);
  const articulate: IAutoMovieMotionHumanProp["articulate"] = prop.articulate;
  if (project === undefined && articulate === undefined)
    throw plateRefusal("articulation", articulation, "provide the prop's articulation reader");
  const place = AutoMovieEngineRigidTransform.prepareCompose(
    source.frame(context.offset),
  );

  function at(travel: number): IPlateFrame {
    const state: Readonly<Record<string, number>> = { [articulation]: travel };
    const posed: IAutoMovieAffordance | undefined =
      project?.(site, state) ?? articulate?.(state).affordances[slot];
    if (posed === undefined)
      throw plateRefusal("articulation", articulation, "project the pedal plate at its declared travel");
    const frame: IAutoMovieRigidTransform = place({
      position: posed.frame.translation,
      rotation: posed.frame.rotation,
    });
    return {
      point: frame.position,
      rotation: frame.rotation,
      normal: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      local: AutoMovieEngineRigidTransform.prepareLocalPoint(frame),
    };
  }
  return {
    prop: subject,
    site,
    travel: joint.travel,
    halfWidth: plate.width / 2,
    halfDepth: plate.depth / 2,
    at,
  };
}
