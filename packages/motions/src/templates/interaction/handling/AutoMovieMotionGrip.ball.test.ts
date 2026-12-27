import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCoordinateReference, IAutoMovieRigLink, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { checkGripGap } from "../../../internal/test/staging/checkGripGap";
import { placeGesturer } from "../../../internal/test/staging/placeGesturer";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { playActs } from "../../../internal/test/staging/playActs";
import { grip } from "../../../internal/handling/grip";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { readClosingGap } from "../../../internal/test/staging/readClosingGap";
import { traceContact } from "../../../internal/test/staging/traceContact";
import { ORIGIN } from "../../../internal/statement/ORIGIN";

/** A wrist and its five digits. Each phalanx carries a round pad at the middle of its bone. */
function hand(scale: number): IAutoMovieStagingBody {
  const { rig } = placeGesturer("a");
  assert.ok(rig.type === "rig");
  const scaled = ({ x, y, z }: IAutoMovieVector3) => ({ x: x * scale, y: y * scale, z: z * scale });
  const digit = (id: string) => /^right(Thumb|Index|Middle|Ring|Little)/.test(id);
  const links = rig.links.filter(({ id }) => id === "rightHand" || digit(id)).map((link): IAutoMovieRigLink => {
    if (!digit(link.id)) return link;
    const next = rig.joints?.find(({ parent }) => parent === link.id);
    const axis = link.id.startsWith("rightThumb") ? "z" : "y";
    const length = next?.frame.position[axis] ?? (axis === "z" ? 0.02 : -0.02);
    const position = scaled({ ...ORIGIN, [axis]: length / 2 });
    return { ...link, solids: [{
      id: link.id + "Pad", kind: "sphere", material: "skin", radius: 0.008 * scale, transform: { position, rotation: rotatedBy("y", 0) },
    }] };
  });
  return {
    id: "a", fixed: true,
    rig: {
      type: "rig", id: "hand", materials: [{ id: "skin", friction: 0.6 }], links,
      joints: rig.joints!.filter(({ id }) => digit(id)).map((joint) => ({
        ...joint, frame: { ...joint.frame, position: scaled(joint.frame.position) },
      })),
      sites: rig.sites!.filter(({ id }) => id === "rightPalm").map((site) => {
        const { on } = site;
        assert.ok(on.type === "link");
        return { ...site, on: { ...on, frame: { ...on.frame, position: scaled(on.frame.position) } } };
      }),
    },
  };
}

/** Degrees at which a joint counts as at the end of its range. */
const RANGE_END = 0.01;

/** Metres within which a digit touches: a finger of a tenth of a metre that turns by so many degrees. */
const TOUCHES = ((RANGE_END * Math.PI) / 180) * 0.1;

/** A regulation baseball and one that is 3 mm larger, metres. */
const RADII = [0.0368, 0.0398] as const;

describe("A hand that closes on a ball in its palm", (): void => {
  test("the end of a moving tangent alone cannot certify a gap", (): void => {
    assert.equal(checkGripGap.needsSample(0, 0, 0, 1), false);
    assert.equal(checkGripGap.needsSample(0.002, 0.002, 0.003, 1), false);
    assert.equal(checkGripGap.needsSample(0, 0, 1, Number.EPSILON), true);
    assert.equal(checkGripGap.needsSample(0.00001, 0, 0.001, 0.5), true);
    assert.equal(checkGripGap.needsSample(0, 0.00001, 0.001, 0.5), true);
  });

  // Binary fractions keep the static tangency exact. A wrist that moves
  // along Z cannot change the gap measured along X.
  test.each([0, 0.25])("a wrist moving at %d m/s carries both spheres", (speed): void => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const gap of [0, 0.00390625, -0.0000152587890625]) {
        const radius = 0.03125;
        const x = 2 * radius + gap;
        const moving = (id: string, along: number): IAutoMovieStagingBody => ({
          ...ball(radius, id),
          start: {
            in: { type: "world" }, place: { position: { ...ORIGIN, x: along }, rotation: rotatedBy("y", 0) },
            velocity: { linear: { ...ORIGIN, z: speed } },
          },
        });
        const played = playActs({
          seconds: 1, gravity: 0, compiler, bodies: [moving("wrist", 0), moving("ball", x)],
          statements: [AutoMovieMotionContact.hold({
            id: "lies", from: STAGE_START, a: onPart("ball", "middle"),
            b: shifted(onPart("wrist", "middle"), { x }), lead: 0, lasts: null, stance: UNSTATED,
          })],
        }, (read) => JSON.stringify({ speed, gap, sides: traceContact(read, [0, 1], { wrist: ["middle"], ball: ["middle"] }) }));
        for (const id of ["wrist", "ball"])
          assert.equal(played.frame(id, "middle", 1, "left").position.z, speed, JSON.stringify({ id, speed, gap }));
        const requests: string[] = [];
        const check = () => checkGripGap({ ...played, reader: {
          read(request) {
            requests.push(`${request.second} ${request.side}`);
            return played.reader.read(request);
          },
          batch: (items) => played.reader.batch(items),
        } }, "wrist", ["ball"], "ball");
        if (gap < 0) {
          assert.throws(check, /"distance":-/);
          assert.deepEqual(requests, ["0 right"]);
        } else {
          assert.equal(check().get("ball"), gap);
          assert.deepEqual(requests, ["0 right", "1 left"]);
        }
      }
    } finally {
      compiler.close();
    }
  });

  test.each(([0.9, 1.1] as const).flatMap((scale) => RADII.map((radius) => [scale, radius] as const)))("every digit of a hand at scale %s touches a ball of %d m or is bent as far as it goes, and none enters it", (scale, radius): void => {
    const counts = { executed: 0, reused: 0, active: 0, peak: 0 };
    const compiler = new AutoMovieCompiler({
      observe(event, done) {
        if (event.name !== "stagingCompilation.pose") return;
        if (event.type === "reuse") ++counts.reused;
        if (event.type !== "execute") return;
        ++counts.executed;
        counts.peak = Math.max(counts.peak, ++counts.active);
        done?.(() => { --counts.active; });
      },
    });
    try {
      const grasp = grip.closes({ body: "a", side: "right", on: "ball" });
      const [first, ...others] = grasp.members.map((member) => ({ ...member, spread: TOUCHES }));
      const played = playActs({
        seconds: 1.5, gravity: 0, compiler, bodies: [hand(scale), ball(radius)],
        statements: [
          AutoMovieMotionContact.hold({ id: "lies", from: STAGE_START, a: onPart("ball", "middle"), b: shifted(onPart("a", "rightPalm"), { y: radius }), lead: 0, lasts: null, stance: UNSTATED }),
          AutoMovieMotionClosing.close({ ...grasp, id: "grips", from: STAGE_START, members: [first!, ...others], depth: 0, arrives: 0.4, closes: 0.6, lasts: null }),
        ],
      });
      const prepared = { ...counts };
      assert.ok(prepared.executed > 0, JSON.stringify(prepared));
      assert.equal(prepared.active, 0);
      assert.equal(prepared.peak, 1, "a finger pose must not recursively execute another pose");
      const [pair, ...more] = played.report.pairs.filter(({ meeting }) => meeting?.path.join("/") === "grips/way/solid");
      assert.ok(pair !== undefined && more.length === 0, "the digits and the ball were not tested");
      assert.ok(pair.least !== null && pair.least.value >= 0, `a digit entered the ball: ${JSON.stringify(pair)}`);
      let reads = 0;
      const observed: Required<IPlayedActs> = { ...played, reader: {
        read: (request) => {
          ++reads;
          return played.reader.read(request);
        },
        batch: (requests) => {
          reads += requests.length;
          return played.reader.batch(requests);
        },
      } };
      const gap = readClosingGap(observed, "a", grasp.members.map(({ solid }) => solid.part), "ball");
      const open = played.second("grips/open");
      const close = played.second("grips/closed");
      const spans = [gap(0, open, 24), gap(open, close, 36), gap(close, 1.5, 36)];
      assert.equal(reads, 25 + 37 + 37);
      for (const span of spans) {
        if (span.shown.shown.least >= 0) continue;
        assert.fail(JSON.stringify({ prepared, span }));
      }
      const instants = [0, 0.1, 0.4, 0.6, 0.8, 1, 1.25, 1.5];
      const firstRead = played.reader.read({ second: 1.3, side: "right" });
      const requests = Array.from({ length: 64 }, (_, i) => ({
        second: instants[i % instants.length]!, side: i % 16 < 8 ? "right" as const : "left" as const,
      }));
      const samples = played.reader.batch(requests);
      assert.equal(samples.length, requests.length);
      for (const i of requests.keys()) {
        const at = requests.length - 1 - i;
        assert.deepEqual(samples[at], played.reader.read(requests[at]!));
      }
      assert.deepEqual(played.reader.read({ second: 1.3, side: "right" }), firstRead);
      const gaps = checkGripGap(played, "a", grasp.members.map(({ solid }) => solid.part), "ball");
      const fingers = grasp.members.map(({ solid, by }, index) => {
        const { answers } = said(played, `grips/way/closes${index}`);
        const gap = gaps.get(solid.part);
        const joints = by.map((joint) => ({
          name: joint.of, limit: mostOf(played, joint),
          closed: played.value("a", joint.of, 1.5, joint.axis),
          before: played.value("a", joint.of, 1.5, joint.axis, "left"),
        }));
        const met = answers.length > 0 && answers.every(({ outcome }) => outcome.type === "met");
        return { part: solid.part, gap, met, answers: answers.length, joints, outcomes: answers.map(({ outcome }) => outcome) };
      });
      const misses = fingers.filter(({ gap, met, answers, joints }) => {
        const reaches = gap !== undefined && (!met || gap <= TOUCHES);
        const within = joints.every(({ closed, before, limit }) =>
          closed === before && closed <= limit && (met || closed >= limit - RANGE_END));
        return !(reaches && answers > 0 && within);
      });
      assert.deepEqual(misses, [], JSON.stringify({ scale, radius, misses, prepared, fingers }));
      assert.deepEqual(counts, prepared, "reading the played hand asks for no further pose");
      assert.ok(prepared.reused > 0, "unchanged closing poses share a recorded answer " + JSON.stringify({ scale, radius, prepared, fingers }));
    } finally {
      compiler.close();
    }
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

function ball(radius: number, id: string = "ball"): IAutoMovieStagingBody {
  const [origin, still, mass] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, 0.145];
  const moment: number = 0.4 * mass * radius * radius;
  return {
    id,
    rig: {
      type: "rig", id, materials: [{ id: "hide", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
      links: [{ id: "ball", mass: { mass, centre: origin, moments: { x: moment, y: moment, z: moment }, products: origin }, solids: [{ kind: "sphere", id: "hull", material: "hide", radius, transform: { position: origin, rotation: still } }] }],
      sites: [{ id: "middle", material: "hide", on: { type: "link", id: "ball", frame: { position: origin, rotation: still } }, surface: { type: "point" } }],
    },
  };
}
