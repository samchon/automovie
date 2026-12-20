import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { AutoMovieArchetypeInstrument, AutoMovieArchetypeSideDrum, AutoMovieArchetypeViolin } from "@automovie/archetypes";

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanInstrumentStroke,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import {
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanInstrumentStroke,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
} from "../../../../index";
import { listMotionFeatureTimes } from "../../../../executable/cases/feature/listMotionFeatureTimes";
import { toolCaseContact } from "../../../../executable/cases/internal/toolCaseContact";
import { requireArchetypeFixture } from "../../../../internal/test/requireArchetypeFixture";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

/** The bodies every played case runs on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

describe("AutoMovieMotionHumanInstrumentStroke", () => {
  let bodies: Record<(typeof BODIES)[number], IAutoMovieMotionHumanBody>;
  beforeAll(async (): Promise<void> => {
    bodies = { "m-average": await humanFixtureBody("m-average"), "f-small": await humanFixtureBody("f-small") };
  });

  test("beatFigure meets each ictus on its beat with the holding hand's baton tip, high and inward where the figure says, for either hand and any body", (): void => {
    const cases = BODIES.flatMap((name) => SIDES.map((hand) => ({ name, hand })));
    keeps(
      Object.fromEntries(cases.map(({ name, hand }): [string, readonly [unknown, unknown]] => {
        const film = AutoMovieMotionHumanPerformance.prepare({
          seed: `instrument-beat-figure-${name}-${hand}`,
          performers: [performer(bodies[name])],
          props: [baton(hand)],
          composition: playHumanOperand.compose(figure(hand, 90)),
        });
        if (!film.success) return [`${name}-${hand}`, [refusal(film.errors), FIGURED]];
        const at: readonly number[] | string = listMotionFeatureTimes(film.value, { type: "at", instants: ["beat.1", "beat.2"] });
        if (typeof at === "string") return [`${name}-${hand}`, [at, FIGURED]];
        const [first, second] = at.map((t) => film.value.site("baton", "tip")(t));
        if (!first!.success || !second!.success) return [`${name}-${hand}`, ["the baton's tip has no frame", FIGURED]];
        const [a, b] = [first!.value.position, second!.value.position];
        // The figure's first ictus stands higher and further inward than its
        // second; inward is toward the body's middle, +X for the right hand.
        const inward: number = (hand === "right" ? 1 : -1) * (a.x - b.x);
        return [`${name}-${hand}`, [
          {
            higher: a.y - b.y > AutoMovieCoreFilmTolerance.SITE || `${((a.y - b.y) * 1000).toFixed(1)} mm`,
            inward: inward > AutoMovieCoreFilmTolerance.SITE || `${(inward * 1000).toFixed(1)} mm`,
          },
          FIGURED,
        ]];
      })),
      cases.map(({ name, hand }): playHumanOperand.IProps => ({
        name: `instrument-beat-figure-${name}-${hand}`,
        performers: [{ subject: "a", body: name }],
        props: [baton(hand)],
        ...figure(hand, 90),
        promises: [
          { type: "order", instants: ["beat.1", "beat.2"] },
          { type: "travel", point: { type: "site", prop: "baton", site: "tip" }, from: "beat.1", to: "beat.2", minimum: AutoMovieCoreFilmTolerance.SITE },
          { type: "contact", part: `${hand}Hand`, kind: "grip", with: "baton", open: true, during: { type: "at", instants: ["beat.1", "beat.2"] } },
        ],
      })),
    );
  });

  test("beatFigure spaces its beats by the stated tempo, so a slower tempo spaces them wider", (): void => {
    const interval = (bpm: number): number | string => {
      const film = AutoMovieMotionHumanPerformance.prepare({
        seed: `instrument-beat-figure-tempo-${bpm}`,
        performers: [performer(bodies["m-average"])],
        props: [baton("right")],
        composition: playHumanOperand.compose(figure("right", bpm)),
      });
      if (!film.success) return refusal(film.errors);
      const at: readonly number[] | string = listMotionFeatureTimes(film.value, { type: "at", instants: ["beat.1", "beat.2"] });
      return typeof at === "string" ? at : at[1]! - at[0]!;
    };
    const [slow, quick] = [interval(90), interval(120)];
    keeps({ wider: [typeof slow === "number" && typeof quick === "number" ? slow > quick : [slow, quick], true] }, []);
  });

  test("bowHair draws the held bow's hair across the string by the hair it takes, for a down and an up bow and any body", (): void => {
    keeps({}, BODIES.flatMap((name) => (["down", "up"] as const).map((direction): playHumanOperand.IProps => {
      const travel: readonly [number, number] = direction === "down" ? [0.18, 0.42] : [0.42, 0.18];
      const taken: number = Math.abs(travel[1] - travel[0]);
      return {
        name: `instrument-bow-${name}-${direction}`,
        performers: [{ subject: "a", body: name }],
        props: [violin(), bow()],
        phases: BOWED,
        declare: () => [
          AutoMovieMotionHumanCustody.prepareCarry({ prop: "bow", sides: ["right"], start: "start", end: "end" }),
          AutoMovieMotionHumanInstrumentStroke.bowHair({
            hand: "right",
            bow: "bow",
            string: { type: "site", entity: "violin", site: "string1" },
            tilt: 0,
            sounding: -0.4,
            travel,
            clearance: 0.035,
          }),
        ],
        promises: [
          { type: "order", instants: ["contact", "lift"] },
          {
            type: "travel",
            point: { type: "site", prop: "bow", site: "hairFrog" },
            from: "contact",
            to: "lift",
            minimum: taken - AutoMovieCoreFilmTolerance.SITE,
            maximum: taken + AutoMovieCoreFilmTolerance.SITE,
          },
          { type: "contact", part: "rightHand", kind: "grip", with: "bow", open: true, during: { type: "at", instants: ["contact", "lift"] } },
        ],
      };
    })));
  });

  test("stickStroke raises the held stick's face to the stated height, meets the surface and raises it again, for either hand, a varied height and any body", (): void => {
    const HEIGHTS: readonly [label: string, height: IAutoMovieMotionHumanInstrumentStroke.IStickStroke["height"], low: number, high: number][] = [
      ["low", 0.1, 0.1, 0.1],
      ["high", 0.2, 0.2, 0.2],
      ["varied", { type: "range", range: VARIED }, Math.min(VARIED.novice, VARIED.elite), Math.max(VARIED.novice, VARIED.elite)],
    ];
    keeps({}, BODIES.flatMap((name) => SIDES.flatMap((hand) => HEIGHTS.map(([label, height, low, high]): playHumanOperand.IProps => {
      const stroke = AutoMovieMotionHumanInstrumentStroke.stickStroke({ hand, stick: "stick", surface: HEAD, height });
      // The face stands the stated height above the head when raised.
      const face = { type: "site", prop: "stick", site: "face" } as const;
      const head = { type: "site", prop: "drum", site: "head" } as const;
      return {
        name: `instrument-stick-${name}-${hand}-${label}`,
        performers: [{ subject: "a", body: name }],
        props: [drum(hand), stick(hand)],
        phases: stroke.clock,
        declare: () => [
          AutoMovieMotionHumanCustody.prepareCarry({ prop: "stick", sides: [hand], start: "start", end: "end" }),
          AutoMovieMotionHumanInstrumentStroke.stickStroke({ hand, stick: "stick", surface: HEAD, height }).operation,
        ],
        promises: [
          { type: "order", instants: ["ready", "contact1", "recover"] },
          { type: "apart", a: face, b: head, during: { type: "at", instants: ["ready", "recover"] }, minimum: low - AutoMovieCoreFilmTolerance.SITE, maximum: high + AutoMovieCoreFilmTolerance.SITE },
          { type: "meet", a: face, b: head, during: { type: "at", instants: ["contact1"] } },
          { type: "contact", part: `${hand}Hand`, kind: "grip", with: "stick", open: true, during: { type: "at", instants: ["ready", "contact1", "recover"] } },
        ],
      };
    }))));
  });
});

/** Both hands. */
const SIDES: readonly AutoMovieHumanSide[] = ["right", "left"];

/** What the figure promises at its first two ictuses. */
const FIGURED = { higher: true, inward: true } as const;

/** A bar of two ictuses: the first high and inward, the second low and outward. */
const ICTUSES: IAutoMovieMotionHumanInstrumentStroke.IBeatFigure["ictuses"] = [
  { inward: 0.5, up: 1 },
  { inward: -0.5, up: 0 },
];

/** A bow stroke's clock: the approach, the hair set on the string, the draw and the lift. */
const BOWED: readonly playHumanOperand.IPhase[] = [
  { name: "approach", length: 0.6 },
  { name: "ready", length: 0.2, event: true },
  { name: "contact", length: 1, event: true },
  { name: "lift", length: 0.3, event: true },
];

/** A raised height that varies with the performer, the case's own input. */
const VARIED: IAutoMovieMotionHumanVariation.IRange = {
  key: "instrument.test.height",
  novice: 0.12,
  elite: 0.2,
  unit: "m",
  source: { type: "provisional", missing: "a case input, not a law" },
};

/** The drum's batter head. */
const HEAD = { type: "site", entity: "drum", site: "head" } as const;

/** The performer entered at the origin, facing +Z. */
function performer(body: IAutoMovieMotionHumanBody) {
  return { subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } } as const;
}

/** A bar of the figure beaten with the baton held in a hand, at a tempo. */
function figure(hand: AutoMovieHumanSide, bpm: number): Pick<playHumanOperand.IProps, "phases" | "declare"> {
  const { clock, operation } = AutoMovieMotionHumanInstrumentStroke.beatFigure({ baton: "baton", ictuses: ICTUSES, bars: 1, bpm });
  return {
    phases: clock,
    declare: () => [AutoMovieMotionHumanCustody.prepareCarry({ prop: "baton", sides: [hand], start: "start", end: "end" }), operation],
  };
}

/** A 0.35 m baton held in a hand, its tip along +Z. */
function baton(hand: AutoMovieHumanSide): IAutoMovieMotionHumanProp {
  return held("baton", hand, 0.004, 0.008, toolCaseContact("tip", "surface", { x: 0, y: 0, z: 0.31 }, { x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }));
}

/** A drumstick held in a hand, its face 0.31 m along +Z. */
function stick(hand: AutoMovieHumanSide): IAutoMovieMotionHumanProp {
  return held("stick", hand, 0.007, 0.014, toolCaseContact("face", "surface", { x: 0, y: 0, z: 0.31 }, { x: 0, y: -1, z: 0 }, { x: 1, y: 0, z: 0 }));
}

/** A thin rod held at its grip in a hand, with one more contact along it. */
function held(
  subject: string,
  hand: AutoMovieHumanSide,
  radius: number,
  aperture: number,
  end: ReturnType<typeof toolCaseContact>,
): IAutoMovieMotionHumanProp {
  return {
    subject,
    frame: { position: { x: hand === "right" ? -0.22 : 0.22, y: 0.95, z: 0.15 }, rotation: AutoMovieGeometryQuaternion.identity() },
    points: {},
    shapes: [
      {
        id: "shaft",
        material: "wood",
        transform: { position: { x: 0, y: 0, z: 0.14 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90) },
        kind: "capsule",
        radius,
        halfLength: 0.17,
      },
    ],
    affordances: [
      toolCaseContact("grip", "handle", { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, { grip: "precision", aperture, length: 0.06 }),
      end,
    ],
    held: { subject: "a", side: hand, site: "grip" },
  };
}

/** A side drum on a fixed stand, its head 0.9 m up before the striking hand. */
function drum(hand: AutoMovieHumanSide): IAutoMovieMotionHumanProp {
  const model = requireArchetypeFixture(AutoMovieArchetypeSideDrum.create());
  return AutoMovieMotionHumanObject.prop("drum", model, {
    at: { x: hand === "right" ? -0.15 : 0.15, y: 0.9 - model.affordance("head").frame.translation.y, z: 0.45 },
    yaw: 0,
    fixed: true,
  });
}

/** A violin fixed at the chin. */
function violin(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop("violin", requireArchetypeFixture(AutoMovieArchetypeViolin.create()), {
    at: { x: 0.15, y: 1.42, z: 0.2 },
    yaw: 0,
    fixed: true,
  });
}

/** A violin bow held in the right hand. */
function bow(): IAutoMovieMotionHumanProp {
  return {
    ...AutoMovieMotionHumanObject.prop("bow", requireArchetypeFixture(AutoMovieArchetypeInstrument.createViolinBow()), {
      at: { x: -0.2, y: 1.35, z: 0.25 },
      yaw: 0,
    }),
    held: { subject: "a", side: "right", site: "grip" },
  };
}

/** A refusal's reasons, one a line. */
function refusal(errors: readonly { axis: string; reason: string }[]): string {
  return errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n");
}

/**
 * Require each stated outcome to be as expected and each played case to keep
 * its promises, judging all of them together so one failure hides no other.
 */
function keeps(
  stated: Readonly<Record<string, readonly [actual: unknown, expected: unknown]>>,
  cases: readonly playHumanOperand.IProps[],
): void {
  assert.deepEqual(
    {
      stated: Object.fromEntries(Object.entries(stated).map(([name, [actual]]) => [name, actual])),
      played: Object.fromEntries(cases.map((props) => [props.name, playHumanOperand(props)])),
    },
    {
      stated: Object.fromEntries(Object.entries(stated).map(([name, [, expected]]) => [name, expected])),
      played: Object.fromEntries(cases.map(({ name }) => [name, []])),
    },
  );
}
