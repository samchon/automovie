import type { IClearancePair } from "./IClearancePair";
import type { IClearancePart } from "./IClearancePart";
import type { IPartBounds } from "./IPartBounds";
import { upperSum } from "./upperSum";

/**
 * Add a bound of both sides of each pair, with the bound of one part worked out once for a span.
 *
 * Many pairs share a part, and each asks for its bound when it is read, when it is judged and when
 * it is halved. All of them ask from the same link on where the parts of a body meet a stranger.
 *
 * @param bound The bound of one part, seen from a link that carries it.
 */
export function preparePartBounds(
  pairs: readonly IClearancePair[],
  bound: (part: IClearancePart, common: number) => number,
): IPartBounds {
  const parts: IClearancePart[] = [];
  const commons: number[] = [];
  const slots: Map<IClearancePart, Map<number, number>> = new Map();
  const slotOf = (part: IClearancePart, common: number): number => {
    let own: Map<number, number> | undefined = slots.get(part);
    if (own === undefined) {
      own = new Map();
      slots.set(part, own);
    }
    let slot: number | undefined = own.get(common);
    if (slot === undefined) {
      slot = parts.length;
      own.set(common, slot);
      parts.push(part);
      commons.push(common);
    }
    return slot;
  };
  const first: Int32Array = Int32Array.from(pairs, ({ a, common }) =>
    slotOf(a, common),
  );
  const second: Int32Array = Int32Array.from(pairs, ({ b, common }) =>
    slotOf(b, common),
  );
  return bind(bound);

  function bind(
    evalBound: (part: IClearancePart, common: number) => number,
  ): IPartBounds {
    const values: Float64Array = new Float64Array(parts.length);
    /** The span for which a value was worked out. */
    const spans: Uint32Array = new Uint32Array(parts.length);
    let span: number = 1;
    const read = (slot: number): number => {
      if (spans[slot] !== span) {
        values[slot] = evalBound(parts[slot]!, commons[slot]!);
        spans[slot] = span;
      }
      return values[slot]!;
    };
    return {
      of: (index) => {
        const a: number = read(first[index]!);
        const b: number = read(second[index]!);
        return a < 0 || b < 0 ? -1 : upperSum(a, b);
      },
      renew: () => {
        // Zero is the unread marker. Retire all tags before reusing one.
        if (span === 0xffff_ffff) {
          spans.fill(0);
          span = 1;
        } else ++span;
      },
      fork: (nextBound) => bind(nextBound),
    };
  }
}
