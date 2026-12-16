import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPercussionStroke } from "./prepareHumanPercussionStroke";

import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { testAffordance } from "../test/motions/testAffordance";

const IDENTITY: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** A prop whose sites are its affordances, each normal along the site's +Y. */
function prop(
  subject: string,
  affordances: readonly IAutoMovieAffordance[],
  frame: IAutoMovieRigidTransform,
  fixed: boolean,
): IAutoMovieMotionHumanProp {
  const points: Record<string, IAutoMovieMotionHumanProp.IPointsEntry> = {};
  for (const { id, frame: local } of affordances)
    points[id] = {
      point: local.translation,
      normal: AutoMovieCoreQuaternion.rotateVector(local.rotation, { x: 0, y: 1, z: 0 }),
    };
  return { subject, frame, points, affordances, ...(fixed ? { fixed: true } : {}) };
}

/** A right-held stick over a fixed drum ahead of and below the hand. */
async function stage(drop: number): Promise<IAutoMovieMotionHumanActionContext> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const hand: IAutoMovieVector3 = requireMotionValue(AutoMovieMotionHumanFrame.prepareAt(motionActionContext(body, {}), {
    target: { type: "link", link: "rightHand" },
  })(0)).position;
  const drum: IAutoMovieMotionHumanProp = prop(
    "drum",
    [testAffordance("head", "surface", { x: 0, y: 0, z: 0 })],
    { position: AutoMovieCoreVector3.add(hand, { x: 0, y: -drop, z: 0.25 }), rotation: IDENTITY.rotation },
    true,
  );
  const stick: IAutoMovieMotionHumanProp = prop(
    "stick",
    [testAffordance("grip", "handle", { x: 0, y: 0, z: 0 }), testAffordance("face", "surface", { x: 0, y: 0, z: 0.3 })],
    IDENTITY,
    false,
  );
  return motionActionContext(body, {}, { holds: { right: "stick" }, carried: { right: IDENTITY }, props: [stick, drum] });
}

test("decides each stroke on its first contact and opens the recovery cut", async (): Promise<void> => {
  const action: IAutoMovieMotionHumanPrepared = requireMotionValue(
    prepareHumanPercussionStroke(await stage(0.15), "right", "stick", "drum", "head", "drum"),
  );
  assert.equal(action.decisive, "contact1");
  const [cut]: readonly IAutoMovieMotionHumanInterruptRow[] = action.interrupts.any ?? [];
  assert.equal(cut?.kind, "inertialize");
  assert.deepEqual(cut?.window, { start: "recover", end: 1 });
});

test("binds every occurrence of the shared stroke to its own clock", async (): Promise<void> => {
  const near: IAutoMovieMotionHumanPrepared = requireMotionValue(
    prepareHumanPercussionStroke(await stage(0.1), "right", "stick", "drum", "head", "drum"),
  );
  const far: IAutoMovieMotionHumanPrepared = requireMotionValue(
    prepareHumanPercussionStroke(await stage(0.3), "right", "stick", "drum", "head", "drum"),
  );
  assert.notEqual(near.end, far.end);
  assert.equal(far.decisive, "contact1");
});

test("refuses a missing drum without composing the stroke", async (): Promise<void> => {
  const result: ReturnType<typeof prepareHumanPercussionStroke> = prepareHumanPercussionStroke(await stage(0.15), "right", "stick", "absent", "head", "drum");
  assert.equal(result.success, false);
  assert.equal(result.value, null);
});
