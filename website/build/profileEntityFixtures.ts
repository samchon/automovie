import { animalFixtures } from "./profile-entities/animals";
import { compositionFixtures } from "./profile-entities/composition";
import { equineFixtures } from "./profile-entities/equine";
import { garmentFixtures } from "./profile-entities/garments";
import { machineFixtures } from "./profile-entities/machines";
import { propFixtures } from "./profile-entities/props";
import type { ProfileEntityFactory } from "./profile-entities/plan";

export { ProfileEntityRefusal, type IProfileEntityPlan } from "./profile-entities/plan";

/** SDK studies keyed by public law, with an optional colon and rig identifier. */
export function profileEntityFixtures(): ReadonlyMap<string, ProfileEntityFactory> {
  const fixtures: Map<string, ProfileEntityFactory> = new Map();
  for (const group of [
    animalFixtures,
    compositionFixtures,
    equineFixtures,
    garmentFixtures,
    machineFixtures,
    propFixtures,
  ])
    for (const [name, prepare] of Object.entries(group)) {
      if (fixtures.has(name)) throw new Error("Duplicate entity fixture " + name);
      fixtures.set(name, prepare);
    }
  return fixtures;
}
