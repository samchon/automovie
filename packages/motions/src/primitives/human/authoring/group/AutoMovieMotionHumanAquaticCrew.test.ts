import type { IAutoMovieMotionHumanAquaticCrew } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanAquaticCrew } from "../../../../index";

function station(performer: string, prefix: string): IAutoMovieMotionHumanAquaticCrew.IStation {
  return {
    performer,
    seat: `${prefix}Seat`,
    leftFoot: `${prefix}LeftFoot`,
    rightFoot: `${prefix}RightFoot`,
    leftGrip: `${prefix}LeftGrip`,
    rightGrip: `${prefix}RightGrip`,
  };
}

function fixture(
  hull: string = "shell",
  start: "catch" | "extract" | "nextCatch" = "catch",
  extraction: "catch" | "extract" | "nextCatch" = "extract",
  end: "catch" | "extract" | "nextCatch" = "nextCatch",
): IAutoMovieMotionHumanAquaticCrew.IProps<"catch" | "extract" | "nextCatch"> {
  return {
    hull,
    start,
    extraction,
    end,
    crew: {
      bow: station("anna", "bow"),
      stroke: station("ben", "stroke"),
    },
  };
}

describe("AutoMovieMotionHumanAquaticCrew.prepareScull", () => {
  test("keeps both rowers on their own seats, stretchers and handles through the drive", () => {
    const props = fixture();
    const crew = AutoMovieMotionHumanAquaticCrew.prepareScull(props);
    assert.deepEqual(Object.keys(crew).sort(), ["bow", "stroke"]);
    for (const role of ["bow", "stroke"] as const) {
      const rower = crew[role];
      const place = props.crew[role];
      assert.equal(rower.performer, place.performer);
      assert.equal(rower.base.type, "ride");
      assert.deepEqual(rower.base.props.site, {
        type: "site",
        entity: "shell",
        site: place.seat,
      });
      assert.equal(rower.base.props.posture, "seat");
      assert.deepEqual(rower.base.props.feet, {
        left: { type: "site", entity: "shell", site: place.leftFoot },
        right: { type: "site", entity: "shell", site: place.rightFoot },
      });
      assert.equal(rower.grips.length, 2);
      assert.deepEqual(
        rower.grips.map(({ props: grip }) => [grip.side, grip.time, grip.target]),
        [
          ["left", "catch", { type: "site", entity: "shell", site: place.leftGrip }],
          ["right", "catch", { type: "site", entity: "shell", site: place.rightGrip }],
        ],
      );
      assert.deepEqual(
        rower.trunk.map(({ props: lean }) => [lean.start, lean.end]),
        [
          ["catch", "extract"],
          ["catch", "nextCatch"],
          ["extract", "nextCatch"],
        ],
      );
    }
    assert.notEqual(crew.bow.performer, crew.stroke.performer);
    const bowSite = crew.bow.base.props.site;
    const strokeSite = crew.stroke.base.props.site;
    assert.equal(bowSite.type, "site");
    assert.equal(strokeSite.type, "site");
    if (bowSite.type === "site" && strokeSite.type === "site")
      assert.notEqual(bowSite.site, strokeSite.site);
  });

  test("follows the authored hull names, interval instants and repeated calls", () => {
    const props = fixture("oared-hull", "catch", "extract", "nextCatch");
    const first = AutoMovieMotionHumanAquaticCrew.prepareScull(props);
    assert.deepEqual(AutoMovieMotionHumanAquaticCrew.prepareScull(props), first);
    for (const role of ["bow", "stroke"] as const) {
      assert.equal(first[role].base.props.site.entity, "oared-hull");
      assert.equal(first[role].grips[0]!.props.target.entity, "oared-hull");
      assert.equal(first[role].grips[1]!.props.target.entity, "oared-hull");
    }
    assert.notEqual(first.bow.base, first.stroke.base);
  });
});
