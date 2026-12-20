import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { AutoMovieArchetypeForestAxe, AutoMovieArchetypeHammer } from "@automovie/archetypes";

import type { IAutoMovieMotionHumanProp, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanCustody, AutoMovieMotionHumanObject, AutoMovieMotionHumanTool } from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { requireArchetypeFixture } from "../../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanHandling } from "../../../../templates/interaction/handling/AutoMovieMotionHumanHandling";

/** The bodies every played case runs on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

describe("AutoMovieMotionHumanTool", () => {
  test("cycles brings a hammer taken up from the bench onto the work, lands its face there at every contact it publishes, as many as authored, keeping the grip, for any body", (): void => {
    playHumanOperand.keeps(BODIES.flatMap((body) => [2, 4].map((count): IMotionFeatureCase => {
      const contacts = Array.from({ length: count }, (_, i) => own(`contact${i + 1}`));
      return {
        name: `tool-cycles-${body}-${count}`,
        performers: [{ subject: "a", body }],
        props: [laid("hammer", requireArchetypeFixture(AutoMovieArchetypeHammer.create()))],
        composition: (() => {
          const { clock, operation } = AutoMovieMotionHumanTool.cycles({
            tool: "hammer",
            prop: "hammer",
            side: "right",
            on: { type: "world", transform: { position: WORK, rotation: AutoMovieGeometryQuaternion.identity() } },
            count,
          });
          return playHumanOperand.compose({
            phases: clock,
            declare: () => [...wielded("hammer", "right"), operation],
            before: (chain) => chain.play({ name: "pickUp", template: AutoMovieMotionHumanHandling.pickUp, params: { prop: "hammer", handle: "grip", use: { tip: "face", line: "square" } } }),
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
      const { clock, operation } = AutoMovieMotionHumanTool.twoHanded({ stroke: "chop", prop: "axe", side, at: BLOCK, count: 2 });
      const promises: IMotionFeaturePromise[] = [
        { type: "order", instants: contacts },
        { type: "meet", a: { type: "site", prop: "axe", site: "face" }, b: { type: "world", point: BLOCK }, during: { type: "at", instants: contacts } },
        { type: "contact", part: `${side}Hand`, kind: "grip", with: "axe", open: true, during: { type: "at", instants: contacts } },
        { type: "contact", part: lead, with: "axe", open: true, during: { type: "at", instants: contacts } },
      ];
      return {
        name: `tool-two-handed-${body}-${side}`,
        performers: [{ subject: "a", body }],
        props: [laid("axe", requireArchetypeFixture(AutoMovieArchetypeForestAxe.create()), side)],
        composition: playHumanOperand.compose({
          phases: clock,
          declare: () => [...wielded("axe", side), operation],
          before: (chain) => chain.play({ name: "pickUp", template: AutoMovieMotionHumanHandling.pickUp, params: { prop: "axe", handle: "grip", hand: side } }),
        }),
        promises,
      };
    })));
  });

  test("twoHanded lands each stroke's face on its work, throws a dug load toward its mark, pulls a rake back, and retracts over its relax or holds the worked pose at zero", (): void => {
    const FACE = { type: "site", prop: "axe", site: "face" } as const;
    const struck = (
      name: string,
      props: Omit<Parameters<typeof AutoMovieMotionHumanTool.twoHanded>[0], "prop" | "side" | "count">,
      promises: readonly IMotionFeaturePromise[],
    ): IMotionFeatureCase => {
      const { clock, operation } = AutoMovieMotionHumanTool.twoHanded({ ...props, prop: "axe", side: "right", count: 1 });
      return {
        name,
        performers: [{ subject: "a", body: "m-average" }],
        props: [laid("axe", requireArchetypeFixture(AutoMovieArchetypeForestAxe.create()))],
        composition: playHumanOperand.compose({
          phases: clock,
          declare: () => [...wielded("axe", "right"), operation],
          before: (chain) => chain.play({ name: "pickUp", template: AutoMovieMotionHumanHandling.pickUp, params: { prop: "axe", handle: "grip", hand: "right" } }),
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
          maximum: Math.hypot(HEAP.x - GROUND.x, HEAP.z - GROUND.z) - AutoMovieCoreFilmTolerance.SITE,
        },
      ]),
      struck("tool-two-handed-rake", { stroke: "rake", at: GROUND }, [
        { type: "travel", point: FACE, from: own("contact1"), to: own("pull1"), measure: "floor", minimum: AutoMovieCoreFilmTolerance.SITE },
      ]),
      struck("tool-two-handed-relax", { stroke: "chop", at: BLOCK, relax: 0.3 }, [
        landed(BLOCK),
        { type: "travel", point: FACE, from: own("recover"), to: { type: "film", bound: "end" }, minimum: AutoMovieCoreFilmTolerance.SITE },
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
  model: Parameters<typeof AutoMovieMotionHumanObject.prop>[1],
  side: "left" | "right" = "right",
): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(subject, model, {
    position: { x: side === "right" ? -0.25 : 0.25, y: 0.9, z: 0.3 },
    // A quarter turn about +X lays the tool's +Y handle along +Z.
    rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
  });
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
