import { ArchetypeRegistry, type IPlaygroundComposition } from "@automovie/gallery";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { profileActingFixtures } from "./profileActingFixtures";
import { profileActivityFixtures } from "./profileActivityFixtures";
import { profileEntityFixtures } from "./profileEntityFixtures";
import { profileFixtures } from "./profileFixtures";
import { profileHumanFixtures, profileHumanPlans } from "./human";
import { profileSportPlans } from "./profileSportPlans";

test("profile discovery builds no archetypes eagerly across any fixture or plan factory", (): void => {
  const build = vi.spyOn(ArchetypeRegistry, "build");
  try {
    const compositions: ReadonlyMap<string, IPlaygroundComposition>[] = [
      profileFixtures(), profileActingFixtures(), profileActivityFixtures(), profileHumanFixtures(),
    ];
    const plans = [profileHumanPlans(), profileSportPlans()];
    const entities = profileEntityFixtures();
    assert.equal(build.mock.calls.length, 0);
    assert.ok(entities.size > 0);
    for (const table of compositions) {
      assert.ok(table.size > 0);
      for (const [name, { performers }] of table)
        assert.ok(performers.some(({ actions }) => actions.length > 0), name + " performs nothing");
    }
    for (const table of plans) {
      assert.ok(table.size > 0);
      for (const [name, { motions, actionCount }] of table) {
        assert.ok(motions.includes(name), name + " is not among its motions");
        assert.equal(new Set(motions).size, motions.length, name + " lists a motion twice");
        assert.ok(actionCount >= motions.length, name + " counts fewer actions than motions");
      }
    }
  } finally {
    build.mockRestore();
  }
});
