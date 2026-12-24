import { refuseInfluence } from "../influence/refuseInfluence";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseStep } from "./ILooseStep";
import { LOOSE } from "./LOOSE";
import { namePart } from "./namePart";

/** Refuse a step in which two things touch whose friction nobody tells. `null` when there is none. */
export function findStranger({ cords, solids }: ILooseCase, { touches, hits, second }: ILooseStep): ReturnType<typeof refuseInfluence> | null {
  const touch = touches.find(({ pair: { rule } }) => rule.kind === "meets" && rule.friction === null);
  const hit = hits.find(({ meet: { rule } }) => rule.kind === "meets" && rule.friction === null);
  if (!touch && !hit) return null;
  const other = solids[touch ? touch.pair.solid : hit!.meet.b];
  const [part, material] = touch ? [cords[touch.pair.cord].part, cords[touch.pair.cord].cord.material] : [solids[hit!.meet.a].part, solids[hit!.meet.a].solid.material];
  return refuseInfluence(LOOSE, "missing", [other.part.body, other.part.link ?? -1], "the friction of both materials, or a stated one", `${namePart(part)} of "${material}" meets ${namePart(other.part)} of "${other.material?.id ?? "an unknown material"}" at second ${second}, and their friction is not known.`, "State the friction of both materials, or what the pair does.");
}
