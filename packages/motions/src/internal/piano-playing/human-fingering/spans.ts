import { max } from "./max";
import { MAX_PRAC as HUMAN_FINGERING_MAX_PRAC } from "./MAX_PRAC";
import { min } from "./min";
import { spanPoints } from "./spanPoints";

/**
 * Rules 1-3 (Stretch, Small-Span, Large-Span) on one interval played f then
 * g, right hand, the paper's Table 2; Infinity outside the practical span.
 */
export function spans(f: number, g: number, interval: number): number {
  if (
    f === g ||
    interval > max(HUMAN_FINGERING_MAX_PRAC, f, g) ||
    interval < min(HUMAN_FINGERING_MAX_PRAC, f, g)
  )
    return Infinity;
  return spanPoints(f, g, interval);
}
