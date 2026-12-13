import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanVerdicts,
} from "../../index";
import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import { humanFootHeading } from "../foot-support/humanFootHeading";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import type { IWalkFootEnd } from "./IWalkFootEnd";
import { prepareWalkFootSwing } from "./prepareWalkFootSwing";

test("a soft walking landing keeps the authored heading through the swing", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  for (const side of ["left", "right"] as const) {
    const from: IWalkFootEnd = {
      ankle: { x: side === "left" ? 0.1 : -0.1, y: body.measure.ankleHeight, z: 0 },
      rotation: HumanFootRotation(0, 0),
      toes: 0,
    };
    const walk: ReturnType<typeof prepareWalkFootSwing> = prepareWalkFootSwing(body, side, {
      from,
      to: { ...from, ankle: { ...from.ankle, z: 0.6 } },
      velocity: { x: 0, y: 0, z: 0 },
      end: 0.4,
      lift: 0.06,
      settles: true,
      impact: false,
    });
    for (const at of [1, 0, 0.5, 0.25, 0.75, 0.5]) {
      const heading: number = humanFootHeading(walk(at).placement.rotation);
      assert.ok(nclose(heading, 0, 1e-10), `${side} at ${at} turned ${heading} degrees`);
    }
  }
});

test("a running closing swing lands without 240 Hz heel skate", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const perf = AutoMovieMotionHumanPerformance.prepare({
    seed: "noncontact cut controls",
    performers: [
      {
        subject: "actor",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: AutoMovieMotionHumanChain.subject("actor")
      .play({
        name: "brace",
        anchor: "before",
        template: AutoMovieMotionHumanEveryday.brace,
        params: { hold: 2 },
      })
      .until({ type: "share", ratio: 0.5 })
      .play({
        name: "run",
        anchor: "after",
        template: AutoMovieMotionHumanGait.run,
        params: { to: { x: 0, y: 0, z: 4 } },
      }).node,
  });
  assert.ok(perf.success);
  assert.deepEqual(AutoMovieMotionHumanVerdicts.read(perf.value, 240).findings, []);
});
