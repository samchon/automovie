import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanAquaticCrew } from "@automovie/interface";

import { AutoMovieMotionHumanAquatic } from "../../../index";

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

    for (const [role, station] of Object.entries(props.crew) as readonly [
      "bow" | "stroke",
      IAutoMovieMotionHumanAquaticCrew.IStation,
    ][]) {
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
