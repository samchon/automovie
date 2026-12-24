import { animalFixtures } from "./entities/animals";
import { compositionFixtures } from "./entities/composition";
import { equineFixtures } from "./entities/equine";
import { garmentFixtures } from "./entities/garments";
import { machineFixtures } from "./entities/machines";
import { propFixtures } from "./entities/props";
import type { ProfileEntityFactory } from "./entities/plan";

export { ProfileEntityRefusal, type IProfileEntityPlan } from "./entities/plan";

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
