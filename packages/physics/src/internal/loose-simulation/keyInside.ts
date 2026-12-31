import type { ILooseRigid } from "./ILooseRigid";

/** Key under which a report knows that the centre of a field was within a rigid body. */
export function keyInside(
  { body, link }: Pick<ILooseRigid, "body" | "link">,
  statement: number,
): string {
  return `inside/${statement}/${body}/${link}`;
}
