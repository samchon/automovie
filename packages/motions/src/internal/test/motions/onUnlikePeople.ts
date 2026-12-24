import type { IMotionFeatureCase } from "../../../executable/cases/feature/IMotionFeatureCase";
import { UNLIKE_PEOPLE } from "../people/UNLIKE_PEOPLE";

/**
 * Give the named cases to each of two people with unlike proportions, in place of
 * their first performer.
 *
 * @param cases The cases to choose from.
 * @param names The chosen cases, each of which must exist.
 * @returns One case per name and person.
 */
export function onUnlikePeople(
  cases: readonly IMotionFeatureCase[],
  names: readonly string[],
): readonly IMotionFeatureCase[] {
  return names.flatMap((name) => {
    const found: IMotionFeatureCase | undefined = cases.find((row) => row.name === name);
    if (found === undefined) throw new Error(`No case is named ${name}.`);
    const [first, ...others] = found.performers;
    return UNLIKE_PEOPLE.map((body) => ({
      ...found, name: `${name}-${body}`, performers: [{ ...first!, body }, ...others],
    }));
  });
}
