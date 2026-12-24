import { escapeInspectionName } from "./escapeInspectionName";

/**
 * Write the pattern that selects the objects at one path, with everything
 * beneath them or without, and nothing else.
 *
 * `!hero` is what sits at `hero` alone and `!hero/**` also what is beneath it.
 * The empty path is the objects without a named ancestor or name, never the
 * whole scene.
 */
export function selectInspectionPath(
  path: string,
  descendants: boolean,
): string {
  return `!${escapeInspectionName(path)}${descendants ? "/**" : ""}`;
}
