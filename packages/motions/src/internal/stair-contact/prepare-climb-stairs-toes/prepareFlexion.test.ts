import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { walkLegDorsal } from "../../locomotion/walkLegDorsal";
import { prepareFlexion } from "./prepareFlexion";

describe("prepare-climb-stairs-toes/prepareFlexion", () => {
  test("selects the print's rocker when planted and the swinging rocker when print is absent", () => {
    const seen: [string, number][] = [];
    const placement = {
      ankle: { x: 0, y: 0.1, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const hip = { x: 0, y: 0.9, z: 0 };
    const flexion = prepareFlexion({
      prints: [
        (_hip, dorsal) => {
          seen.push(["print0", dorsal]);
          return { placement, flexion: 12 };
        },
        (_hip, dorsal) => {
          seen.push(["print1", dorsal]);
          return { placement, flexion: 18 };
        },
      ],
      swinging: () => (_hip, dorsal) => {
        seen.push(["swing", dorsal]);
        return { placement, flexion: 25 };
      },
    });
    assert.equal(flexion({ placement, print: 1 }, hip, 0.4), 18);
    assert.equal(flexion({ placement, print: undefined }, hip, 0.2), 25);
    assert.equal(seen[0]![0], "print1");
    assert.ok(Math.abs(seen[0]![1] - walkLegDorsal(0.4)) < 1e-12);
    assert.equal(seen[1]![0], "swing");
    assert.ok(Math.abs(seen[1]![1] - walkLegDorsal(0.2)) < 1e-12);
  });
});
