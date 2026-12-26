import type { IAutoMovieCoordinateReference, IAutoMovieStagingBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { checkGripGap } from "../../../internal/test/staging/checkGripGap";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { grip } from "../../../internal/handling/grip";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { readClosingGap } from "../../../internal/test/staging/readClosingGap";
import { usePoseCounts } from "../../../internal/test/staging/usePoseCounts";

const poseWork = usePoseCounts();

/** Degrees at which a joint counts as at the end of its range. */
const RANGE_END = 0.01;

/** Metres within which a digit touches: a finger of a tenth of a metre that turns by so many degrees. */
const TOUCHES = ((RANGE_END * Math.PI) / 180) * 0.1;

/** A regulation baseball and one that is 3 mm larger, metres. */
const RADII = [0.0368, 0.0398] as const;

describe("A hand that closes on a ball in its palm", (): void => {
  test.each((["f-average", "m-large"] as const).flatMap((person) => RADII.map((radius) => [person, radius] as const)))("every digit of %s touches a ball of %d m or is bent as far as it goes, and none enters it", (person, radius): void => {
    const { body, declaration } = placePerson({ id: "a", person, at: { x: 0, y: 0, z: 0 } });
    const grasp = grip.closes({ body: "a", side: "right", on: "ball" });
    const [first, ...others] = grasp.members.map((member) => ({ ...member, spread: TOUCHES }));
    const played = playActs({
      seconds: 1.5, gravity: 0, declarations: [declaration!], bodies: [{ ...body, fixed: true }, ball(radius)],
      statements: [
        AutoMovieMotionContact.hold({ id: "lies", from: STAGE_START, a: onPart("ball", "middle"), b: shifted(onPart("a", "rightPalm"), { y: radius }), lead: 0, lasts: null, stance: UNSTATED }),
        AutoMovieMotionClosing.close({ ...grasp, id: "grips", from: STAGE_START, members: [first!, ...others], depth: 0, arrives: 0.4, closes: 0.6, lasts: null }),
      ],
    });
    const prepared = poseWork();
    assert.ok(prepared.executed > 0, JSON.stringify(prepared));
    assert.equal(prepared.active, 0);
    assert.equal(prepared.depth, 1, "a finger pose must not recursively execute another pose");
    assert.ok(prepared.reused > 0, "unchanged closing poses share a recorded answer");
    grasp.members.forEach(({ solid, by }, index) => {
      for (const joint of by) {
        const closed = played.value("a", joint.of, 1.5, joint.axis);
        assert.ok(closed <= mostOf(played, joint), joint.of);
        assert.equal(played.value("a", joint.of, 1.5, joint.axis, "left"), closed);
      }
      const { answers } = said(played, `grips/way/closes${index}`);
      assert.ok(answers.length > 0, `${solid.part} has no answer`);
      if (answers.every(({ outcome }) => outcome.type === "met")) return;
      for (const joint of by) assert.ok(played.value("a", joint.of, 1.5, joint.axis) >= mostOf(played, joint) - RANGE_END, `${joint.of} stopped short`);
    });
    const [pair, ...more] = played.report.pairs.filter(({ meeting }) => meeting?.path.join("/") === "grips/way/solid");
    assert.ok(pair !== undefined && more.length === 0, "the digits and the ball were not tested");
    assert.ok(pair.least !== null && pair.least.value >= 0, `a digit entered the ball: ${JSON.stringify(pair)}`);
    const gap = readClosingGap(played, "a", grasp.members.map(({ solid }) => solid.part), "ball");
    const open = played.second("grips/open");
    const close = played.second("grips/closed");
    const spans = [gap(0, open, 24), gap(open, close, 36), gap(close, 1.5, 30)];
    for (const span of spans)
      assert.ok(span.shown.shown.least >= 0, JSON.stringify({ prepared, span }));
    checkGripGap(played.motion, "a", grasp.members.map(({ solid }) => solid.part), "ball");
    assert.deepEqual(poseWork(), prepared, "reading the played hand asks for no further pose");
  });
});

function said({ report }: IPlayedActs, name: string): IPlayedActs["report"]["statements"][number] {
  return report.statements.find(({ statement }) => statement.path.join("/") === name) ?? assert.fail(`${name} is not in the report`);
}

/** The end of the range of an axis whose range is fixed. */
function mostOf({ motion }: IPlayedActs, { body, of, axis }: IAutoMovieCoordinateReference): number {
  const joint = motion.bodies.find(({ id }) => id === body)?.rig.rig.joints?.find(({ id }) => id === of);
  assert.ok(joint?.motion.type === "axes", `${of} has no axes`);
  const range = joint.motion.axes.find(({ id }) => id === axis)?.range;
  assert.ok(range !== undefined && range !== null,`${of} has no range`);
  return range.most;
}

function ball(radius: number): IAutoMovieStagingBody {
  const [origin, still, mass] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, 0.145];
  const moment: number = 0.4 * mass * radius ** 2;
  return {
    id: "ball",
    rig: {
      type: "rig", id: "ball", materials: [{ id: "hide", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
      links: [{ id: "ball", mass: { mass, centre: origin, moments: { x: moment, y: moment, z: moment }, products: origin }, solids: [{ kind: "sphere", id: "hull", material: "hide", radius, transform: { position: origin, rotation: still } }] }],
      sites: [{ id: "middle", material: "hide", on: { type: "link", id: "ball", frame: { position: origin, rotation: still } }, surface: { type: "point" } }],
    },
  };
}
