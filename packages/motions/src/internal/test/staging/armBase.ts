import type { IAutoMovieStagingBody } from "@automovie/interface";
import assert from "node:assert/strict";

import { at } from "../../statement/at";
import { onPart } from "../../statement/onPart";
import type { IPlayedActs } from "./IPlayedActs";
import { STAGE_START } from "./STAGE_START";
import { assertNear } from "./assertNear";
import { placeBox } from "./placeBox";
import { rotatedBy } from "./rotatedBy";

/** A weighted base flush with the bottom of a reacher's post at the origin. */
export function armBase(act: string, id: string = "one", base: "weighted" | "solid" = "weighted") {
  return {
    mount(arm: IAutoMovieStagingBody): IAutoMovieStagingBody {
      const { rig } = arm;
      assert.ok(rig.type === "rig" && rig.links[0]?.id === "post" && arm.id === id);
      const [post, ...others] = rig.links;
      // A light post on a uniform plate. The arms already have their own masses.
      const centre = { x: 0, y: -0.05, z: 0 };
      const half = { x: 0.25, y: 0.05, z: 0.25 };
      // A solid steel machine bed takes the reaction of repeated strokes.
      const mass = base === "solid" ? 7850 * 8 * half.x * half.y * half.z : 10;
      const plate = placeBox({ id: "base", half, mass, at: centre });
      assert.ok(plate.rig.type === "rig" && plate.rig.links[0]?.mass);
      return {
        ...arm,
        rig: {
          ...rig,
          links: [{
            ...post!, mass: { ...plate.rig.links[0].mass, centre },
            solids: [...(post!.solids ?? []), {
              kind: "box", id: "base", material: "steel", halfExtents: half,
              transform: { position: centre, rotation: rotatedBy("x", 0) },
            }],
          }, ...others],
          sites: [...(rig.sites ?? []), {
            id: "sole", material: "steel",
            on: { type: "link", id: "post", frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: rotatedBy("z", 180) } },
            surface: { type: "patch", outline: [{ x: -0.25, z: -0.25 }, { x: 0.25, z: -0.25 }, { x: 0.25, z: 0.25 }, { x: -0.25, z: 0.25 }] },
          }],
        },
      };
    },
    floor: placeBox({ id: "floor", half: { x: 1, y: 0.1, z: 1 }, mass: null, at: { x: 0, y: -0.2, z: 0 } }),
    bearing: { type: "on" as const, on: onPart("floor", "top"), end: onPart(id, "sole"), since: STAGE_START, until: at(act + "/end") },
    balanced: [id],
    check(played: IPlayedActs): void {
      const path = act + "/balance";
      const row = played.report.statements.find(({ statement }) => statement.path.join("/") === path);
      assert.ok(row && row.answers.length > 0, path);
      let through = played.second(act + "/begin");
      for (const { interval, outcome } of row.answers) {
        assert.equal(outcome.type, "met", path + " " + JSON.stringify({ interval, outcome }));
        assert.ok(interval.start <= through, path);
        through = Math.max(through, interval.end);
      }
      assertNear(through, played.second(act + "/end"), path + " through return", 1e-6);
      for (const second of [0, through / 2, through]) {
        assertNear(played.frame(id, "sole", second).position.y, -0.1, path + " base on floor");
      }
    },
  };
}
