import type {
  IAutoMovieAuditEncodedPresentationExpected,
  IAutoMovieAuditEncodedPresentationProbe,
} from "@automovie/interface";

import { compareEncodedPresentation } from "./compareEncodedPresentation";

/**
 * Check an encoded delivery's probe against its order.
 *
 * The file must hold the ordered streams and no other, each of the ordered
 * format, starting at zero and lasting the ordered duration in its own clock,
 * so sound padding passes only as far as the order allows it. The audit cannot
 * establish listening or picture quality.
 *
 * @param probe FFprobe `-show_streams -of json` output, parsed.
 * @param expected The order.
 * @throws When the file differs from its order, naming every difference.
 */
export function auditEncodedPresentation(
  probe: IAutoMovieAuditEncodedPresentationProbe,
  expected: IAutoMovieAuditEncodedPresentationExpected,
): void {
  const differences: IAutoMovieAuditEncodedPresentationExpected.IDifference[] =
    compareEncodedPresentation(probe, expected);
  if (differences.length > 0)
    throw new Error(
      `Encoded presentation differs from its order: ${differences
        .map((one: IAutoMovieAuditEncodedPresentationExpected.IDifference): string =>
          `${one.path} expected ${one.expected}, observed ${one.observed}`)
        .join("; ")}.`,
    );
}
