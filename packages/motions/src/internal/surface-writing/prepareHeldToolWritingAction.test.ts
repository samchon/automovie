import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieMotionHumanWrite,
} from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../primitives/human/perform";
import type { AutoMovieMotionHumanHeldTool } from "../../templates/interaction/handling/AutoMovieMotionHumanHeldTool";
import { heldToolContext } from "../test/motions/heldToolContext";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { testAffordance } from "../test/motions/testAffordance";
import { prepareHeldToolWritingAction } from "./prepareHeldToolWritingAction";

/** A stroke segment that counts the reads of its point, which only the course makes. */
interface ICountedSegment extends AutoMovieMotionHumanHeldTool.IWriteSegment {
  reads: number;
}

function segment(point: IAutoMovieMotionHumanWrite.IVertex): ICountedSegment {
  return {
    reads: 0,
    get point(): IAutoMovieMotionHumanWrite.IVertex {
      ++this.reads;
      return point;
    },
    seconds: 0.3,
  };
}

function params(
  tool: string,
  side: "left" | "right",
  surface: AutoMovieMotionHumanHeldTool.IWrite["surface"],
  stroke: ICountedSegment,
  x: number,
): AutoMovieMotionHumanHeldTool.IWrite {
  return {
    tool,
    tip: "tip",
    side,
    surface,
    ready: { x: 0, y: 0.01, z: 0 },
    first: { x: 0, z: 0 },
    segments: [stroke],
    lifted: { x, y: 0.01, z: 0 },
    approach: 0.2,
    lift: 0.2,
  };
}

/**
 * A pen held in the right hand at rest, its `tip` 25 mm out of the palm, over
 * a fixed sheet of paper whose `sheet` site lies level at the pen's tip.
 */
async function desk(): Promise<{
  body: IAutoMovieMotionHumanBody;
  options: motionActionContext.IOptions;
  surface: AutoMovieMotionHumanHeldTool.IWrite["surface"];
}> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { entry }: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const wrist: IAutoMovieResolvedBone =
    body.poseResolution.prepareBones(["rightHand"]).map(entry.pose)[AutoMovieCoreBoneIndex.rightHand]!;
  const carried: IAutoMovieRigidTransform = {
    position: { x: 0, y: -0.025, z: 0 },
    rotation: AutoMovieCoreQuaternion.identity(),
  };
  const held: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareCompose({
    position: wrist.worldPosition,
    rotation: wrist.worldRotation,
  })(carried);
  const pen: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "pen",
    { affordances: [testAffordance("tip", "socket", { x: 0, y: 0, z: 0 })] },
    held,
  );
  const paper: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "paper",
    { affordances: [testAffordance("sheet", "surface", { x: 0, y: 0, z: 0 })] },
    { position: held.position, rotation: AutoMovieCoreQuaternion.identity(), fixed: true },
  );
  return {
    body,
    options: {
      posture: entry.posture,
      holds: { right: pen.subject },
      carried: { right: carried },
      props: [pen, paper],
    },
    surface: { type: "site", entity: paper.subject, site: "sheet" },
  };
}

describe("prepareHeldToolWritingAction", (): void => {
  test("writes the held pen's course on a separate stationary sheet", async (): Promise<void> => {
    const { body, options, surface } = await desk();
    const stroke: ICountedSegment = segment({ x: 0.01, z: 0 });
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareHeldToolWritingAction(
      motionActionContext(body, params("pen", "right", surface, stroke, 0.01), options),
    ));
    assert.equal(plan.family, "write");
    assert.equal(plan.decisive, "strokeStart");
    assert.deepEqual(
      plan.holds.map(({ prop, side, start }: IAutoMovieMotionHumanPreparedHold): [string, IAutoMovieMotionHumanPreparedHold["side"], number] => [prop, side, start]),
      [["pen", "right", 0]],
      "the right hand keeps the pen from the start",
    );
    assert.deepEqual(
      plan.inputs.find(({ name }: IAutoMovieMotionHumanPreparedInput): boolean => name === "trace.right")?.target,
      surface,
      "the tip traces in the sheet's frame",
    );
    assert.equal(stroke.reads, 1, "the course reads the stroke once the pen is held");
  });

  test("stops at a refused carry without the write family or the course", async (): Promise<void> => {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    const stroke: ICountedSegment = segment({ x: 0.01, z: 0 });
    const prepared: ReturnType<typeof prepareHeldToolWritingAction> = prepareHeldToolWritingAction(
      fixture.context<AutoMovieMotionHumanHeldTool.IWrite>(
        params("tool", "left", { type: "site", entity: "tool", site: "tip" }, stroke, 0.01),
      ),
    );
    assert.equal(readMotionFinding(prepared).value, "tool");
    assert.ok(!prepared.success);
    assert.equal(prepared.errors.length, 1, "only the carry refusal is reported");
    assert.ok(prepared.value !== null, "the entered base and refused carry remain as the prefix");
    assert.equal(prepared.value.family, undefined);
    assert.equal(prepared.warnings, undefined);
    assert.ok(!prepared.value.inputs.some(({ name }: IAutoMovieMotionHumanPreparedInput): boolean => name.startsWith("trace.")));
    assert.equal(stroke.reads, 0, "the course is never built");
  });

  test("keeps the write family when the course itself is refused", async (): Promise<void> => {
    const { body, options, surface } = await desk();
    const stroke: ICountedSegment = segment({ x: 2, z: 0 });
    const prepared: ReturnType<typeof prepareHeldToolWritingAction> = prepareHeldToolWritingAction(
      motionActionContext(body, params("pen", "right", surface, stroke, 2), options),
    );
    assert.match(readMotionFinding(prepared).axis, /^keys\[\d+\]\.rightArm\.point$/);
    assert.ok(prepared.value !== null, "the held prefix remains under the refused course");
    assert.equal(prepared.value.family, "write");
    assert.equal(prepared.value.decisive, undefined);
    assert.ok(!prepared.value.inputs.some(({ name }: IAutoMovieMotionHumanPreparedInput): boolean => name.startsWith("trace.")));
    assert.equal(stroke.reads, 1, "the refused course was built from the stroke");
  });
});
