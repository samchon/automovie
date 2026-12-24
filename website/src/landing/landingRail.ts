/**
 * Choose the cards of the landing page's rail.
 *
 * A motion without a take is left out and named: the bake found nothing to draw
 * for it, or the dev server started before a bake or beside takes the source no
 * longer holds.
 *
 * @param names The motions the rail names, each once, in its order.
 * @param baked The motions with a current baked take, by name.
 * @returns The motions with a take and those without one, in the rail's order.
 * @throws When a motion is named twice.
 */
export function landingRail(
  names: readonly string[],
  baked: Readonly<Record<string, unknown>>,
): landingRail.IRail {
  const twice: string | undefined = names.find(
    (name: string, index: number): boolean => names.indexOf(name) !== index,
  );
  if (twice !== undefined) throw new Error(`The landing rail names ${twice} twice`);
  return {
    shown: names.filter((name: string): boolean => baked[name] !== undefined),
    missing: names.filter((name: string): boolean => baked[name] === undefined),
  };
}

export namespace landingRail {
  /** The motions of the rail by whether they have a take. */
  export interface IRail {
    /** The cards of the rail. */
    shown: string[];

    /** The motions the rail names without a take to show. */
    missing: string[];
  }
}
