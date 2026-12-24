import type {
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentLayer,
  IAutoMovieGarmentLevel,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieRenderGarment } from "../../film";
import { createTestProduction } from "../test/engine/createTestProduction";

test("reads each certified level's garments on demand and bounds them by the full cloth", (): void => {
  const played: IAutoMoviePerformanceReader =
    createTestProduction([{ shot: "a", duration: 1 }]).performance("play-0").value!;
  const finish: IAutoMovieGarmentLayer["finish"] = {
    id: "wool", baseColor: { r: 1, g: 1, b: 1, a: 1, hex: null }, metallic: 0, roughness: 1,
  };
  const history: IAutoMovieGarmentHistory = {
    subject: "coat", item: "coat", cut: "m", material: "wool", start: 0, end: 8, sample: () => null,
  };
  const opened: string[] = [];
  const levels: readonly IAutoMovieGarmentLevel[] = [
    {
      id: "full", drift: 0, certificates: {},
      performance: () => {
        opened.push("full");
        return {
          ...played,
          soft: (prop, { filmSecond }) => {
            assert.equal(prop, "coat");
            return { success: true, value: [filmSecond, 0, 0] };
          },
          garment: (request) => {
            assert.deepEqual(request, { subject: "coat", item: "coat", cut: "m", material: "wool" });
            return { success: true, value: history };
          },
        };
      },
    },
    {
      id: "0.04", drift: 0.01, certificates: {},
      performance: () => {
        opened.push("0.04");
        return played;
      },
    },
  ];
  const garments: AutoMovieRenderGarment.IWearerProps["garments"] = [{ subject: "coat", item: "coat", cut: "m", finish }];
  const worn = AutoMovieRenderGarment.wearer({ actor: "hero", priority: true, garments, levels });
  assert.deepEqual([worn.actor, worn.priority], ["hero", true]);
  assert.deepEqual(worn.levels.map(({ id, drift }) => [id, drift]), [["full", 0], ["0.04", 0.01]]);
  assert.deepEqual(opened, []);
  assert.deepEqual(worn.positions(0.25), [[0.25, 0, 0]]);
  assert.deepEqual(worn.levels[0]!.layers(), [{ history, finish }]);
  assert.deepEqual(opened, ["full", "full"]);
  // The retained test performance wears nothing.
  const told: string[] = [];
  const tell = (garment: string, reason: string): void => void told.push(`${garment}: ${reason}`);
  assert.deepEqual(worn.levels[1]!.layers(tell), []);
  assert.deepEqual(AutoMovieRenderGarment.wearer({ actor: "hero", garments, levels: levels.slice(1) }).positions(0.25, tell), []);
  assert.equal(told.length, 2);
  assert.match(told[0]!, /^coat: it has no cloth at the level "0.04"/u);
  assert.match(told[1]!, /^coat: it has no cloth at 0.25 s/u);
  const bare = AutoMovieRenderGarment.wearer({ actor: "hero", garments, levels: [] });
  assert.deepEqual([bare.levels, bare.positions(0)], [[], []]);
});
