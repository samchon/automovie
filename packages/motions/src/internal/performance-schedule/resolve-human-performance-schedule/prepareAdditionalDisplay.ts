import type {
  IAutoMovieComposition,
  IAutoMovieMotionHumanPerformance,
} from "@automovie/interface";

/** Read whether a subject has an authored overlay or layer, including waiting ones. */
export function prepareAdditionalDisplay(
  composition: IAutoMovieComposition,
  layers: IAutoMovieMotionHumanPerformance.IInput["layers"],
): (subject: string) => boolean {
  let overlays: ReadonlySet<string> | undefined;
  function collect(node: IAutoMovieComposition, subjects: Set<string>): void {
    if (node.type === "at") collect(node.part, subjects);
    else if (node.type !== "intent") {
      for (const part of node.parts) collect(part, subjects);
    } else if (node.intent.parameters?.over === true)
      subjects.add(node.intent.subject);
  }
  return (subject: string): boolean => {
    if ((layers?.[subject]?.length ?? 0) !== 0) return true;
    if (overlays === undefined) {
      const subjects: Set<string> = new Set();
      collect(composition, subjects);
      overlays = subjects;
    }
    return overlays.has(subject);
  };
}
