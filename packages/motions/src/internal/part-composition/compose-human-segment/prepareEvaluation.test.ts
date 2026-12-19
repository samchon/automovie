import { nclose } from "@automovie/config";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { preparedMotion } from "../../test/motions/preparedMotion";
import { prepareEvaluation } from "./prepareEvaluation";

test("selects active frame consumers before reading one partner at their shared delay", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const actor: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const times: number[] = [];
  const demands: AutoMovieHumanoidBone[][] = [];
  const partner: IAutoMovieMotionHumanPerformerReader = {
    body,
    dominance: actor.dominance,
    root: (): never => assert.fail("A link does not request a separate root"),
    prepareBones: (requested): ((t: number) => IAutoMovieResolvedBones) => {
      assert.ok(requested);
      demands.push([...requested]);
      const rig: ReturnType<typeof body.poseResolution.prepareBones> =
        body.poseResolution.prepareBones(requested);
      return (t: number): IAutoMovieResolvedBones => {
        times.push(t);
        const { pose } = actor.entry;
        return rig.map({
          ...pose,
          root: { ...pose.root!, translation: { x: t, y: 0, z: 1 } },
        });
      };
    },
  };
  const context: IAutoMovieMotionHumanActionContext = {
    ...actor,
    performer: (name: string): IAutoMovieMotionHumanPerformerReader => {
      assert.equal(name, "partner");
      return partner;
    },
  };
  function aim(bone: AutoMovieHumanoidBone, source: number): IAutoMovieMotionHumanPreparedAim {
    return {
      type: "aim", start: 0, end: 1, source, input: String(source),
      axis: { x: 0, y: 0, z: 1 }, chain: [{ bone, weight: 1 }],
    };
  }
  const motion: IAutoMovieMotionHumanPrepared = {
    ...preparedMotion.of([aim("head", 0), aim("rightUpperArm", 1)]),
    inputs: [
      { name: "0", delay: 0.125, target: { type: "link", entity: "partner", link: "leftHand" } },
      { name: "1", delay: 0.125, target: { type: "link", entity: "partner", link: "rightHand" } },
      { name: "2", target: { type: "link", entity: "unused", link: "head" } },
    ],
  };
  const read: ReturnType<typeof prepareEvaluation> = prepareEvaluation(
    { subject: context.subject, context, still: true }, body, motion, undefined,
  );
  read(0.5, ["root"], undefined);
  read(1, undefined, undefined);
  assert.equal(times.length, 0);
  assert.equal(demands.length, 0);
  read(0.75, undefined, undefined);
  read(0.25, ["head"], undefined);
  read(0.75, undefined, undefined);
  assert.deepEqual(demands, [["leftHand", "rightHand"], ["leftHand"]]);
  assert.equal(times.length, 3);
  for (const [i, expected] of [0.625, 0.125, 0.625].entries())
    assert.ok(nclose(times[i]!, expected, 1e-12));
});
