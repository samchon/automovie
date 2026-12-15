import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanKick,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanWeapon,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { STRIKING_DISCIPLINE } from "../STRIKING_DISCIPLINE";
import { strikeAccuracy } from "../strikeAccuracy";
import { planKick } from "./planKick";

test("a declared kick accuracy selects the outcome, aim and sole impact event", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const bag: IAutoMovieMotionHumanProp = {
    subject: "bag",
    frame: { position: { x: 0, y: 0, z: 0.8 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {
      mark: {
        point: { x: 0, y: body.measure.hipHeight, z: 0 },
        normal: { x: 0, y: 0, z: -1 },
      },
    },
  };
  const cases: readonly [
    IAutoMovieMotionHumanKick.IParams["accuracy"],
    IAutoMovieMotionHumanWeapon.IOutcome["type"],
    string,
  ][] = [
    [undefined, "land", "contact"],
    ["hit", "land", "contact"],
    ["graze", "graze", "contact"],
    ["miss", "miss", "passed"],
    [{ x: 0.02, y: 0, z: -0.03 }, "land", "contact"],
  ];
  for (const [accuracy, type, event] of cases) {
    const params: IAutoMovieMotionHumanKick.IParams = {
      technique: "round",
      at: { kind: "prop", subject: "bag", point: "mark" },
      ...(accuracy === undefined ? {} : { accuracy }),
    };
    const selected: ReturnType<typeof strikeAccuracy> = strikeAccuracy(params);
    assert.equal(selected.outcome.type, type);
    if (selected.outcome.type === "miss") assert.ok(nclose(selected.outcome.clearance, 0.15));
    if (typeof accuracy === "object") {
      assert.ok(selected.aim !== undefined);
      assert.ok(nclose(selected.aim.x, 0.02) && nclose(selected.aim.z, -0.03));
    } else assert.equal(selected.aim, undefined);
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKick.IParams> = {
      ...motionActionContext(body, params, { props: [bag] }),
      discipline: STRIKING_DISCIPLINE,
    };
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanAuthoring.prepareResult(context, requireMotionValue(planKick(context))),
    );
    const impact: IAutoMovieMotionEvent | undefined = plan.events.find(
      (cue: IAutoMovieMotionEvent): boolean => cue.name === "impact",
    );
    assert.ok(impact !== undefined);
    const events: readonly IAutoMovieMotionEvent[] = plan.events.filter(
      (cue: IAutoMovieMotionEvent): boolean => cue.name === "passed" || cue.name === "contact",
    );
    assert.equal(events.length, 1, type);
    assert.equal(events[0]!.name, event);
    assert.ok(nclose(events[0]!.time, impact.time));
  }
});
