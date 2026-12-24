import type {
  IAutoMovieRecoveryAnnularChart,
  IAutoMovieRecoveryEventCurveArc,
} from "@automovie/interface";

import {
  computeRecoveryEventCurveKnots,
} from "../event-curves/computeRecoveryEventCurveKnots";
import { createRecoveryEventLine } from "../event-curves/createRecoveryEventLine";
import {
  readRecoveryEventCurveControls,
} from "../event-curves/readRecoveryEventCurveControls";
import {
  readRecoveryEventEndpointAuthority,
} from "../event-curves/readRecoveryEventEndpointAuthority";
import { sameRecoveryCurvePoint } from "../event-curves/sameRecoveryCurvePoint";
import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";

/** Bind two named closed paths to one shared periodic seam. */
export function prepareRecoveryAnnularCompilation(
  bottom: IAutoMovieRecoveryEventCurveArc,
  top: IAutoMovieRecoveryEventCurveArc,
  id: string,
): IAutoMovieRecoveryAnnularChart {
  computeRecoveryEventCurveKnots(bottom);
  computeRecoveryEventCurveKnots(top);
  if (
    !id.trim() ||
    !sameRecoveryCurvePoint(
      readRecoveryEventCurveControls(bottom.pieces[0]!)[0],
      readRecoveryEventCurveControls(bottom.pieces.at(-1)!)[3],
    ) ||
    !sameRecoveryCurvePoint(readRecoveryEventCurveControls(top.pieces[0]!)[0], readRecoveryEventCurveControls(top.pieces.at(-1)!)[3])
  )
    throw new RecoveryRefusal(
      "invalid-input",
      "An annular chart requires named, exactly closed boundary paths",
    );
  const seam: IAutoMovieRecoveryEventCurveArc = createRecoveryEventLine(
    readRecoveryEventCurveControls(bottom.pieces[0]!)[0],
    readRecoveryEventCurveControls(top.pieces[0]!)[0],
    `${id}.periodic-seam`,
  );
  for (const [index, arc] of [
    [0, bottom],
    [1, top],
  ] as const) {
    const authority: string | null = readRecoveryEventEndpointAuthority(
      arc.pieces[0]!,
      0,
    );
    if (authority !== null)
      seam.pieces[0]!.source.endpointAuthorities[index] = authority;
  }
  return { bottom, top, left: seam, right: seam, periodic: true };
}
