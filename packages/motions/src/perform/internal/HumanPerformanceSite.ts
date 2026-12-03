import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readStagedHangHold } from "../../compose/internal/stagedHangHold";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPerformanceObject } from "./HumanPerformanceObject";
import type { IHumanPerformancePropSnapshot } from "./HumanPerformancePropSnapshot";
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
 * Returns: At film seconds, the point's world frame, metres.
 * When the prop or its point is unknown.
 */
export function prepareHumanPerformanceSite(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
  id: string,
): (t: number) => IAutoMovieRigidTransform {
  const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
    findHumanProp(self, subject);
  if (state === undefined)
    return (): never => {
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "support",
        value: subject,
        reason: `no prop ${subject} is in the performance`,
        fix: "name a prop of the performance",
      });
    };
  const frame: IAutoMovieMotionHumanPropReader["frame"] =
    HumanPerformanceRead.prepareProp(self, subject);
  const staged: ReturnType<typeof readStagedHangHold> = readStagedHangHold(subject, id);
  if (staged === undefined) return prepareHumanPropSite(state, frame, id);

  const base: ReturnType<typeof prepareHumanPropSite> =
    prepareHumanPropSite(state, frame, staged.of.site);
  const { transform, axes } = staged;
  return prepareHumanPropSite(state, frame, id, (t): IAutoMovieRigidTransform => {
    const here: IAutoMovieRigidTransform = base(t);
    return axes === "world"
      ? {
          position: AutoMovieEngineVector3.add(here.position, transform.position),
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(here.rotation, transform.rotation),
          ),
        }
      : AutoMovieEngineRigidTransform.prepareCompose(here)(transform);
  });
}

/* The named site readers of a resolved prop, using its displayed frame. */
export function prepareHumanPropSites(
  state: IAutoMovieMotionHumanPerformanceState.IPropState,
  frame: IAutoMovieMotionHumanPropReader["frame"],
): (id: string) => ReturnType<typeof prepareHumanPropSite> {
  const sites = new Map<string, ReturnType<typeof prepareHumanPropSite>>();
  return (id: string): ReturnType<typeof prepareHumanPropSite> => {
    const known = sites.get(id);
    if (known !== undefined) return known;
    const site = prepareHumanPropSite(state, frame, id);
    sites.set(id, site);
    return site;
  };
}

/* One named site, with each sample sharing a single articulation state. */
function prepareHumanPropSite(
  state: IAutoMovieMotionHumanPerformanceState.IPropState,
  frame: IAutoMovieMotionHumanPropReader["frame"],
  id: string,
  fallback?: (t: number) => IAutoMovieRigidTransform,
): (
  t: number,
  sampled?: IHumanPerformancePropSnapshot,
  named?: IAutoMovieAffordance,
) => IAutoMovieRigidTransform {
  const { prop }: IAutoMovieMotionHumanPerformanceState.IPropState = state;
  const { subject }: IAutoMovieMotionHumanProp = prop;
  const siteOf: ReturnType<typeof HumanPerformanceObject.prepareAffordance> =
    HumanPerformanceObject.prepareAffordance(prop, id);
  const stated: IAutoMovieVector3 | undefined = prop.points[id]?.point;
  const moves: ReturnType<NonNullable<typeof prop.point>> | undefined =
    prop.point?.(id);
  const readsTravel: boolean =
    moves !== undefined ||
    prop.poseAt !== undefined ||
    siteOf.articulated !== undefined;
  return (t, sampled, named): IAutoMovieRigidTransform => {
    const world: IAutoMovieRigidTransform = sampled?.frame ?? frame(t);
    const travel: Readonly<Record<string, number>> | undefined =
      sampled?.traveled === true
        ? sampled.travel
        : readsTravel
          ? state.travel(t)
          : undefined;
    const written: Readonly<Record<string, number>> = travel ?? {};
    // A part the prop itself moves (a pedal on its crank, a stirrup on a
    // trotting horse) is where the prop places it, in the world, with the
    // articulations the performance has moved composed on it.
    const placed: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
      moves?.(t, written);
    if (placed !== undefined)
      return {
        position: placed.point,
        rotation: AutoMovieEngineQuaternion.normalize(
          placed.rotation ?? world.rotation,
        ),
      };
    const external: IAutoMovieMotionHumanProp.IPosed | undefined =
      sampled === undefined ? prop.poseAt?.(t, written) : undefined;
    const site: IAutoMovieAffordance | undefined =
      sampled !== undefined
        ? named
        : external?.affordances !== undefined
          ? siteOf.posed(external.affordances)
          : travel !== undefined && siteOf.articulated !== undefined
            ? siteOf.articulated(travel)
            : siteOf.rest;
    const translation: IAutoMovieVector3 | undefined =
      site?.frame.translation ??
      (external === undefined && sampled?.external !== true ? stated : undefined);
    if (translation === undefined) {
      if (fallback !== undefined) return fallback(t);
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "point",
        value: id,
        reason: `the prop ${subject} names no point ${id}`,
        fix: "name one of the prop's own points",
      });
    }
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
