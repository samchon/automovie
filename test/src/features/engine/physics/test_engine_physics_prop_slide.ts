import {
  AutoMovieEngineGravity,
  AutoMovieEnginePhysicalProp,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPreparationSuccess,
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
 * 5. Shifted release and rest seconds, uphill reversal, downhill braking and
 *    balanced friction preserve both motion and the endpoint holds.
 * 6. A transverse launch stops at its Coulomb event and holds the solved
 *    position within the 1 mm film refinement.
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
  checkBoundaries();
  checkTransverse();
}

/**
 * The slide clock holds the incoming and outgoing endpoints.
 *
 * Scenarios:
 *
 * 1. At film second 4, 1.5 m/s under 3 m/s² braking travels 0.375 m
 *    in 0.5 s, even when the requested read window is shorter.
 * 2. A weakly braked uphill throw turns and accelerates downhill.
 * 3. On a 45-degree grade at unit friction, a stationary prop holds and
 *    a moving downhill prop keeps its speed until the supplied end.
 */
function checkBoundaries(): void {
  const g: number = AutoMovieEngineGravity.STANDARD;
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const level = admitted(
    slide({ x: 0, y: 1, z: 0 }, 3 / g, { x: 0, y: 0, z: 1.5 }, 4.1, 4),
  );
  TestValidator.predicate(
    "one rest at film second 4.5",
    nclose(level.rest, 4.5, 1e-12) &&
      level.end === level.rest &&
      level.instants.length === 1 &&
      level.instants[0]?.label === "rest" &&
      level.instants[0].time === level.rest,
  );
  near("after rest", level.at(5).transform.position, { ...zero, z: 0.375 });
  near("at release", level.at(4).velocity, zero);
  near("before release", level.at(3).transform.position, zero);
  near("before rest", level.at(4.49).velocity, { ...zero, z: 0.03 });
  near("at rest", level.at(4.5).velocity, zero);

  const slope: IAutoMovieVector3 = { x: 1, y: 1, z: 0 };
  const uphill: IAutoMovieVector3 = { x: -1, y: 1, z: 0 };
  const returning = admitted(slide(slope, 0.5, uphill, 2));
  // Each world component decelerates at 3g/4 on ascent, then the
  // downhill components accelerate at g/4 from the turning point.
  const turn: number = 4 / (3 * g);
  TestValidator.equals("turn is transient", returning.rest, Infinity);
  near("at the turn", returning.at(turn).velocity, zero);
  const displacement: number = -turn / 2 + g / 32;
  near(
    "half a second after turning",
    returning.at(turn + 0.5).transform.position,
    {
      x: displacement,
      y: -displacement,
      z: 0,
    },
  );
  near("return velocity", returning.at(turn + 0.5).velocity, {
    x: g / 8,
    y: -g / 8,
    z: 0,
  });

  const held = admitted(slide(slope, 1, zero, 2, 1));
  TestValidator.equals("static friction holds at release", held.rest, 1);
  near("static hold", held.at(2).transform.position, zero);
  const coasting = admitted(slide(slope, 1, { x: 1, y: -1, z: 0 }, 2, 1));
  TestValidator.equals(
    "critical downhill motion persists",
    coasting.rest,
    Infinity,
  );
  TestValidator.equals("read horizon", coasting.end, 2);
  TestValidator.equals("no rest instant", coasting.instants.length, 0);
  near("coasting inside", coasting.at(1.9).velocity, { x: 1, y: -1, z: 0 });
  near("at the horizon", coasting.at(2).velocity, zero);
  near("beyond the horizon", coasting.at(3).transform.position, {
    x: 1,
    y: -1,
    z: 0,
  });
  const slowing = admitted(slide(slope, 2, { x: 1, y: -1, z: 0 }, 2));
  TestValidator.predicate(
    "downhill braking time",
    nclose(slowing.rest, 2 / g, 1e-12),
  );
  near("downhill braking distance", slowing.at(2).transform.position, {
    x: 1 / g,
    y: -1 / g,
    z: 0,
  });
}

/**
 * An across-slope launch turns downhill and reaches rest at its solved event.
 *
 * Scenarios:
 *
 * 1. Launch at 2 m/s across a 45-degree grade with friction 2.
 *    The downhill and transverse terminal displacements follow by
 *    integrating the velocity components to rest.
 */
function checkTransverse(): void {
  const across = admitted(
    slide({ x: 1, y: 1, z: 0 }, 2, { x: 0, y: 0, z: 2 }, 8, 3),
  );
  const a: number = AutoMovieEngineGravity.STANDARD / Math.SQRT2;
  // Friction acceleration is 2a. The quantity 2|v| + v_down starts
  // at 4 m/s, decreases at 3a, and vanishes only at rest.
  TestValidator.predicate(
    "transverse stop time",
    nclose(across.rest, 3 + 4 / (3 * a), 1e-12) &&
      across.end === across.rest &&
      across.instants[0]?.time === across.rest,
  );
  // With dτ = dt/|v|, |v| ± v_down = 2 exp(-(2 ∓ 1)aτ) and
  // v_cross = 2 exp(-2aτ). Integrating v |v| dτ from 0 to infinity
  // gives 1/(3a) downhill and 16/(15a) across. Allow the film's 1 mm
  // position refinement for the integrated terminal position.
  const end: IAutoMovieVector3 = across.at(across.rest).transform.position;
  TestValidator.predicate(
    "solved stop position",
    nclose(end.x, 1 / (3 * a * Math.SQRT2), 0.001) &&
      nclose(end.y, -1 / (3 * a * Math.SQRT2), 0.001) &&
      nclose(end.z, 16 / (15 * a), 0.001),
  );
  near("held beyond event", across.at(8).transform.position, end);
  near("event is at rest", across.at(across.rest).velocity, {
    x: 0,
    y: 0,
    z: 0,
  });
}

function slide(
  normal: IAutoMovieVector3,
  friction: number,
  velocity: IAutoMovieVector3,
  end: number,
  start: number = 0,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEnginePhysicalProp.ISlidePlan>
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
    start,
    end,
  });
}

function admitted<Value>(
  result: IAutoMovieMotionPreparationSuccess<Value> | IAutoMovieEngineRefusal,
): Value {
  if (result.success === false)
    throw new Error(`refused ${result.type} at ${result.axis}`);
  return result.value;
}

function refused(
  result: IAutoMovieMotionPreparationSuccess<unknown> | IAutoMovieEngineRefusal,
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
