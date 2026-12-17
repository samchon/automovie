import { AutoMovieCoreBoneIndex, AutoMovieCoreQuaternion, AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanBrickPlacement } from "./prepareHumanBrickPlacement";

test("a compiled brick placement reads props only when reached and keeps the direct plan", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const identity: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieCoreQuaternion.identity(),
  };
  const tip: IAutoMovieVector3 = { x: 0.03, y: -0.015, z: 0.01 };
  const brick: IAutoMovieMotionHumanProp = {
    subject: "brick",
    frame: identity,
    points: { tip: { point: tip, normal: { x: 0, y: 1, z: 0 } } },
    affordances: [{
      id: "tip",
      kind: "surface",
      frame: { translation: tip, rotation: identity.rotation, scale: { x: 1, y: 1, z: 1 } },
      extent: null,
    }],
  };
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
    holds: { right: brick.subject },
    carried: { right: identity },
    props: [brick],
  });
  const wrist: IAutoMovieResolvedBone = body.poseResolution.prepareBones(["rightHand"])
    .map(entry.entry.pose)[AutoMovieCoreBoneIndex.rightHand]!;
  const course: AutoMovieMotionHumanTasks.ISetBrick["course"] = {
    type: "world",
    transform: {
      position: AutoMovieCoreRigidTransform.preparePoint({
        position: wrist.worldPosition, rotation: wrist.worldRotation,
      })(tip),
      rotation: identity.rotation,
    },
  };
  let reads: number = 0;
  function occurrence(
    params: AutoMovieMotionHumanTasks.ISetBrick,
  ): IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.ISetBrick> {
    return {
      ...entry,
      params,
      prop(subject: string): ReturnType<typeof entry.prop> {
        ++reads;
        return entry.prop(subject);
      },
    };
  }
  const params: AutoMovieMotionHumanTasks.ISetBrick = {
    brick: brick.subject, side: "right", beddingSite: "tip", course,
    approachSeconds: 0.5, bedSeconds: 0.25, withdrawSeconds: 0.25,
  };

  // A refused clock exits before the base and the place observe any prop.
  assert.equal(prepareHumanBrickPlacement(occurrence({ ...params, approachSeconds: -1 })).success, false);
  assert.equal(reads, 0);

  const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.ISetBrick> = occurrence(params);
  const compiled: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareHumanBrickPlacement(context));
  const work: number = reads;
  assert.ok(work > 0);
  reads = 0;
  const phases: IAutoMovieMotionHumanPhases<"approach" | "bedded" | "released" | "start" | "end"> = requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult(context, { phases: [
    { name: "approach", length: 0.5, fixed: true, event: false },
    { name: "bedded", length: 0.25, fixed: true },
    { name: "released", length: 0.25, fixed: true },
  ] }));
  const direct: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [AutoMovieMotionHumanCustody.place(context, {
      phases, prop: brick.subject, side: "right", via: "tip",
      target: { type: "rest", on: course }, freedom: { type: "fixed" },
      start: "start", time: "bedded", holdEnd: "released", end: "end",
    })],
    decisive: "bedded",
  }));
  // The compiled plan does exactly the direct work and publishes the same plan.
  assert.equal(reads, work);
  assert.deepEqual(compiled.events, direct.events);
  assert.deepEqual(compiled.contacts, direct.contacts);
  assert.equal(compiled.holds.length, direct.holds.length);
  assert.equal(compiled.decisive, direct.decisive);
  assert.equal(compiled.end, direct.end);
  assert.deepEqual(compiled.interrupts, direct.interrupts);

  // The shared plan binds each occurrence's own clock.
  const later: IAutoMovieMotionHumanPrepared = requireMotionValue(
    prepareHumanBrickPlacement(occurrence({ ...params, bedSeconds: 0.5 })),
  );
  assert.deepEqual(
    later.events
      .filter(({ name }: IAutoMovieMotionEvent): boolean => name === "bedded" || name === "released")
      .map(({ name, time }: IAutoMovieMotionEvent): readonly [string, number] => [name, time]),
    [["bedded", 0.5], ["released", 1]],
  );
});
