import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { during } from "../../../internal/statement/during";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionLegs } from "./AutoMovieMotionLegs";

useStageCompiler();

const { actOf, secondOf, span } = checkVaried;
const GROUND = placeBox({ id: "ground", half: { x: 8, y: 0.5, z: 6 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
const TRIPODS = { foot0: 0, foot1: 0.5, foot2: 0.5, foot3: 0, foot4: 0, foot5: 0.5 } as const;

describe("Legged gaits under a manner", (): void => {
  test("a manner draws the period of a legged gait, and a pass advances by its stride", (): void => {
    checkVaried({
      seconds: 3.5, props: [GROUND],
      body: (who) => placeWalker({ id: who, legs: 6, height: 0.52, speed: 0.05, x: who === "named" ? 0 : 4 }),
      numbers: { period: { ...span(2, "begin", "end", 1.5), per: "body" } },
      cut: ["begin", "end", "foot0", 1 / 12],
      act: (who, { period }, stop) => {
        const end = { type: "instant" as const, id: `${actOf(who)}/end` };
        const kept = { type: "kept" as const, at: end };
        return [
          AutoMovieMotionLegs.go({
            ...stop, id: actOf(who), from: STAGE_START, body: who, trunk: onPart(who),
            feet: TRIPODS, passes: 1, stride: { x: 0, z: 0.1 }, period, duty: 0.75, lift: 0.02, sinks: 0.03, near: 0.015,
          }),
          // Keep the first tripod on the ground after this body finishes so it stays supported while the second tripod completes its end clearance.
          ...(["foot0", "foot3", "foot4"] as const).map((foot) => ({
            type: "relation" as const,
            id: `${who}-rest-${foot}`,
            during: during(end, null),
            meet: "surfaces" as const,
            a: onPart("ground", "top"),
            b: onPart(who, foot),
            hold: { x: kept, y: ZERO, z: kept, turnX: OPEN, turnY: OPEN, turnZ: OPEN },
          })),
        ];
      },
      holds: (played, who) => {
        const end = secondOf(played, who, "end");
        const first = ["foot0", "foot3", "foot4"];
        const other = ["foot1", "foot2", "foot5"];
        const all = [...first, ...other].sort();
        assertActJoins(played, who, [null, ...all], [`${actOf(who)}/end`]);
        // The late tripod stays down through half a period. The early one lands at a quarter.
        const feet = (phase: number) => {
          const sample = played.reader.read({ second: end * phase / 1.5, side: "right" });
          return Array.from(sample.relations).flatMap((index) => {
            const { b } = played.motion.relations[index]!;
            assert.equal(b.type, "fixed");
            const owner = played.motion.bodies[b.body]!;
            return owner.id === who ? [owner.rig.rig.sites?.[b.site]?.id] : [];
          }).sort();
        };
        assert.deepEqual(feet(0.125), other);
        assert.deepEqual(feet(0.375), all);
        assert.deepEqual(feet(0.625), first);
        assert.deepEqual(feet(0.875), all);
        assert.deepEqual(feet(1.25), all);
        const start = played.frame(who, "foot0", 0).position;
        const landed = played.frame(who, "foot0", end).position;
        // Half way through its 0.75-pass stand the trunk is over foot0 as at rest, so in 1 pass foot0 advances (1 - 0.375) * stride = 0.0625 m and the trunk 1.5 * stride = 0.15 m.
        assertNear(landed.z - start.z, 0.0625, `${who} foot0 advances 0.625 stride`, 0.003);
        assertNear(landed.x - start.x, 0, `${who} stays straight`, 0.003);
        assertNear(played.frame(who, null, end).position.z - played.frame(who, null, 0).position.z, 0.15, `${who} trunk advances 1.5 strides`, 0.02);
      },
    });
  });
});
