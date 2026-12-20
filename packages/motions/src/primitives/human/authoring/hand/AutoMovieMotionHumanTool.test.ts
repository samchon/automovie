import { AutoMovieArchetypeForestAxe, AutoMovieArchetypeHammer } from "@automovie/archetypes";

import type { AutoMovieHumanSide, IAutoMovieMotionFrameTarget, IAutoMovieMotionPerformance, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanCustody, AutoMovieMotionHumanObject, AutoMovieMotionHumanTool } from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanHandling } from "../../../../templates/interaction/handling/AutoMovieMotionHumanHandling";

/** The bodies every played case runs on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

const location = { file: "packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.test.ts", line: 21, column: 16 };

describe("AutoMovieMotionHumanTool", () => {
  test("cycles brings a hammer taken up from the bench onto the work, lands its face there at every contact it publishes, as many as authored, keeping the grip, for any body", (): void => {
    playHumanOperand.keeps(BODIES.flatMap((body) => [2, 4].map((count): IMotionFeatureCase => {
      const contacts = Array.from({ length: count }, (_, i) => own(`contact${i + 1}`));
      return {
        name: `tool-cycles-${body}-${count}`,
        location,
        performers: [{ subject: "a", body }],
        props: [laid("hammer", AutoMovieArchetypeHammer.create({ location: { file: "packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.test.ts", line: 25, column: 32 }, id: "tool", length: 0.3302, gripDiameter: 0.035, mass: 0.675, headMass: 0.448 }, 1))],
        composition: (() => {
          const { clock, operation } = AutoMovieMotionHumanTool.cycles({
            tool: "hammer",
            prop: "hammer",
            side: "right",
            on: { type: "world", transform: { position: WORK, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
            count,
          });
          return playHumanOperand.compose({
            phases: clock,
            declare: () => [...wielded("hammer", "right"), operation],
            before: (chain) => chain.play({ id: "pickUp", location, ...AutoMovieMotionHumanHandling.pickUp({ lift: 0.1, prop: "hammer", handle: "grip", hand: "right", use: { tip: "face", line: "square" } }) }),
          });
        })(),
        promises: [
          { type: "order", instants: contacts },
          { type: "meet", a: { type: "site", prop: "hammer", site: "face" }, b: { type: "world", point: WORK }, during: { type: "at", instants: contacts } },
          { type: "contact", part: "rightHand", kind: "grip", with: "hammer", open: true, during: { type: "at", instants: contacts } },
        ],
      };
    })));
  });

  test("twoHanded chops an axe taken up in the trailing hand down onto the block at every contact, the leading hand on the shaft as it lands, for either trailing hand and any body", (): void => {
    playHumanOperand.keeps(BODIES.flatMap((body) => (["right", "left"] as const).map((side): IMotionFeatureCase => {
      const lead = side === "right" ? "leftHand" : "rightHand";
      const contacts = [own("contact1"), own("contact2")];
      const chop = workKeys({ stroke: "chop", side, at: BLOCK });
      const { clock, operation } = AutoMovieMotionHumanTool.twoHanded({
        prop: "axe", side, strokes: [chop, chop], approach: 0.4, relax: 0.4,
      });
      const promises: IMotionFeaturePromise[] = [
        { type: "order", instants: contacts },
        { type: "meet", a: { type: "site", prop: "axe", site: "face" }, b: { type: "world", point: BLOCK }, during: { type: "at", instants: contacts } },
        { type: "contact", part: `${side}Hand`, kind: "grip", with: "axe", open: true, during: { type: "at", instants: contacts } },
        { type: "contact", part: lead, with: "axe", open: true, during: { type: "at", instants: contacts } },
      ];
      return {
        name: `tool-two-handed-${body}-${side}`,
        location,
        performers: [{ subject: "a", body }],
        props: [laid("axe", AutoMovieArchetypeForestAxe.create({ location: { file: "packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.test.ts", line: 67, column: 29 }, id: "tool", pollInset: 0.02 }, 1), side)],
        composition: playHumanOperand.compose({
          phases: clock,
          declare: () => [...wielded("axe", side), operation],
          before: (chain) => chain.play({ id: "pickUp", location, ...AutoMovieMotionHumanHandling.pickUp({ lift: 0.1, prop: "axe", handle: "grip", hand: side }) }),
        }),
        promises,
      };
    })));
  });

  test("twoHanded lands each stroke's face on its work, throws a dug load toward its mark, pulls a rake back, and retracts over its relax or holds the worked pose at zero", (): void => {
    const FACE = { type: "site", prop: "axe", site: "face" } as const;
    const struck = (
      name: string,
      props: Work,
      promises: readonly IMotionFeaturePromise[],
    ): IMotionFeatureCase => {
      const { clock, operation } = AutoMovieMotionHumanTool.twoHanded({
        prop: "axe", side: "right", approach: 0.4, relax: props.relax ?? 0.4,
        strokes: [workKeys({ ...props, side: "right" })],
      });
      return {
        name,
        location,
        performers: [{ subject: "a", body: "m-average" }],
        props: [laid("axe", AutoMovieArchetypeForestAxe.create({ location: { file: "packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.test.ts", line: 93, column: 29 }, id: "tool", pollInset: 0.02 }, 1))],
        composition: playHumanOperand.compose({
          phases: clock,
          declare: () => [...wielded("axe", "right"), operation],
          before: (chain) => chain.play({ id: "pickUp", location, ...AutoMovieMotionHumanHandling.pickUp({ lift: 0.1, prop: "axe", handle: "grip", hand: "right" }) }),
        }),
        promises: [{ type: "contact", part: "rightHand", kind: "grip", with: "axe", open: true, during: { type: "at", instants: [own("contact1")] } }, ...promises],
      };
    };
    const landed = (point: IAutoMovieVector3): IMotionFeaturePromise => ({ type: "meet", a: FACE, b: { type: "world", point }, during: { type: "at", instants: [own("contact1")] } });
    // A trunk at the waist ahead, the ground struck ahead, a load thrown to the left.
    const TRUNK: IAutoMovieVector3 = { x: 0, y: 1, z: 0.8 };
    const GROUND: IAutoMovieVector3 = { x: 0, y: 0, z: 0.8 };
    const HEAP: IAutoMovieVector3 = { x: 1, y: 0, z: 0.5 };
    playHumanOperand.keeps([
      struck("tool-two-handed-side", { stroke: "side", at: TRUNK }, [landed(TRUNK)]),
      struck("tool-two-handed-swing", { stroke: "swing", at: GROUND }, [landed(GROUND)]),
      struck("tool-two-handed-dig", { stroke: "dig", at: GROUND, to: HEAP }, [
        landed(GROUND),
        // The thrown load leaves the blade nearer its mark than the hole is.
        {
          type: "apart",
          a: FACE,
          b: { type: "world", point: HEAP },
          during: { type: "at", instants: [own("recover")] },
          on: "floor",
          maximum: Math.hypot(HEAP.x - GROUND.x, HEAP.z - GROUND.z) - 0.005,
        },
      ]),
      struck("tool-two-handed-rake", { stroke: "rake", at: GROUND }, [
        { type: "travel", point: FACE, from: own("contact1"), to: own("pull1"), measure: "floor", minimum: 0.005 },
      ]),
      struck("tool-two-handed-relax", { stroke: "chop", at: BLOCK, relax: 0.3 }, [
        landed(BLOCK),
        { type: "travel", point: FACE, from: own("recover"), to: { type: "film", bound: "end" }, minimum: 0.005 },
      ]),
      struck("tool-two-handed-hold", { stroke: "chop", at: BLOCK, relax: 0 }, [
        landed(BLOCK),
        { type: "meet", a: FACE, b: { type: "world", point: BLOCK }, during: { type: "at", instants: [{ type: "film", bound: "end" }] } },
      ]),
    ]);
  });
});

/** The work a hammer lands on, beside the right hip and ahead, world metres. */
const WORK: IAutoMovieVector3 = { x: -0.2, y: 0.85, z: 0.5 };

/** The top of the chopping block ahead, world metres. */
const BLOCK: IAutoMovieVector3 = { x: 0, y: 0.45, z: 0.8 };

/** A tool lying level on a bench beside the taking hand, its working end ahead. */
function laid(
  subject: string,
  model: AutoMovieMotionHumanObject.IPlacement["subject"],
  side: "left" | "right" = "right",
): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({ id: subject, location, subject: model, frame: {
    position: { x: side === "right" ? -0.25 : 0.25, y: 0.9, z: 0.3 },
    // A quarter turn about +X lays the tool's +Y handle along +Z.
    rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
  } });
}

/**
 * The act wields the tool its hand took up, its face the working point along
 * the line from its grip, and carries it in that hand throughout.
 */
function wielded(
  prop: string,
  side: "left" | "right",
): [ReturnType<typeof AutoMovieMotionHumanCustody.tool>, ReturnType<typeof AutoMovieMotionHumanCustody.prepareCarry<string>>] {
  return [
    AutoMovieMotionHumanCustody.tool({ prop, side, tip: "face", from: "grip" }),
    AutoMovieMotionHumanCustody.prepareCarry({ prop, sides: [side], start: "start", end: "end" }),
  ];
}

/** An event of the performer's played operations. */
function own(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "act" };
}

/** Exact scene keys retained from the original axe cases, in metres and seconds. */
interface Work {
  stroke: "chop" | "swing" | "side" | "dig" | "rake";
  at: IAutoMovieVector3;
  to?: IAutoMovieVector3;
  relax?: number;
}

function workKeys({
  stroke,
  side,
  at,
  to,
}: Work & { side: AutoMovieHumanSide }): readonly [
  AutoMovieMotionHumanTool.IKey,
  ...AutoMovieMotionHumanTool.IKey[],
] {
  const lead: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const leadward: 1 | -1 = lead === "left" ? 1 : -1;
  const work: IAutoMovieMotionFrameTarget = {
    type: "between",
    a: world(at),
    b: { type: "root" },
    share: 0,
    axes: "root",
  };
  const shoulder: IAutoMovieMotionFrameTarget = {
    type: "place",
    name: "shoulder",
    side: lead,
  };
  const hips: IAutoMovieMotionFrameTarget = { type: "link", link: "hips" };
  switch (stroke) {
    case "chop":
      return [
        {
          name: "raised",
          seconds: 0.56,
          site: "grip",
          target: {
            type: "proportional",
            of: shoulder,
            axes: "heading",
            y: { metres: 0.15 },
            yaw: 150 * leadward,
            pitch: -66,
          },
          slide: 0.6,
        },
        {
          name: "contact",
          seconds: 1.04,
          site: "face",
          target: work,
          free: true,
          slide: 0.1,
        },
      ];
    case "swing":
      return [
        {
          name: "raised",
          seconds: 0.63,
          site: "grip",
          target: {
            type: "proportional",
            of: shoulder,
            axes: "heading",
            y: { metres: 0.15 },
            yaw: 150 * leadward,
            pitch: -66,
          },
          slide: 0.55,
        },
        {
          name: "contact",
          seconds: 1.17,
          site: "face",
          target: work,
          free: true,
          slide: 0.12,
        },
      ];
    case "side":
      return [
        {
          name: "raised",
          seconds: 0.56,
          site: "grip",
          target: {
            type: "proportional",
            of: shoulder,
            axes: "heading",
            y: { metres: -0.1 },
            yaw: 114 * leadward,
            pitch: -9,
          },
          slide: 0.4,
        },
        {
          name: "contact",
          seconds: 1.04,
          site: "face",
          target: work,
          free: true,
          slide: 0.15,
        },
      ];
    case "dig":
      return [
        {
          name: "raised",
          seconds: 0.45,
          site: "face",
          target: { type: "proportional", of: work, y: { metres: 0.08 }, pitch: 62 },
          slide: 0.55,
        },
        {
          name: "contact",
          seconds: 0.3,
          site: "face",
          target: { type: "proportional", of: work, pitch: 62 },
          slide: 0.55,
        },
        {
          name: "drive",
          seconds: 0.45,
          site: "face",
          target: { type: "proportional", of: work, y: { metres: -0.15 }, pitch: 62 },
          slide: 0.55,
        },
        {
          name: "lever",
          seconds: 0.6,
          site: "face",
          target: { type: "proportional", of: work, y: { metres: -0.12 }, pitch: 28 },
          slide: 0.55,
        },
        {
          name: "lift",
          seconds: 0.45,
          site: "face",
          target: {
            type: "proportional",
            of: hips,
            axes: "heading",
            y: { metres: -0.15 },
            z: { metres: 0.55 },
            pitch: 9,
          },
          slide: 0.55,
        },
        {
          name: "throw",
          seconds: 0.75,
          site: "face",
          target: {
            type: "proportional",
            of: hips,
            axes: "heading",
            toward:
              to === undefined
                ? {
                    type: "proportional",
                    of: { type: "root" },
                    axes: "heading",
                    x: { metres: leadward },
                  }
                : world(to),
            y: { metres: 0.05 },
            z: { metres: 0.7 },
            pitch: -6,
          },
          slide: 0.55,
        },
      ];
    case "rake":
      return [
        {
          name: "raised",
          seconds: 0.16,
          site: "face",
          target: {
            type: "proportional",
            of: work,
            y: { metres: 0.1 },
            z: { metres: 0.25 },
            pitch: 32,
          },
          slide: 0.5,
        },
        {
          name: "contact",
          seconds: 0.8,
          site: "face",
          target: { type: "proportional", of: work, z: { metres: 0.25 }, pitch: 32 },
          slide: 0.5,
        },
        {
          name: "pull",
          seconds: 0.24,
          site: "face",
          target: { type: "proportional", of: work, z: { metres: -0.25 }, pitch: 32 },
          slide: 0.5,
        },
        {
          name: "carry",
          seconds: 0.4,
          site: "face",
          target: {
            type: "proportional",
            of: work,
            y: { metres: 0.1 },
            z: { metres: -0.25 },
            pitch: 32,
          },
          slide: 0.5,
        },
      ];
  }
}

/** A world point as a frame. */
function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}
