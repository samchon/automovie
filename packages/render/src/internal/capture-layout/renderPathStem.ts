import { WINDOWS_RESERVED_NAMES } from "./WINDOWS_RESERVED_NAMES";

/**
 * A file-system-safe stem for a render target's default frame directory and
 * output video name, always exactly one path component.
 *
 * Every run of characters outside `A-Z a-z 0-9 _ . -` becomes one `_`, which
 * also replaces every space, and trailing dots are removed because Windows
 * strips them when it writes a name. An empty result, including `.` and `..`,
 * becomes `render`, so `renders/<stem>` can never name the parent directory. A
 * stem whose first dot-separated segment is a Windows device name, such as
 * `con` or `nul.mp4`, gains a leading `_`. Distinct targets may share a stem,
 * such as `a/b` and `a_b`; callers that need distinct paths must keep their
 * targets distinct after this mapping.
 */
export function renderPathStem(target: string): string {
  const cleaned: string = target
    .replace(/[^A-Za-z0-9_.-]+/g, "_")
    .replace(/\.+$/, "");
  if (cleaned.length === 0) return "render";
  const base: string = cleaned.split(".")[0]!.toLowerCase();
  return WINDOWS_RESERVED_NAMES.has(base) ? `_${cleaned}` : cleaned;
}
