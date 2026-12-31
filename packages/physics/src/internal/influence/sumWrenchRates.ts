import type { IWrenchRates } from "./IWrenchRates";
import { stillRates } from "./stillRates";

/**
 * Sum the bounds of what links receive.
 *
 * @param links Numbers of the links, each once.
 * @param write Adds to the sums by the number of the link, which begin at nothing.
 * @returns The sums in the order of the links.
 */
export function sumWrenchRates(
  links: readonly number[],
  write: (sums: Map<number, IWrenchRates>) => void,
): readonly IWrenchRates[] {
  const sums: Map<number, IWrenchRates> = new Map(
    links.map((link) => [link, { force: stillRates(0), moment: stillRates(0) }]),
  );
  write(sums);
  return links.map((link) => sums.get(link)!);
}
