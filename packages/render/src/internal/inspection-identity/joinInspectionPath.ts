/**
 * A parent's path extended by one segment; the root's empty path adds no `/`.
 */
export function joinInspectionPath(parent: string, segment: string): string {
  return parent === "" ? segment : `${parent}/${segment}`;
}
