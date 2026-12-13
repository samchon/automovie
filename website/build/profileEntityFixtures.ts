import { animalFixtures } from "./profile-entities/animals";
import { machineFixtures } from "./profile-entities/machines";
import { propFixtures } from "./profile-entities/props";
import type { ProfileEntityFactory } from "./profile-entities/plan";

export { ProfileEntityRefusal, type IProfileEntityPlan } from "./profile-entities/plan";

/** SDK studies for laws without a standalone Gallery composition. */
export function profileEntityFixtures(): ReadonlyMap<string, ProfileEntityFactory> {
  const fixtures: Map<string, ProfileEntityFactory> = new Map();
  for (const group of [animalFixtures, machineFixtures, propFixtures])
    for (const [name, prepare] of Object.entries(group)) {
      if (fixtures.has(name)) throw new Error("Duplicate entity fixture " + name);
      fixtures.set(name, prepare);
    }
  return fixtures;
}
