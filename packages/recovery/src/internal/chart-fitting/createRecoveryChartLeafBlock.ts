import type { IAutoMovieResult } from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryError,
} from "../contracts";

import type { IRecoveryChartLeafBlock } from "./IRecoveryChartLeafBlock";
import { listRecoveryChartSampleValues } from "./listRecoveryChartSampleValues";
import { streamRecoveryChartFitRows } from "./streamRecoveryChartFitRows";

/**
 * Lay the design rows and the normal block of one chart leaf.
 *
 * Nothing here reads the normalization or the control relations, so both stay good while the
 * observations of the leaf stay the same.
 *
 * @param observations All observations of the fit.
 * @param own Addresses of the observations of this leaf, in their order.
 * @returns The block, or the first refusal of a row with the address of its observation.
 */
export function createRecoveryChartLeafBlock(
  observations: IAutoMovieRecoveryChartFit.IInput["observations"],
  own: readonly number[],
): IRecoveryChartLeafBlockResult {
  const starts: Int32Array = new Int32Array(own.length + 1);
  const rows: number[] = [];
  const gram: Float64Array = new Float64Array(256);
  for (const [place, index] of own.entries()) {
    const sample: IAutoMovieRecoveryChartFit.IInput["observations"][number] = observations[index]!;
    for (const result of streamRecoveryChartFitRows(sample, `$input.observations[${index}]`)) {
      if (!result.success) return { success: false, at: index, refusal: result };
      const { coefficients, targetMm, mass } = result.value;
      for (let i: number = 0; i < 16; i++) {
        const weighted: number = sample.weight * coefficients[i]!;
        for (let j: number = i; j < 16; j++)
          gram[16 * i + j] = gram[16 * i + j]! + weighted * coefficients[j]!;
        rows.push(coefficients[i]!);
      }
      rows.push(targetMm[0]!, targetMm[1]!, targetMm[2]!, mass);
    }
    starts[place + 1] = rows.length / 20;
  }
  for (let i: number = 0; i < 16; i++)
    for (let j: number = 0; j < i; j++) gram[16 * i + j] = gram[16 * j + i]!;
  return {
    success: true,
    block: {
      values: listRecoveryChartSampleValues(observations, own),
      starts,
      rows: Float64Array.from(rows),
      gram,
    },
  };
}

type IRecoveryChartLeafBlockResult =
  | { readonly success: true; readonly block: IRecoveryChartLeafBlock }
  | {
      readonly success: false;
      readonly at: number;
      readonly refusal: IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission>;
    };
