import type {
  IAutoMovieInspectionKindStyle,
  IAutoMovieResolveInspectionColorsProps,
} from "@automovie/interface";

import { prepareInspectionPatterns } from "../inspection-identity/prepareInspectionPatterns";
import { hex } from "./hex";

/**
 * Decide the legend text and colour of every mark kind drawn in one picture, and
 * say in the text where a colour would be ambiguous.
 *
 * A kind takes the label and colour its marks carry, or the colour of the last
 * `recolor` entry whose pattern matches the kind under the path grammar. Where
 * two marks of one kind disagree on either, the first one holds and the text
 * lists what the others ask for. A kind that ends up in the colour of another
 * one or of a `reserved` use, such as the flag colour or a shade's surface
 * colour, keeps it, and the text names whose colour it shares. Kinds come in the
 * order their first mark appears.
 */
export function resolveInspectionColors(
  props: IAutoMovieResolveInspectionColorsProps,
): Map<string, IAutoMovieInspectionKindStyle> {
  const kinds: Map<string, IAutoMovieInspectionKindStyle> = new Map<
    string,
    { label: string; color: number }
  >();
  const plain: Set<string> = new Set<string>();
  const others: Map<string, Set<string>> = new Map<string, Set<string>>();
  for (const mark of props.marks) {
    if (!mark.flagged) plain.add(mark.kind);
    const known: IAutoMovieInspectionKindStyle | undefined = kinds.get(
      mark.kind,
    );
    if (known === undefined)
      kinds.set(mark.kind, { label: mark.label, color: mark.color });
    else if (known.label !== mark.label || known.color !== mark.color)
      others.set(mark.kind, (others.get(mark.kind) ?? new Set<string>())
        .add(`"${mark.label}" #${hex(mark.color)}`));
  }
  const names: ReadonlyMap<string, string> = new Map(
    [...kinds].map(([kind, { label }]): [string, string] => [
      kind,
      `"${label}"`,
    ]),
  );
  for (const [kind, asked] of others)
    kinds.get(kind)!.label += ` (also asked as ${[...asked].join(", ")})`;

  // The request's colours replace the producers' defaults, the last matching entry winning.
  for (const { pattern, color } of props.recolor) {
    const matches: ReturnType<typeof prepareInspectionPatterns> =
      prepareInspectionPatterns([pattern]);
    for (const [kind, entry] of kinds) if (matches(kind)) entry.color = color;
  }

  const owners: Map<number, string> = new Map<number, string>(
    props.reserved.map(
      (entry: { use: string; color: number }): [number, string] => [
        entry.color,
        entry.use,
      ],
    ),
  );
  for (const [kind, entry] of kinds) {
    // A fully flagged kind never draws its default or requested colour.
    if (!plain.has(kind)) continue;
    const owner: string | undefined = owners.get(entry.color);
    if (owner === undefined) owners.set(entry.color, names.get(kind)!);
    else entry.label += ` (same colour as ${owner})`;
  }
  return kinds;
}
