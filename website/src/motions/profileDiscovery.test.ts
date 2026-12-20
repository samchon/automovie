import { ArchetypeRegistry } from "@automovie/gallery";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { profileHumanPlans } from "../../build/profile-human";
import { profileFixtures } from "../../build/profileFixtures";

test("profile discovery builds no extra props for the gun crew or table setting", () => {
  const build = vi.spyOn(ArchetypeRegistry, "build");
  try {
    const fixtures = profileFixtures();
    const plans = profileHumanPlans();
    assert.equal(build.mock.calls.length, 0);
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
