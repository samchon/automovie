import type { IAutoMovieRecoveryError } from "@automovie/interface";

import { relocateRecoveryPath } from "../operation-results/relocateRecoveryPath";

/**
 * Address findings about chosen views in the list that they were chosen from.
 *
 * @param order Place of each chosen view in the given list.
 */
export function relocateRecoveryCameraViews<Finding extends IAutoMovieRecoveryError>(
  findings: readonly Finding[],
  order: readonly number[],
): Finding[] {
  const places: Record<string, string> = Object.fromEntries(
    order.map((from: number, to: number): [string, string] => [
      `$input.views[${to}]`,
      `$input.views[${from}]`,
    ]),
  );
  return findings.map(
    (finding: Finding): Finding => ({
      ...finding,
      path: relocateRecoveryPath(finding.path, places),
    }),
  );
}
