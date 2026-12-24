import assert from "node:assert/strict";
import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieMotionHumanPlay, IAutoMoviePerformanceReader } from "@automovie/interface";
import { describe, onTestFinished, test } from "vitest";

import { here } from "../../../internal/test/here";
import { analyticHuman } from "../../../internal/test/motions/analyticHuman";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanAquatic } from "./AutoMovieMotionHumanAquatic";
import { AutoMovieMotionHumanSwimming } from "./AutoMovieMotionHumanSwimming";

/** Two named stations on a hull, with distinct performers and sites. */
function fixture(): AutoMovieMotionHumanAquatic.IDoubleScullProps<
  "catch" | "extract" | "nextCatch"
> {
  return {
    hull: "shell",
    start: "catch",
    extraction: "extract",
    end: "nextCatch",
    stroke: 1,
    lean: { catch: 29, finish: 13 },
    crew: {
      bow: {
        performer: "anna",
        seat: "bowSeat",
        leftFoot: "bowLeftFoot",
        rightFoot: "bowRightFoot",
        leftGrip: "bowLeftHandle",
        rightGrip: "bowRightHandle",
      },
      stroke: {
        performer: "ben",
        seat: "strokeSeat",
        leftFoot: "strokeLeftFoot",
        rightFoot: "strokeRightFoot",
        leftGrip: "strokeLeftHandle",
        rightGrip: "strokeRightHandle",
      },
    },
  };
}

describe("AutoMovieMotionHumanAquatic.doubleScull", () => {
  test("shares one placed stroke cue track while each rower keeps their own station", () => {
    const props = fixture();
    const plan = AutoMovieMotionHumanAquatic.doubleScull(props);
    assert.deepEqual(
      plan.cues.map(({ label, of, event, index }) => ({ label, of, event, index })),
      [
        { label: "catch", of: "shell", event: "catch", index: 1 },
        { label: "extraction", of: "shell", event: "extract", index: 1 },
        { label: "nextCatch", of: "shell", event: "catch", index: 2 },
      ],
      "both rowers read the selected stroke's catch, extraction and following catch on the hull",
    );

    for (const role of ["bow", "stroke"] as const) {
      const station = props.crew[role];
      const rower = plan.crew[role];
      assert.equal(rower.performer, station.performer, `${role} performer`);
      assert.equal(rower.base.type, "ride");
      assert.deepEqual(
        rower.base.props.site,
        { type: "site", entity: "shell", site: station.seat },
        `${role} sits on their own seat of the hull`,
      );
      assert.equal(rower.base.props.posture, "seat");
      assert.deepEqual(
        rower.base.props.feet,
        {
          left: { type: "site", entity: "shell", site: station.leftFoot },
          right: { type: "site", entity: "shell", site: station.rightFoot },
        },
        `${role} braces on their own stretchers`,
      );
      assert.deepEqual(rower.trunk.map(({ props }) => props.angle), [29, 13, 29]);
      assert.equal(rower.grips.length, 2);
      assert.deepEqual(
        rower.grips.map(({ props: grip }) => [grip.side, grip.time, grip.target]),
        [
          ["left", "catch", { type: "site", entity: "shell", site: station.leftGrip }],
          ["right", "catch", { type: "site", entity: "shell", site: station.rightGrip }],
        ],
        `${role} takes the two handles at the catch`,
      );
      assert.deepEqual(
        rower.trunk.map(({ props: lean }) => [lean.start, lean.end]),
        [
          ["catch", "extract"],
          ["catch", "nextCatch"],
          ["extract", "nextCatch"],
        ],
        `${role} trunk phases span the catch, extraction and recovery in order`,
      );
    }
    assert.notEqual(plan.crew.bow.performer, plan.crew.stroke.performer);
    const bowSite = plan.crew.bow.base.props.site;
    const strokeSite = plan.crew.stroke.base.props.site;
    assert.equal(bowSite.type, "site");
    assert.equal(strokeSite.type, "site");
    assert.notEqual(
      bowSite.type === "site" ? bowSite.site : undefined,
      strokeSite.type === "site" ? strokeSite.site : undefined,
    );
  });

  test("follows the authored stroke, hull stations and interval options", () => {
    const base = fixture();
    const first = AutoMovieMotionHumanAquatic.doubleScull(base);
    const laterStroke = AutoMovieMotionHumanAquatic.doubleScull({
      ...base,
      stroke: 3,
    });
    assert.deepEqual(
      laterStroke.cues,
      first.cues.map(({ index, ...cue }) => ({ ...cue, index: index + 2 })),
      "another stroke advances every hull cue by the same occurrence offset",
    );

    const renamed = AutoMovieMotionHumanAquatic.doubleScull({
      ...base,
      hull: "boat",
      start: "takeWater",
      extraction: "bladesOut",
      end: "recover",
      crew: {
        bow: { ...base.crew.bow, performer: "cara", seat: "frontSeat" },
        stroke: { ...base.crew.stroke, performer: "drew", seat: "rearSeat" },
      },
    });
    assert.equal(renamed.cues[0]!.of, "boat");
    assert.equal(renamed.crew.bow.performer, "cara");
    assert.equal(renamed.crew.stroke.performer, "drew");
    assert.deepEqual(renamed.crew.bow.base.props.site, {
      type: "site",
      entity: "boat",
      site: "frontSeat",
    });
    assert.equal(renamed.crew.stroke.grips[0]!.props.time, "takeWater");
    assert.deepEqual(
      renamed.crew.bow.trunk.map(({ props: lean }) => [lean.start, lean.end]),
      [
        ["takeWater", "bladesOut"],
        ["takeWater", "recover"],
        ["bladesOut", "recover"],
      ],
      "authored instant names flow into every rower's trunk phases",
    );
    assert.deepEqual(
      AutoMovieMotionHumanAquatic.doubleScull(base),
      first,
      "the same stations and stroke declare the same crew",
    );
  });
});

/** The next action admits only an immersed entry with both hands free. */
function swim(
  play: IAutoMovieMotionHumanPlay,
  verify?: (reader: IAutoMoviePerformanceReader, bout: IAutoMoviePerformanceReader.IAction) => void,
): IAutoMoviePerformanceReader.IAction {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  const location = here();
  const track = AutoMovieMotionHumanChain.subject("swimmer")
    .play({ ...play, location, id: "bout" })
    .play({
      id: "hold",
      name: "water-rest",
      location,
      law: {
        type: "human",
        timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1 }] } },
        base: AutoMovieMotionHumanBase.entered({
          require: { base: "immersed", free: ["left", "right"] },
        }),
        parts: [],
        policy: {},
      },
    });
  const result = compiler.motion.author.prepare({
    type: "performance",
    id: "pool",
    location,
    performers: [{
      id: track.subject,
      location,
      source: {
        type: "spawn",
        subject: analyticHuman({ id: "swimmer", location }),
        frame: movementRig.ORIGIN,
      },
      actions: track.actions,
    }],
  });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const [bout, hold] = result.value.actions;
  assert.ok(bout && hold);
  assert.ok(bout.interval.end > bout.interval.start);
  assert.equal(hold.entry, bout.interval.end);
  verify?.(result.value, bout);
  return bout;
}

test("treading follows the waterline on a paced clock and supports arbitrary seeks", () => {
  function run(water: number, pace: number) {
    let height = NaN;
    const bout = swim(AutoMovieMotionHumanAquatic.swim({ kind: "treadWater", water, count: 2, manner: { pace } }),
      (reader, action) => {
        const events = new Map(action.events.map(({ name, filmSecond }) => [name, filmSecond]));
        assert.equal(action.entryBase, "immersed");
        assert.equal(action.exitBase, "immersed");
        assert.equal(events.get("stroke1"), action.entry);
        assert.equal(events.get("stroke2"), events.get("cycle2"));
        assert.equal(events.get("relax"), action.interval.end);
        assert.ok(!reader.contacts.some((contact) => contact.start < action.interval.end));
        function at(filmSecond: number) {
          const read = reader.read({ filmSecond });
          if (!read.success) assert.fail(JSON.stringify(read.errors));
          const swimmer = read.value.performers[0]!;
          assert.ok(swimmer.motion);
          return { y: swimmer.root.position.y, joints: swimmer.motion.pose.joints };
        }
        const second = events.get("stroke2")!;
        const sample = at(second);
        height = sample.y;
        const mid = at((action.entry + second) / 2);
        assert.equal(mid.y, height);
        assert.notDeepEqual(mid.joints, sample.joints);
        assert.deepEqual(at(second), sample);
      });
    return { height, duration: bout.interval.end - bout.entry };
  }
  const usual = run(1.2, 1), fast = run(1.7, 2);
  assert.equal(usual.duration, 2 * fast.duration);
  assert.ok(Math.abs(fast.height - usual.height - 0.5) <= Number.EPSILON);
});

test("treading kicks with the legs in opposite phases at the measured cycle time", () => {
  swim(AutoMovieMotionHumanAquatic.treadWater({ water: 1.2, cycles: 2 }), (reader, bout) => {
    const events = new Map(bout.events.map(({ name, filmSecond }) => [name, filmSecond]));
    const start = events.get("stroke2")!;
    const period = bout.interval.end - start;
    // Oliveira, University of Edinburgh, 1842/15782, section 5.1: 0.51 s rested.
    assert.ok(Math.abs(period - 0.51) < 1e-6);
    function knee(side: "left" | "right", share: number): number {
      const read = reader.read({ filmSecond: start + share * period });
      if (!read.success) assert.fail(JSON.stringify(read.errors));
      const joint = read.value.performers[0]!.motion?.pose.joints.find(({ bone }) => bone === `${side}LowerLeg`);
      assert.ok(joint && joint.flexion !== null);
      return joint.flexion;
    }
    // Figure 5.1: the knee is straightest at the start of its cycle, most bent at half.
    assert.ok(knee("left", 0.01) < knee("left", 0.25) && knee("left", 0.25) < knee("left", 0.5));
    assert.ok(knee("right", 0.01) > knee("right", 0.25) && knee("right", 0.25) > knee("right", 0.5));
  });
});

test("a declared rhythm replaces the measured kick", () => {
  const still = swim(AutoMovieMotionHumanAquatic.treadWater({
    water: 1.2,
    cycles: 2,
    rhythm: { period: 1.5, joints: [{ bone: "leftLowerLeg", flexion: { mean: 40, waves: [{ beats: 1, phase: 0, amplitude: 20 }] } }] },
  }), (reader, bout) => {
    // A quarter into the second cycle the sine stands at its crest.
    const read = reader.read({ filmSecond: bout.entry + 1.5 * 1.25 });
    if (!read.success) assert.fail(JSON.stringify(read.errors));
    const knee = read.value.performers[0]!.motion?.pose.joints.find(({ bone }) => bone === "leftLowerLeg");
    assert.ok(knee && knee.flexion !== null && Math.abs(knee.flexion - 60) < 1e-6);
  });
  assert.ok(Math.abs(still.interval.end - still.entry - 3) < 1e-6);
});

test("cycle names and stroke events refer to the same measured instants", () => {
  for (const kind of ["frontCrawl", "treadWater"] as const) {
    const bout = swim(AutoMovieMotionHumanAquatic.swim({ kind, count: 3, water: 1.2 }));
    const events = new Map(bout.events.map(({ name, filmSecond }) => [name, filmSecond]));
    let previous: number = -Infinity;
    for (const index of [1, 2, 3]) {
      const stroke = events.get(`stroke${index}`);
      assert.ok(stroke !== undefined && stroke > previous);
      assert.equal(events.get(`cycle${index}`), stroke);
      previous = stroke;
    }
  }
});

test("each surface technique leaves the swimmer immersed", () => {
  const bout = { water: 1.2, cycles: 2 };
  swim(AutoMovieMotionHumanAquatic.surfaceInPlace({ ...bout, kind: "frontCrawl" }));
  swim(AutoMovieMotionHumanAquatic.surfaceInPlace({ water: 1.2, kind: "falter", cycles: 1 }));
  swim(AutoMovieMotionHumanAquatic.floating(bout));
  swim(AutoMovieMotionHumanAquatic.treadWater(bout));
  const butterfly = swim(AutoMovieMotionHumanSwimming.butterfly(bout));
  // Chollet et al. 2006, Tables 1–3. V50 mean frequency in cycles per minute.
  assert.ok(Math.abs(butterfly.interval.end - butterfly.entry - 120 / 53.3) < 1e-6);
});

test("passive immersion and one breaststroke keep their fixed duration", () => {
  const water = { surface: 1.2 };
  for (const play of [
    AutoMovieMotionHumanSwimming.immersed({ water, duration: 1 }),
    AutoMovieMotionHumanSwimming.immersed({ water, duration: 1, stroke: "breaststroke" }),
  ]) {
    const bout = swim(play);
    assert.equal(bout.interval.end - bout.entry, 1);
  }
});
