import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartFitRows,
  IAutoMovieRecoveryError,
} from "../contracts";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { computeRecoveryCubicBasis } from "./computeRecoveryCubicBasis";

/**
 * Stream one position row and its optional two physical-gradient rows. Signed
 * derivative Bernstein weights are linear observations of coefficients, not
 * additional point positions. Physical operators already contain the leaf
 * parameter scales and the declared millimetre exchange length. No derivative
 * target is restricted to the position enclosure. Row mass is measured in the
 * same arithmetic so a solver can translate position coordinates without
 * subtracting its origin from an unscaled derivative target.
 * An invalid position or direction yields a refusal and ends the stream.
 * Previously yielded rows and their target references stay unchanged.
 */
export function* streamRecoveryChartFitRows(
  sample: IAutoMovieRecoveryChartFitRows.ISample,
  path: string = "$input",
): Generator<IAutoMovieResult<IAutoMovieRecoveryChartFitRows.IRow, IAutoMovieRecoveryError.IAdmission, null>, void, void> {
  function refuse(
    location: string,
    value: unknown,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    return refuseRecoveryAdmission(
      location,
      value,
      "A finite unit-chart position row or a representable nonzero tangent observation.",
      reason,
      "Correct the correspondence or express its derivative in representable units.",
    );
  }
  if (!(sample.u >= 0 && sample.u <= 1 && sample.v >= 0 && sample.v <= 1)) {
    yield refuse(path, sample, "Unit-chart position observations are required");
    return;
  }
  const u: number[] = computeRecoveryCubicBasis(sample.u),
    v: number[] = computeRecoveryCubicBasis(sample.v);
  const u0: number = u[0]!,
    u1: number = u[1]!,
    u2: number = u[2]!,
    u3: number = u[3]!;
  const position: number[] = new Array<number>(16);
  let posMass: number = 0;
  for (let j: number = 0; j < 4; j++) {
    const vj: number = v[j]!;
    const base: number = 4 * j;
    const p0: number = u0 * vj;
    const p1: number = u1 * vj;
    const p2: number = u2 * vj;
    const p3: number = u3 * vj;
    position[base] = p0;
    position[base + 1] = p1;
    position[base + 2] = p2;
    position[base + 3] = p3;
    posMass += p0 + p1 + p2 + p3;
  }
  yield {
    success: true,
    value: {
      kind: "position",
      coefficients: position,
      targetMm: sample.pointMm,
      mass: posMass,
    },
  };
  if (sample.physicalJet) {
    const directionsPath: string = `${path}.physicalJet.directions`;
    if (sample.physicalJet.directions.length !== 2) {
      yield refuse(
        directionsPath,
        sample.physicalJet.directions,
        "A physical tangent frame requires exactly two directional observations",
      );
      return;
    }
    const omU: number = 1 - sample.u;
    const du0: number = -3 * omU * omU;
    const du1: number = 3 * omU * (1 - 3 * sample.u);
    const du2: number = 3 * sample.u * (2 - 3 * sample.u);
    const du3: number = 3 * sample.u * sample.u;
    const omV: number = 1 - sample.v;
    const dv: readonly [number, number, number, number] = [
      -3 * omV * omV,
      3 * omV * (1 - 3 * sample.v),
      3 * sample.v * (2 - 3 * sample.v),
      3 * sample.v * sample.v,
    ];
    for (let index: number = 0; index < 2; index++) {
      const direction = sample.physicalJet.directions[index]!;
      const ddu: number = direction.du;
      const ddv: number = direction.dv;
      if (ddu === 0 && ddv === 0) {
        yield refuse(
          `${directionsPath}[${index}]`,
          direction,
          "Nonzero physical directional operators are required",
        );
        return;
      }
      const coefficients: number[] = new Array<number>(16);
      let mass: number = 0;
      let anyInf: boolean = false;
      let anyNonZero: boolean = false;
      for (let j: number = 0; j < 4; j++) {
        const vj: number = v[j]!;
        const dvj: number = dv[j]!;
        const base: number = 4 * j;
        const c0: number = ddu * du0 * vj + ddv * u0 * dvj;
        const c1: number = ddu * du1 * vj + ddv * u1 * dvj;
        const c2: number = ddu * du2 * vj + ddv * u2 * dvj;
        const c3: number = ddu * du3 * vj + ddv * u3 * dvj;
        coefficients[base] = c0;
        coefficients[base + 1] = c1;
        coefficients[base + 2] = c2;
        coefficients[base + 3] = c3;
        mass += c0 + c1 + c2 + c3;
        if (
          Math.abs(c0) === Infinity ||
          Math.abs(c1) === Infinity ||
          Math.abs(c2) === Infinity ||
          Math.abs(c3) === Infinity
        )
          anyInf = true;
        if (c0 !== 0 || c1 !== 0 || c2 !== 0 || c3 !== 0) anyNonZero = true;
      }
      // Detects arithmetic overflow in the directional operator weights.
      if (Math.abs(mass) === Infinity || anyInf || !anyNonZero) {
        yield refuse(
          `${directionsPath}[${index}]`,
          direction,
          "The physical directional operator is not representable",
        );
        return;
      }
      yield {
        success: true,
        value: {
          kind: "physical-gradient",
          coefficients,
          targetMm: direction.targetMm,
          mass,
        },
      };
    }
  }
}
