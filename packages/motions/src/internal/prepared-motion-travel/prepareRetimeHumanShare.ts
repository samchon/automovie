import type { IHumanRetiming } from "../action-admission/IHumanRetiming";

/**
 * A ratio of the motion a part was prepared in, as the ratio of the motion it
 * now lies in that falls at the retimed second.
 */
export function prepareRetimeHumanShare({
  offset,
  scale,
  sourceEnd,
  targetEnd,
}: IHumanRetiming): (ratio: number) => number {
  return (ratio: number): number =>
    (offset + scale * ratio * sourceEnd) / targetEnd;
}
