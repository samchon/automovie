import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanStrikingHeld,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { readStrikingHeldProps } from "./readStrikingHeldProps";

describe("readStrikingHeldProps", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const bare: IAutoMovieMotionHumanStrikingHeld.ITool = {
    side: "right",
    tip: { x: 0, y: 0, z: 0 },
    axis: { x: 0, y: 0, z: 1 },
    edge: { x: 1, y: 0, z: 0 },
    rolls: false,
    length: 0,
    span: null,
  };

  test("returns empty holds for a bare hand and forwards the held prop hold otherwise", () => {
    assert.deepEqual(readStrikingHeldProps(context, bare), []);
    const heldTool: IAutoMovieMotionHumanStrikingHeld.ITool = {
      ...bare,
      prop: "stick",
      held: {
        side: "right",
        prop: "stick",
        grip: "power",
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        affordances: [],
      },
    };
    const holds = readStrikingHeldProps(context, heldTool);
    assert.equal(holds.length, 1);
    assert.equal(holds[0]!.prop, "stick");
    assert.equal(holds[0]!.side, "right");
  });
});
