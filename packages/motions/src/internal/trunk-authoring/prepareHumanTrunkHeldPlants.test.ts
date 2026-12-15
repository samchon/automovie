import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareHumanTrunkHeldPlants } from "./prepareHumanTrunkHeldPlants";

describe("prepareHumanTrunkHeldPlants", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});

  test("clips and retains same-action beneath ground plants without filling step swing gaps", () => {
    const base: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
      contacts: [
        { part: "leftFoot", kind: "plant", start: 0, end: 0.1, support: { kind: "ground" } },
        { part: "leftFoot", kind: "plant", start: 0.25, end: 1, support: { kind: "ground" }, socket: "ball" },
        { part: "rightFoot", kind: "plant", start: 0, end: 0.3, support: { kind: "ground" } },
        { part: "rightFoot", kind: "plant", start: 0.45, end: 1, support: { kind: "ground" } },
      ],
    });
    const over: IAutoMovieMotionHumanActionContext =
      AutoMovieMotionHumanAuthoring.over(context, [base]);
    const held: IAutoMovieMotionHumanPreparedContact[] =
      prepareHumanTrunkHeldPlants(over, {
        legs: ["left", "right"],
        influence: { start: 0.2, end: 1.6, rise: 0.2, fall: 0.2, peak: 1 },
        end: 2,
        rolls: false,
      });
    assert.deepEqual(
      held.map(({ part, kind, start, end, socket }) => ({ part, kind, start, end, socket })),
      [
        { part: "leftFoot", kind: "plant", start: 0.25, end: 0.8, socket: "ball" },
        { part: "rightFoot", kind: "plant", start: 0.1, end: 0.3, socket: undefined },
        { part: "rightFoot", kind: "plant", start: 0.45, end: 0.8, socket: undefined },
      ],
    );
  });

  test("emits no plants over a parallel carrier or an unplanted beneath base", () => {
    const airborneBase: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
      contacts: [],
    });
    const overAirborne: IAutoMovieMotionHumanActionContext =
      AutoMovieMotionHumanAuthoring.over(context, [airborneBase]);
    assert.deepEqual(
      prepareHumanTrunkHeldPlants(overAirborne, {
        legs: ["left", "right"],
        influence: { start: 0, end: 1, rise: 0.2, fall: 0.2, peak: 1 },
        end: 1,
        rolls: false,
      }),
      [],
    );
    const overCarrier: IAutoMovieMotionHumanActionContext = {
      ...overAirborne,
      carrier: {
        end: 2,
        offset: 0,
        read: () => ({ posture: context.entry.posture, pose: context.entry.pose }),
      } as unknown as NonNullable<IAutoMovieMotionHumanActionContext["carrier"]>,
    };
    assert.deepEqual(
      prepareHumanTrunkHeldPlants(overCarrier, {
        legs: ["left", "right"],
        influence: { start: 0, end: 1, rise: 0.2, fall: 0.2, peak: 1 },
        end: 1,
        rolls: false,
      }),
      [],
    );
  });
});
