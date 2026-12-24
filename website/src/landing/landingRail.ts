/**
 * Choose the cards of the landing page's rail.
 *
 * The dev server can start before a bake or beside takes the source no longer
 * holds, so it leaves out a motion without a take. An exported page shows
 * every motion it names.
 *
 * @param names The motions the rail names, each once, in its order.
 * @param baked The motions with a current baked take, by name.
 * @param exported Whether the page is exported for visitors.
 * @returns The motions with a take, in the rail's order.
 * @throws When a motion is named twice, or an exported page's motion has no take.
 */
export function landingRail(
  names: readonly string[],
  baked: Readonly<Record<string, unknown>>,
  exported: boolean,
): string[] {
  const twice: string | undefined = names.find(
    (name: string, index: number): boolean => names.indexOf(name) !== index,
  );
  if (twice !== undefined) throw new Error(`The landing rail names ${twice} twice`);
  const missing: string[] = names.filter(
    (name: string): boolean => baked[name] === undefined,
  );
  if (exported && missing.length > 0)
    throw new Error(`The landing rail names motions without a baked take: ${missing.join(", ")}`);
  return names.filter((name: string): boolean => baked[name] !== undefined);
}
