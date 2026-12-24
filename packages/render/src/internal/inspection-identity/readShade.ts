import { PASS_ID } from "../render-passes/PASS_ID";
import { RENDER_PASSES } from "../render-passes/RENDER_PASSES";

/**
 * Read the pass a request draws in, the first of the table without a text.
 *
 * Which passes a subject has is known where its scene is, so an unknown id is
 * refused there, with the ids there are.
 *
 * @throws When the text is no id at all.
 */
export function readShade(text: string | null | undefined): string {
  if (text === undefined || text === null) return RENDER_PASSES[0]!.id;
  if (!PASS_ID.test(text))
    throw new Error(`Inspection shade "${text}" is not the name of a pass`);
  return text;
}
