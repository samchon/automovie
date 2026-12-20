import { AutoMovieCompiler, type IAutoMovieCompilerExecution } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
  IAutoMovieModelProducts,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, onTestFinished, test } from "vitest";

import { analyticHuman } from "../../../internal/test/motions/analyticHuman";
import {
  heldPose,
  humanPerformer,
  motionSession,
  readPerformance,
} from "../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/body/AutoMovieMotionHumanBody.instep.test.ts",
  line: 19,
  column: 3,
};

describe("instep sockets", () => {
  test("places each instep on the top of its foot, between ankle and hallux, facing up and mirrored across the median plane", () => {
    const work: IAutoMovieCompilerExecution[] = [];
    const compiler = new AutoMovieCompiler({ observe: (event) => work.push(event) });
    onTestFinished(() => compiler.close());
    const human: IAutoMovieHumanInput = analyticHuman({ id: "m-average", location });
    const siteOf = (site: "instepLeft" | "instepRight"): IAutoMovieModelProducts.IHumanoidSite => {
      const result = compiler.model.product(human, { type: "humanoidSite", site });
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      return result.value;
    };

    const prepared = compiler.motion.prepare(
      {
        type: "performance",
        id: "instep-standing",
        location,
        performers: [humanPerformer(location, "a", [heldPose("stand", 0.1)])],
      },
      {
        frames: [
          { type: "joint", performer: "a", path: ["leftFoot"] },
          { type: "joint", performer: "a", path: ["rightFoot"] },
          { type: "site", performer: "a", path: ["instepLeft"] },
          { type: "site", performer: "a", path: ["instepRight"] },
          { type: "site", performer: "a", path: ["ballLeft"] },
          { type: "site", performer: "a", path: ["ballRight"] },
          { type: "site", performer: "a", path: ["soleLeft"] },
          { type: "site", performer: "a", path: ["soleRight"] },
          { type: "site", performer: "a", path: ["toeLeft"] },
          { type: "site", performer: "a", path: ["toeRight"] },
        ],
      },
    );
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const frames = readPerformance(prepared.value, 0).performers[0]!.frames;
    const world = (name: string): IAutoMovieVector3 => {
      const found = frames.find((row) => row.path[0] === name);
      assert.ok(found !== undefined, `missing frame ${name}`);
      return found.world.translation;
    };

    for (const [Side, foot] of [["Left", "leftFoot"], ["Right", "rightFoot"]] as const) {
      const instep = siteOf(`instep${Side}`);
      assert.equal(instep.bone, foot);
      const at: IAutoMovieVector3 = world(`instep${Side}`);
      const ankle: IAutoMovieVector3 = world(foot);
      assert.ok(at.y > world(`ball${Side}`).y + 0.03, `${Side} instep above the ball`);
      assert.ok(at.y > world(`sole${Side}`).y + 0.03, `${Side} instep above the sole`);
      assert.ok(at.z > ankle.z && at.z < world(`toe${Side}`).z, `${Side} instep between ankle and toe`);
      assert.ok(instep.normal.y > 0.9, `${Side} instep faces up`);
      assert.ok(instep.forward.z > 0.9, `${Side} instep forward along the foot`);
    }

    work.length = 0;
    const left: IAutoMovieVector3 = siteOf("instepLeft").point;
    const right: IAutoMovieVector3 = siteOf("instepRight").point;
    assert.ok(
      nclose(left.x, -right.x, 0.005)
        && nclose(left.y, right.y, 0.005)
        && nclose(left.z, right.z, 0.005),
    );
    assert.equal(
      work.filter(({ type, name }) => type === "execute" && name === "human.humanoidSite").length,
      0,
      "repeated instep reads reuse cached humanoidSite products",
    );
    assert.ok(work.some(({ type, name }) => type === "reuse" && name === "human.humanoidSite"));
  });

  test("refuses instep sites when foot observations or plantar landmarks are absent", () => {
    const compiler = motionSession();
    const withoutObservations = analyticHuman({ id: "no-obs", location, observations: null });
    assert.equal(compiler.model.product(withoutObservations, { type: "humanoidSite", site: "instepLeft" }).success, false);

    const missingHallux = analyticHuman({
      id: "missing-hallux",
      location,
      observations: analyticHuman.observations().filter((row) => row.joint !== "leftHalluxDistal"),
    });
    assert.equal(compiler.model.product(missingHallux, { type: "humanoidSite", site: "instepLeft" }).success, false);
    assert.equal(compiler.model.product(missingHallux, { type: "humanoidSite", site: "instepRight" }).success, true);
  });
});
