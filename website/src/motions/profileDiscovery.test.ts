import { ArchetypeRegistry } from "@automovie/gallery";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { profileActivityFixtures } from "../../build/profileActivityFixtures";
import { profileEntityFixtures } from "../../build/profileEntityFixtures";
import { profileFixtures } from "../../build/profileFixtures";
import { profileHumanFixtures, profileHumanPlans } from "../../build/profile-human";
import { profileSportPlans } from "../../build/profileSportPlans";

test("profile discovery builds no archetypes eagerly across any fixture or plan factory", (): void => {
  const build = vi.spyOn(ArchetypeRegistry, "build");
  try {
    const fixtures = profileFixtures();
    const activities = profileActivityFixtures();
    const humanFixtures = profileHumanFixtures();
    const plans = profileHumanPlans();
    const sportPlans = profileSportPlans();
    const entities = profileEntityFixtures();
    assert.equal(build.mock.calls.length, 0);
    assert.ok(activities.size > 0);
    assert.ok(humanFixtures.size > 0);
    assert.ok(sportPlans.size > 0);
    assert.ok(entities.size > 0);
    for (const name of ["sponge", "ram", "load", "prime", "point", "pullLanyard"]) {
      const gun = fixtures.get(name)?.objects?.find(({ subject }) => subject === "gun");
      assert.equal(gun?.params?.recoil, 1.6);
    }
    assert.deepEqual(plans.get("cutWithKnifeAndFork")?.motions, ["pickUp", "cutWithKnifeAndFork"]);
    assert.equal(plans.get("cutWithKnifeAndFork")?.actionCount, 3);
  } finally {
    build.mockRestore();
  }
});
