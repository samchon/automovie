import { joinInspectionPath } from "./joinInspectionPath";

/** The generator's member address survives parent grouping, chunking and tier switches. */
export function instanceSlotPath(id: string, slot: number): string {
  return joinInspectionPath(id, `slot/${slot}`);
}
