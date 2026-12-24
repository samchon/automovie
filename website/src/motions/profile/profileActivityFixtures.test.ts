import type { IPlaygroundComposition } from "@automovie/gallery";
import { PlaygroundPerformance } from "@automovie/gallery/compute";
import assert from "node:assert/strict";
import { test } from "vitest";

import { profileHumanFixtures } from "./human";
import { profileActingFixtures } from "./profileActingFixtures";
import { profileActivityFixtures } from "./profileActivityFixtures";
import { profileFixtures } from "./profileFixtures";

const tables: ReadonlyMap<string, IPlaygroundComposition>[] = [
  profileFixtures(), profileActingFixtures(), profileActivityFixtures(), profileHumanFixtures(),
];
for (const table of tables)
  for (const [name, composition] of table)
    test("fixture:" + name + " prepares with default projection", () => {
      const prepared = PlaygroundPerformance.prepare(composition);
      assert.ok(
        prepared.success,
        prepared.success ? undefined : JSON.stringify(prepared.errors),
      );
      assert.ok(prepared.value.performance.interval.end > 0);
    });
