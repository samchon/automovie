import {
  AutoMovieEngineGravity,
  AutoMovieEnginePhysicalProp,
  type IAutoMovieEngineRefusal,
  type IAutoMovieEnginePrepared,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * A prop sliding on a plane keeps Coulomb's closed forms.
 *
 * Scenarios:
 *
 * 1. From rest on a 30° slope with friction 0.2 it accelerates at
 *    g (sin 30° − 0.2 cos 30°) = 3.204763 m/s² and has slid 6.409527 m down it
 *    after 2 s, never resting.
 * 2. Thrown at 3 m/s on level ground with friction 0.5 it slows at 0.5 g, is at
 *    0.679350 m after 0.3 s and rests at 0.611830 s, 0.917745 m on, held there.
 * 3. Thrown 2 m/s straight up a 30° slope with friction 0.7 it slows at
 *    g (sin 30° + 0.7 cos 30°) and rests after 0.184361 s, 0.184361 m up.
 * 4. Negative friction and a velocity off the plane are refused.
 */
export function test_engine_physics_prop_slide(): void {
  const g: number = AutoMovieEngineGravity.STANDARD;
  const sin: number = 0.5;
  const cos: number = Math.sqrt(3) / 2;
  const slope: IAutoMovieVector3 = { x: sin, y: cos, z: 0 };
  // Down the slope runs along (cos 30°, −sin 30°, 0).
  const down: AutoMovieEnginePhysicalProp.ISlidePlan = admitted(
    slide(slope, 0.2, { x: 0, y: 0, z: 0 }, 2),
  );
  const accel: number = g * (sin - 0.2 * cos);
  TestValidator.equals("never rests", down.rest, Infinity);
  near("down after 2 s", down.at(2).transform.position, {
    x: 0.5 * accel * 4 * cos,
    y: -0.5 * accel * 4 * sin,
    z: 0,
  });
  near("down acceleration", down.at(1).acceleration, {
    x: accel * cos,
    y: -accel * sin,
    z: 0,
  });

  const level: AutoMovieEnginePhysicalProp.ISlidePlan = admitted(
    slide({ x: 0, y: 1, z: 0 }, 0.5, { x: 3, y: 0, z: 0 }, 2),
  );
  TestValidator.predicate(
    `level rest ${level.rest}`,
    nclose(level.rest, 3 / (0.5 * g), 1e-9),
  );
  near("level at 0.3 s", level.at(0.3).transform.position, {
    x: 3 * 0.3 - 0.25 * g * 0.09,
    y: 0,
    z: 0,
  });
  const after: IAutoMovieMotionFrameSample = level.at(1.5);
  near("level held", after.transform.position, {
    x: 9 / g,
    y: 0,
    z: 0,
  });
  near("level held still", after.velocity, { x: 0, y: 0, z: 0 });

  const brake: number = g * (sin + 0.7 * cos);
  const up: AutoMovieEnginePhysicalProp.ISlidePlan = admitted(
    slide(slope, 0.7, { x: -2 * cos, y: 2 * sin, z: 0 }, 1),
  );
  TestValidator.predicate(
    `uphill rest ${up.rest}`,
    nclose(up.rest, 2 / brake, 1e-9),
  );
  near("uphill stop", up.at(1).transform.position, {
    x: (-2 / brake) * cos,
    y: (2 / brake) * sin,
    z: 0,
  });

  refused(
    slide({ x: 0, y: 1, z: 0 }, -0.1, { x: 1, y: 0, z: 0 }, 1),
    "surface",
    "surface.friction",
  );
  refused(
    slide({ x: 0, y: 1, z: 0 }, 0.5, { x: 1, y: 1, z: 0 }, 1),
    "leaving",
    "velocity",
  );
}

function slide(
  normal: IAutoMovieVector3,
  friction: number,
  velocity: IAutoMovieVector3,
  to: number,
):
  | IAutoMovieEnginePrepared<AutoMovieEnginePhysicalProp.ISlidePlan>
  | IAutoMovieEngineRefusal<AutoMovieEnginePhysicalProp.RefusalKind> {
  return AutoMovieEnginePhysicalProp.slide({
    from: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    velocity,
    surface: {
      point: { x: 0, y: 0, z: 0 },
      normal,
      friction,
      resistance: 0,
    },
    start: 0,
    to,
  });
}

function admitted<Value>(
  result: IAutoMovieEnginePrepared<Value> | IAutoMovieEngineRefusal,
): Value {
  if (result.success === false)
    throw new Error(`refused ${result.type} at ${result.axis}`);
  return result.value;
}

function refused(
  result: IAutoMovieEnginePrepared<unknown> | IAutoMovieEngineRefusal,
  type: string,
  axis: string,
): void {
  TestValidator.predicate(
    `refused ${type} at ${axis}: ${JSON.stringify(result)}`,
    result.success === false && result.type === type && result.axis === axis,
  );
}

function near(
  label: string,
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
): void {
  TestValidator.predicate(
    `${label}: ${JSON.stringify(actual)}`,
    nclose(actual.x, expected.x, 1e-9) &&
      nclose(actual.y, expected.y, 1e-9) &&
      nclose(actual.z, expected.z, 1e-9),
  );
}
