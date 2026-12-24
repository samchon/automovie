import {
  AutoMovieArchetypeInstrument,
  AutoMovieArchetypeSideDrum,
  AutoMovieArchetypeViolin,
} from "@automovie/archetypes";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanInstrumentStroke,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanInstrumentStroke,
  AutoMovieMotionHumanObject,
} from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import { listMotionFeatureTimes } from "../../../../executable/cases/feature/listMotionFeatureTimes";
import { playMotionFeatureCase } from "../../../../executable/cases/feature/playMotionFeatureCase";
import { toolCaseContact } from "../../../../executable/cases/internal/toolCaseContact";
import { here } from "../../../../internal/test/here";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { lasts } from "../../../../internal/test/motions/lasts";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

/** The bodies every played case runs on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

const SITE: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;

const location = here();

describe("AutoMovieMotionHumanInstrumentStroke", () => {
  test("beatFigure meets each ictus on its beat with the holding hand's baton tip, high and inward where the figure says, for either hand and any body", (): void => {
    const cases = BODIES.flatMap((name) => SIDES.map((hand) => ({ name, hand })));
    keeps(
      Object.fromEntries(cases.map(({ name, hand }): [string, readonly [unknown, unknown]] => {
        const feature: IMotionFeatureCase = {
          name: `instrument-beat-figure-${name}-${hand}`,
          location,
          performers: [{ subject: "a", body: name }],
          props: [baton(hand)],
          composition: playHumanOperand.compose({ location, ...figure(hand, 90) }),
          promises: [{ type: "order", instants: ["beat.1", "beat.2"] }],
        };
        const film = playMotionFeatureCase(motionSession(), feature);
        if (!film.success) return [`${name}-${hand}`, [refusal(film.errors), FIGURED]];
        const at: readonly number[] | string = listMotionFeatureTimes(film.value, { type: "at", instants: ["beat.1", "beat.2"] });
        if (typeof at === "string") return [`${name}-${hand}`, [at, FIGURED]];
        const [first, second] = at.map((filmSecond) => film.value.prop("baton", { filmSecond }, "tip"));
        if (!first!.success || !second!.success) return [`${name}-${hand}`, ["the baton's tip has no frame", FIGURED]];
        const [a, b] = [first!.value.position, second!.value.position];
        // The figure's first ictus stands higher and further inward than its
        // second; inward is toward the body's middle, +X for the right hand.
        const inward: number = (hand === "right" ? 1 : -1) * (a.x - b.x);
        return [`${name}-${hand}`, [
          {
            higher: a.y - b.y > SITE || `${((a.y - b.y) * 1000).toFixed(1)} mm`,
            inward: inward > SITE || `${(inward * 1000).toFixed(1)} mm`,
          },
          FIGURED,
        ]];
      })),
      cases.map(({ name, hand }): playHumanOperand.IProps => ({
        name: `instrument-beat-figure-${name}-${hand}`,
        location,
        performers: [{ subject: "a", body: name }],
        props: [baton(hand)],
        ...figure(hand, 90),
        promises: [
          { type: "order", instants: ["beat.1", "beat.2"] },
          { type: "travel", point: { type: "site", prop: "baton", site: "tip" }, from: "beat.1", to: "beat.2", minimum: SITE },
          { type: "contact", part: `${hand}Hand`, kind: "grip", with: "baton", open: true, during: { type: "at", instants: ["beat.1", "beat.2"] } },
        ],
      })),
    );
  });

  test("beatFigure spaces its beats by the stated tempo, so a slower tempo spaces them wider", (): void => {
    const interval = (bpm: number): number | string => {
      const feature: IMotionFeatureCase = {
        name: `instrument-beat-figure-tempo-${bpm}`,
        location,
        performers: [{ subject: "a", body: "m-average" }],
        props: [baton("right")],
        composition: playHumanOperand.compose({ location, ...figure("right", bpm) }),
        promises: [{ type: "order", instants: ["beat.1", "beat.2"] }],
      };
      const film = playMotionFeatureCase(motionSession(), feature);
      if (!film.success) return refusal(film.errors);
      const at: readonly number[] | string = listMotionFeatureTimes(film.value, { type: "at", instants: ["beat.1", "beat.2"] });
      return typeof at === "string" ? at : at[1]! - at[0]!;
    };
    const [slow, quick] = [interval(90), interval(120)];
    keeps({ wider: [typeof slow === "number" && typeof quick === "number" ? slow > quick : [slow, quick], true] }, []);
  });

  test("beatFigure lays its ictuses the stated size apart on any body, and refuses a figure past the arm", (): void => {
    // The two ictuses lie one size apart sideways and one in height.
    keeps({}, BODIES.flatMap((name) => [0.1, 0.2].map((size): playHumanOperand.IProps => ({
      name: `instrument-beat-figure-size-${name}-${size * 100}`,
      location,
      performers: [{ subject: "a", body: name }],
      props: [baton("right")],
      ...figure("right", 90, { size }),
      promises: [{
        type: "travel", point: { type: "site", prop: "baton", site: "tip" }, from: "beat.1", to: "beat.2",
        minimum: size * Math.SQRT2 - SITE, maximum: size * Math.SQRT2 + SITE,
      }],
    }))));
    const far: IAutoMovieMotionFrameTarget = {
      type: "offset", of: { type: "link", link: "chest" },
      transform: { position: { x: 0, y: 0, z: 3 }, rotation: AutoMovieGeometryQuaternion.identity() },
    };
    assert.match(playHumanOperand.refusals({
      name: "instrument-beat-figure-past-the-arm", location, props: [baton("right")],
      ...figure("right", 90, { frame: { left: far, right: far } }),
    })[0] ?? "played", / reach /);
  });

  test("stickStroke returns in the seconds of its own raise and fall, and refuses a height past the arm", (): void => {
    for (const name of BODIES) {
      assert.deepEqual(drummed(name, "right", 0.1), [], name);
      assert.notDeepEqual(drummed(name, "right", 3), [], name);
    }
  });

  test("bowHair draws the held bow's hair across the string by the hair it takes, for a down and an up bow and any body", (): void => {
    const bowSites = motionSession().model.product(bowModel(), { type: "affordances" });
    assert.ok(bowSites.success);
    const hairFrog = bowSites.value.find((site) => site.id === "hairFrog");
    const hairTip = bowSites.value.find((site) => site.id === "hairTip");
    assert.ok(hairFrog && hairTip);
    const hairLength: number = AutoMovieGeometryVector3.distance(hairFrog.frame.translation, hairTip.frame.translation);
    keeps({}, BODIES.flatMap((name) => (["down", "up"] as const).map((direction): playHumanOperand.IProps => {
      const travel: readonly [number, number] = direction === "down" ? [0.18, 0.42] : [0.42, 0.18];
      const taken: number = Math.abs(travel[1] - travel[0]) * hairLength;
      return {
        name: `instrument-bow-${name}-${direction}`,
        location,
        performers: [{ subject: "a", body: name }],
        props: [violin(name), bow()],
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
            minimum: taken - SITE,
            maximum: taken + SITE,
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
    const drumModel = AutoMovieArchetypeSideDrum.create({ location, id: "drum" });
    playHumanOperand.keeps(BODIES.flatMap((name) => SIDES.flatMap((hand) => HEIGHTS.map(([label, height, low, high]): IMotionFeatureCase => {
      const stroke = AutoMovieMotionHumanInstrumentStroke.stickStroke({
        hand, stick: "stick", surface: HEAD, height,
        raise: 0.25, fall: 0.15, rebound: 0.15, recover: 0.3,
      });
      const face = { type: "site", prop: "stick", site: "face" } as const;
      const head = { type: "site", prop: "drum", site: "head" } as const;
      return {
        name: `instrument-stick-${name}-${hand}-${label}`,
        location,
        performers: [{ subject: "a", body: name }],
        placement: {
          model: drumModel,
          site: "head",
          place: (headPoint) => ({
            props: [
              AutoMovieMotionHumanObject.prop({
                id: "drum",
                location,
                subject: drumModel,
                frame: {
                  position: {
                    x: (hand === "right" ? -1 : 1) * STAGE[name].drum.x,
                    y: STAGE[name].drum.y - headPoint.y,
                    z: STAGE[name].drum.z,
                  },
                  rotation: AutoMovieGeometryQuaternion.identity(),
                },
                fixed: true,
              }),
              stick(hand),
            ],
          }),
        },
        composition: playHumanOperand.compose({
          location,
          phases: stroke.clock,
          declare: () => [
            AutoMovieMotionHumanCustody.prepareCarry({ prop: "stick", sides: [hand], start: "start", end: "end" }),
            stroke.operation,
          ],
        }),
        promises: [
          { type: "order", instants: ["ready", "contact1", "recover"] },
          lasts("start", "ready", 0.25), lasts("ready", "contact1", 0.15),
          lasts("contact1", "recover", 0.15), lasts("recover", "end", 0.3),
          { type: "apart", a: face, b: head, during: { type: "at", instants: ["ready", "recover"] }, minimum: low - SITE, maximum: high + SITE },
          { type: "meet", a: face, b: head, during: { type: "at", instants: ["contact1"] } },
          { type: "contact", part: `${hand}Hand`, kind: "grip", with: "stick", open: true, during: { type: "at", instants: ["ready", "contact1", "recover"] } },
        ],
      };
    }))));
  });
});

/**
 * One stroke of a held stick on a drum's head.
 *
 * @param height The raised height, metres.
 * @returns The findings.
 */
function drummed(name: keyof typeof STAGE, hand: AutoMovieHumanSide, height: number): string[] {
  const model = AutoMovieArchetypeSideDrum.create({ location, id: "drum" });
  const stroke = AutoMovieMotionHumanInstrumentStroke.stickStroke({ hand, stick: "stick", surface: HEAD, height, raise: 0.25, fall: 0.15 });
  return playHumanOperand.feature({
    name: `instrument-stick-raised-${name}-${hand}`,
    location,
    performers: [{ subject: "a", body: name }],
    placement: {
      model,
      site: "head",
      place: (head) => ({
        props: [
          AutoMovieMotionHumanObject.prop({
            id: "drum", location, subject: model, fixed: true,
            frame: {
              position: { x: (hand === "right" ? -1 : 1) * STAGE[name].drum.x, y: STAGE[name].drum.y - head.y, z: STAGE[name].drum.z },
              rotation: AutoMovieGeometryQuaternion.identity(),
            },
          }),
          stick(hand),
        ],
      }),
    },
    composition: playHumanOperand.compose({
      location, phases: stroke.clock,
      declare: () => [
        AutoMovieMotionHumanCustody.prepareCarry({ prop: "stick", sides: [hand], start: "start", end: "end" }),
        stroke.operation,
      ],
    }),
    // An absent rebound takes the fall's seconds and an absent recovery the raise's.
    promises: [
      lasts("contact1", "recover", 0.15), lasts("recover", "end", 0.25),
      // The stick is back at its height as the recovery begins.
      {
        type: "apart", a: { type: "site", prop: "stick", site: "face" }, b: { type: "site", prop: "drum", site: "head" },
        during: { type: "at", instants: ["recover"] }, minimum: height - SITE, maximum: height + SITE,
      },
    ],
  });
}

/** Both hands. */
const SIDES: readonly AutoMovieHumanSide[] = ["right", "left"];

/** What the figure promises at its first two ictuses. */
const FIGURED = { higher: true, inward: true } as const;

/** A bar of two ictuses: the first high and inward, the second low and outward. */
const ICTUSES: IAutoMovieMotionHumanInstrumentStroke.IBeatFigure["ictuses"] = [
  { inward: 0.5, up: 1 },
  { inward: -0.5, up: 0 },
];

/** Conducting frames for the baton's tip, a forearm and a baton ahead of the shoulders. */
const CONDUCT_FRAME: AutoMovieMotionHumanInstrumentStroke.IBeatFigure["frame"] = {
  left: {
    type: "offset",
    of: { type: "link", link: "chest" },
    transform: { position: { x: 0.22, y: 0, z: 0.55 }, rotation: AutoMovieGeometryQuaternion.identity() },
  },
  right: {
    type: "offset",
    of: { type: "link", link: "chest" },
    transform: { position: { x: -0.22, y: 0, z: 0.55 }, rotation: AutoMovieGeometryQuaternion.identity() },
  },
};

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
  source: { type: "derived", formula: "the two ends that this case states", from: [] },
};

/** The drum's batter head. */
const HEAD = { type: "site", entity: "drum", site: "head" } as const;

/** A bar of the figure beaten with the baton held in a hand, at a tempo. */
function figure(
  hand: AutoMovieHumanSide,
  bpm: number,
  changed: Partial<Pick<AutoMovieMotionHumanInstrumentStroke.IBeatFigure, "size" | "frame">> = {},
): Pick<playHumanOperand.IProps, "phases" | "declare"> {
  const { clock, operation } = AutoMovieMotionHumanInstrumentStroke.beatFigure({
    baton: "baton",
    ictuses: ICTUSES,
    bars: 1,
    bpm,
    frame: CONDUCT_FRAME,
    size: 0.2,
    rise: 0.25,
    lead: 0.75,
    ...changed,
  });
  return {
    phases: clock,
    declare: () => [AutoMovieMotionHumanCustody.prepareCarry({ prop: "baton", sides: [hand], start: "start", end: "end" }), operation],
  };
}

/** A 0.35 m baton held in a hand, its tip along +Z. */
function baton(hand: AutoMovieHumanSide): IAutoMovieMotionPerformance.IProp {
  return held("baton", hand, 0.004, 0.008, toolCaseContact("tip", "surface", { x: 0, y: 0, z: 0.31 }, { x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }));
}

/** A drumstick held in a hand, its face 0.31 m along +Z. */
function stick(hand: AutoMovieHumanSide): IAutoMovieMotionPerformance.IProp {
  return held("stick", hand, 0.007, 0.014, toolCaseContact("face", "surface", { x: 0, y: 0, z: 0.31 }, { x: 0, y: -1, z: 0 }, { x: 1, y: 0, z: 0 }));
}

/** A thin rod held at its grip in a hand, with one more contact along it. */
function held(
  id: string,
  hand: AutoMovieHumanSide,
  radius: number,
  aperture: number,
  end: ReturnType<typeof toolCaseContact>,
): IAutoMovieMotionPerformance.IProp {
  const grip = toolCaseContact("grip", "handle", { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, { grip: "precision", aperture, length: 0.06 });
  return {
    id,
    location,
    frame: { position: { x: hand === "right" ? -0.22 : 0.22, y: 0.95, z: 0.15 }, rotation: AutoMovieGeometryQuaternion.identity() },
    points: {},
    held: { subject: "a", side: hand, site: "grip" },
    subject: {
      type: "supplied-model",
      id,
      location,
      source: {
        type: "rig",
        entity: {
          profile: null,
          rig: {
            id,
            bones: [{ bone: id, parent: null, rest: AutoMovieGeometryTransform.identity(), joint: { type: "fixed" } }],
          },
          bodies: [{
            link: id,
            body: { mass: 0.05, centerOfMass: null },
            parts: [],
            shapes: [{
              id: "shaft",
              material: "wood",
              transform: { position: { x: 0, y: 0, z: 0.14 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90) },
              kind: "capsule",
              radius,
              halfLength: 0.17,
            }],
          }],
          sites: [
            { id: grip.id, link: id, affordance: grip },
            { id: end.id, link: id, affordance: end },
          ],
          slots: [],
          effectors: [],
        },
      },
    },
  };
}

/** Where the instruments stand for each body: under the chin, and a hand below the elbow clear of the hip. */
const STAGE = {
  "m-average": { violin: { x: 0.15, y: 1.42, z: 0.2 }, drum: { x: 0.15, y: 0.9, z: 0.45 } },
  "f-small": { violin: { x: 0.13, y: 1.23, z: 0.18 }, drum: { x: 0.18, y: 0.8, z: 0.46 } },
} as const;

/** A violin fixed under the chin of a body. */
function violin(body: keyof typeof STAGE): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "violin",
    location,
    subject: AutoMovieArchetypeViolin.create({ location, id: "violin", scroll: 0.09, mass: 0.45 }),
    frame: { position: STAGE[body].violin, rotation: AutoMovieGeometryQuaternion.identity() },
    fixed: true,
  });
}

/** A violin bow model declaration. */
function bowModel() {
  return AutoMovieArchetypeInstrument.createViolinBow({
    location,
    id: "bow",
    radius: 0.004,
    grip: 0.042,
    frogWidth: 0.038,
    frogDepth: 0.013,
    tipWidth: 0.01,
    ribbonThickness: 0.001,
    ribbonWidth: 0.008,
  });
}

/** A violin bow held in the right hand. */
function bow(): IAutoMovieMotionPerformance.IProp {
  return {
    ...AutoMovieMotionHumanObject.prop({
      id: "bow",
      location,
      subject: bowModel(),
      frame: { position: { x: -0.2, y: 1.35, z: 0.25 }, rotation: AutoMovieGeometryQuaternion.identity() },
    }),
    held: { subject: "a", side: "right", site: "grip" },
  };
}

/** A refusal's reasons, one a line. */
function refusal(errors: readonly { reason: string }[]): string {
  return errors.map(({ reason }) => reason).join("\n");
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
