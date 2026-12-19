import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanActionRow } from "../../../index";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";

interface IParams {
  kind: "a" | "b";
  count: number;
  label?: string;
}

const POSTURE: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 1, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};

function plan(): IAutoMovieMotionHumanActionPlan {
  return {
    end: 1,
    events: [],
    contacts: [],
    posture: (): IAutoMovieMotionHumanPosture => POSTURE,
  };
}

describe("AutoMovieMotionHumanActionRow.of", () => {
  test("fixes named parameters over caller input and derives the family from the owner", async (): Promise<void> => {
    const seen: object[] = [];
    const base: IAutoMovieMotionHumanActionLaw<IParams> = {
      name: "stand",
      resolve: (raw: object): IParams => {
        seen.push(raw);
        const value: IParams = raw as IParams;
        return { ...value, count: value.count + 1 };
      },
      interrupts: {},
      plan: (
        _context: IAutoMovieMotionHumanActionContext<IParams>,
      ): ReturnType<IAutoMovieMotionHumanActionLaw<IParams>["plan"]> => (
        { success: true, value: plan() }
      ),
    };
    const row = AutoMovieMotionHumanActionRow.of<IParams, "kind">("wave", base, {
      kind: "b",
    });
    assert.equal(row.name, "wave");
    assert.equal(row.family, "stand");
    assert.deepEqual(row.resolve!({ kind: "a", count: 3, label: "x" }), {
      kind: "b",
      count: 4,
      label: "x",
    });
    assert.deepEqual(seen, [{ kind: "b", count: 3, label: "x" }]);

    const body = await humanFixtureBody("m-average");
    const context = motionActionContext<Omit<IParams, "kind">>(body, {
      count: 2,
      label: "row",
    });
    const prepared = row.plan(context);
    assert.equal(prepared.success, true);
    assert.equal(prepared.success && prepared.value.end, 1);
  });

  test("carries explicit family and owner callbacks onto the row law", async () => {
    const plant: IAutoMovieMotionHumanActionLaw.IPlant = {
      prop: "pole",
      end: "tip",
      lean: 15,
    };
    const demands: readonly IAutoMovieMotionHumanActionLaw.IDemand[] = [];
    const base: IAutoMovieMotionHumanActionLaw<IParams> = {
      name: "stand",
      family: "gesture",
      interrupts: {},
      plan: (): ReturnType<IAutoMovieMotionHumanActionLaw<IParams>["plan"]> => (
        { success: true, value: plan() }
      ),
      demands: (): readonly IAutoMovieMotionHumanActionLaw.IDemand[] => demands,
      plants: (): IAutoMovieMotionHumanActionLaw.IPlant => plant,
    };
    const row = AutoMovieMotionHumanActionRow.of<IParams, "kind">("wave", base, {
      kind: "a",
    });
    assert.equal(row.family, "gesture");
    assert.deepEqual(row.resolve!({ count: 5 }), { count: 5, kind: "a" });
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext<Omit<IParams, "kind">>(body, { count: 5 });
    const grip: IAutoMovieMotionHumanActionLaw.IGrip = {
      prop: "pole",
      side: "right",
      tool: (): never => {
        throw new Error("the row test reads no tool");
      },
      posture: POSTURE,
    };
    const ahead: IAutoMovieMotionHumanActionLaw.IAhead<Omit<IParams, "kind">> = {
      subject: context.subject,
      body: context.body,
      params: context.params,
      skill: context.skill,
      prop: context.prop,
      prepareAim: context.prepareAim,
      time: 0,
      grip,
    };
    assert.equal(row.demands!(ahead), demands);
    assert.equal(row.plants!({ count: 1 }), plant);
  });
});
