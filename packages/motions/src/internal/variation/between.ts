/**
 * The values of an act between two sets of its author, such as those of a beginner and of a
 * master, each as far on its way as the others.
 *
 * It knows no set of its own and gives as many values as the sets have.
 *
 * @param share 0 for the first set and 1 for the second one.
 */
export function between<Name extends string>(
  first: Readonly<Record<Name, number>>,
  second: Readonly<Record<Name, number>>,
  share: number,
): Readonly<Record<Name, number>> {
  const names = Object.keys(first) as Name[];
  return Object.fromEntries(
    names.map((name) => [
      name,
      (1 - share) * first[name] + share * second[name],
    ]),
  ) as Record<Name, number>;
}
