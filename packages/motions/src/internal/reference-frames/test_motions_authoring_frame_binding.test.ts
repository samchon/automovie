import {
  AutoMovieArchetypeDeck,
  AutoMovieArchetypeSnowboard,
} from "../../../../archetypes/src/index";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanFrame as Frame,
  AutoMovieMotionHumanObject as MotionObject,
} from "@automovie/motions";
import { assert } from "../../../../../test/src/support/unit";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { nclose } from "../../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../../test/src/features/internal/vclose";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Read the stock board's paired sites and query its chosen biting edge.
 *
 * Scenarios:
 * 1. A moving rolled board's pads follow its placement and the staggered
 *    ankles select a distinct pad for each foot.
 * 2. The low edge is on the snow, the high one is clear and the height
 *    tolerance distinguishes a nearby and a distant snow plane.
 * 3. A missing board or binding site returns its typed failure.
 */
export async function test_motions_authoring_frame_binding(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const board = AutoMovieArchetypeSnowboard.create();
  const position = (film: number): IAutoMovieVector3 => ({
    x: film,
    y: 0.0625,
    z: 0,
  });
  const rotation = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
    30,
  );
  const prop: IAutoMovieMotionHumanProp = MotionObject.prop(
    "board",
    board,
    {
      type: "rigid",
      position: position(0),
      rotation,
    },
    (t) => ({ type: "rigid", position: position(t), rotation }),
  );
  const deck: IAutoMovieMotionHumanProp = MotionObject.prop(
    "deck",
    AutoMovieArchetypeDeck.create({ length: 2, beam: 1.4 }),
    { at: { x: 0, y: 0, z: 0 }, yaw: 0, fixed: true },
  );
  const base = motionActionContext(
    body,
    {},
    { offset: 4, props: [prop, deck] },
  );
  const feet = base.entry.feet;
  const context: IAutoMovieMotionHumanActionContext = {
    ...base,
    entry: {
      ...base.entry,
      feet: {
        left: { ...feet.left, ankle: { ...feet.left.ankle, z: 0.2 } },
        right: { ...feet.right, ankle: { ...feet.right.ankle, z: -0.2 } },
      },
    },
  };
  const left = Frame.prepareAt(context, {
    target: { type: "site", entity: "board", site: "rearBinding" },
  });
  const right = Frame.prepareAt(context, {
    target: { type: "site", entity: "board", site: "frontBinding" },
  });
  const low = Frame.prepareBoardEdge(context, {
    board: "board",
    edge: "rightEdge",
  });
  const high = Frame.prepareBoardEdge(context, {
    board: "board",
    edge: "leftEdge",
  });
  const bindings = Frame.prepareBinding(context, { board: "board" });
  for (const time of [0, 0.5, 1]) {
    const shown = AutoMovieMotionHumanRefusal.unwrap(bindings(time));
    assert.ok(
      vclose(shown.left.position, left(time).position) &&
    vclose(shown.right.position, right(time).position) &&
    nclose(shown.left.position.z - shown.right.position.z, 0.53) &&
    vclose(AutoMovieEngineQuaternion.rotateVector(shown.left.rotation, UP), { x: -0.5, y: Math.sqrt(3) / 2, z: 0 }),
      `rear left and front right at ${time}`,
    );
    assert.deepEqual(low({ time, snow: 0 }), true, "low edge on snow");
    assert.deepEqual(high({ time, snow: 0.125 }), false, "higher edge off snow");
  }
  assert.deepEqual(low({ time: 1, snow: 0.019 }), true, "within two centimetres");
  assert.deepEqual(low({ time: 1, snow: 0.021 }), false, "outside two centimetres");
  for (const [boardId, kind] of [
    ["missing", "participant"],
    ["deck", "affordance"],
  ] as const) {
    const result = Frame.binding(context, { board: boardId, time: 0 });
    assert.ok(
      !result.success && result.kind === kind && result.axis === "board",
      `${kind} for ${boardId}`,
    );
  }
}
