import { AutoMovieEngineKinematics } from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type { IAutoMovieHumanCanonicalBody } from "@automovie/interface";

import type { IHumanFixture } from "../../engine/fixtures/IHumanFixture";
import type { IMotionHumanPerson } from "../../people/IMotionHumanPerson";
import { MOTION_HUMAN_PEOPLE } from "../../people/MOTION_HUMAN_PEOPLE";

/**
 * A canonical person's rig, profile, measure and surfaces.
 *
 * Prepare each person's geometry once from the typed population parameters.
 * Each call copies the fixture so a test can modify its input independently.
 *
 * @param name The canonical person.
 * @returns The person's fixture.
 */
export async function humanFixture(
  name: humanFixture.Name,
): Promise<IHumanFixture> {
  return structuredClone(prepareFixture(name));
}

/** Companion types, people and inputs of {@link humanFixture}. */
export namespace humanFixture {
  /**
   * A person of the motion sweep (`MOTION_HUMAN_PEOPLE`): any of its 14
   * bodies, so a regression that shows only on one body can be tested on it.
   */
  export type Name = keyof typeof MOTION_HUMAN_PEOPLE;

  /**
   * The canonical people in fixture order: the average man (1.75 m) and the
   * smallest woman of the sweep (`f-small`, 1.48 m and 38 kg), the two bodies
   * most tests read.
   */
  export const NAMES: readonly Name[] = ["m-average", "f-small"];

  /**
   * Copy only the inputs needed to construct a motion body.
   *
   * @param name The canonical person.
   * @returns An independent rig, profile and anthropometry.
   */
  export function rig(
    name: Name,
  ): Pick<IHumanFixture, "skeleton" | "profile" | "anthropometry"> {
    const { skeleton, profile, anthropometry } = prepareFixture(name);
    return structuredClone({ skeleton, profile, anthropometry });
  }
}

const fixtures: Map<humanFixture.Name, IHumanFixture> = new Map();

function prepareFixture(name: humanFixture.Name): IHumanFixture {
  const cached: IHumanFixture | undefined = fixtures.get(name);
  if (cached !== undefined) return cached;

  const person: IMotionHumanPerson = MOTION_HUMAN_PEOPLE[name];
  const prepared: IAutoMovieHumanCanonicalBody.IBody =
    AutoMovieHumanCanonicalBody.prepare(person.params, {
      mass: person.mass,
      id: name,
    });
  const { measure, surfaces } =
    AutoMovieEngineKinematics.measureAutoMovieHumanoidBodyWithSurfaces(
      prepared.skeleton,
      prepared.profile,
    );
  // Keep the same hull input as the recorded fixtures. Readers can derive
  // the convex faces from their authored points when they need them.
  for (const segment of prepared.profile.segments)
    for (const shape of segment.shapes)
      if (shape.kind === "hull") delete shape.hull;

  const fixture: IHumanFixture = {
    name,
    mass: person.mass,
    skeleton: prepared.skeleton,
    profile: prepared.profile,
    anthropometry: prepared.anthropometry,
    measure,
    surfaces,
  };
  fixtures.set(name, fixture);
  return fixture;
}
