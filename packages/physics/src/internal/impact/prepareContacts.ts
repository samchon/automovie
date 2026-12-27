import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IFinding } from "../findings/IFinding";
import type { IImpactContact } from "./IImpactContact";
import type { IImpactSystem } from "./IImpactSystem";
import type { IImpactTouch } from "./IImpactTouch";
import { STILL } from "./STILL";
import { prepareContact } from "./prepareContact";
import { readSliding } from "./readSliding";
import { tellImpact } from "./tellImpact";

/**
 * Mobility below which a direction is held, as a share of the one without joins: half
 * way in bits between rounding and a true mobility.
 */
const HELD: number = 1 / 1_099_511_627_776;

/** What a freedom does at its bound: it stops there and gives nothing back. */
const BOUND: Pick<AutoMoviePhysicsImpact.IResponse, "friction" | "restitution" | "stated"> = {
  friction: 0,
  restitution: 0,
  stated: true,
};

/**
 * Prepare every touch and bound that can change a speed.
 *
 * A pair that passes, and one of which no side answers, is left out. So is one whose sides
 * are held to each other along the normal, because no push between them changes a speed.
 *
 * Where both arrive with a slip the friction of a touch that slides counts, and that of one that
 * holds where they arrive without one.
 *
 * @param whole All rows without the joins.
 * @param system The free rows while the joins hold.
 * @param touches The touches, whose rows come first.
 * @param indices Original row numbers.
 * @param tell Records a finding at the original row.
 */
export function prepareContacts(
  whole: IImpactSystem,
  { rows, inverse, speeds, scales }: IImpactSystem,
  touches: readonly IImpactTouch[],
  indices: readonly number[],
  tell: (index: number, finding: IFinding) => void,
): readonly IImpactContact[] {
  const free: number = rows.length;
  const contacts: IImpactContact[] = [];
  for (let row: number = 0, count: number = 1; row < free; row += count) {
    const touch: IImpactTouch | undefined = touches[Math.floor(row / 3)];
    const original: number = indices[row]!;
    count = touch ? 3 : 1;
    const response = touch ? touch.source.response : BOUND;
    let greatest: number = 0;
    for (let at: number = 0; at < count; ++at)
      greatest =
        Math.max(greatest, whole.inverse[(row + at) * (whole.rows.length + 1)]);
    const movable = greatest > 0;
    if (!response || !movable) continue;

    const block: Float64Array = new Float64Array(count * count);
    for (let i: number = 0; i < count; ++i)
      for (let k: number = 0; k < count; ++k)
        block[i * count +
        k] = inverse[(row +
        i) * free +
        row +
        k];
    const skew: boolean = block.some(
      (value, at) => Math.abs(value - block[(at % count) * count + Math.floor(at / count)]) > STILL * greatest,
    );
    if (skew)
      tell(original, tellImpact(
        ["touches", original / 3], "conflict", original / 3, "A side that answers all touches and joins of one pair, or none",
        `The bodies of touch ${original / 3} answer it on one side and are held to each other on both, so its push does not come back along the same line. It is resolved with the mean of both ways.`,
        "Let both sides answer the touch, or let the join go at this second.",
      ));
    const slips: boolean = count > 1 &&
      [row + 1, row + 2].some(
        (across) => Math.abs(speeds[across]) > STILL * scales[across],
      );
    const contact: IImpactContact = prepareContact(
      row,
      block,
      HELD * greatest,
      slips ? { ...response, friction: readSliding(response) } : response,
    );
    if (contact.normal > 0) contacts.push(contact);
    else if (speeds[row] < -STILL * scales[row])
      tell(original, tellImpact(
        touch ? ["touches", original / 3] : [], "conflict", touch ? original / 3 : null, "Two sides that can part",
        `What holds the sides of ${touch ? `touch ${original / 3}` : "a joint at its bound"} drives them into each other, and no push between them can change it. The hold wins, and they go into each other.`,
        "Let the join go in the direction of the touch, or let the pair pass.",
      ));
  }
  return contacts;
}
