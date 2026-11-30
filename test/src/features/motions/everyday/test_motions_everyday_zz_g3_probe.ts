import type { IAutoMovieMotionHumanRest } from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { look } from "../../../../../packages/motions/src/everyday/internal/look";
import { rest } from "../../../../../packages/motions/src/everyday/internal/rest";
import { shiftStandingWeight } from "../../../../../packages/motions/src/everyday/internal/shiftStandingWeight";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

export async function test_motions_everyday_zz_g3_probe(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const pairs: [IAutoMovieMotionHumanRest.Place, IAutoMovieMotionHumanRest.Place][] = [
    ["pocket", "hip"],
    ["crossed", "crossed"],
    ["claspedFront", "claspedFront"],
    ["claspedBehind", "claspedBehind"],
    ["behindHead", "behindHead"],
    ["chinRest", "chinRest"],
    ["chinRest", "elbowSupport"],
    ["side", "chinRest"],
  ];
  for (const [left, right] of pairs) {
    const t0 = Date.now();
    try {
      const plan = rest.plan(motionActionContext(body, { left, right, hold: 1 }));
      plan.posture(plan.duration * 0.5);
      console.log("REST", left, right, "ok", Date.now() - t0, "ms");
    } catch (e: any) {
      console.log("REST", left, right, "FAIL", Date.now() - t0, "ms", e?.axis, String(e?.reason ?? e).slice(0, 220));
    }
  }
  const context = motionActionContext(body, { by: 0.04 });
  const plan = shiftStandingWeight.plan(context);
  const stand = AutoMovieMotionHumanBase.stand(context, {
    phases: AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "all", length: 3, fixed: true }],
    }),
  });
  for (const s of [0, 0.4, 0.8, plan.duration])
    console.log("SHIFT", s, JSON.stringify(plan.posture(s).root), JSON.stringify(stand.posture(s).root));
  const lp = look.plan(
    motionActionContext(
      body,
      { target: { kind: "point", at: { x: 2, y: 1.6, z: 0 }, frame: "world" }, cue: "seen" },
      { seed: "look" },
    ),
  );
  console.log("LOOK", lp.duration, JSON.stringify(lp.events.map((e) => [e.name, e.share * lp.duration])));
}
