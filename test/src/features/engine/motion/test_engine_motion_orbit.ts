import { AutoMovieEngineMotionOrbit } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * `AutoMovieEngineMotionOrbit.prepare` places a craft on a two-body conic by
 * Kepler's equation, and `prepareElements` reads the conic back from a state.
 *
 * Scenarios:
 *
 * 1. A circular low orbit (a = 6,778 km about the Earth, μ = 3.986004418e14)
 *    keeps its radius at every second, and its period is `2π sqrt(a³ / μ)`,
 *    after which it returns to its start.
 * 2. An ellipse (e = 0.3, i = 40°) is at `a (1 − e)` at its `periapsis1`
 *    instant and at `a (1 + e)` at `apoapsis1`, half a period later; at any
 *    second its speed obeys vis-viva, `v² = μ (2 / r − 1 / a)`, its true
 *    anomaly's mean anomaly grows as `n t`, its frame's +Z lies along the
 *    velocity and its acceleration is `−μ r / r³`.
 * 3. A hyperbola (a = −10,000 km, e = 1.5) approaching from ν = −60° passes
 *    its periapsis `a (1 − e)` at `periapsis1` and obeys vis-viva.
 * 4. `prepareElements` returns the ellipse's and the hyperbola's elements from a
 *    state they reach, and refuses an exact escape on `velocity`.
 * 5. An eccentricity of 1 or below 0, a semi-major axis of the wrong sign and
 *    a hyperbola's anomaly past its asymptote are refused on their axes.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Prepares orbits through the public owner and reads radius, period, apsides, speed, frame and acceleration; a wrong anomaly solve, rotation, rate or apsis time is caught.
 * @evidence contracts/development/testing.md#independent-expectations Radius, period, apsides and vis-viva are textbook two-body identities; the anomaly check recomputes Kepler's equation from the sampled point.
 * @evidence contracts/development/common.md#meaningful-documentation Names the orbits, the identities and the refusals checked.
 */
export function test_engine_motion_orbit(): void {
  const findings: string[] = [];
  const mu: number = 3.986004418e14;
  function close(a: number, b: number, eps: number, what: string): void {
    if (!nclose(a, b, eps)) findings.push(`${what}: ${a}, not ${b}`);
  }
  function length(v: IAutoMovieVector3): number {
    return Math.hypot(v.x, v.y, v.z);
  }
  function plan(
    orbit: AutoMovieEngineMotionOrbit.IOrbit,
  ): AutoMovieEngineMotionOrbit.IOrbitPlan {
    const result: ReturnType<typeof AutoMovieEngineMotionOrbit.prepare> =
      AutoMovieEngineMotionOrbit.prepare(orbit);
    if (result.success === false)
      throw new Error(`refused ${result.type} on ${result.axis}`);
    return result.value;
  }

  // 1. A circular low orbit.
  const a: number = 6.778e6;
  const circle: AutoMovieEngineMotionOrbit.IOrbitPlan = plan({
    elements: {
      semiMajor: a,
      eccentricity: 0,
      inclination: 51.6,
      node: 30,
      periapsis: 0,
      anomaly: 10,
    },
    epoch: 2,
    mu,
  });
  const period: number = 2 * Math.PI * Math.sqrt(a ** 3 / mu);
  close(circle.period, period, 1e-12 * period, "circular period");
  for (const elapsed of [0, period / 4, period / 2])
    close(
      length(circle.at(2 + elapsed).transform.position),
      a,
      1e-6,
      `circular radius after ${elapsed} seconds`,
    );
  const held: IAutoMovieMotionFrameSample = circle.at(1);
  const start: IAutoMovieVector3 = circle.at(2).transform.position;
  close(length(held.velocity), 0, 0, "held speed");
  close(length(held.acceleration), 0, 0, "held acceleration");
  close(length(held.angularVelocity), 0, 0, "held angular speed");
  close(
    Math.hypot(
      held.transform.position.x - start.x,
      held.transform.position.y - start.y,
      held.transform.position.z - start.z,
    ),
    0,
    1e-9,
    "held position",
  );
  held.transform.position.x = 0;
  close(circle.at(1).transform.position.x, start.x, 1e-9, "fresh held sample");
  const again: IAutoMovieVector3 = circle.at(2 + period).transform.position;
  close(
    Math.hypot(again.x - start.x, again.y - start.y, again.z - start.z),
    0,
    1e-5,
    "circular return",
  );

  // 2. An ellipse.
  const e: number = 0.3;
  const ellipse: AutoMovieEngineMotionOrbit.IOrbitPlan = plan({
    elements: {
      semiMajor: a,
      eccentricity: e,
      inclination: 40,
      node: 120,
      periapsis: 75,
      anomaly: 200,
    },
    epoch: 0,
    mu,
  });
  const [
    periapsis,
    apoapsis,
  ]: readonly IAutoMovieMotionTrajectory.IPlanInstant[] = ellipse.instants;
  TestValidator.equals(
    "ellipse instant labels",
    [periapsis!.label, apoapsis!.label],
    ["periapsis1", "apoapsis1"],
  );
  const periapsisTime: number = periapsis!.time;
  const apoapsisTime: number = apoapsis!.time;
  close(
    length(ellipse.at(periapsisTime).transform.position),
    a * (1 - e),
    1e-6,
    "periapsis distance",
  );
  close(
    length(ellipse.at(apoapsisTime).transform.position),
    a * (1 + e),
    1e-6,
    "apoapsis distance",
  );
  close(
    apoapsisTime - periapsisTime,
    period / 2,
    1e-9,
    "apsides half a period apart",
  );
  close(ellipse.periapsis, a * (1 - e), 1e-6, "periapsis field");
  close(ellipse.apoapsis, a * (1 + e), 1e-6, "apoapsis field");
  const motion: number = Math.sqrt(mu / a ** 3);
  for (const t of [0, 100, 1234.5, 4000, 9000]) {
    const sample: IAutoMovieMotionFrameSample = ellipse.at(t);
    const r: number = length(sample.transform.position);
    const v: number = length(sample.velocity);
    close(v * v, mu * (2 / r - 1 / a), 1e-9 * v * v, `vis-viva ${t}`);
    // Kepler's equation from the sampled radius: cos E = (1 − r / a) / e,
    // its sign from the radial rate.
    const radial: number =
      (sample.transform.position.x * sample.velocity.x +
        sample.transform.position.y * sample.velocity.y +
        sample.transform.position.z * sample.velocity.z) /
      r;
    const eccentric: number = Math.sign(radial) * Math.acos((1 - r / a) / e);
    const mean: number = eccentric - e * Math.sin(eccentric);
    const expected: number = motion * (t - periapsisTime);
    const wrapped: number =
      ((((mean - expected) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) -
      Math.PI;
    close(wrapped, 0, 1e-7, `Kepler's equation ${t}`);
    const q: IAutoMovieQuaternion = sample.transform.rotation;
    // +Z of the frame: the rotation's third column.
    const z: IAutoMovieVector3 = {
      x: 2 * (q.x * q.z + q.w * q.y),
      y: 2 * (q.y * q.z - q.w * q.x),
      z: 1 - 2 * (q.x * q.x + q.y * q.y),
    };
    close(
      (z.x * sample.velocity.x +
        z.y * sample.velocity.y +
        z.z * sample.velocity.z) /
        v,
      1,
      1e-12,
      `frame ahead ${t}`,
    );
    const g: number = mu / r ** 3;
    close(
      sample.acceleration.x,
      -g * sample.transform.position.x,
      1e-12 * g * r,
      `gravity ${t}`,
    );
  }

  // 3. A hyperbola.
  const h: number = -1e7;
  const hyperbola: AutoMovieEngineMotionOrbit.IOrbitPlan = plan({
    elements: {
      semiMajor: h,
      eccentricity: 1.5,
      inclination: 10,
      node: 0,
      periapsis: 0,
      anomaly: -60,
    },
    epoch: 0,
    mu,
  });
  TestValidator.equals("hyperbola period", hyperbola.period, Infinity);
  TestValidator.equals("hyperbola apoapsis", hyperbola.apoapsis, Infinity);
  const flyby: number = hyperbola.instants[0]!.time;
  close(
    length(hyperbola.at(flyby).transform.position),
    h * (1 - 1.5),
    1e-4,
    "hyperbola periapsis",
  );
  for (const t of [0, flyby / 2, flyby * 3]) {
    const sample: IAutoMovieMotionFrameSample = hyperbola.at(t);
    const r: number = length(sample.transform.position);
    const v: number = length(sample.velocity);
    close(v * v, mu * (2 / r - 1 / h), 1e-9 * v * v, `hyperbola vis-viva ${t}`);
  }

  // 4. Elements from a state.
  const elements: ReturnType<
    typeof AutoMovieEngineMotionOrbit.prepareElements
  > = AutoMovieEngineMotionOrbit.prepareElements(mu);
  function readBack(
    prepared: AutoMovieEngineMotionOrbit.IOrbitPlan,
    want: AutoMovieEngineMotionOrbit.IElements,
  ): void {
    const sample: IAutoMovieMotionFrameSample = prepared.at(321);
    const read: ReturnType<typeof elements> = elements({
      position: sample.transform.position,
      velocity: sample.velocity,
    });
    if (read.success === false) findings.push(`elements refused ${read.type}`);
    else {
      close(
        read.value.semiMajor,
        want.semiMajor,
        1e-6 * Math.abs(want.semiMajor),
        "semi-major",
      );
      close(read.value.eccentricity, want.eccentricity, 1e-9, "eccentricity");
      close(read.value.inclination, want.inclination, 1e-9, "inclination");
      close(read.value.node, want.node, 1e-9, "node");
      close(read.value.periapsis, want.periapsis, 1e-6, "periapsis argument");
    }
  }
  readBack(ellipse, {
    semiMajor: a,
    eccentricity: e,
    inclination: 40,
    node: 120,
    periapsis: 75,
    anomaly: 0,
  });
  readBack(hyperbola, {
    semiMajor: h,
    eccentricity: 1.5,
    inclination: 10,
    node: 0,
    periapsis: 0,
    anomaly: 0,
  });
  const retrograde: ReturnType<typeof elements> = elements({
    position: { x: a, y: 0, z: 0 },
    velocity: { x: 0, y: 0, z: Math.sqrt(mu / a) },
  });
  if (retrograde.success === false) findings.push("retrograde circle refused");
  else {
    close(retrograde.value.node, 0, 1e-9, "retrograde equatorial node");
    close(retrograde.value.anomaly, -90, 1e-9, "retrograde circular phase");
  }
  const escape: ReturnType<typeof elements> = elements({
    position: { x: 0, y: 0, z: a },
    velocity: { x: Math.sqrt((2 * mu) / a), y: 0, z: 0 },
  });
  if (escape.success === true || escape.axis !== "velocity")
    findings.push("an exact escape is not refused on velocity");

  // 5. Refusals.
  function refused(
    elements: AutoMovieEngineMotionOrbit.IElements,
    axis: string,
  ): void {
    const result: ReturnType<typeof AutoMovieEngineMotionOrbit.prepare> =
      AutoMovieEngineMotionOrbit.prepare({ elements, epoch: 0, mu });
    if (result.success === true || result.axis !== axis)
      findings.push(`not refused on ${axis}`);
  }
  const base: AutoMovieEngineMotionOrbit.IElements = {
    semiMajor: a,
    eccentricity: 0.1,
    inclination: 0,
    node: 0,
    periapsis: 0,
    anomaly: 0,
  };
  refused({ ...base, eccentricity: 1 }, "elements.eccentricity");
  refused({ ...base, eccentricity: -0.1 }, "elements.eccentricity");
  refused({ ...base, semiMajor: -a }, "elements.semiMajor");
  refused({ ...base, eccentricity: 2 }, "elements.semiMajor");
  refused(
    { ...base, semiMajor: -a, eccentricity: 2, anomaly: 130 },
    "elements.anomaly",
  );

  TestValidator.equals("orbit findings", findings, []);
}
