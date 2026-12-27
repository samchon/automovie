import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseSheet } from "./ILooseSheet";

/** Whether the triangles and the fabric of this part have been prepared. */
export function isLooseSheet(matter: ILooseMatter): matter is ILooseSheet {
  return "sheet" in matter;
}
