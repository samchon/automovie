import { AutoMovieArchetypePen } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartTraceAlong,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanTracePolyline,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { everydayActFeatures } from "../../../../executable/cases/feature/everydayActFeatures";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePoint } from "../../../../executable/cases/feature/IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { AutoMovieMotionHumanCustody, AutoMovieMotionHumanObject, AutoMovieMotionHumanReach } from "../../../../index";
import { here } from "../../../../internal/test/here";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";
import { lasts } from "../../../../internal/test/motions/lasts";
import { onUnlikePeople } from "../../../../internal/test/motions/onUnlikePeople";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { UNLIKE_PEOPLE } from "../../../../internal/test/people/UNLIKE_PEOPLE";
import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanTrace } from "./AutoMovieMotionHumanTrace";

const location = here();

/** A polyline in a level frame at the tool's tip: 15 mm across, then 30 mm on. */
const PATH: IAutoMovieMotionHumanTracePolyline = {
  type: "polyline",
  points: [
    { x: 0, y: 0, z: 0 },
    { x: 0.015, y: 0, z: 0 },
    { x: 0.015, y: 0, z: 0.03 },
  ],
};
const SPEED = 0.06;

const SURFACE: IAutoMovieMotionFrameTargetWorld = {
  type: "world",
  transform: {
    position: { x: -0.15, y: 1.0, z: 0.35 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

function admit<Phase extends string>(
  operation: IAutoMovieMotionHumanOperand<Phase | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Phase>[],
): void {
  const [action] = humanPerformer(location, "a", [
    {
      name: operation.type,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: operation.type, name: "trace" }],
        policy: {},
      },
      binding: { timing: { phases }, operands: { trace: operation } },
    },
  ]).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
}

describe("AutoMovieMotionHumanTrace", () => {
  test("swipe declares an index-pad stroke across the screen between two authored shares", () => {
    const declared = AutoMovieMotionHumanTrace.swipe<"approach" | "swipe" | "release" | "withdrawn" | "start" | "end">({
      at: ["swipe", "release"],
      side: "right",
      screen: { type: "site", entity: "tablet", site: "glass" },
      from: 0.04 / 0.18,
      to: -0.04 / 0.18,
    });
    assert.equal(declared.type, "traceSwipe");
    assert.deepEqual(declared.props.at, ["swipe", "release"]);
    assert.deepEqual(declared.props.screen, { type: "site", entity: "tablet", site: "glass" });
    admit(declared, [
      { name: "approach", length: 0.2, fixed: true },
      { name: "swipe", length: 0.4, fixed: true },
      { name: "release", length: 0.3, fixed: true },
      { name: "withdrawn", length: 0, event: false },
    ]);
  });

  test("swipe keeps the index pad on the glass from where the swipe starts to where it ends, with either hand of unlike people", () => {
    playHumanOperand.keeps(onUnlikePeople(everydayActFeatures(), ["everyday-swipe-right", "everyday-swipe-left"]));
  });

  test("tool draws a held pen's tip through the corners of its line, and length gives the line as long as its pace takes, with either hand of unlike people", () => {
    const tip: IMotionFeaturePoint = { type: "site", prop: "pen", site: "face" };
    playHumanOperand.keeps(UNLIKE_PEOPLE.flatMap((body, i) => {
      const side: AutoMovieHumanSide = i === 0 ? "right" : "left";
      return [0.1, 0.2].map((speed) => drawn({
        name: `trace-tool-${side}-${speed}-${body}`, body, side, tip,
        goal: {
          effector: { type: "held", prop: "pen", site: "face" },
          // The pen's tip looks down.
          target: level(side, { x: 1, y: 0, z: 0, w: 0 }), align: "frame",
        },
        trace: AutoMovieMotionHumanTrace.tool<string>({
          effector: { type: "held", prop: "pen", site: "face" }, path: LINE, frame: level(side), speed, start: "line", end: "end",
        }),
        promises: [
          lasts(own("line"), FILM_END, LINE_LENGTH / speed),
          // Both halves of the line are as long, and the pace is even.
          ...[0, 1 / 2, 1].map((share): IMotionFeaturePromise => ({
            type: "meet", a: tip, b: { type: "world", point: corner(side, 2 * share) },
            during: { type: "at", instants: [{ type: "share", from: own("line"), to: FILM_END, share }] },
          })),
        ],
      }));
    }));
  });

  test("along wipes a palm over a level face through the corners of its line without leaving the face, with either hand of unlike people", () => {
    playHumanOperand.keeps(UNLIKE_PEOPLE.flatMap((body) => (["right", "left"] as const).map((side) => {
      const palm: IMotionFeaturePoint = { type: "region", region: side === "left" ? "palmLeft" : "palmRight" };
      const face = level(side);
      return drawn({
        name: `trace-along-palm-${side}-${body}`, body, side, tip: palm,
        goal: { effector: { type: "hand", side, surface: "palm" }, target: face, align: "contact" },
        trace: AutoMovieMotionHumanTrace.along<string>({
          effector: { type: "hand", side, surface: "palm" }, path: LINE, frame: face, speed: 0.1,
          contact: { type: "slab", of: face, normal: { x: 0, y: -1, z: 0 } }, start: "line", end: "end",
        }),
        promises: [
          { type: "meet", a: palm, b: { type: "world", point: corner(side, 0) }, during: { type: "at", instants: [own("line")] } },
          { type: "meet", a: palm, b: { type: "world", point: corner(side, 2) }, during: { type: "at", instants: [FILM_END] } },
          {
            type: "past", point: palm, of: { type: "world", point: corner(side, 0) }, along: { x: 0, y: 1, z: 0 },
            minimum: -0.005, maximum: 0.005, during: { type: "between", from: own("line"), to: FILM_END },
          },
        ],
      });
    })));
  });

  test("tool and length declare a held tool's tip drawing the polyline at the stated speed", () => {
    const stroke: IAutoMovieMotionHumanPartTraceAlong<"approach" | "stroke" | "start" | "end"> =
      AutoMovieMotionHumanTrace.tool<"approach" | "stroke" | "start" | "end">({
        start: "stroke",
        end: "end",
        effector: { type: "held", prop: "tool", site: "tip" },
        path: PATH,
        frame: SURFACE,
        speed: SPEED,
      });
    assert.equal(stroke.type, "traceAlong");
    const length = AutoMovieMotionHumanTrace.length(stroke as IAutoMovieMotionHumanPartTraceAlong);
    assert.deepEqual(length, { type: "operation", operation: stroke });
    admit(stroke, [
      { name: "approach", length: 0.2, fixed: true },
      { name: "stroke", length },
    ]);
  });

  test("along declares a held-effector polyline trace over its named window", () => {
    const declared = AutoMovieMotionHumanTrace.along<"approach" | "stroke" | "start" | "end">({
      effector: { type: "held", prop: "tool", site: "tip" },
      path: PATH,
      frame: SURFACE,
      start: "stroke",
      end: "end",
    });
    assert.equal(declared.type, "traceAlong");
    assert.deepEqual(declared.props.path, PATH);
    admit(declared, [
      { name: "approach", length: 0.2, fixed: true },
      { name: "stroke", length: 1, fixed: true },
    ]);
  });

  test("amplitude returns a fresh nominal trace range with its path scatter", (): void => {
    const range: Parameters<typeof AutoMovieMotionHumanTrace.amplitude>[0] = {
      key: "test.amplitude", novice: 1, elite: 1, unit: "",
      source: { type: "provisional", missing: "Synthetic range used only to test copy isolation" },
      scatter: [0.1, 0.05],
    };
    const first = AutoMovieMotionHumanTrace.amplitude(range);
    assert.equal(first.novice, 1);
    assert.equal(first.elite, 1);
    assert.equal(first.axis, "path");
    assert.deepEqual(first.scatter, [0.1, 0.05]);
    first.novice = 0.5;
    const second = AutoMovieMotionHumanTrace.amplitude(range);
    assert.equal(second.novice, 1);
    assert.notEqual(first, second);
  });
});

/** Two legs of ten centimetres: across, then away from the body. */
const LINE: IAutoMovieMotionHumanTracePolyline = {
  type: "polyline",
  points: [{ x: 0, y: 0, z: 0 }, { x: 0.1, y: 0, z: 0 }, { x: 0.1, y: 0, z: 0.1 }],
};
const LINE_LENGTH = 0.2;

/** The line ends with the film. */
const FILM_END: IMotionFeatureCase.Instant = { type: "film", bound: "end" };

/** Where the line begins: table height, before the hip of the drawing side. */
function origin(side: AutoMovieHumanSide): IAutoMovieVector3 {
  return { x: side === "left" ? 0.1 : -0.2, y: 0.95, z: 0.35 };
}

/** A frame at the line's beginning, level unless turned. */
function level(
  side: AutoMovieHumanSide,
  rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity(),
): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: { position: origin(side), rotation } };
}

/** A corner of the line in the world. */
function corner(side: AutoMovieHumanSide, index: number): IAutoMovieVector3 {
  const { x, y, z } = LINE.points[index]!;
  const from = origin(side);
  return { x: from.x + x, y: from.y + y, z: from.z + z };
}

/** An event of the action that draws. */
function own(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "draw" };
}

/** One action brings the point to the line's beginning, and the next one draws the line. */
function drawn({ name, body, side, tip, goal, trace, promises }: {
  name: string;
  body: string;
  side: AutoMovieHumanSide;
  tip: IMotionFeaturePoint;
  goal: IAutoMovieMotionHumanEffectorGoal;
  trace: IAutoMovieMotionHumanPartTraceAlong<string>;
  promises: readonly IMotionFeaturePromise[];
}): IMotionFeatureCase {
  const holds = tip.type === "site";
  const carried = () => holds
    ? [AutoMovieMotionHumanCustody.prepareCarry<string>({ prop: "pen", sides: [side], start: "start", end: "end" })]
    : [];
  return {
    name, location, promises,
    performers: [{ subject: "a", body }],
    ...(holds ? { props: [{
      ...AutoMovieMotionHumanObject.prop({
        id: "pen", location,
        subject: AutoMovieArchetypePen.create({ location, length: 0.147, thickness: 0.009, mass: 0.007 }),
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
      }),
      held: { subject: "a", side, site: "grip" },
    }] } : {}),
    composition: playHumanOperand.compose({
      location, action: "draw",
      before: (chain) => playHumanOperand.compose({
        location, action: "bring", before: () => chain,
        phases: [{ name: "bring", length: 0.8 }, { name: "there", length: 0.2 }],
        declare: () => [
          ...carried(),
          AutoMovieMotionHumanReach.arm<string>({ side, stages: [{ type: "goal", start: "there", end: "end", goal }] }),
        ],
      }) as AutoMovieMotionHumanChainCore,
      phases: [{
        name: "line", event: true,
        length: () => AutoMovieMotionHumanTrace.length(trace as IAutoMovieMotionHumanPartTraceAlong),
      }],
      declare: () => [...carried(), trace],
    }),
  };
}
