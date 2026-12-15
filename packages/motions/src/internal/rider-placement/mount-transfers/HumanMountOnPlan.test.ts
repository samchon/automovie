import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSeated,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanPerformance } from "../../../primitives/human/perform/AutoMovieMotionHumanPerformance";
import { requireArchetypeFixture } from "../../test/requireArchetypeFixture";

describe("HumanMountOnPlan", () => {
  it.each(["f-small", "m-average", "f-average"] as const)(
    "keeps the leathers fixed and the %s rider continuous at each support change",
    async (name: "f-small" | "m-average" | "f-average"): Promise<void> => {
      const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
      const horse: Extract<ReturnType<typeof AutoMovieArchetypeHorse.create>, { success: true }>["value"] =
        requireArchetypeFixture(AutoMovieArchetypeHorse.create(
          // The ride-out saddle exercises a flexed hip on the near stirrup.
          name === "f-average" ? { seat: "18in", stirrupDrop: 0.675 } : {},
        ));
      const placement: IAutoMovieMotionHumanObject.IPlacement = {
        at: { x: 0, y: 0, z: 0 },
        yaw: 90,
      };
      const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
        "horse",
        horse,
        placement,
      );
      const seat: IAutoMovieMotionHumanSeated.ISeat =
        requireMotionValue(AutoMovieMotionHumanObject.prepareSeat(
          horse,
          undefined,
          "horse",
        ))(placement);
      const performance: AutoMovieMotionHumanPerformance =
        new AutoMovieMotionHumanPerformance({
          seed: "ride-out",
          props: [prop],
          performers: [
            {
              subject: "rid",
              body,
              at: { x: 0, y: 0, z: -0.6 },
              yaw: 90,
              proficiency: { type: "level", level: "trained" },
            },
          ],
          composition: AutoMovieMotionHumanChain.subject("rid").play({
            name: "sit",
            params: { seat },
            template: AutoMovieMotionHumanEveryday.sit,
          }).node,
        });

      const stateAt: (t: number) => Record<string, number> =
        performance.state("horse");
      const atStart: Record<string, number> = stateAt(0);
      const atEnd: Record<string, number> = stateAt(performance.end);
      assert.ok(performance.end > 0, performance.errors.map(({ reason }: (typeof performance.errors)[number]): string => reason).join(", "));
      assert.ok(atStart["leftStirrupLeather"] !== undefined);
      assert.ok(atStart["rightStirrupLeather"] !== undefined);
      assert.equal(atStart["leftStirrupLeather"], atEnd["leftStirrupLeather"]);
      assert.equal(atStart["rightStirrupLeather"], atEnd["rightStirrupLeather"]);

      const motion: IAutoMovieMotionHumanPrepared = performance.segments("rid")[0]!.motion;
      const read: (t: number) => IAutoMovieResolvedBones = performance.bones("rid");
      const joins: Set<number> = new Set();
      for (const contact of motion.contacts) {
        if (contact.part !== "rightFoot" && contact.part !== "leftFoot") continue;
        if (contact.support.kind === "ground") joins.add(contact.end * motion.end);
        else joins.add(contact.start * motion.end);
      }
      for (const event of motion.events)
        if (event.name === "seatContact" || event.name === "seated")
          joins.add(event.time);
      assert.equal(joins.size, 5);
      const step: number = Math.sqrt(Number.EPSILON) * motion.end;
      const jumps: string[] = [];
      for (const t of joins) {
        const before: IAutoMovieResolvedBones = read(t - step);
        const after: IAutoMovieResolvedBones = read(t + step);
        for (const bone of ["head", "leftHand", "rightHand", "leftLowerLeg", "leftFoot", "rightLowerLeg", "rightFoot"] as const) {
          const index: number = AutoMovieCoreBoneIndex[bone];
          const gap: number = AutoMovieCoreVector3.distance(
            before[index]!.worldPosition,
            after[index]!.worldPosition,
          );
          if (gap > AutoMovieCoreFilmTolerance.SITE)
            jumps.push(`${bone} moved ${gap} m at ${t} s`);
        }
      }
      assert.deepEqual(jumps, []);
    },
  );
});
