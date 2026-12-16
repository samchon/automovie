import { requireMotionValue } from "../test/motions/requireMotionValue";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanWipe,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import type { IWipeStroke } from "./IWipeStroke";
import { composeWipe } from "./composeWipe";

describe("composeWipe", (): void => {
  async function fixture(): Promise<IFixture> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const measure: IAutoMovieMotionHumanBody["measure"] = body.measure;
    const params: IAutoMovieMotionHumanWipe.IParams = {
      on: {
        kind: "point",
        frame: "world",
        at: { x: -0.15, y: measure.shoulderHeight - measure.upperArm - 0.225, z: 0.4 },
      },
      hand: "right",
      count: 1,
    };
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWipe.IParams> =
      motionActionContext(body, params);
    const phases: IAutoMovieMotionHumanPhases<string> = requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "reach", length: 0.5, event: false },
        { name: "strokeStart", length: 1 },
        { name: "strokeEnd", length: 0.5 },
      ],
    }));
    return {
      context,
      stroke: {
        side: "right",
        phases,
        traced: prepareHumanPart({}),
        support: { kind: "ground" },
        defaults: [],
        warnings: [],
      },
    };
  }

  interface IFixture {
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWipe.IParams>;
    stroke: Omit<IWipeStroke, "transport">;
  }

  test("A blocked approach keeps the standing base without playing the unreachable stroke", async (): Promise<void> => {
    const { context, stroke }: IFixture = await fixture();
    const result: ReturnType<typeof composeWipe> = composeWipe(context, {
      ...stroke,
      traced: prepareHumanPart({ events: [{ name: "circle", time: stroke.phases.time("strokeStart") }] }),
      transport({ part, span }: IAutoMovieMotionHumanReach.ITracedGoal): ReturnType<IWipeStroke["transport"]> {
        assert.equal(span.start, 0);
        return {
          ...refuseHumanMotion({
            kind: "reach",
            axis: "approach",
            value: "rightArm",
            reason: "the path to the surface is obstructed",
            fix: "clear the approach",
          }),
          value: part,
        };
      },
    });
    assert.ok(!result.success && result.value !== null);
    assert.equal(readMotionFinding(result).axis, "approach");
    const entered: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(context, { phases: stroke.phases });
    assert.deepEqual(result.value.contacts, entered.contacts);
    assert.deepEqual(result.value.events, entered.events);
    assert.equal(result.value.decisive, undefined);
  });

  test("A wipe retains the completed contact and cues when its withdrawal is refused", async (): Promise<void> => {
    const { context, stroke }: IFixture = await fixture();
    const spans: IAutoMovieMotionHumanReach.ITracedGoal["span"][] = [];
    const result: ReturnType<typeof composeWipe> = composeWipe(context, {
      ...stroke,
      transport({ span, part }: IAutoMovieMotionHumanReach.ITracedGoal): ReturnType<IWipeStroke["transport"]> {
        spans.push(span);
        if (span.start === 0)
          return { success: true, value: prepareHumanPart({ ...part, events: [{ name: "approached", time: span.end }] }) };
        return {
          ...refuseHumanMotion({
            kind: "reach",
            axis: "withdrawal",
            value: "rightArm",
            reason: "the return from the surface is obstructed",
            fix: "clear the return path",
          }),
          value: part,
        };
      },
    });
    assert.ok(!result.success && result.value !== null);
    assert.equal(readMotionFinding(result).axis, "withdrawal");
    const plan: IAutoMovieMotionHumanPrepared = result.value;
    const start: IAutoMovieMotionEvent | undefined = plan.events.find(
      (event: IAutoMovieMotionEvent): boolean => event.name === "strokeStart",
    );
    const end: IAutoMovieMotionEvent | undefined = plan.events.find(
      (event: IAutoMovieMotionEvent): boolean => event.name === "strokeEnd",
    );
    assert.ok(start !== undefined && end !== undefined && start.time < end.time && end.time < plan.end);
    assert.ok(plan.contacts.some(({ kind, part, start: opens, end: closes }: IAutoMovieMotionHumanPreparedPart["contacts"][number]): boolean =>
      kind === "plant" && part === "rightHand" &&
      nclose(opens * plan.end, start.time) && nclose(closes * plan.end, end.time),
    ));
    assert.deepEqual(spans.map((span: IAutoMovieMotionHumanReach.ITracedGoal["span"]): readonly number[] =>
      [span.start, span.end]), [[0, start.time], [end.time, plan.end]]);
    assert.ok(plan.events.some((event: IAutoMovieMotionEvent): boolean => event.name === "approached"));
  });

  test("Stroke, approach and withdrawal warnings keep their stage order, and a blocked approach or withdrawal drops no earlier warning", async (): Promise<void> => {
    const { context, stroke }: IFixture = await fixture();
    function warning(axis: string): IAutoMovieMotionError {
      return refuseHumanMotion({
        kind: "reach", axis, value: "rightArm", reason: `the ${axis} is marginal`, fix: `review the ${axis}`,
      }).errors[0]!;
    }
    function axes(result: ReturnType<typeof composeWipe>): readonly string[] {
      return (result.warnings ?? []).map(({ axis }: IAutoMovieMotionError): string => axis);
    }
    const warned: Omit<IWipeStroke, "transport"> = { ...stroke, warnings: [warning("stroke")] };
    const completed: ReturnType<typeof composeWipe> = composeWipe(context, {
      ...warned,
      transport: ({ part, span }: IAutoMovieMotionHumanReach.ITracedGoal): ReturnType<IWipeStroke["transport"]> =>
        ({ success: true, value: part, warnings: [warning(span.start === 0 ? "approach" : "withdrawal")] }),
    });
    assert.ok(completed.success);
    assert.deepEqual(axes(completed), ["stroke", "approach", "withdrawal"]);
    const blocked: ReturnType<typeof composeWipe> = composeWipe(context, {
      ...warned,
      transport: ({ part }: IAutoMovieMotionHumanReach.ITracedGoal): ReturnType<IWipeStroke["transport"]> => ({
        ...refuseHumanMotion({
          kind: "reach", axis: "approach", value: "rightArm",
          reason: "the path to the surface is obstructed", fix: "clear the approach",
        }),
        value: part,
        warnings: [warning("approachClearance")],
      }),
    });
    assert.equal(readMotionFinding(blocked).axis, "approach");
    assert.deepEqual(axes(blocked), ["stroke", "approachClearance"]);
    const withdrawn: ReturnType<typeof composeWipe> = composeWipe(context, {
      ...warned,
      transport: ({ part, span }: IAutoMovieMotionHumanReach.ITracedGoal): ReturnType<IWipeStroke["transport"]> =>
        span.start === 0
          ? { success: true, value: part, warnings: [warning("approach")] }
          : {
              ...refuseHumanMotion({
                kind: "reach", axis: "withdrawal", value: "rightArm",
                reason: "the return from the surface is obstructed", fix: "clear the return path",
              }),
              value: part,
              warnings: [warning("withdrawalClearance")],
            },
    });
    assert.equal(readMotionFinding(withdrawn).axis, "withdrawal");
    assert.deepEqual(axes(withdrawn), ["stroke", "approach", "withdrawalClearance"]);
  });

  test("A completed wipe plays its stroke over the entered stance", async (): Promise<void> => {
    const { context, stroke }: IFixture = await fixture();
    const result: ReturnType<typeof composeWipe> = composeWipe(context, {
      ...stroke,
      transport: ({ part }: IAutoMovieMotionHumanReach.ITracedGoal): ReturnType<IWipeStroke["transport"]> =>
        ({ success: true, value: part }),
    });
    assert.ok(result.success);
    const entered: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(context, { phases: stroke.phases });
    assert.ok(entered.contacts.length > 0);
    for (const support of entered.contacts)
      assert.ok(result.value.contacts.some(({ kind, part, start, end }: IAutoMovieMotionHumanPreparedPart["contacts"][number]): boolean =>
        kind === support.kind && part === support.part && start === support.start && end === support.end,
      ), `${support.kind} ${support.part}`);
  });

  test("Each completed wipe publishes its own lift-off cuts", async (): Promise<void> => {
    const { context, stroke }: IFixture = await fixture();
    function prepare(): IAutoMovieMotionHumanPrepared {
      return requireMotionValue(composeWipe(context, {
        ...stroke,
        transport: ({ part }: IAutoMovieMotionHumanReach.ITracedGoal): ReturnType<IWipeStroke["transport"]> =>
          ({ success: true, value: part }),
      }));
    }
    const first: IAutoMovieMotionHumanPrepared = prepare();
    const second: IAutoMovieMotionHumanPrepared = prepare();
    assert.equal(first.decisive, "strokeStart");
    assert.deepEqual(Object.keys(first.interrupts).sort(), ["operate", "stand", "walk"]);
    assert.deepEqual(second.interrupts, first.interrupts);
    assert.notEqual(second.interrupts, first.interrupts);
    assert.notEqual(second.interrupts.stand, first.interrupts.stand);
    assert.notEqual(first.interrupts.stand, first.interrupts.walk);
  });
});
