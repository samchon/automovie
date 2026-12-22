import {
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotations,
  AutoMovieGeometrySolidVector as Solid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple as Triple,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IFreeFlightInertiaSample } from "./IFreeFlightInertiaSample";
import type { IFreeFlightRotationRecord } from "./IFreeFlightRotationRecord";
import type { IFreeFlightTurnProps } from "./IFreeFlightTurnProps";
import { integrateFreeFlightRotation } from "./integrateFreeFlightRotation";

const ZERO: Vector = { x: 0, y: 0, z: 0 };
const TURN: number = 2 * Math.PI;

/** Runge-Kutta steps per second, one per frame at the fastest film rate. */
const STEPS: number = 60;

/**
 * Turn a body in free flight by the one angular momentum that takes it through
 * the declared turn while it changes its declared shape.
 *
 * Nothing in the air can give the body angular momentum, so one constant vector
 * decides its attitude at every instant. A body that starts and ends in one
 * shape is a boundary value problem on the rotation group with a solution in
 * every case: the turn of least action between two attitudes. Its linearization
 * about a body that does not turn, `integral(I^-1) L = turn + integral(I^-1 h)`,
 * is exact for a body whose inertia is the same about every axis, and starts
 * Newton steps with the integrator's own tangents. What the last step leaves,
 * below what film shows, turns at a constant rate over the whole flight, so the
 * body always touches down in the declared attitude.
 *
 * @returns The attitudes relative to the one at release, one record per step.
 */
export function prepareFreeFlightTurn({
  knots,
  shape,
  turn,
}: IFreeFlightTurnProps): readonly IFreeFlightRotationRecord[] {
  const axes: Rotation = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    turn.type === "count" && turn.axis === "sagittal" ? 90 : 0,
  );
  const [across, long, along]: Vector[] = [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ].map((axis: Vector): Vector => Q.rotateVector(axes, axis));
  const directions: readonly Vector[] = [across!, long!, along!];
  const arrival: Rotation =
    turn.type === "count"
      ? Q.multiply(
          Q.prepareAxisAngle(across!)(turn.somersaults * 360),
          Q.prepareAxisAngle(long!)(turn.twists * 360),
        )
      : turn.rotation;
  const goal: Vector =
    turn.type === "count"
      ? V.addScaled(
          V.scale(across!, turn.somersaults * TURN),
          long!,
          turn.twists * TURN,
        )
      : Rotations.rotationVectorLog(turn.rotation);

  const table: { time: number; shape: IFreeFlightInertiaSample }[] = [];
  for (let i: number = 1; i < knots.length; ++i) {
    const from: number = knots[i - 1]!;
    const to: number = knots[i]!;
    const count: number = 2 * Math.ceil((to - from) * STEPS);
    for (let j: number = i === 1 ? 0 : 1; j <= count; ++j) {
      const time: number = j === count ? to : from + (to - from) * (j / count);
      table.push({ time, shape: shape(time) });
    }
  }

  // Simpson's rule over I^-1 and I^-1 h.
  const sums: Vector[] = [ZERO, ZERO, ZERO, ZERO];
  for (let i: number = 0; i + 2 < table.length; i += 2) {
    const sixth: number = (table[i + 2]!.time - table[i]!.time) / 6;
    for (let k: number = 0; k <= 2; ++k) {
      const body: IFreeFlightInertiaSample = table[i + k]!.shape;
      for (let j: number = 0; j < 4; ++j)
        sums[j] = V.addScaled(
          sums[j]!,
          body.solve(directions[j] ?? body.relative),
          k === 1 ? 4 * sixth : sixth,
        );
    }
  }
  const start: Triple = Solid.solve3(
    triple(sums[0]!),
    triple(sums[1]!),
    triple(sums[2]!),
    triple(V.add(goal, sums[3]!)),
  )!;

  function fly(momentum: readonly number[]) {
    const result = integrateFreeFlightRotation(
      table,
      axes,
      directions,
      directions.reduce(
        (sum: Vector, axis: Vector, i: number): Vector =>
          V.addScaled(sum, axis, momentum[i]!),
        ZERO,
      ),
    );
    if (turn.type === "count") {
      const [a, b, c] = result.jacobian;
      return {
        records: result.records,
        residual: [
          result.pitch - turn.somersaults * TURN,
          result.tilt,
          result.twist - turn.twists * TURN,
        ],
        jacobian: [0, 1, 2].map((row) => [a![row]!, b![row]!, c![row]!]),
      };
    }
    const miss: Vector = Rotations.rotationVectorLog(
      Q.multiply(Q.inverse(arrival), result.records.at(-1)!.q),
    );
    const [a, b, c]: Vector[] = result.tangent.map(
      (rate: Vector): Vector => missRate(miss, rate),
    );
    return {
      records: result.records,
      residual: triple(miss),
      jacobian: [
        [a!.x, b!.x, c!.x],
        [a!.y, b!.y, c!.y],
        [a!.z, b!.z, c!.z],
      ],
    };
  }

  const tolerance: number = Tolerance.FILM_REFINEMENT_ANGLE * Q.DEG2RAD;
  let last = fly(start);
  let at: readonly number[] = start;
  function read(momentum: readonly number[]): ReturnType<typeof fly> {
    if (momentum.some((value, i) => value !== at[i])) {
      last = fly(momentum);
      at = [...momentum];
    }
    return last;
  }
  const solved = K.prepareDescendDigitTasks(3, (momentum) => [...momentum])({
    start,
    read(momentum) {
      const { residual, jacobian } = read(momentum);
      return { primary: [...residual], secondary: [], jacobian: () => jacobian };
    },
    tolerance: () => tolerance,
    // Momentum is hundreds of kg m^2/s and its tangents are inverse inertias.
    minDiagonal: 1e-12,
    maxIterations: 50,
    skipFinalJacobian: true,
    admitted: (_, { primary }) =>
      Math.hypot(...primary) <=
      tolerance * Math.sqrt(Math.sqrt(Number.EPSILON)),
  });
  const { records } = read(solved.values);

  const from: number = records[0]!.time;
  const final: IFreeFlightRotationRecord = records.at(-1)!;
  const rest: Vector = Rotations.rotationVectorLog(
    Q.multiply(Q.inverse(final.q), arrival),
  );
  const rate: number = 1 / (final.time - from);
  return records.map(
    (record: IFreeFlightRotationRecord): IFreeFlightRotationRecord => {
      const q: Rotation = Q.normalize(
        Q.multiply(
          record.q,
          Q.fromAxisAngleVector(V.scale(rest, (record.time - from) * rate)),
        ),
      );
      return {
        ...record,
        q,
        spin: V.addScaled(record.spin, Q.rotateVector(q, rest), rate),
      };
    },
  );
}

/**
 * How the rotation vector `r` changes while the body turns by `rate` in its own
 * frame, the inverse right Jacobian of the exponential map (Solà et al., A micro
 * Lie theory for state estimation in robotics, 2018, equation 144).
 */
function missRate(r: Vector, rate: Vector): Vector {
  const second: number = Rotations.rotationJacobianInverseCoefficient(
    V.length(r),
  );
  const turned: Vector = V.cross(r, rate);
  return V.addScaled(V.addScaled(rate, turned, 1 / 2), V.cross(r, turned), second);
}

function triple({ x, y, z }: Vector): Triple {
  return [x, y, z];
}
