import type {
  IAutoMovieInspectionPass,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import { BEAUTY_PASS } from "../render-passes/BEAUTY_PASS";
import { describeRenderPasses } from "../render-passes/describeRenderPasses";
import { refuseVideoEncoding } from "../video-rendering/refuseVideoEncoding";

/**
 * Admit the control passes drawn beside a film, preserving their requested
 * order. `offered` are the subject's passes, the built-in ones when absent.
 */
export function admitDrawControlPasses(
  passes: readonly string[],
  offered: readonly IAutoMovieInspectionPass[] = describeRenderPasses(),
): IAutoMovieResult<IAutoMovieInspectionPass[], IAutoMovieVideoEncodingError, null> {
  const admitted: IAutoMovieInspectionPass[] = [];
  for (const [index, pass] of passes.entries()) {
    const found: IAutoMovieInspectionPass | undefined = offered.find(
      ({ id }: IAutoMovieInspectionPass): boolean => id === pass,
    );
    let reason: string;
    if (found === undefined)
      reason =
        `Control pass "${pass}" is not one of ${offered.map(({ id }: IAutoMovieInspectionPass): string => id).join(", ")}`;
    else if (pass === BEAUTY_PASS.id)
      reason =
        'Control pass "beauty" is the film itself; name only the guide passes drawn beside it';
    else if (admitted.includes(found))
      reason = `Control pass "${pass}" is named twice`;
    else {
      admitted.push(found);
      continue;
    }
    return refuseVideoEncoding(
      "controls",
      `$input.controls.passes[${index}]`,
      pass,
      "A distinct guide pass beside the film.",
      reason,
      "Name each required guide pass once.",
    );
  }
  return { success: true, value: admitted };
}
