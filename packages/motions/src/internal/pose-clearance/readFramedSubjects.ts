import type { IFramedSubjects } from "./IFramedSubjects";
import type { IHumanClearanceFramedReader } from "./IHumanClearanceFramedReader";

export function readFramedSubjects(
  framed: readonly (IHumanClearanceFramedReader | undefined)[],
  film: number,
): IFramedSubjects {
  return framed.map((frame) => frame?.read(film));
}
