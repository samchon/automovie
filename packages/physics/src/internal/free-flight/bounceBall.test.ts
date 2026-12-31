import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import { createFindingReport } from "../findings/createFindingReport";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import { bounceBall } from "./bounceBall";

function constantCurve(
  kind: "place" | "attitude",
  values: readonly number[],
): IAutoMovieStagedCurve {
  return {
    kind,
    width: values.length as 3 | 4,
    times: Float64Array.of(0, 10),
    coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
  };
}

function makeCase(
  mass: number,
  radius: number,
  inertia: readonly [number, number, number, number, number, number],
  response: AutoMoviePhysicsImpact.IResponse,
  onRead?: () => void,
): IFlightCase {
  const solid: AutoMoviePhysicsFlight.ISolid = {
    body: 1,
    link: 0,
    keeps: true,
    rolling: 0,
    resists: null,
    response,
    solid: {
      kind: "box",
      id: "floor",
      material: "stone",
      halfExtents: { x: 10, y: 0.5, z: 10 },
      transform: {
        position: { x: 0, y: -0.5, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
    place: constantCurve("place", [0, 0, 0]),
    attitude: constantCurve("attitude", [0, 0, 0, 1]),
  };
  return {
    report: createFindingReport("test"),
    number: 0,
    body: {
      firm: true,
      stands: () => true,
      read(_second, out) {
        onRead?.();
        out.fill(0);
        out.set(inertia, 6);
      },
    },
    mass,
    need: () => undefined,
    ball: radius,
    thick: radius,
    equal:
      inertia[0] === inertia[1] &&
      inertia[1] === inertia[2] &&
      inertia[3] === 0 &&
      inertia[4] === 0 &&
      inertia[5] === 0,
    gravity: { x: 0, y: -9.81, z: 0 },
    outside: null,
    solids: [solid],
    meets: [0],
    links: null,
    surfaces: () => null,
    distance: 1e-3,
    angle: 0.1,
    near: 1e-3,
    close: 0.1,
  };
}

test("bounceBall matches AutoMoviePhysicsImpact.resolve across isotropic, sliding, frictionless and anisotropic inertia regimes", (): void => {
  const radius: number = 0.2;
  const mass: number = 3;
  const scenarios: readonly {
    readonly name: string;
    readonly inertia: readonly [number, number, number, number, number, number];
    readonly response: AutoMoviePhysicsImpact.IResponse;
    readonly velocity: readonly [number, number, number];
    readonly omega: readonly [number, number, number];
  }[] = [
    {
      name: "isotropic sticking",
      inertia: [0.048, 0.048, 0.048, 0, 0, 0],
      response: { friction: 0.9, restitution: 0.5, stated: true, compliance: null },
      velocity: [1.2, -3.0, -0.8],
      omega: [1.0, 0.5, -2.0],
    },
    {
      name: "isotropic sliding",
      inertia: [0.048, 0.048, 0.048, 0, 0, 0],
      response: {
        friction: 0.3,
        sliding: 0.15,
        restitution: 0.4,
        stated: true,
        compliance: null,
      },
      velocity: [5.0, -2.0, 2.5],
      omega: [0, 0, 0],
    },
    {
      name: "frictionless",
      inertia: [0.048, 0.048, 0.048, 0, 0, 0],
      response: { friction: 0, restitution: 0.7, stated: true, compliance: null },
      velocity: [4.0, -2.5, -1.0],
      omega: [2.0, -1.0, 3.0],
    },
    {
      name: "anisotropic off-diagonal inertia with oblique slip",
      inertia: [0.02, 0.06, 0.11, 0.01, -0.008, 0.005],
      response: {
        friction: 0.25,
        sliding: 0.25,
        restitution: 0.5,
        stated: true,
        compliance: null,
      },
      velocity: [3.2, -2.0, 1.9],
      omega: [-1.5, 0.7, 2.2],
    },
  ];

  for (const s of scenarios) {
    let shapeReads: number = 0;
    const flightCase: IFlightCase = makeCase(
      mass,
      radius,
      s.inertia,
      s.response,
      () => {
        ++shapeReads;
      },
    );
    const state: Float64Array = Float64Array.of(
      0,
      radius,
      0,
      0,
      0,
      0,
      1,
      s.velocity[0],
      s.velocity[1],
      s.velocity[2],
      s.omega[0],
      s.omega[1],
      s.omega[2],
    );
    const touch: IFlightTouch = {
      second: 0,
      solid: 0,
      gap: 0,
      point: [0, 0, 0],
      normal: [0, 1, 0],
    };
    const bounced = bounceBall(flightCase, state, touch);
    if (s.response.friction === 0)
      assert.equal(shapeReads, 0, "frictionless bounce must not read inertia");

    const impact = AutoMoviePhysicsImpact.resolve({
      bodies: [
        {
          body: 0,
          root: "answers",
          freedoms: [],
          links: [
            {
              origin: { x: 0, y: radius, z: 0 },
              mass,
              centre: { x: 0, y: radius, z: 0 },
              inertia: Float64Array.from(s.inertia),
              linear: { x: s.velocity[0], y: s.velocity[1], z: s.velocity[2] },
              angular: {
                x: AutoMovieGeometryMath.degrees(s.omega[0]),
                y: AutoMovieGeometryMath.degrees(s.omega[1]),
                z: AutoMovieGeometryMath.degrees(s.omega[2]),
              },
            },
          ],
        },
      ],
      touches: [
        {
          statement: -1,
          a: { body: -1, link: 0, answers: false },
          b: { body: 0, link: 0, answers: true },
          point: { x: 0, y: 0, z: 0 },
          normal: { x: 0, y: 1, z: 0 },
          response: s.response,
        },
      ],
      joins: [],
      pushes: [],
    });
    assert.equal(impact.success, true, s.name);
    const refImpulse = impact.value.touches[0]!.impulse;
    const refAfter = impact.value.bodies[0]!;
    const refImpTuple: readonly [number, number, number] = [
      refImpulse.x,
      refImpulse.y,
      refImpulse.z,
    ];
    const refLinTuple: readonly [number, number, number] = [
      refAfter.linear.x,
      refAfter.linear.y,
      refAfter.linear.z,
    ];
    const refAngTuple: readonly [number, number, number] = [
      AutoMovieGeometryMath.radians(refAfter.angular.x),
      AutoMovieGeometryMath.radians(refAfter.angular.y),
      AutoMovieGeometryMath.radians(refAfter.angular.z),
    ];
    for (let axis: number = 0; axis < 3; ++axis) {
      assert.ok(
        Math.abs(bounced.impulse[axis]! - refImpTuple[axis]!) <= 1e-11,
        `${s.name} impulse[${axis}]: ${bounced.impulse[axis]} vs ${refImpTuple[axis]}`,
      );
      assert.ok(
        Math.abs(bounced.state[7 + axis]! - refLinTuple[axis]!) <= 1e-11,
        `${s.name} linear[${axis}]: ${bounced.state[7 + axis]} vs ${refLinTuple[axis]}`,
      );
      assert.ok(
        Math.abs(bounced.state[10 + axis]! - refAngTuple[axis]!) <= 1e-10,
        `${s.name} angular[${axis}]: ${bounced.state[10 + axis]} vs ${refAngTuple[axis]}`,
      );
    }
  }
});
