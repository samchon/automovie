import type {
  IAutoMovieErrorBase,
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

import type { IRecoverySettingRule } from "./IRecoverySettingRule";
import { settleRecoverySettings } from "./settleRecoverySettings";
import { tellRecoverySettings } from "./tellRecoverySettings";

/**
 * Run an operation whose settings lie in its input, and tell the replaced ones
 * beside its result.
 *
 * @param names The settings that the operation reads.
 * @param operate The operation on settings that all have a meaning.
 * @param own Rules in place of the common ones.
 */
export function settleRecoveryInput<
  Input extends object,
  Name extends keyof Input & string,
  T,
  Finding extends IAutoMovieErrorBase,
  Fallback,
>(
  input: Input,
  names: readonly Name[],
  operate: (settled: Input) => IAutoMovieResult<T, Finding, Fallback>,
  own?: Readonly<Partial<Record<Name, IRecoverySettingRule>>>,
): IAutoMovieResult<T, Finding | IAutoMovieRecoveryError.IAdmission, T | Fallback> {
  const found: IAutoMovieRecoveryError.IAdmission[] = [];
  const settled: Input = settleRecoverySettings(
    input,
    "$input",
    names,
    found,
    own,
  );
  return tellRecoverySettings(operate(settled), found);
}
