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
            // Leventhal et al., PMC2901240, Results (wrist excursion).
            // Petrič et al., doi:10.3389/fncom.2017.00045, 2 Hz condition.
            stroke: { type: "pivot", angle: 70 }, cycleSeconds: 1 / 2,
            prop: "hammer",
            side: "right",
            on: { type: "world", transform: { position: WORK, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
            count,
            approach: 0.4,
            recover: 0.4,
          });
          return playHumanOperand.compose({
            phases: clock,
            declare: () => [...wielded("hammer", "right"), operation],
            before: (chain) => chain.play({
              id: "pickUp", location,
              ...AutoMovieMotionHumanHandling.pickUp({
                lift: 0.1, prop: "hammer", handle: "grip", hand: "right",
                reach: 0.4, gripClosed: 0.12, liftOff: 0.2, lifted: 0.3,
                use: { tip: "face", line: "square" },
              }),
            }),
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
        props: [laid("axe", AutoMovieArchetypeForestAxe.create({ location: { file: "packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.test.ts", line: 69, column: 29 }, id: "tool", pollInset: 0.02 }, 1), side)],
        composition: playHumanOperand.compose({
          phases: clock,
          declare: () => [...wielded("axe", side), operation],
          before: (chain) => chain.play({
            id: "pickUp", location,
            ...AutoMovieMotionHumanHandling.pickUp({
              lift: 0.1, prop: "axe", handle: "grip", hand: side,
              reach: 0.4, gripClosed: 0.12, liftOff: 0.2, lifted: 0.3,
            }),
          }),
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
        props: [laid("axe", AutoMovieArchetypeForestAxe.create({ location: { file: "packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.test.ts", line: 95, column: 29 }, id: "tool", pollInset: 0.02 }, 1))],
        composition: playHumanOperand.compose({
          phases: clock,
          declare: () => [...wielded("axe", "right"), operation],
          before: (chain) => chain.play({
            id: "pickUp", location,
            ...AutoMovieMotionHumanHandling.pickUp({
              lift: 0.1, prop: "axe", handle: "grip", hand: "right",
              reach: 0.4, gripClosed: 0.12, liftOff: 0.2, lifted: 0.3,
            }),
          }),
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

/** Stage each test stroke against its named work marks on a counted beat. */
function workKeys({
  stroke, side, at, to,
}: Work & { side: AutoMovieHumanSide }): readonly [
  AutoMovieMotionHumanTool.IKey,
  ...AutoMovieMotionHumanTool.IKey[],
] {
  type Key = AutoMovieMotionHumanTool.IKey;
  const opposite = side === "left" ? "right" : "left";
  // Give each change of direction one count at the approach tempo.
  const seconds = 0.4;
  const raised: Key = {
    name: "raised", seconds, site: "grip", free: true, slide: 1 / 2,
    target: { type: "place", name: "shoulder", side: stroke === "side" ? side : opposite },
  };
  const contact: Key = {
    name: "contact", seconds, site: "face", target: world(at), free: true, slide: 1 / 4,
  };
  switch (stroke) {
    case "side":
    case "swing":
    case "chop":
      return [raised, contact];
    case "dig":
      if (to === undefined) throw new Error("Dig needs a heap mark.");
      return [
        raised, contact,
        { ...raised, name: "lever", target: { type: "link", link: "hips" } },
        { ...raised, name: "lift" },
        { ...contact, name: "throw", target: world(to) },
      ];
    case "rake":
      return [raised, contact, {
        ...contact, name: "pull",
        target: { type: "between", a: world(at), b: { type: "root" }, axes: "root", share: 1 / 2 },
      }];
  }
}

/** A world point as a frame. */
function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}
