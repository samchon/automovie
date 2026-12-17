import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { f1 } from "../../executable/population/human-parameters/internal/f1";
import { AutoMovieMotionHumanBody, AutoMovieMotionHumanVerdicts } from "../../index";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { standQuietKey } from "../locomotion/standQuietKey";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { planSupport } from "./planSupport";
import { prepareSupportContactOnFloors } from "./prepareSupportContactOnFloors";

test("a forward step clears the supporting thigh through the second swing key", () => {
  const human = AutoMovieHumanCanonicalBody.prepare(f1, { id: "walker", mass: 63 });
  const body = AutoMovieMotionHumanBody.create(human.skeleton, human.profile, human.anthropometry);
  const prefer = standQuietKey(body);
  const foot = (part: "leftFoot" | "rightFoot", x: number, z: number): IAutoMovieMotionHumanSupport.IContact => ({
    part,
    kind: "bear",
    target: { kind: "point", frame: "world", at: { x, y: 0, z }, normal: { x: 0, y: 1, z: 0 } },
  });
  // Preserve the actual staged floor marks after the footfall scatter.
  const right = foot("rightFoot", -0.09997649147720865, 0.1747317866224699);
  const left = foot("leftFoot", 0.09997649508031345, 0.17473179118876594);
  const land = foot("leftFoot", 0.10197590565635027, 0.3524343515441042);
  const plan = requireMotionValue(planSupport(motionActionContext(body, {
    stances: [
      { contacts: [left, right], duration: 0.26, prefer },
      { contacts: [land, right], duration: 0.42, prefer, turn: 0 },
    ],
  })));
  const resolve = prepareResolveHumanPosture(body);
  const tangle = AutoMovieMotionHumanVerdicts.prepareTangle(body);
  const feet = prepareSupportContactOnFloors(body, ["leftFoot", "rightFoot"]);
  const initial = feet(plan.posture(0))[1]!;
  for (let i = 0; i <= 90; i++) {
    const time = 0.26 + i * 0.42 / 90;
    const posture = plan.posture(time);
    const pose = body.poseResolution.resolveMap(resolve(posture).pose);
    for (const { a, b, depth } of tangle(pose))
      if (a.endsWith("UpperLeg") && b.endsWith("UpperLeg"))
        assert.ok(depth <= AutoMovieCoreFilmTolerance.SELF, `thigh overlap ${depth} m at ${time}`);
    const support = feet(posture)[1]!;
    assert.ok(Math.hypot(support.x - initial.x, support.z - initial.z) <= AutoMovieCoreFilmTolerance.SLIP);
  }
  const landed = feet(plan.posture(plan.end))[0]!;
  assert.ok(Math.hypot(landed.x - 0.10197590565635027, landed.z - 0.3524343515441042) <= AutoMovieCoreFilmTolerance.SITE);
});
