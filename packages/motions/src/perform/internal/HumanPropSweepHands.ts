import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTether,
  IAutoMovieMotionPropLaunch,
  IAutoMovieProjectileFirstContact,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareHumanPerformanceProp,
} from "../../internal/human-performance-reading/prepareHumanPerformanceProp";
import type { HumanPropSweep } from "./HumanPropSweep";
import { collectHumanGrips } from "../../internal/prop-custody/collectHumanGrips";

/*
 * The hands a prop's flight sweep reads (`HumanPropSweep`): a collider read
 * only until a handback, the sides a handback names, a prop held still, the
 * carriers that bear a prop over a span, and whether any action launches a
 * prop.
 */
export namespace HumanPropSweepHands {
  /*
   * Whether any action launches a prop.
   */
  export function launched(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): boolean {
    for (const person of self.people)
      for (const segment of [...person.segments, ...person.overlays])
        if (
          segment.motion.launches.some(
            (l: IAutoMovieMotionPropLaunch): boolean => l.prop === subject,
          )
        )
          return true;
    return false;
  }

  /*
   * A collider present only before a flight second: from it on, the handback's
   * fitted approach owns the meeting, so the collider is absent.
   */
  export function until(
    collider: IAutoMovieProjectileFirstContact.ICollider,
    end: number,
  ): IAutoMovieProjectileFirstContact.ICollider {
    return {
      id: collider.id,
      ...(collider.departure === undefined
        ? {}
        : { departure: collider.departure }),
      distance: (a, b, t): number =>
        t >= end
          ? Infinity
          : collider.distance === undefined
            ? collider.nearest(a, b, t).distance
            : collider.distance(a, b, t),
      nearest: (
        a: IAutoMovieVector3,
        b: IAutoMovieVector3,
        t: number,
      ): IAutoMovieProjectileFirstContact.INearest =>
        t >= end
          ? { distance: Infinity, point: a, normal: { x: 0, y: 1, z: 0 } }
          : collider.nearest(a, b, t),
    };
  }

  /*
   * The handback launcher's hands its fit owns at the launch: the hands that
   * touch the prop and the hands that hold a prop then (the instrument that
   * strikes), each side once.
   */
  export function handbackSides(
    self: IAutoMovieMotionHumanPerformanceState,
    handback: HumanPropSweep.IHandback,
  ): AutoMovieHumanSide[] {
    const sides: AutoMovieHumanSide[] = [...handback.hands];
    for (const { prop, grips } of self.props)
      for (const grip of grips ??
        collectHumanGrips(self, prop.subject, prop))
        if (
          grip.subject === handback.subject &&
          grip.bone === undefined &&
          grip.mount === undefined &&
          grip.start <= handback.time &&
          grip.end >= handback.time - 1e-6
        )
          sides.push(grip.side);
    const left: number = sides.indexOf("left");
    const right: number = sides.indexOf("right");
    return left < 0 || right < 0
      ? sides.slice(0, 1)
      : left < right
        ? ["left", "right"]
        : ["right", "left"];
  }

  /*
   * A prop's frame when it stands still over a sweep: nothing moves it by
   * itself, wears it, mounts it, pulls it on a line, and no grip holds it in
   * the span (a fixture's grips bear on it and never carry it). Undefined when
   * it may move.
   */
  export function still(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
    grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
    start: number,
    end: number,
  ): IAutoMovieRigidTransform | undefined {
    if (
      prop.motion !== undefined ||
      prop.worn !== undefined ||
      prop.mounted !== undefined ||
      prop.soft !== undefined
    )
      return undefined;
    for (const { prop: other } of self.props)
      if (
        other.tethers?.some(
          (line: IAutoMovieMotionHumanTether): boolean =>
            line.to.prop === prop.subject,
        )
      )
        return undefined;
    if (
      prop.fixed !== true &&
      grips.some(
        (grip: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
          grip.start < end && grip.end > start,
      )
    )
      return undefined;
    return prepareHumanPerformanceProp(self, prop.subject)(start);
  }

  /*
   * The people's grips that carry a prop over a sweep, when people's grips are
   * all that move it: none when it moves by itself, rides another prop or a
   * line pulls it.
   */
  export function carriers(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
    grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
    start: number,
    end: number,
  ): IAutoMovieMotionHumanPerformanceState.IGrip[] {
    if (
      prop.motion !== undefined ||
      prop.mounted !== undefined ||
      prop.soft !== undefined ||
      self.props.some(
        ({ prop: other }): boolean =>
          other.tethers?.some(
            (line: IAutoMovieMotionHumanTether): boolean =>
              line.to.prop === prop.subject,
          ) === true,
      )
    )
      return [];
    const spanned: IAutoMovieMotionHumanPerformanceState.IGrip[] = grips.filter(
      (grip: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
        grip.start < end && grip.end > start,
    );
    return spanned.some(
      (grip: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
        grip.mount !== undefined,
    )
      ? []
      : spanned;
  }
}
