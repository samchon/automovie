import type {
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartSided,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanInstrumentStroke } from "../../../../index";

describe("AutoMovieMotionHumanInstrumentStroke", () => {
  test("beatFigure names one beat per ictus over the authored bars and mirrors the figure by hand", (): void => {
    const ictuses = [
      { inward: 0.5, up: 0.5 },
      { inward: 0, up: 1 },
      { inward: -0.5, up: 0.5 },
    ] as const;
    const figure = AutoMovieMotionHumanInstrumentStroke.beatFigure({
      baton: "baton",
      ictuses,
      bars: 2,
      bpm: 90,
    });
    assert.deepEqual(
      figure.clock.phases.map(({ name }) => name),
      ["prepare", "raised", "beat.1", "beat.2", "beat.3", "beat.4", "beat.5", "beat.6"],
    );
    const sided: IAutoMovieMotionHumanPartSided = figure.operation;
    assert.equal(sided.type, "sided");
    assert.equal(sided.by.type, "holder");
    assert.equal(sided.by.prop, "baton");
    for (const side of ["left", "right"] as const) {
      const arm = sided[side] as IAutoMovieMotionHumanPartReachArm;
      assert.equal(arm.type, "reachArm");
      assert.equal(arm.props.side, side);
      const trace = arm.props.stages[0]!;
      if (trace.type !== "trace") assert.fail(trace.type);
      assert.ok(trace.times !== undefined);
      assert.equal(trace.times.length, 7);
      assert.equal(trace.path.type, "rebound");
      if (trace.path.type === "rebound") {
        assert.equal(trace.path.points.length, 6);
        for (const [index, point] of trace.path.points.entries()) {
          const ictus = ictuses[index % ictuses.length]!;
          assert.equal(point.y, ictus.up);
          assert.equal(point.x, side === "right" ? ictus.inward : -ictus.inward);
        }
      }
    }
    assert.notDeepEqual(
      AutoMovieMotionHumanInstrumentStroke.beatFigure({
        baton: "baton",
        ictuses,
        bars: 1,
        bpm: 90,
      }).clock.phases,
      figure.clock.phases,
    );
    assert.deepEqual(
      AutoMovieMotionHumanInstrumentStroke.beatFigure({
        baton: "baton",
        ictuses,
        bars: 2,
        bpm: 90,
      }),
      figure,
    );
  });

  test("bowHair declares the right-hand draw across the authored string, hair, sounding point and clearance", (): void => {
    const string = { type: "site" as const, entity: "violin", site: "string1" };
    const down = AutoMovieMotionHumanInstrumentStroke.bowHair({
      bow: "bow",
      string,
      tilt: 18,
      sounding: -0.4,
      travel: [0.18, 0.42],
      clearance: 0.035,
    });
    assert.equal(down.type, "drawAcross");
    assert.equal(down.props.side, "right");
    assert.deepEqual(down.props.edge, { prop: "bow", from: "hairFrog", to: "hairTip" });
    assert.deepEqual(down.props.bar, string);
    assert.equal(down.props.at, -0.4);
    assert.equal(down.props.tilt, 18);
    assert.deepEqual(down.props.travel, [0.18, 0.42]);
    assert.equal(down.props.clearance, 0.035);
    assert.equal(down.props.ready, "ready");
    assert.equal(down.props.start, "contact");
    assert.equal(down.props.end, "lift");
    assert.equal(down.props.lifted, "end");
    const up = AutoMovieMotionHumanInstrumentStroke.bowHair({
      bow: "bow",
      string,
      tilt: 18,
      sounding: 0.25,
      travel: [0.42, 0.18],
      clearance: 0.05,
    });
    assert.deepEqual(up.props.travel, [0.42, 0.18]);
    assert.equal(up.props.at, 0.25);
    assert.equal(up.props.clearance, 0.05);
    const repeated: ReturnType<typeof AutoMovieMotionHumanInstrumentStroke.bowHair> =
      AutoMovieMotionHumanInstrumentStroke.bowHair({
        bow: "bow",
        string,
        tilt: 18,
        sounding: -0.4,
        travel: [0.18, 0.42],
        clearance: 0.035,
      });
    assert.deepEqual(repeated, down);
  });

  test("stickStroke times raise, ready, contact and recovery and carries the hand and raised height", (): void => {
    const surface = { type: "site" as const, entity: "drum", site: "head" };
    const right = AutoMovieMotionHumanInstrumentStroke.stickStroke({
      hand: "right",
      stick: "stick",
      surface,
      height: 0.18,
    });
    assert.deepEqual(
      right.clock.phases.map(({ name }) => name),
      ["raise", "ready", "contact1", "recover"],
    );
    assert.equal(right.operation.type, "reachArm");
    assert.equal(right.operation.props.side, "right");
    const goals = right.operation.props.stages.filter(
      (stage): stage is Extract<typeof stage, { type: "goal" }> => stage.type === "goal",
    );
    assert.deepEqual(goals.map(({ start }) => start), ["ready", "contact1", "recover"]);
    assert.equal(goals[1]!.touch, true);
    const raised = goals[0]!.goal.target;
    assert.equal(raised.type, "proportional");
    assert.equal(raised.of.type, "site");
    assert.equal(raised.of.entity, "drum");
    assert.deepEqual((raised.y as { metres?: number }).metres, 0.18);
    const left = AutoMovieMotionHumanInstrumentStroke.stickStroke({
      hand: "left",
      stick: "stick",
      surface,
      height: { type: "range", range: {
        key: "stickStrike.height",
        novice: 0.1,
        elite: 0.2,
        unit: "m",
        source: { type: "provisional", missing: "a measured stick raise" },
      } },
    });
    assert.equal(left.operation.props.side, "left");
    const leftRaised = (
      left.operation.props.stages.find(
        (stage): stage is Extract<typeof stage, { type: "goal" }> => stage.type === "goal",
      )!
    ).goal.target;
    assert.equal(leftRaised.type, "proportional");
    assert.equal((leftRaised.y as { metres?: number }).metres, 1);
    const repeated: IAutoMovieMotionHumanPartReachArm<"raise" | "ready" | "contact1" | "recover" | "end"> =
      AutoMovieMotionHumanInstrumentStroke.stickStroke({
        hand: "right",
        stick: "stick",
        surface,
        height: 0.18,
      }).operation;
    assert.deepEqual(repeated, right.operation);
  });
});
