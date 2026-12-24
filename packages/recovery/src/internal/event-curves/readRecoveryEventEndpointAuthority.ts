import type { IAutoMovieRecoveryEventCurvePiece } from "@automovie/interface";

import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import { readRecoveryEventCurveControls } from "./readRecoveryEventCurveControls";
import { readRecoveryFullParentControls } from "./readRecoveryFullParentControls";
import { sameRecoveryCurvePoint } from "./sameRecoveryCurvePoint";

/**
 * Resolve the chosen oriented occurrence endpoint to its exact native P0 or
 * P3 identity.
 */
export function readRecoveryEventEndpointAuthority(
  piece: IAutoMovieRecoveryEventCurvePiece,
  endpoint: 0 | 1,
): string | null {
  const parameter: number =
    endpoint === 0 ? piece.source.start : piece.source.end;
  if (parameter < 0 || parameter > 1)
    throw new RecoveryRefusal(
      "invalid-input",
      "An occurrence endpoint needs a normalized native parameter",
    );
  if (parameter !== 0 && parameter !== 1) return null;
  const index: 0 | 1 = parameter === 0 ? 0 : 1;
  const name: string = piece.source.endpointAuthorities[index];
  if (
    !name ||
    !sameRecoveryCurvePoint(
      readRecoveryEventCurveControls(piece)[endpoint === 0 ? 0 : 3],
      readRecoveryFullParentControls(piece.source)[index === 0 ? 0 : 3],
    )
  )
    throw new RecoveryRefusal(
      "conflict",
      "A native endpoint name requires its exact original coefficient",
    );
  return name;
}
