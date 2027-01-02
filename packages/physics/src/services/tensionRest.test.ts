import {
  AutoMovieGeometryMath,
  AutoMovieGeometryTolerance,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLooseCord,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

type IProps = AutoMoviePhysicsLooseSimulation.IProps;
type ISimulated = AutoMoviePhysicsLooseSimulation.ISimulated;
type ILaw = IProps["laws"][number];
type IHold = IProps["holds"][number];

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;
const ALWAYS = { start: -1, end: 100 } as const;

function constantCurve(
  kind: IAutoMovieStagedCurve["kind"],
  values: readonly number[],
): IAutoMovieStagedCurve {
  return {
    kind,
    width: values.length as 1 | 3 | 4,
    times: Float64Array.of(0, 100),
    coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
  };
}

function stillMove(
  place: readonly [number, number, number],
): AutoMoviePhysicsLooseSimulation.ILed["move"] {
  return {
    place: constantCurve("place", place),
    attitude: constantCurve("attitude", [0, 0, 0, 1]),
  };
}

function distance3(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  const dx: number = a.x - b.x;
  const dy: number = a.y - b.y;
  const dz: number = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function vectorSub(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function readAnchorForce(
  simulated: ISimulated,
  bodyId: number,
): IAutoMovieVector3 {
  let fx: number = 0;
  let fy: number = 0;
  let fz: number = 0;
  for (const load of simulated.loads) {
    if (load.body !== bodyId) continue;
    const { coefficients } = load.force;
    const lastFrame: number = coefficients.length - 12;
    fx += coefficients[lastFrame]!;
    fy += coefficients[lastFrame + 4]!;
    fz += coefficients[lastFrame + 8]!;
  }
  return { x: fx, y: fy, z: fz };
}

/**
 * Exact independent hand equilibrium of a 3-rod, 9-cord symmetric Snelson tensegrity prism.
 *
 * Coordinate frame: bottom equilateral triangle lies in y = 0 with B0 at (0, 0, 0),
 * B1 at (s, 0, 0), and B2 at (s/2, 0, s*sqrt(3)/2), where s = sqrt(3)*R.
 * Top triangle lies in y = H twisted by 30 degrees (pi/6) so vertical equilibrium
 * gives q_r = q_v, tangential equilibrium sin(theta) = sin(theta + 2*pi/3) gives
 * theta = pi/6, and radial equilibrium gives q_h = q_v / sqrt(3).
 */
interface ITensegrityReference {
  readonly bottom: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
  readonly top: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
  readonly rodLength: number;
  readonly horizontalLength: number;
  readonly verticalLength: number;
  readonly horizontalTension: number;
  readonly verticalTension: number;
  readonly rodCompression: number;
  readonly horizontalRest: number;
  readonly verticalRest: number;
}

function solveSnelsonTensegrity(
  radius: number,
  height: number,
  prestressDensity: number,
  cableStretch: number,
): ITensegrityReference {
  const sqrt3: number = Math.sqrt(3);
  const horizontalLength: number = sqrt3 * radius;
  const verticalLength: number = Math.sqrt(
    height * height + (2 - sqrt3) * radius * radius,
  );
  const rodLength: number = Math.sqrt(
    height * height + (2 + sqrt3) * radius * radius,
  );
  const horizontalTension: number = prestressDensity * radius;
  const verticalTension: number = prestressDensity * verticalLength;
  const rodCompression: number = prestressDensity * rodLength;
  const horizontalRest: number =
    (cableStretch * horizontalLength) / (cableStretch + horizontalTension);
  const verticalRest: number =
    (cableStretch * verticalLength) / (cableStretch + verticalTension);

  // Place centroid of bottom triangle at (s/2, 0, R/2) so B0 = (0,0,0), B1 = (s,0,0), B2 = (s/2, 0, s*sqrt(3)/2).
  // Starting azimuth -5*pi/6 puts B0 at (-s/2, 0, -R/2) relative to centroid.
  const cx: number = horizontalLength / 2;
  const cz: number = radius / 2;
  const baseAngle: number = (-5 * Math.PI) / 6;
  const twist: number = Math.PI / 6;

  function ringPoint(index: number, angleOffset: number, y: number): IAutoMovieVector3 {
    const phi: number = baseAngle + angleOffset + (2 * Math.PI * index) / 3;
    return {
      x: cx + radius * AutoMovieGeometryMath.cos(phi),
      y,
      z: cz + radius * AutoMovieGeometryMath.sin(phi),
    };
  }
  const bottom: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] = [
    ringPoint(0, 0, 0),
    ringPoint(1, 0, 0),
    ringPoint(2, 0, 0),
  ];
  const top: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] = [
    ringPoint(0, twist, height),
    ringPoint(1, twist, height),
    ringPoint(2, twist, height),
  ];

  return {
    bottom,
    top,
    rodLength,
    horizontalLength,
    verticalLength,
    horizontalTension,
    verticalTension,
    rodCompression,
    horizontalRest,
    verticalRest,
  };
}

/**
 * Exact independent hand force equilibrium of an N-segment inextensible cable pinned at
 * (0, 0, 0) and (span, 0, 0) carrying arbitrary downward vertical nodal loads W[1..N-1].
 *
 * At equilibrium, horizontal pull H > 0 is constant and segment k (from node k-1 to k)
 * carries vertical shear V_k = V_1 + sum_{j=1}^{k-1} W_j, giving:
 *   dx_k = l_k * H / sqrt(H^2 + V_k^2),  dy_k = l_k * V_k / sqrt(H^2 + V_k^2).
 * Both boundary equations sum(dx_k) = span and sum(dy_k) = 0 are strictly monotone
 * in (H, V_1) and solved independently by nested bisection to full binary64 precision.
 */
interface IDiscreteBridgeReference {
  readonly nodes: readonly IAutoMovieVector3[];
  readonly horizontalPull: number;
  readonly leftVerticalReaction: number;
  readonly rightVerticalReaction: number;
  readonly leftSupportPull: number;
  readonly rightSupportPull: number;
}

function solveDiscreteBridgeEquilibrium(
  span: number,
  segmentLengths: readonly number[],
  downwardLoads: readonly number[],
): IDiscreteBridgeReference {
  const count: number = segmentLengths.length;
  assert.equal(downwardLoads.length, count - 1);
  let totalLoad: number = 0;
  for (let i: number = 0; i < downwardLoads.length; ++i)
    totalLoad += downwardLoads[i]!;

  function solveV1(h: number): number {
    let lo: number = -totalLoad;
    let hi: number = 0;
    for (let iter: number = 0; iter < 100; ++iter) {
      const mid: number = (lo + hi) / 2;
      let v: number = mid;
      let sumY: number = 0;
      for (let k: number = 0; k < count; ++k) {
        if (k > 0) v += downwardLoads[k - 1]!;
        sumY += (segmentLengths[k]! * v) / Math.sqrt(h * h + v * v);
      }
      if (sumY < 0) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }

  function spanFor(h: number): { readonly dx: number; readonly v1: number } {
    const v1: number = solveV1(h);
    let v: number = v1;
    let dx: number = 0;
    for (let k: number = 0; k < count; ++k) {
      if (k > 0) v += downwardLoads[k - 1]!;
      dx += (segmentLengths[k]! * h) / Math.sqrt(h * h + v * v);
    }
    return { dx, v1 };
  }

  let loH: number = 1e-6 * Math.max(1, totalLoad);
  let hiH: number = 1e6 * Math.max(1, totalLoad);
  for (let iter: number = 0; iter < 120; ++iter) {
    const midH: number = (loH + hiH) / 2;
    if (spanFor(midH).dx < span) loH = midH;
    else hiH = midH;
  }
  const horizontalPull: number = (loH + hiH) / 2;
  const v1: number = solveV1(horizontalPull);

  const nodes: IAutoMovieVector3[] = [{ x: 0, y: 0, z: 0 }];
  let x: number = 0;
  let y: number = 0;
  let v: number = v1;
  for (let k: number = 0; k < count; ++k) {
    if (k > 0) v += downwardLoads[k - 1]!;
    const t: number = Math.sqrt(horizontalPull * horizontalPull + v * v);
    x += (segmentLengths[k]! * horizontalPull) / t;
    y += (segmentLengths[k]! * v) / t;
    nodes.push({ x, y, z: 0 });
  }
  const leftVerticalReaction: number = -v1;
  const rightVerticalReaction: number = v;
  return {
    nodes,
    horizontalPull,
    leftVerticalReaction,
    rightVerticalReaction,
    leftSupportPull: Math.sqrt(
      horizontalPull * horizontalPull + leftVerticalReaction * leftVerticalReaction,
    ),
    rightSupportPull: Math.sqrt(
      horizontalPull * horizontalPull + rightVerticalReaction * rightVerticalReaction,
    ),
  };
}

function buildCordBody(
  bodyId: number,
  cords: readonly IAutoMovieRigLooseCord[],
): AutoMoviePhysicsLooseSimulation.IBody {
  const rig: IAutoMovieResolvedRig = {
    rig: {
      type: "rig",
      id: `tension-${bodyId}`,
      links: [{ id: "root", mass: null, solids: [] }],
      materials: [{ id: "steel" }],
      loose: cords,
    },
    digest: `tension-${bodyId}`,
    links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
    coordinates: [],
    sites: [],
    shares: [],
    couplings: [],
    ends: [],
    carriers: [],
    symmetries: [],
    mass: null,
  };
  return {
    body: bodyId,
    loose: cords.map((_, i) => i),
    shape: [],
    rig,
    pieces: {
      body: bodyId,
      interval: { start: 0, end: 100 },
      holder: -1,
      ...stillMove([0, 0, 0]),
      coordinates: [],
      still: new Float64Array(0),
    },
  };
}

function ledAnchor(
  bodyId: number,
  at: readonly [number, number, number],
): AutoMoviePhysicsLooseSimulation.ILed {
  return {
    body: bodyId,
    link: 0,
    material: null,
    solid: null,
    move: stillMove(at),
  };
}

describe("F21: rest shapes that depend on tension", (): void => {
  test("rests three rods on nine cords", (): void => {
    function runTensegrity(
      lengthScale: number,
      massScale: number,
      timeScale: number,
    ): {
      readonly ref: ITensegrityReference;
      readonly settledBottom: readonly IAutoMovieVector3[];
      readonly settledTop: readonly IAutoMovieVector3[];
      readonly initialMaxError: number;
      readonly maxNodeError: number;
      readonly maxSupportReaction: number;
      readonly twistDegrees: number;
      readonly maxEquilibriumResidual: number;
    } {
      const forceScale: number = (massScale * lengthScale) / (timeScale * timeScale);
      const radius: number = 0.5 * lengthScale;
      const height: number = 1.0 * lengthScale;
      const prestressDensity: number = (200 * forceScale) / lengthScale;
      const cableStretch: number = 2000 * forceScale;
      const ref: ITensegrityReference = solveSnelsonTensegrity(
        radius,
        height,
        prestressDensity,
        cableStretch,
      );

      // Construct a perturbed starting layout far from equilibrium:
      // twist 48 degrees (instead of 30), radius +14%, height -12%, then enforce exact rod length L_r.
      const sqrt3: number = Math.sqrt(3);
      const startRadius: number = radius * 1.14;
      const startHeight: number = height * 0.88;
      const startTwist: number = (48 * Math.PI) / 180;
      const baseAngle: number = (-5 * Math.PI) / 6;
      const startCx: number = (sqrt3 * startRadius) / 2;
      const startCz: number = startRadius / 2;

      const startBottom: IAutoMovieVector3[] = [0, 1, 2].map((k) => {
        const phi: number = baseAngle + (2 * Math.PI * k) / 3;
        return {
          x: startCx + startRadius * AutoMovieGeometryMath.cos(phi),
          y: 0,
          z: startCz + startRadius * AutoMovieGeometryMath.sin(phi),
        };
      });
      const startTopRaw: IAutoMovieVector3[] = [0, 1, 2].map((k) => {
        const phi: number = baseAngle + startTwist + (2 * Math.PI * k) / 3;
        return {
          x: startCx + startRadius * AutoMovieGeometryMath.cos(phi),
          y: startHeight,
          z: startCz + startRadius * AutoMovieGeometryMath.sin(phi),
        };
      });
      // Adjust each rod's top endpoint along its starting rod direction so its rest length equals ref.rodLength.
      // Rod k connects B_k (point 0 of part k) to T_{(k+1)%3} (point 1 of part k).
      const startTop: IAutoMovieVector3[] = [ZERO, ZERO, ZERO];
      const rodCords: IAutoMovieRigLooseCord[] = [];
      for (let k: number = 0; k < 3; ++k) {
        const b: IAutoMovieVector3 = startBottom[k]!;
        const tIdx: number = (k + 1) % 3;
        const rawT: IAutoMovieVector3 = startTopRaw[tIdx]!;
        const d: IAutoMovieVector3 = vectorSub(rawT, b);
        const len: number = Math.sqrt(d.x * d.x + d.y * d.y + d.z * d.z);
        const t: IAutoMovieVector3 = {
          x: b.x + (d.x * ref.rodLength) / len,
          y: b.y + (d.y * ref.rodLength) / len,
          z: b.z + (d.z * ref.rodLength) / len,
        };
        startTop[tIdx] = t;
        rodCords.push({
          type: "cord",
          id: `rod-${k}`,
          closed: false,
          radius: 0.008 * lengthScale,
          density: (0.2 * massScale) / lengthScale,
          stretch: null,
          bend: 0,
          twist: 0,
          damping: 0,
          material: "steel",
          rest: Float64Array.of(b.x, b.y, b.z, t.x, t.y, t.z),
          fixed: [],
        });
      }

      let initialMaxError: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        initialMaxError = Math.max(
          initialMaxError,
          distance3(startBottom[k]!, ref.bottom[k]!),
          distance3(startTop[k]!, ref.top[k]!),
        );
      }

      const bottomEnd = (k: number) =>
        ({
          type: "points",
          body: 0,
          part: k,
          points: Uint32Array.of(0),
          weights: Float64Array.of(1),
        }) as const;
      // T_k is point 1 of rod (k + 2) % 3.
      const topEnd = (k: number) =>
        ({
          type: "points",
          body: 0,
          part: (k + 2) % 3,
          points: Uint32Array.of(1),
          weights: Float64Array.of(1),
        }) as const;

      // Nine elastic tension-only cords (3 bottom, 3 top, 3 vertical).
      const laws: ILaw[] = [];
      let statement: number = 10;
      for (let k: number = 0; k < 3; ++k) {
        const next: number = (k + 1) % 3;
        laws.push({
          type: "tie",
          statement: statement++,
          during: ALWAYS,
          size: null,
          a: bottomEnd(k),
          over: [],
          b: bottomEnd(next),
          length: constantCurve("scalar", [ref.horizontalRest]),
          stretch: cableStretch,
          damping: 0,
          breaks: null,
        });
        laws.push({
          type: "tie",
          statement: statement++,
          during: ALWAYS,
          size: null,
          a: topEnd(k),
          over: [],
          b: topEnd(next),
          length: constantCurve("scalar", [ref.horizontalRest]),
          stretch: cableStretch,
          damping: 0,
          breaks: null,
        });
        laws.push({
          type: "tie",
          statement: statement++,
          during: ALWAYS,
          size: null,
          a: bottomEnd(k),
          over: [],
          b: topEnd(k),
          length: constantCurve("scalar", [ref.verticalRest]),
          stretch: cableStretch,
          damping: 0,
          breaks: null,
        });
      }

      // Exact isostatic 6-DOF kinematic support on the bottom triangle (0 N external reaction at equilibrium):
      // B0 held in X, Y, Z; B1 held in Y, Z (free along X); B2 held in Y (free in X, Z).
      const led: readonly AutoMoviePhysicsLooseSimulation.ILed[] = [
        ledAnchor(1, [0, 0, 0]),
      ];
      const holds: readonly IHold[] = [
        {
          statement: 1,
          during: ALWAYS,
          turns: false,
          breaks: null,
          directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
          a: bottomEnd(0),
          b: { type: "link", body: 1, link: 0, at: { position: ZERO, rotation: STILL } },
        },
        {
          statement: 2,
          during: ALWAYS,
          turns: false,
          breaks: null,
          directions: Float64Array.of(0, 1, 0, 0, 0, 1),
          a: bottomEnd(1),
          b: { type: "link", body: 1, link: 0, at: { position: ZERO, rotation: STILL } },
        },
        {
          statement: 3,
          during: ALWAYS,
          turns: false,
          breaks: null,
          directions: Float64Array.of(0, 1, 0),
          a: bottomEnd(2),
          b: { type: "link", body: 1, link: 0, at: { position: ZERO, rotation: STILL } },
        },
      ];

      const result = AutoMoviePhysicsLooseSimulation.simulate({
        bodies: [buildCordBody(0, rodCords)],
        led,
        holds,
        contacts: [],
        changes: [],
        laws,
        gravity: ZERO,
        tolerance: {
          distance: 1e-4 * lengthScale,
          angle: 0.05,
          time: 0.001 * timeScale,
        },
        interval: { start: 0, end: 0.05 * timeScale },
        start: "settled",
        most: 1e12,
      });
      assert.equal(
        result.success,
        true,
        result.success ? "" : result.errors.map((e) => e.reason).join(" | "),
      );
      assert.equal(
        result.warnings?.length ?? 0,
        0,
        (result.warnings ?? []).map((w) => w.reason).join(" | "),
      );

      const blocks = result.value.loose[0]!;
      const settledBottom: IAutoMovieVector3[] = [];
      const settledTop: IAutoMovieVector3[] = [ZERO, ZERO, ZERO];
      for (let k: number = 0; k < 3; ++k) {
        const block = blocks[k]!;
        const lastOffset: number = block.places.length - 3 * block.points;
        settledBottom.push({
          x: block.places[lastOffset]!,
          y: block.places[lastOffset + 1]!,
          z: block.places[lastOffset + 2]!,
        });
        settledTop[(k + 1) % 3] = {
          x: block.places[lastOffset + 3]!,
          y: block.places[lastOffset + 4]!,
          z: block.places[lastOffset + 5]!,
        };
      }

      let maxNodeError: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        maxNodeError = Math.max(
          maxNodeError,
          distance3(settledBottom[k]!, ref.bottom[k]!),
          distance3(settledTop[k]!, ref.top[k]!),
        );
      }

      const supportReaction: IAutoMovieVector3 = readAnchorForce(result.value, 1);
      const maxSupportReaction: number = Math.sqrt(
        supportReaction.x * supportReaction.x +
          supportReaction.y * supportReaction.y +
          supportReaction.z * supportReaction.z,
      );

      // Compute settled twist angle between bottom and top triangles in XZ.
      const bCenterX: number =
        (settledBottom[0]!.x + settledBottom[1]!.x + settledBottom[2]!.x) / 3;
      const bCenterZ: number =
        (settledBottom[0]!.z + settledBottom[1]!.z + settledBottom[2]!.z) / 3;
      const tCenterX: number =
        (settledTop[0]!.x + settledTop[1]!.x + settledTop[2]!.x) / 3;
      const tCenterZ: number =
        (settledTop[0]!.z + settledTop[1]!.z + settledTop[2]!.z) / 3;
      const bAngle: number = AutoMovieGeometryMath.atan2(
        settledBottom[0]!.z - bCenterZ,
        settledBottom[0]!.x - bCenterX,
      );
      const tAngle: number = AutoMovieGeometryMath.atan2(
        settledTop[0]!.z - tCenterZ,
        settledTop[0]!.x - tCenterX,
      );
      let twistRad: number = tAngle - bAngle;
      while (twistRad < -Math.PI) twistRad += 2 * Math.PI;
      while (twistRad > Math.PI) twistRad -= 2 * Math.PI;
      const twistDegrees: number = AutoMovieGeometryMath.degrees(twistRad);

      // Verify independent nodal force equilibrium at each free top node using the cable law + rod compression.
      function cableForce(
        from: IAutoMovieVector3,
        to: IAutoMovieVector3,
        restLen: number,
      ): IAutoMovieVector3 {
        const d: IAutoMovieVector3 = vectorSub(to, from);
        const len: number = Math.sqrt(d.x * d.x + d.y * d.y + d.z * d.z);
        const pull: number =
          len > restLen ? (cableStretch * (len - restLen)) / restLen : 0;
        return { x: (pull * d.x) / len, y: (pull * d.y) / len, z: (pull * d.z) / len };
      }

      let maxEquilibriumResidual: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        const tk: IAutoMovieVector3 = settledTop[k]!;
        const f1: IAutoMovieVector3 = cableForce(
          tk,
          settledTop[(k + 1) % 3]!,
          ref.horizontalRest,
        );
        const f2: IAutoMovieVector3 = cableForce(
          tk,
          settledTop[(k + 2) % 3]!,
          ref.horizontalRest,
        );
        const f3: IAutoMovieVector3 = cableForce(
          tk,
          settledBottom[k]!,
          ref.verticalRest,
        );
        // Rod carrying T_k has its bottom end at B_{(k+2)%3}.
        const rodVec: IAutoMovieVector3 = vectorSub(tk, settledBottom[(k + 2) % 3]!);
        const rodLen: number = Math.sqrt(
          rodVec.x * rodVec.x + rodVec.y * rodVec.y + rodVec.z * rodVec.z,
        );
        const cableSum: IAutoMovieVector3 = {
          x: f1.x + f2.x + f3.x,
          y: f1.y + f2.y + f3.y,
          z: f1.z + f2.z + f3.z,
        };
        // Rod force acts strictly along rodVec, balancing cableSum:
        const rodPush: number =
          -(cableSum.x * rodVec.x + cableSum.y * rodVec.y + cableSum.z * rodVec.z) /
          rodLen;
        assert.ok(
          Math.abs(rodPush - ref.rodCompression) <= 0.005 * ref.rodCompression,
          `rod ${k} compression ${rodPush} vs expected ${ref.rodCompression}`,
        );
        const resX: number = cableSum.x + (rodPush * rodVec.x) / rodLen;
        const resY: number = cableSum.y + (rodPush * rodVec.y) / rodLen;
        const resZ: number = cableSum.z + (rodPush * rodVec.z) / rodLen;
        maxEquilibriumResidual = Math.max(
          maxEquilibriumResidual,
          Math.sqrt(resX * resX + resY * resY + resZ * resZ),
        );
      }

      return {
        ref,
        settledBottom,
        settledTop,
        initialMaxError,
        maxNodeError,
        maxSupportReaction,
        twistDegrees,
        maxEquilibriumResidual,
      };
    }

    const base = runTensegrity(1, 1, 1);
    // Shortest member meeting at every node is the horizontal triangle cable L_h = sqrt(3)*R.
    const shortestMember: number = base.ref.horizontalLength;
    // Negative control: initial perturbed layout is well outside the 0.5% node limit.
    assert.ok(
      base.initialMaxError > 0.05 * shortestMember,
      `perturbed start must exceed 5% of shortest member, got ${base.initialMaxError}`,
    );
    for (let k: number = 0; k < 3; ++k) {
      assert.equal(
        AutoMovieGeometryTolerance.withinPosition(
          base.settledBottom[k]!,
          base.ref.bottom[k]!,
          shortestMember,
        ),
        true,
        `bottom node ${k} exceeded 0.5% of shortest member (${shortestMember} m)`,
      );
      assert.equal(
        AutoMovieGeometryTolerance.withinPosition(
          base.settledTop[k]!,
          base.ref.top[k]!,
          shortestMember,
        ),
        true,
        `top node ${k} exceeded 0.5% of shortest member (${shortestMember} m)`,
      );
    }
    assert.ok(
      Math.abs(base.twistDegrees - 30) <= 0.5,
      `settled twist ${base.twistDegrees} deg must be within 0.5 deg of 30 deg`,
    );
    assert.ok(
      base.maxEquilibriumResidual <= 0.005 * base.ref.rodCompression,
      `nodal force residual ${base.maxEquilibriumResidual} N too large`,
    );
    assert.ok(
      base.maxSupportReaction <= 0.005 * base.ref.rodCompression,
      `isostatic support reaction ${base.maxSupportReaction} N should be near zero`,
    );

    // Dimensional scaling verification: scale length by 3, mass by 5, time by 2.
    const scaled = runTensegrity(3, 5, 2);
    for (let k: number = 0; k < 3; ++k) {
      assert.equal(
        AutoMovieGeometryTolerance.withinPosition(
          scaled.settledBottom[k]!,
          {
            x: 3 * base.settledBottom[k]!.x,
            y: 3 * base.settledBottom[k]!.y,
            z: 3 * base.settledBottom[k]!.z,
          },
          3 * shortestMember,
        ),
        true,
        `scaled bottom node ${k} did not rescale by length factor 3`,
      );
      assert.equal(
        AutoMovieGeometryTolerance.withinPosition(
          scaled.settledTop[k]!,
          {
            x: 3 * base.settledTop[k]!.x,
            y: 3 * base.settledTop[k]!.y,
            z: 3 * base.settledTop[k]!.z,
          },
          3 * shortestMember,
        ),
        true,
        `scaled top node ${k} did not rescale by length factor 3`,
      );
    }
  });

  test("sags a 20 m rope bridge under a 100 N/m deck load and two walkers", (): void => {
    const span: number = 20;
    const sag: number = 1;
    const deckLoadPerMetre: number = 100;
    const segments: number = 20;
    // Exact arc length of parabola y(x) = -4*d/L^2 * x*(L - x) for L=20 m, d=1 m:
    // S = (L^2 / (8*d)) * (s0 * sqrt(1 + s0^2) + asinh(s0)) where s0 = 4*d/L = 0.2.
    const s0: number = (4 * sag) / span;
    const exactParabolicArcLength: number =
      ((span * span) / (8 * sag)) *
      (s0 * Math.sqrt(1 + s0 * s0) + AutoMovieGeometryMath.log(s0 + Math.sqrt(1 + s0 * s0)));
    const segmentLength: number = exactParabolicArcLength / segments;
    const segmentLengths: readonly number[] = Array.from(
      { length: segments },
      () => segmentLength,
    );

    // Deck loads: 100 N/m over 20 m -> 100 N per interior 1 m deck bay (nodes 1..19).
    const deckOnlyLoads: readonly number[] = Array.from(
      { length: segments - 1 },
      () => deckLoadPerMetre * (span / segments),
    );
    const deckRef: IDiscreteBridgeReference = solveDiscreteBridgeEquilibrium(
      span,
      segmentLengths,
      deckOnlyLoads,
    );

    // Verify independent hand calculation reproduces w*L^2/(8*d) = 5000 N and 5099 N at supports
    // (accounting for the 19/20 lumped interior bay share on 20 discrete segments vs continuum).
    const continuumHorizontal: number =
      (deckLoadPerMetre * span * span) / (8 * sag);
    const continuumSupport: number = Math.sqrt(
      continuumHorizontal * continuumHorizontal +
        ((deckLoadPerMetre * span) / 2) * ((deckLoadPerMetre * span) / 2),
    );
    assert.equal(continuumHorizontal, 5000);
    assert.ok(Math.abs(continuumSupport - 5099.019513592785) < 1e-9);
    // Exact discrete lumped horizontal pull scales as (N-1)/N of continuum; midspan sag stays ~1 m.
    const deckMidpoint: IAutoMovieVector3 = deckRef.nodes[segments / 2]!;
    assert.ok(Math.abs(-deckMidpoint.y - sag) < 0.02);

    function settleBridge(
      downwardLoads: readonly number[],
    ): {
      readonly initialNodes: readonly IAutoMovieVector3[];
      readonly nodes: readonly IAutoMovieVector3[];
      readonly leftForce: IAutoMovieVector3;
      readonly rightForce: IAutoMovieVector3;
    } {
      // Start from a rough symmetric two-segment downward V spanning (0,0,0) to (span,0,0)
      // with exact segment length (midspan drop ~1.15 m, far from both the 1 m parabola and walker curve).
      const halfArc: number = exactParabolicArcLength / 2;
      const halfSpan: number = span / 2;
      const vDrop: number = Math.sqrt(halfArc * halfArc - halfSpan * halfSpan);
      const restPoints: number[] = [];
      const initialNodes: IAutoMovieVector3[] = [];
      const halfCount: number = segments / 2;
      for (let i: number = 0; i <= segments; ++i) {
        const x: number = (span * i) / segments;
        const y: number =
          i <= halfCount
            ? (-vDrop * i) / halfCount
            : (-vDrop * (segments - i)) / halfCount;
        restPoints.push(x, y, 0);
        initialNodes.push({ x, y, z: 0 });
      }
      const bridgeCord: IAutoMovieRigLooseCord = {
        type: "cord",
        id: "bridge",
        closed: false,
        radius: 0.02,
        density: 0.2,
        stretch: null,
        bend: 0,
        twist: 0,
        damping: 0,
        material: "steel",
        rest: Float64Array.from(restPoints),
        fixed: [],
      };
      const worldFrame = { type: "moves", move: stillMove([0, 0, 0]) } as const;
      const laws: ILaw[] = downwardLoads.map(
        (forceN, idx): ILaw => ({
          type: "force",
          statement: 100 + idx,
          during: ALWAYS,
          size: null,
          at: {
            type: "points",
            body: 0,
            part: 0,
            points: Uint32Array.of(idx + 1),
            weights: Float64Array.of(1),
          },
          in: worldFrame,
          force: { x: 0, y: -forceN, z: 0 },
          moment: null,
        }),
      );
      const holds: readonly IHold[] = [
        {
          statement: 1,
          during: ALWAYS,
          turns: false,
          breaks: null,
          directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
          a: {
            type: "points",
            body: 0,
            part: 0,
            points: Uint32Array.of(0),
            weights: Float64Array.of(1),
          },
          b: { type: "link", body: 1, link: 0, at: { position: ZERO, rotation: STILL } },
        },
        {
          statement: 2,
          during: ALWAYS,
          turns: false,
          breaks: null,
          directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
          a: {
            type: "points",
            body: 0,
            part: 0,
            points: Uint32Array.of(segments),
            weights: Float64Array.of(1),
          },
          b: { type: "link", body: 2, link: 0, at: { position: ZERO, rotation: STILL } },
        },
      ];
      const result = AutoMoviePhysicsLooseSimulation.simulate({
        bodies: [buildCordBody(0, [bridgeCord])],
        led: [ledAnchor(1, [0, 0, 0]), ledAnchor(2, [span, 0, 0])],
        holds,
        contacts: [],
        changes: [],
        laws,
        gravity: ZERO,
        tolerance: { distance: 0.0005, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: 0.05 },
        start: "settled",
        most: 1e12,
      });
      assert.equal(
        result.success,
        true,
        result.success ? "" : result.errors.map((e) => e.reason).join(" | "),
      );
      const block = result.value.loose[0]![0]!;
      const lastOffset: number = block.places.length - 3 * block.points;
      const nodes: IAutoMovieVector3[] = [];
      for (let i: number = 0; i <= segments; ++i) {
        nodes.push({
          x: block.places[lastOffset + 3 * i]!,
          y: block.places[lastOffset + 3 * i + 1]!,
          z: block.places[lastOffset + 3 * i + 2]!,
        });
      }
      return {
        initialNodes,
        nodes,
        leftForce: readAnchorForce(result.value, 1),
        rightForce: readAnchorForce(result.value, 2),
      };
    }

    // 1. Uniform horizontal deck load (100 N/m): check every node <= 0.5% of segment length + support reactions.
    const settledDeck = settleBridge(deckOnlyLoads);
    let initialVError: number = 0;
    for (let i: number = 0; i <= segments; ++i) {
      initialVError = Math.max(
        initialVError,
        distance3(settledDeck.initialNodes[i]!, deckRef.nodes[i]!),
      );
    }
    assert.ok(
      initialVError > 0.1 * segmentLength,
      `initial V guess must be far from deck equilibrium, got ${initialVError} m`,
    );
    for (let i: number = 0; i <= segments; ++i) {
      assert.equal(
        AutoMovieGeometryTolerance.withinPosition(
          settledDeck.nodes[i]!,
          deckRef.nodes[i]!,
          segmentLength,
        ),
        true,
        `deck-only node ${i} exceeded 0.5% of segment length (${segmentLength} m)`,
      );
    }
    // Anchor 1 is pulled in +X and -Y by the bridge; anchor 2 in -X and -Y.
    assert.ok(
      Math.abs(settledDeck.leftForce.x - deckRef.horizontalPull) <=
        0.005 * deckRef.horizontalPull,
      `deck left horizontal pull ${settledDeck.leftForce.x} vs ${deckRef.horizontalPull}`,
    );
    assert.ok(
      Math.abs(-settledDeck.leftForce.y - deckRef.leftVerticalReaction) <=
        0.005 * deckRef.leftVerticalReaction,
      `deck left vertical pull ${-settledDeck.leftForce.y} vs ${deckRef.leftVerticalReaction}`,
    );
    assert.ok(
      Math.abs(-settledDeck.rightForce.x - deckRef.horizontalPull) <=
        0.005 * deckRef.horizontalPull,
      `deck right horizontal pull ${-settledDeck.rightForce.x} vs ${deckRef.horizontalPull}`,
    );

    // 2. Two asymmetric point-load walkers on top of the deck: 700 N at node 6 and 850 N at node 13.
    const walkerLoads: number[] = [...deckOnlyLoads];
    walkerLoads[5] = walkerLoads[5]! + 700;
    walkerLoads[12] = walkerLoads[12]! + 850;
    const walkersRef: IDiscreteBridgeReference = solveDiscreteBridgeEquilibrium(
      span,
      segmentLengths,
      walkerLoads,
    );
    const settledWalkers = settleBridge(walkerLoads);
    for (let i: number = 0; i <= segments; ++i) {
      assert.equal(
        AutoMovieGeometryTolerance.withinPosition(
          settledWalkers.nodes[i]!,
          walkersRef.nodes[i]!,
          segmentLength,
        ),
        true,
        `two-walker node ${i} exceeded 0.5% of segment length (${segmentLength} m)`,
      );
    }
    // Verify asymmetric support forces match exact hand equilibrium and global vertical/horizontal balance.
    assert.ok(
      Math.abs(settledWalkers.leftForce.x - walkersRef.horizontalPull) <=
        0.005 * walkersRef.horizontalPull,
      `walker left H ${settledWalkers.leftForce.x} vs ${walkersRef.horizontalPull}`,
    );
    assert.ok(
      Math.abs(-settledWalkers.leftForce.y - walkersRef.leftVerticalReaction) <=
        0.005 * walkersRef.leftVerticalReaction,
      `walker left V ${-settledWalkers.leftForce.y} vs ${walkersRef.leftVerticalReaction}`,
    );
    assert.ok(
      Math.abs(-settledWalkers.rightForce.x - walkersRef.horizontalPull) <=
        0.005 * walkersRef.horizontalPull,
      `walker right H ${-settledWalkers.rightForce.x} vs ${walkersRef.horizontalPull}`,
    );
    assert.ok(
      Math.abs(-settledWalkers.rightForce.y - walkersRef.rightVerticalReaction) <=
        0.005 * walkersRef.rightVerticalReaction,
      `walker right V ${-settledWalkers.rightForce.y} vs ${walkersRef.rightVerticalReaction}`,
    );
    assert.ok(
      Math.abs(walkersRef.leftVerticalReaction - walkersRef.rightVerticalReaction) > 20,
      "asymmetric walkers must produce unequal support vertical reactions",
    );

    // Negative control: unloaded deck curve misses the walkable surface under two walkers by > 0.5% of segment length,
    // and the loaded walkable surface deflects strictly downward beneath both walkers.
    let maxDeckToWalkerShift: number = 0;
    for (let i: number = 0; i <= segments; ++i) {
      maxDeckToWalkerShift = Math.max(
        maxDeckToWalkerShift,
        distance3(settledWalkers.nodes[i]!, deckRef.nodes[i]!),
      );
    }
    assert.ok(
      maxDeckToWalkerShift > 0.005 * segmentLength,
      `two walkers must visibly deflect the bridge beyond 0.5% of segment length, got ${maxDeckToWalkerShift} m`,
    );
    assert.ok(
      settledWalkers.nodes[6]!.y < deckRef.nodes[6]!.y &&
        settledWalkers.nodes[13]!.y < deckRef.nodes[13]!.y,
      "walkable bridge surface must sink strictly beneath both walkers",
    );

    // 3. Self-weight catenary (100 N per metre of rope arc length under gravity) uses its own catenary reference.
    const gravityY: number = 9.81;
    const selfWeightLoads: readonly number[] = Array.from(
      { length: segments - 1 },
      () => deckLoadPerMetre * segmentLength,
    );
    const catenaryRef: IDiscreteBridgeReference = solveDiscreteBridgeEquilibrium(
      span,
      segmentLengths,
      selfWeightLoads,
    );
    const catRestPoints: number[] = [];
    for (let i: number = 0; i <= segments; ++i)
      catRestPoints.push(i * segmentLength, 0, 0);
    const catResult = AutoMoviePhysicsLooseSimulation.simulate({
      bodies: [
        buildCordBody(0, [
          {
            type: "cord",
            id: "self-weight",
            closed: false,
            radius: 0.02,
            density: deckLoadPerMetre / gravityY,
            stretch: null,
            bend: 0,
            twist: 0,
            damping: 0,
            material: "steel",
            rest: Float64Array.from(catRestPoints),
            fixed: [],
          },
        ]),
      ],
      led: [ledAnchor(1, [0, 0, 0]), ledAnchor(2, [span, 0, 0])],
      holds: [
        {
          statement: 1,
          during: ALWAYS,
          turns: false,
          breaks: null,
          directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
          a: {
            type: "points",
            body: 0,
            part: 0,
            points: Uint32Array.of(0),
            weights: Float64Array.of(1),
          },
          b: { type: "link", body: 1, link: 0, at: { position: ZERO, rotation: STILL } },
        },
        {
          statement: 2,
          during: ALWAYS,
          turns: false,
          breaks: null,
          directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
          a: {
            type: "points",
            body: 0,
            part: 0,
            points: Uint32Array.of(segments),
            weights: Float64Array.of(1),
          },
          b: { type: "link", body: 2, link: 0, at: { position: ZERO, rotation: STILL } },
        },
      ],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -gravityY, z: 0 },
      tolerance: { distance: 0.0005, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 0.05 },
      start: "settled",
      most: 1e12,
    });
    assert.equal(
      catResult.success,
      true,
      catResult.success ? "" : catResult.errors.map((e) => e.reason).join(" | "),
    );
    const catBlock = catResult.value.loose[0]![0]!;
    const catOffset: number = catBlock.places.length - 3 * catBlock.points;
    for (let i: number = 0; i <= segments; ++i) {
      const actual: IAutoMovieVector3 = {
        x: catBlock.places[catOffset + 3 * i]!,
        y: catBlock.places[catOffset + 3 * i + 1]!,
        z: catBlock.places[catOffset + 3 * i + 2]!,
      };
      assert.equal(
        AutoMovieGeometryTolerance.withinPosition(actual, catenaryRef.nodes[i]!, segmentLength),
        true,
        `catenary node ${i} exceeded 0.5% of segment length`,
      );
    }
    const catLeftForce: IAutoMovieVector3 = readAnchorForce(catResult.value, 1);
    assert.ok(
      Math.abs(catLeftForce.x - catenaryRef.horizontalPull) <=
        0.005 * catenaryRef.horizontalPull,
      `catenary left H ${catLeftForce.x} vs ${catenaryRef.horizontalPull}`,
    );
    // Self-weight per arc metre exceeds horizontal deck weight by S/L > 1, giving higher support pull.
    assert.ok(
      catenaryRef.horizontalPull > deckRef.horizontalPull + 20,
      `self-weight catenary H (${catenaryRef.horizontalPull}) must differ from horizontal deck load H (${deckRef.horizontalPull})`,
    );
  });

  test("settles three free rigid rods on nine elastic ties from authored initial poses", (): void => {
    /** Shortest-arc unit quaternion rotating local +Y onto unit axis `u` (with `u.y > -0.99`). */
    function quaternionFromYAxis(
      u: IAutoMovieVector3,
    ): readonly [number, number, number, number] {
      const qx: number = u.z;
      const qy: number = 0;
      const qz: number = -u.x;
      const qw: number = 1 + u.y;
      const norm: number = Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
      return [qx / norm, qy / norm, qz / norm, qw / norm];
    }

    /** Rotate a local vector by unit quaternion `[qx, qy, qz, qw]`. */
    function rotateLocal(
      q: readonly [number, number, number, number],
      v: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      const [qx, qy, qz, qw] = q;
      const tx: number = 2 * (qy * v.z - qz * v.y);
      const ty: number = 2 * (qz * v.x - qx * v.z);
      const tz: number = 2 * (qx * v.y - qy * v.x);
      return {
        x: v.x + qw * tx + (qy * tz - qz * ty),
        y: v.y + qw * ty + (qz * tx - qx * tz),
        z: v.z + qw * tz + (qx * ty - qy * tx),
      };
    }

    function buildFreeRodBody(
      bodyId: number,
      rodLength: number,
      radius: number,
      mass: number,
    ): AutoMoviePhysicsLooseSimulation.IBody {
      const transverse: number =
        (mass * (3 * radius * radius + rodLength * rodLength)) / 12;
      const axial: number = 0.5 * mass * radius * radius;
      const rig: IAutoMovieResolvedRig = {
        rig: {
          type: "rig",
          id: `free-rod-${bodyId}`,
          links: [
            {
              id: "rod",
              mass: {
                mass,
                centre: ZERO,
                moments: { x: transverse, y: axial, z: transverse },
                products: ZERO,
              },
              solids: [
                {
                  kind: "cylinder",
                  id: `rod-solid-${bodyId}`,
                  transform: { position: ZERO, rotation: STILL },
                  radius,
                  halfLength: rodLength / 2,
                  material: "steel",
                },
              ],
            },
          ],
          materials: [{ id: "steel" }],
        },
        digest: `free-rod-${bodyId}`,
        links: [{ id: "rod", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
        coordinates: [],
        sites: [],
        shares: [],
        couplings: [],
        ends: [],
        carriers: [],
        symmetries: [],
        mass: null,
      };
      return {
        body: bodyId,
        loose: [],
        shape: [],
        rig,
        pieces: null,
      };
    }

    function buildFreeTensegrity(
      lengthScale: number,
      massScale: number,
      timeScale: number,
    ): {
      readonly ref: ITensegrityReference;
      readonly bodies: readonly AutoMoviePhysicsLooseSimulation.IBody[];
      readonly led: readonly AutoMoviePhysicsLooseSimulation.ILed[];
      readonly holds: readonly IHold[];
      readonly laws: readonly ILaw[];
      readonly initialStates: readonly AutoMoviePhysicsLooseSimulation.IState[];
      readonly initialMaxError: number;
      readonly cableStretch: number;
      readonly tolerance: IProps["tolerance"];
      readonly interval: IProps["interval"];
    } {
      const forceScale: number =
        (massScale * lengthScale) / (timeScale * timeScale);
      const radius: number = 0.5 * lengthScale;
      const height: number = 1.0 * lengthScale;
      const prestressDensity: number = (200 * forceScale) / lengthScale;
      const cableStretch: number = 2000 * forceScale;
      const ref: ITensegrityReference = solveSnelsonTensegrity(
        radius,
        height,
        prestressDensity,
        cableStretch,
      );

      const sqrt3: number = Math.sqrt(3);
      const startRadius: number = radius * 1.14;
      const startHeight: number = height * 0.88;
      const startTwist: number = (48 * Math.PI) / 180;
      const baseAngle: number = (-5 * Math.PI) / 6;
      const startCx: number = (sqrt3 * startRadius) / 2;
      const startCz: number = startRadius / 2;

      const startBottom: IAutoMovieVector3[] = [0, 1, 2].map((k) => {
        const phi: number = baseAngle + (2 * Math.PI * k) / 3;
        return {
          x: startCx + startRadius * AutoMovieGeometryMath.cos(phi),
          y: 0,
          z: startCz + startRadius * AutoMovieGeometryMath.sin(phi),
        };
      });
      const startTopRaw: IAutoMovieVector3[] = [0, 1, 2].map((k) => {
        const phi: number = baseAngle + startTwist + (2 * Math.PI * k) / 3;
        return {
          x: startCx + startRadius * AutoMovieGeometryMath.cos(phi),
          y: startHeight,
          z: startCz + startRadius * AutoMovieGeometryMath.sin(phi),
        };
      });

      const rodRadius: number = 0.008 * lengthScale;
      const rodMass: number = 0.2 * massScale * (ref.rodLength / lengthScale);
      const bodies: AutoMoviePhysicsLooseSimulation.IBody[] = [];
      const initialStates: AutoMoviePhysicsLooseSimulation.IState[] = [];
      const startTop: IAutoMovieVector3[] = [ZERO, ZERO, ZERO];

      for (let k: number = 0; k < 3; ++k) {
        const b: IAutoMovieVector3 = startBottom[k]!;
        const tIdx: number = (k + 1) % 3;
        const rawT: IAutoMovieVector3 = startTopRaw[tIdx]!;
        const d: IAutoMovieVector3 = vectorSub(rawT, b);
        const len: number = Math.sqrt(d.x * d.x + d.y * d.y + d.z * d.z);
        const u: IAutoMovieVector3 = { x: d.x / len, y: d.y / len, z: d.z / len };
        const t: IAutoMovieVector3 = {
          x: b.x + u.x * ref.rodLength,
          y: b.y + u.y * ref.rodLength,
          z: b.z + u.z * ref.rodLength,
        };
        startTop[tIdx] = t;
        const center: IAutoMovieVector3 = {
          x: (b.x + t.x) / 2,
          y: (b.y + t.y) / 2,
          z: (b.z + t.z) / 2,
        };
        const [qx, qy, qz, qw] = quaternionFromYAxis(u);
        bodies.push(buildFreeRodBody(k, ref.rodLength, rodRadius, rodMass));
        initialStates.push({
          part: { body: k, link: null, loose: null },
          places: Float64Array.of(center.x, center.y, center.z, qx, qy, qz, qw),
          speeds: new Float64Array(6),
          rest: null,
          memory: new Float64Array(0),
        });
      }

      let initialMaxError: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        initialMaxError = Math.max(
          initialMaxError,
          distance3(startBottom[k]!, ref.bottom[k]!),
          distance3(startTop[k]!, ref.top[k]!),
        );
      }

      const halfRod: number = ref.rodLength / 2;
      const bottomEnd = (k: number) =>
        ({
          type: "link",
          body: k,
          link: 0,
          at: { position: { x: 0, y: -halfRod, z: 0 }, rotation: STILL },
        }) as const;
      const topEnd = (k: number) =>
        ({
          type: "link",
          body: (k + 2) % 3,
          link: 0,
          at: { position: { x: 0, y: halfRod, z: 0 }, rotation: STILL },
        }) as const;

      const laws: ILaw[] = [];
      let statement: number = 10;
      for (let k: number = 0; k < 3; ++k) {
        const next: number = (k + 1) % 3;
        laws.push({
          type: "tie",
          statement: statement++,
          during: ALWAYS,
          size: null,
          a: bottomEnd(k),
          over: [],
          b: bottomEnd(next),
          length: constantCurve("scalar", [ref.horizontalRest]),
          stretch: cableStretch,
          damping: 0,
          breaks: null,
        });
        laws.push({
          type: "tie",
          statement: statement++,
          during: ALWAYS,
          size: null,
          a: topEnd(k),
          over: [],
          b: topEnd(next),
          length: constantCurve("scalar", [ref.horizontalRest]),
          stretch: cableStretch,
          damping: 0,
          breaks: null,
        });
        laws.push({
          type: "tie",
          statement: statement++,
          during: ALWAYS,
          size: null,
          a: bottomEnd(k),
          over: [],
          b: topEnd(k),
          length: constantCurve("scalar", [ref.verticalRest]),
          stretch: cableStretch,
          damping: 0,
          breaks: null,
        });
      }

      const led: readonly AutoMoviePhysicsLooseSimulation.ILed[] = [
        ledAnchor(3, [0, 0, 0]),
      ];
      const holds: readonly IHold[] = [
        {
          statement: 1,
          during: ALWAYS,
          turns: false,
          breaks: null,
          directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
          a: bottomEnd(0),
          b: { type: "link", body: 3, link: 0, at: { position: ZERO, rotation: STILL } },
        },
        {
          statement: 2,
          during: ALWAYS,
          turns: false,
          breaks: null,
          directions: Float64Array.of(0, 1, 0, 0, 0, 1),
          a: bottomEnd(1),
          b: { type: "link", body: 3, link: 0, at: { position: ZERO, rotation: STILL } },
        },
        {
          statement: 3,
          during: ALWAYS,
          turns: false,
          breaks: null,
          directions: Float64Array.of(0, 1, 0),
          a: bottomEnd(2),
          b: { type: "link", body: 3, link: 0, at: { position: ZERO, rotation: STILL } },
        },
      ];

      return {
        ref,
        bodies,
        led,
        holds,
        laws,
        initialStates,
        initialMaxError,
        cableStretch,
        tolerance: {
          distance: 1e-4 * lengthScale,
          angle: 0.05,
          time: 0.001 * timeScale,
        },
        interval: { start: 0, end: 0.05 * timeScale },
      };
    }

    function readFreeRodEndpoints(
      simulated: ISimulated,
      rodLength: number,
    ): {
      readonly bottom: readonly IAutoMovieVector3[];
      readonly top: readonly IAutoMovieVector3[];
    } {
      const halfRod: number = rodLength / 2;
      const bottom: IAutoMovieVector3[] = [];
      const top: IAutoMovieVector3[] = [ZERO, ZERO, ZERO];
      for (let k: number = 0; k < 3; ++k) {
        const endState = simulated.end.find(
          (s) => s.part.body === k && s.part.loose === null && s.part.link === null,
        );
        assert.ok(endState !== undefined, `missing end state for free rod ${k}`);
        const p = endState.places;
        const center: IAutoMovieVector3 = { x: p[0]!, y: p[1]!, z: p[2]! };
        const q: readonly [number, number, number, number] = [
          p[3]!,
          p[4]!,
          p[5]!,
          p[6]!,
        ];
        const halfVec: IAutoMovieVector3 = rotateLocal(q, {
          x: 0,
          y: halfRod,
          z: 0,
        });
        bottom.push({
          x: center.x - halfVec.x,
          y: center.y - halfVec.y,
          z: center.z - halfVec.z,
        });
        top[(k + 1) % 3] = {
          x: center.x + halfVec.x,
          y: center.y + halfVec.y,
          z: center.z + halfVec.z,
        };
      }
      return { bottom, top };
    }

    const baseCase = buildFreeTensegrity(1, 1, 1);
    const shortestMember: number = baseCase.ref.horizontalLength;
    assert.ok(
      baseCase.initialMaxError > 0.05 * shortestMember,
      `perturbed start must exceed 5% of shortest member, got ${baseCase.initialMaxError}`,
    );

    const settled = AutoMoviePhysicsLooseSimulation.simulate({
      bodies: baseCase.bodies,
      led: baseCase.led,
      holds: baseCase.holds,
      contacts: [],
      changes: [],
      laws: baseCase.laws,
      gravity: ZERO,
      tolerance: baseCase.tolerance,
      interval: baseCase.interval,
      start: { type: "settled", states: baseCase.initialStates },
      most: 1e12,
    });
    assert.equal(
      settled.success,
      true,
      settled.success ? "" : settled.errors.map((e) => e.reason).join(" | "),
    );
    assert.equal(
      settled.warnings?.length ?? 0,
      0,
      (settled.warnings ?? []).map((w) => w.reason).join(" | "),
    );

    const { bottom: settledBottom, top: settledTop } = readFreeRodEndpoints(
      settled.value,
      baseCase.ref.rodLength,
    );
    for (let k: number = 0; k < 3; ++k) {
      assert.equal(
        AutoMovieGeometryTolerance.withinPosition(
          settledBottom[k]!,
          baseCase.ref.bottom[k]!,
          shortestMember,
        ),
        true,
        `free-rod bottom node ${k} exceeded 0.5% of shortest member`,
      );
      assert.equal(
        AutoMovieGeometryTolerance.withinPosition(
          settledTop[k]!,
          baseCase.ref.top[k]!,
          shortestMember,
        ),
        true,
        `free-rod top node ${k} exceeded 0.5% of shortest member`,
      );
    }

    const bCenterX: number =
      (settledBottom[0]!.x + settledBottom[1]!.x + settledBottom[2]!.x) / 3;
    const bCenterZ: number =
      (settledBottom[0]!.z + settledBottom[1]!.z + settledBottom[2]!.z) / 3;
    const tCenterX: number =
      (settledTop[0]!.x + settledTop[1]!.x + settledTop[2]!.x) / 3;
    const tCenterZ: number =
      (settledTop[0]!.z + settledTop[1]!.z + settledTop[2]!.z) / 3;
    let twistRad: number =
      AutoMovieGeometryMath.atan2(settledTop[0]!.z - tCenterZ, settledTop[0]!.x - tCenterX) -
      AutoMovieGeometryMath.atan2(settledBottom[0]!.z - bCenterZ, settledBottom[0]!.x - bCenterX);
    while (twistRad < -Math.PI) twistRad += 2 * Math.PI;
    while (twistRad > Math.PI) twistRad -= 2 * Math.PI;
    assert.ok(
      Math.abs(AutoMovieGeometryMath.degrees(twistRad) - 30) <= 0.5,
      `settled free-rod twist ${AutoMovieGeometryMath.degrees(twistRad)} deg must be within 0.5 deg of 30 deg`,
    );

    const supportReaction: IAutoMovieVector3 = readAnchorForce(settled.value, 3);
    const supportMag: number = Math.sqrt(
      supportReaction.x * supportReaction.x +
        supportReaction.y * supportReaction.y +
        supportReaction.z * supportReaction.z,
    );
    assert.ok(
      supportMag <= 0.005 * baseCase.ref.rodCompression,
      `isostatic support reaction ${supportMag} N should be near zero`,
    );

    // Dimensional scaling check (length 3, mass 5, time 2).
    const scaledCase = buildFreeTensegrity(3, 5, 2);
    const scaledResult = AutoMoviePhysicsLooseSimulation.simulate({
      bodies: scaledCase.bodies,
      led: scaledCase.led,
      holds: scaledCase.holds,
      contacts: [],
      changes: [],
      laws: scaledCase.laws,
      gravity: ZERO,
      tolerance: scaledCase.tolerance,
      interval: scaledCase.interval,
      start: { type: "settled", states: scaledCase.initialStates },
      most: 1e12,
    });
    assert.equal(
      scaledResult.success,
      true,
      scaledResult.success
        ? ""
        : scaledResult.errors.map((e) => e.reason).join(" | "),
    );
    assert.equal(scaledResult.warnings?.length ?? 0, 0);
    const scaledEnds = readFreeRodEndpoints(
      scaledResult.value,
      scaledCase.ref.rodLength,
    );
    for (let k: number = 0; k < 3; ++k) {
      assert.equal(
        AutoMovieGeometryTolerance.withinPosition(
          scaledEnds.bottom[k]!,
          {
            x: 3 * settledBottom[k]!.x,
            y: 3 * settledBottom[k]!.y,
            z: 3 * settledBottom[k]!.z,
          },
          3 * shortestMember,
        ),
        true,
        `scaled free-rod bottom node ${k} did not rescale by 3`,
      );
      assert.equal(
        AutoMovieGeometryTolerance.withinPosition(
          scaledEnds.top[k]!,
          {
            x: 3 * settledTop[k]!.x,
            y: 3 * settledTop[k]!.y,
            z: 3 * settledTop[k]!.z,
          },
          3 * shortestMember,
        ),
        true,
        `scaled free-rod top node ${k} did not rescale by 3`,
      );
    }

    // Negative control A: omitting body 2 from ISettledStart still emits a "missing" finding for body 2 only.
    const partial = AutoMoviePhysicsLooseSimulation.simulate({
      bodies: baseCase.bodies,
      led: baseCase.led,
      holds: baseCase.holds,
      contacts: [],
      changes: [],
      laws: baseCase.laws,
      gravity: ZERO,
      tolerance: baseCase.tolerance,
      interval: baseCase.interval,
      start: { type: "settled", states: baseCase.initialStates.slice(0, 2) },
      most: 1e12,
    });
    const partialMissing = [
      ...(partial.success ? [] : partial.errors),
      ...(partial.warnings ?? []),
    ].filter((f) => f.kind === "missing" && f.expected === "the state at the begin");
    assert.equal(partialMissing.length, 1);
    assert.equal(partialMissing[0]!.value, 2);

    // Negative control B: legacy start: "settled" emits "missing" for all three free bodies.
    const legacy = AutoMoviePhysicsLooseSimulation.simulate({
      bodies: baseCase.bodies,
      led: baseCase.led,
      holds: baseCase.holds,
      contacts: [],
      changes: [],
      laws: baseCase.laws,
      gravity: ZERO,
      tolerance: baseCase.tolerance,
      interval: baseCase.interval,
      start: "settled",
      most: 1e12,
    });
    const legacyMissing = [
      ...(legacy.success ? [] : legacy.errors),
      ...(legacy.warnings ?? []),
    ].filter((f) => f.kind === "missing" && f.expected === "the state at the begin");
    assert.deepEqual(
      legacyMissing.map((f) => f.value),
      [0, 1, 2],
    );

    // Negative control C: malformed states in ISettledStart report exact range/reference findings.
    const invalid = AutoMoviePhysicsLooseSimulation.simulate({
      bodies: [baseCase.bodies[0]!],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: ZERO,
      tolerance: baseCase.tolerance,
      interval: baseCase.interval,
      start: {
        type: "settled",
        states: [
          {
            part: { body: 0, link: null, loose: null },
            places: Float64Array.of(1, 2, 3, 0, 0, 0, 0),
            speeds: new Float64Array(6),
            rest: null,
            memory: new Float64Array(0),
          },
          {
            part: { body: 99, link: null, loose: null },
            places: Float64Array.of(0, 0, 0, 0, 0, 0, 1),
            speeds: new Float64Array(6),
            rest: null,
            memory: new Float64Array(0),
          },
        ],
      },
      most: 1e12,
    });
    const invalidFindings = [
      ...(invalid.success ? [] : invalid.errors),
      ...(invalid.warnings ?? []),
    ];
    assert.equal(
      invalidFindings.some(
        (f) => f.kind === "range" && f.reason.includes("four numbers are 0"),
      ),
      true,
      `expected zero-attitude range finding, got ${invalidFindings.map((f) => `${f.kind}:${f.reason}`).join(" | ")}`,
    );
    assert.equal(
      invalidFindings.some(
        (f) => f.kind === "reference" && f.reason.includes("body 99"),
      ),
      true,
      `expected unknown-part reference finding, got ${invalidFindings.map((f) => `${f.kind}:${f.reason}`).join(" | ")}`,
    );

    // Negative control D: N/2N linear-work scaling, deterministic first-wins duplicates,
    // overflowing/underflowing quaternions, nonfinite places, and full (body, loose, link) keying.
    function countStateReads(bodyCount: number): number {
      const freeBodies: AutoMoviePhysicsLooseSimulation.IBody[] = Array.from(
        { length: bodyCount },
        (_, i) => buildFreeRodBody(i, 1, 0.01, 0.5),
      );
      const rawStates: AutoMoviePhysicsLooseSimulation.IState[] = Array.from(
        { length: bodyCount },
        (_, i) => ({
          part: { body: i, link: null, loose: null },
          places: Float64Array.of(i * 2, 1, 0, 0, 0, 0, 1),
          speeds: new Float64Array(6),
          rest: null,
          memory: new Float64Array(0),
        }),
      );
      let reads: number = 0;
      const countedStates: readonly AutoMoviePhysicsLooseSimulation.IState[] =
        new Proxy(rawStates, {
          get(target, prop) {
            if (typeof prop === "string" && /^\d+$/.test(prop)) ++reads;
            const val: unknown = Reflect.get(target, prop, target);
            return typeof val === "function" ? val.bind(target) : val;
          },
        });
      const res = AutoMoviePhysicsLooseSimulation.simulate({
        bodies: freeBodies,
        led: [],
        holds: [],
        contacts: [],
        changes: [],
        laws: [],
        gravity: ZERO,
        tolerance: baseCase.tolerance,
        interval: { start: 0, end: 1 / 60 },
        start: { type: "settled", states: countedStates },
        most: 1e12,
      });
      assert.equal(res.success, true);
      assert.equal(res.warnings?.length ?? 0, 0);
      return reads;
    }
    const reads8: number = countStateReads(8);
    const reads16: number = countStateReads(16);
    assert.equal(
      reads16,
      2 * reads8,
      `ISettledStart state reads must scale linearly (2x), got N=8: ${reads8}, N=16: ${reads16}`,
    );

    // Duplicate states (first wins), extreme quaternion norms (1e200 and 1e-200),
    // nonfinite place, and mismatched link key produce exact ordered diagnostics.
    const edgeRes = AutoMoviePhysicsLooseSimulation.simulate({
      bodies: [
        buildFreeRodBody(0, 1, 0.01, 0.5),
        buildFreeRodBody(1, 1, 0.01, 0.5),
        buildFreeRodBody(2, 1, 0.01, 0.5),
      ],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: ZERO,
      tolerance: baseCase.tolerance,
      interval: { start: 0, end: 1 / 60 },
      start: {
        type: "settled",
        states: [
          // Body 0 first entry (1e200 quaternion — must normalize without overflow; first wins over duplicate).
          {
            part: { body: 0, link: null, loose: null },
            places: Float64Array.of(3, 4, 5, 0, 0, 0, 1e200),
            speeds: new Float64Array(6),
            rest: null,
            memory: new Float64Array(0),
          },
          // Body 0 duplicate (must be ignored deterministically).
          {
            part: { body: 0, link: null, loose: null },
            places: Float64Array.of(99, 99, 99, 0, 0, 0, 1),
            speeds: new Float64Array(6),
            rest: null,
            memory: new Float64Array(0),
          },
          // Body 1 tiny quaternion (1e-200 — must normalize without underflow).
          {
            part: { body: 1, link: null, loose: null },
            places: Float64Array.of(-2, 1, 0, 0, 0, 0, 1e-200),
            speeds: new Float64Array(6),
            rest: null,
            memory: new Float64Array(0),
          },
          // Body 2 nonfinite place (must emit range finding and fall back to origin).
          {
            part: { body: 2, link: null, loose: null },
            places: Float64Array.of(NaN, 0, 0, 0, 0, 0, 1),
            speeds: new Float64Array(6),
            rest: null,
            memory: new Float64Array(0),
          },
          // Mismatched link key (link: 0 instead of null) must be rejected as unknown reference.
          {
            part: { body: 0, link: 0, loose: null },
            places: Float64Array.of(0, 0, 0, 0, 0, 0, 1),
            speeds: new Float64Array(6),
            rest: null,
            memory: new Float64Array(0),
          },
        ],
      },
      most: 1e12,
    });
    const edgeFindings = [
      ...(edgeRes.success ? [] : edgeRes.errors),
      ...(edgeRes.warnings ?? []),
    ];
    assert.deepEqual(
      edgeFindings.map((f) => f.kind),
      ["range", "reference", "missing"],
      `expected ordered [range, reference, missing] findings, got ${edgeFindings.map((f) => `${f.kind}:${f.reason}`).join(" | ")}`,
    );
    const body0End = edgeRes.value.end.find((s) => s.part.body === 0)!;
    assert.ok(Math.abs(body0End.places[0]! - 3) < 1e-9);
    assert.ok(Math.abs(body0End.places[6]! - 1) < 1e-12);
    const body1End = edgeRes.value.end.find((s) => s.part.body === 1)!;
    assert.ok(Math.abs(body1End.places[0]! - -2) < 1e-9);
    assert.ok(Math.abs(body1End.places[6]! - 1) < 1e-12);
  });
});
