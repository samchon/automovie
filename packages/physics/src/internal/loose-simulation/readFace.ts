import { DRAG } from "../influence/DRAG";
import type { ILooseCase } from "./ILooseCase";

/**
 * Read how strongly a stream pushes a loose part that it meets squarely, as a multiple of `½ density speed² area`.
 *
 * What nobody states is assumed, which is told once for each part.
 *
 * @param matter Number of the part among those of the request.
 */
export function readFace(
  { report, matters }: Pick<ILooseCase, "report" | "matters">,
  matter: number,
): number {
  const { part, declared } = matters[matter];
  const stated: number | undefined = declared.type === "sheet"
    ? declared.face
    : undefined;
  if (stated === undefined && report.once(`face/${matter}`))
    report.tell("missing", [part.body, part.loose!, DRAG], "the push of a stream that meets it squarely", `Nobody states how strongly a stream pushes ${declared.type} "${declared.id}" of body ${part.body}. ${DRAG} times half of the density times the squared speed and the area is taken.`, "State `face` of the sheet, where a trial tells another number.");
  return stated ?? DRAG;
}
