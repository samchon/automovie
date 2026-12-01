import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

/*
 * Whether a frame target reads the acting performer's own body: one of its
 * frames names no entity, which is the acting one, or names them.
 */
export function readsOwnFrame(
  target: IAutoMovieMotionFrameTarget,
  subject: string,
): boolean {
  return target.type === "world" ? false : names(target, subject);
}

/*
 * The frame kinds that read one entity, the acting one when none is named.
 */
const ENTITY: ReadonlySet<string> = new Set([
  "root",
  "link",
  "site",
  "segment",
  "held",
  "worn",
]);

/*
 * Whether a target or a target within it names the subject's body.
 */
function names(node: object, subject: string): boolean {
  if ("type" in node && typeof node.type === "string" && ENTITY.has(node.type))
    return (
      !("entity" in node) ||
      node.entity === undefined ||
      node.entity === subject
    );
  return Object.values(node).some(
    (value: unknown): boolean =>
      typeof value === "object" && value !== null && names(value, subject),
  );
}
