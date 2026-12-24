import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieProjectileState,
  IAutoMovieResult,
  IAutoMovieTrajectoryIntegrationError,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";
import type { IAirDescent } from "./IAirDescent";
import type { IAirDescentProps } from "./IAirDescentProps";
import type { IAirDescentStage } from "./IAirDescentStage";
import { descendThroughAir } from "./descendThroughAir";
import { freeFallTime } from "./freeFallTime";
import { prepareBallisticProjectileKinematics } from "./prepareBallisticProjectileKinematics";
import { readVerticalDragFall } from "./readVerticalDragFall";
import { solveVerticalDragFall } from "./solveVerticalDragFall";

const EXIT: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Prepare a body's descent through still air, under a canopy when it has one.
 *
 * The drag is `rho (Cd A) |v| v / 2`. A canopy opens on the way down at its
 * height above the landing, and its drag area grows with the sixth power of the
 * share of its inflation time, as measured on solid cloth canopies (Ludtke, "A
 * Technique for the Calculation of the Opening-Shock Forces for Several Types
 * of Solid Cloth Parachutes", AIAA 73-477, 1973), over the body's own.
 *
 * A stage of constant drag area has a closed form without drag or straight
 * down. Every other stage is integrated once under error control.
 *
 * @returns The descent, or the integrator's refusal.
 */
export function prepareAirDescent(
  props: IAirDescentProps,
): IAutoMovieResult<IAirDescent, IAutoMovieTrajectoryIntegrationError, null> {
  const { drop, mass, area, canopy } = props;
  const perArea: number = AIR_DENSITY / 2 / mass;

  function steady(
    velocity: IAutoMovieVector3,
    depth: number,
    drag: number,
  ): IAutoMovieResult<IAirDescentStage, IAutoMovieTrajectoryIntegrationError, null> {
    if (drag === 0) {
      const flight = prepareBallisticProjectileKinematics({
        origin: EXIT,
        velocity,
        gravity: { x: 0, y: -Gravity.STANDARD, z: 0 },
      });
      return {
        success: true,
        value: {
          seconds: freeFallTime(depth, velocity.y),
          landed: true,
          at: flight.state,
        },
      };
    }
    const vertical = velocity.x === 0 && velocity.z === 0
      ? solveVerticalDragFall(depth, velocity.y, drag, mass)
      : null;
    return vertical
      ? {
          success: true,
          value: {
            seconds: vertical.seconds,
            landed: true,
            at: (second) =>
              readVerticalDragFall(EXIT, velocity, vertical.drag, second),
          },
        }
      : descendThroughAir(velocity, depth, () => perArea * drag);
  }

  const alone = steady(
    props.velocity,
    canopy ? drop - canopy.height : drop,
    area,
  );
  if (!alone.success) return alone;
  if (!canopy) return { success: true, value: alone.value };

  const open: number = alone.value.seconds;
  const opened: IAutoMovieProjectileState = alone.value.at(open);
  const filling = descendThroughAir(
    opened.velocity,
    canopy.height,
    (second) => {
      const share: number = second / canopy.inflation;
      const cube: number = share * share * share;
      return perArea * (area + canopy.drag * cube * cube);
    },
    canopy.inflation,
  );
  if (!filling.success) return filling;
  const full: number = open + filling.value.seconds;
  const filled: IAutoMovieProjectileState = filling.value.at(
    filling.value.seconds,
  );
  const under = filling.value.landed
    ? null
    : steady(
        filled.velocity,
        canopy.height + filled.position.y,
        area + canopy.drag,
      );
  if (under && !under.success) return under;

  const after = (
    start: IAutoMovieVector3,
    state: IAutoMovieProjectileState,
  ): IAutoMovieProjectileState =>
    ({ position: V.add(start, state.position), velocity: state.velocity });
  const base: IAutoMovieVector3 = V.add(opened.position, filled.position);
  return {
    success: true,
    value: {
      seconds: full + (under ? under.value.seconds : 0),
      open,
      ...(under ? { full } : {}),
      at(second) {
        if (second < open) return alone.value.at(second);
        if (!under || second < full)
          return after(opened.position, filling.value.at(second - open));
        return after(base, under.value.at(second - full));
      },
    },
  };
}
