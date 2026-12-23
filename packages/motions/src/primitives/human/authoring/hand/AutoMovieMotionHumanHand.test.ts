import {
  AutoMovieArchetypeHammer,
  AutoMovieArchetypeKeyboard,
  AutoMovieArchetypeUprightPiano,
} from "@automovie/archetypes";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieBody,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandShape,
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanPartPressSites,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanReach,
} from "../../../../index";
import { fastenFeatures } from "../../../../executable/cases/feature/fastenFeatures";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { playMotionFeatureCase } from "../../../../executable/cases/feature/playMotionFeatureCase";
import { readMotionFeatureInstant } from "../../../../executable/cases/feature/readMotionFeatureInstant";
import { toolCaseContact } from "../../../../executable/cases/internal/toolCaseContact";
import { here } from "../../../../internal/test/here";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { lasts } from "../../../../internal/test/motions/lasts";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { UNLIKE_PEOPLE } from "../../../../internal/test/people/UNLIKE_PEOPLE";

const { ANGLE, RIGID, SITE } = {
  ANGLE: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
  RIGID: AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
  SITE: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
};

const location = here();

const SLIDER_BODY: IAutoMovieBody = { mass: 0.005, centerOfMass: null };
const FASTEN_STROKE: number = 0.026;
const PIN_STROKE: number = 0.02;
const PULL_STROKE: number = 0.3;

describe("AutoMovieMotionHumanHand", () => {
  test("emblem forms the sign of either hand by its instant, keeps it until its release and gives the fingers back, for any body", (): void => {
    playHumanOperand.keeps(UNLIKE_PEOPLE.flatMap((body) => (["left", "right"] as const).flatMap((side) => {
      const region = (left: AutoMovieHumanoidRegion, right: AutoMovieHumanoidRegion) =>
        ({ type: "region", region: side === "left" ? left : right }) as const;
      const index = region("indexTipLeft", "indexTipRight");
      const shown = { type: "between", from: own("formed"), to: own("released") } as const;
      const sign = (
        emblem: IAutoMovieMotionHumanHandShape.Emblem,
        promises: readonly IMotionFeaturePromise[],
      ): IMotionFeatureCase => ({
        name: `hand-emblem-${emblem}-${side}-${body}`,
        location,
        performers: [{ subject: "a", body }],
        composition: playHumanOperand.compose({
          location,
          phases: [
            { name: "leave", length: 0.4 },
            { name: "formed", length: 0.6, event: true },
            { name: "released", length: 0.4, event: true },
          ],
          declare: () => [AutoMovieMotionHumanHand.emblem<string>({ side, emblem, form: "formed", release: "released", start: "leave", back: "end" })],
        }),
        promises: [
          ...promises,
          {
            type: "bend", bone: side === "left" ? "leftIndexProximal" : "rightIndexProximal", axis: "flexion",
            since: FILM_START, during: at(FILM_END), minimum: -ANGLE, maximum: ANGLE,
          },
        ],
      });
      return [
        // The ring of the sign: the index tip rests on the thumb tip.
        sign("ok", [{ type: "meet", a: index, b: region("thumbTipLeft", "thumbTipRight"), during: shown }]),
        // Two fingers stand, parted at the tips, and the ring finger is folded away from them.
        sign("victory", [
          {
            type: "apart", a: index, b: region("middleTipLeft", "middleTipRight"), during: shown,
            per: { measures: ["hand"] }, minimum: 0.1,
          },
          {
            type: "apart", a: region("middleTipLeft", "middleTipRight"), b: region("ringTipLeft", "ringTipRight"), during: shown,
            per: { measures: ["hand"] }, minimum: 0.35,
          },
        ]),
      ];
    })));
  });

  test("shape holds the named shape over its window, a fist closing the index nearer the wrist than a flat hand and a curl nearer still, and lets it go, for any body", (): void => {
    const shaped = (body: string, shape: IAutoMovieMotionHumanHand.Shape, curl: number): IMotionFeatureCase => ({
      name: `hand-shape-${shape}-${curl}-${body}`,
      location,
      performers: [{ subject: "a", body }],
      composition: playHumanOperand.compose({
        location,
        phases: [
          { name: "form", length: 0.3 },
          { name: "held", length: 0.6, event: true },
          { name: "relax", length: 0.5, event: true },
        ],
        declare: () => [AutoMovieMotionHumanHand.shape({ side: "right", shape, curl, start: "form", end: "relax" })],
      }),
      promises: [{ type: "bend", bone: "rightIndexProximal", axis: "flexion", since: FILM_START, during: at(FILM_END), minimum: -ANGLE, maximum: ANGLE }],
    });
    playHumanOperand.keeps(
      UNLIKE_PEOPLE.flatMap((body) => [shaped(body, "flat", 0), shaped(body, "fist", 0), shaped(body, "flat", 30)]),
      Object.fromEntries(UNLIKE_PEOPLE.flatMap((body) => {
        const flat = tipToWrist(shaped(body, "flat", 0), own("held"));
        const fist = tipToWrist(shaped(body, "fist", 0), own("held"));
        const curled = tipToWrist(shaped(body, "flat", 30), own("held"));
        return [
          [`hand-shape-fist-${body}`, [closer(flat, fist), true]],
          [`hand-shape-curl-${body}`, [closer(flat, curled), true]],
        ];
      })),
    );
  });

  test("close closes the hand on the hammer's grip from its closing instant until it opens, the arm bringing it there, for any body", (): void => {
    const grip: IAutoMovieMotionFrameTargetSite = { type: "site", entity: "hammer", site: "grip" };
    playHumanOperand.keeps(UNLIKE_PEOPLE.map((body): IMotionFeatureCase => ({
      name: `hand-close-${body}`,
      location,
      performers: [{ subject: "a", body }],
      props: [laid("hammer", AutoMovieArchetypeHammer.create({
        location,
        id: "hammer",
        length: 0.3302,
        gripDiameter: 0.035,
        mass: 0.675,
        headMass: 0.448,
      }, 1))],
      composition: playHumanOperand.compose({
        location,
        phases: [
          { name: "reach", length: 0.8 },
          { name: "grasp", length: 0.6, event: true },
          { name: "letGo", length: 0.6, event: true },
        ],
        declare: () => [
          AutoMovieMotionHumanReach.arm({
            side: "right",
            stages: [{ type: "goal", start: "grasp", end: "letGo", goal: { effector: { type: "hand", side: "right", surface: "grip" }, target: grip, align: "frame" } }],
            start: "start",
            back: "end",
            recourse: ["lean"],
          }),
          AutoMovieMotionHumanHand.close({ side: "right", target: grip, start: "grasp", end: "letGo", open: { start: "reach" } }),
        ],
      }),
      promises: [
        { type: "order", instants: [own("grasp"), own("gripClosed"), own("gripOpen")] },
        { type: "contact", part: "rightHand", kind: "grip", with: "hammer", open: true, during: { type: "between", from: own("grasp"), to: own("letGo") } },
        { type: "contact", part: "rightHand", with: "hammer", open: false, during: at(FILM_END) },
      ],
    })));
  });

  test("sequence moves the digits through their keys, each stated digit at its angles and the others keeping theirs, and back to where they began, for any body", (): void => {
    playHumanOperand.keeps(UNLIKE_PEOPLE.map((body): IMotionFeatureCase => ({
      name: `hand-sequence-${body}`,
      location,
      performers: [{ subject: "a", body }],
      composition: playHumanOperand.compose({
        location,
        phases: [
          { name: "leave", length: 0.2 },
          { name: "curl", length: 0.5, event: true },
          { name: "point", length: 0.5, event: true },
          { name: "rest", length: 0.5, event: true },
        ],
        declare: () => [AutoMovieMotionHumanHand.sequence({
          side: "right",
          start: "leave",
          back: "rest",
          keys: [
            { time: "curl", stop: true, digits: [{ type: "pose", digit: "index", flexion: [60, 70, 30] }] },
            {
              time: "point",
              stop: true,
              digits: [{ type: "pose", digit: "index", flexion: [0, 0, 0] }, { type: "pose", digit: "middle", flexion: [60, 70, 30] }],
            },
          ],
        })],
      }),
      promises: [
        flexion("rightIndexProximal", own("curl"), 60),
        flexion("rightIndexIntermediate", own("curl"), 70),
        flexion("rightIndexProximal", own("point"), 0),
        flexion("rightMiddleProximal", own("point"), 60),
        flexion("rightMiddleIntermediate", own("point"), 70),
        { type: "bend", bone: "rightIndexProximal", axis: "flexion", since: FILM_START, during: at(FILM_END), minimum: -ANGLE, maximum: ANGLE },
        { type: "bend", bone: "rightMiddleProximal", axis: "flexion", since: FILM_START, during: at(FILM_END), minimum: -ANGLE, maximum: ANGLE },
      ],
    })));
  });

  test("press drives the index tip down the key's dip on the key the arm brought it to and back up, and chord drives two tips down together, for any body", (): void => {
    const pressed = (body: string, chord: boolean): IMotionFeatureCase => {
      const model = pianoModel();
      const travel: number = PIANO_INPUTS.dip;
      // Middle C and the D above it, the index on C and the middle finger on D.
      const c: IAutoMovieMotionFrameTarget = { type: "site", entity: "piano", site: `key${60 - PIANO_ZERO}` };
      const d: IAutoMovieMotionFrameTarget = { type: "site", entity: "piano", site: `key${62 - PIANO_ZERO}` };
      return {
        name: `hand-${chord ? "chord" : "press"}-${body}`,
        location,
        performers: [{ subject: "a", body }],
        placement: {
          model,
          site: `key${60 - PIANO_ZERO}`,
          place: (middle) => ({
            props: [
              // A half turn about +Y maps the piano's (x, z) to (-x, -z).
              AutoMovieMotionHumanObject.prop({
                id: "piano",
                location,
                subject: model,
                frame: {
                  position: { x: -0.1 + middle.x, y: 0.95 - middle.y, z: 0.35 + middle.z },
                  rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180),
                },
                fixed: true,
              }),
            ],
          }),
        },
        composition: playHumanOperand.compose({
          location,
          phases: PRESS,
          declare: () => [
            rested("right", "indexTip", c),
            chord
              ? AutoMovieMotionHumanHand.chord({
                  side: "right",
                  keys: [
                    { digit: "indexTip", target: c, travel },
                    { digit: "middleTip", target: d, travel },
                  ],
                  start: "press",
                  time: "down",
                  holdEnd: "up",
                  end: "rest",
                })
              : AutoMovieMotionHumanHand.press({ side: "right", digit: "indexTip", target: c, travel, start: "press", time: "down", holdEnd: "up", end: "rest" }),
          ],
        }),
        promises: [
          { type: "meet", a: { type: "region", region: "indexTipRight" }, b: { type: "site", prop: "piano", site: `key${60 - PIANO_ZERO}` }, during: { type: "between", from: own("touch"), to: own("press") } },
          ...(chord
            ? [{ type: "meet", a: { type: "region", region: "middleTipRight" }, b: { type: "site", prop: "piano", site: `key${62 - PIANO_ZERO}` }, during: at(own("press")) } as const]
            : []),
          ...(chord ? (["indexTipRight", "middleTipRight"] as const) : (["indexTipRight"] as const)).flatMap((region): IMotionFeaturePromise[] => [
            { type: "travel", point: { type: "region", region }, from: own("press"), to: own("down"), measure: "height", maximum: -(travel - SITE) },
            { type: "travel", point: { type: "region", region }, from: own("press"), to: own("rest"), maximum: SITE },
          ]),
        ],
      };
    };
    playHumanOperand.keeps(UNLIKE_PEOPLE.flatMap((body) => [pressed(body, false), pressed(body, true)]));
  });

  test("pressSites carries the hand over each key in order and presses it, the arm moving between them, for any body", (): void => {
    playHumanOperand.keeps(UNLIKE_PEOPLE.map((body): IMotionFeatureCase => ({
      name: `hand-press-sites-${body}`,
      location,
      performers: [{ subject: "a", body }],
      props: [keyboard()],
      composition: playHumanOperand.compose({
        location,
        phases: [{ name: "row", length: paced }],
        declare: () => [AutoMovieMotionHumanHand.pressSites({
          side: "right",
          start: "start",
          contacts: (["j", "k", "l"] as const).map((site) => ({ target: key(site), digit: "indexTip" as const })),
        })],
      }),
      promises: [
        { type: "order", instants: [own("press1"), own("press2"), own("press3")] },
        ...(["j", "k", "l"] as const).map((site, i): IMotionFeaturePromise => ({
          type: "meet",
          a: { type: "region", region: "indexTipRight" },
          b: { type: "site", prop: "keyboard", site },
          during: at(own(`press${i + 1}`)),
        })),
        { type: "travel", point: { type: "joint", bone: "rightHand" }, from: own("press1"), to: own("press3"), minimum: SITE },
      ],
    })));
  });

  test("type presses each character's key in the text's order with its touch-typing hand, for any body and one-handed", (): void => {
    const typed = (body: string, hands: "both" | "right"): IMotionFeatureCase => ({
      name: `hand-type-${hands}-${body}`,
      location,
      performers: [{ subject: "a", body }],
      props: [keyboard()],
      composition: playHumanOperand.compose({
        location,
        phases: [{ name: "typing", length: paced }],
        declare: () => [AutoMovieMotionHumanHand.type({ keyboard: "keyboard", text: "fj", hands, start: "start" })],
      }),
      promises: [
        { type: "order", instants: [own("press1"), own("press2")] },
        { type: "contact", part: hands === "both" ? "leftHand" : "rightHand", with: "keyboard", open: true, during: at(own("press1")) },
        { type: "contact", part: "rightHand", with: "keyboard", open: true, during: at(own("press2")) },
        // Each index finger has its own key of the home row.
        ...(hands === "both" ? ([["press1", "indexTipLeft", "f"], ["press2", "indexTipRight", "j"]] as const) : [])
          .map(([event, region, site]): IMotionFeaturePromise => ({
            type: "meet", on: "floor", a: { type: "region", region }, b: { type: "site", prop: "keyboard", site }, during: at(own(event)),
          })),
      ],
    });
    playHumanOperand.keeps(UNLIKE_PEOPLE.flatMap((body) => [typed(body, "both"), typed(body, "right")]));
  });

  test("voice plays each note's key at its onset counted from the passage's time, in order, for any body", (): void => {
    playHumanOperand.keeps(UNLIKE_PEOPLE.map((body): IMotionFeatureCase => {
      const model = pianoModel();
      const travel: number = PIANO_INPUTS.dip;
      return {
        name: `hand-voice-${body}`,
        location,
        performers: [{ subject: "a", body }],
        placement: {
          model,
          site: `key${60 - PIANO_ZERO}`,
          place: (middle) => ({
            props: [
              AutoMovieMotionHumanObject.prop({
                id: "piano",
                location,
                subject: model,
                frame: {
                  position: { x: -0.1 + middle.x, y: 0.95 - middle.y, z: 0.35 + middle.z },
                  rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180),
                },
                fixed: true,
              }),
            ],
          }),
        },
        composition: playHumanOperand.compose({
          location,
          phases: [
            { name: "approach", length: 0.8 },
            { name: "play", length: 1.6, event: true },
            { name: "back", length: 0.6, event: true },
          ],
          declare: () => [AutoMovieMotionHumanHand.voice({
            instrument: { type: "keys", prefix: "key", prop: "piano", zero: PIANO_ZERO, travel },
            notes: [60, 64, 67].map((pitch, i) => ({ pitch, time: 0.5 * i, duration: 0.4 })),
            sides: ["right"],
            start: "start",
            time: "play",
            end: "back",
          })],
        }),
        promises: [
          { type: "order", instants: [own("play"), own("press1"), own("press2"), own("press3"), own("back")] },
          // The notes begin half a second apart.
          lasts(own("press1"), own("press2"), 0.5),
          lasts(own("press2"), own("press3"), 0.5),
          // Each note's own key is down by its dip as the note begins.
          ...[60, 64, 67].map((pitch, i): IMotionFeaturePromise => ({
            type: "travel", point: { type: "site", prop: "piano", site: `key${pitch - PIANO_ZERO}` },
            from: FILM_START, to: own(`press${i + 1}`), measure: "height", minimum: -travel - 0.001, maximum: -travel + 0.001,
          })),
          ...[1, 2, 3].map((i): IMotionFeaturePromise => ({ type: "contact", part: "rightHand", with: "piano", open: true, during: at(own(`press${i}`)) })),
        ],
      };
    }));
  });

  test("driveHeld turns the held scissors' thumb ring with the thumb on it and brings it back, the hand still holding and the wrist still, for any body", (): void => {
    const ring = { type: "site", prop: "scissors", site: "thumbRing" } as const;
    playHumanOperand.keeps(UNLIKE_PEOPLE.map((body): IMotionFeatureCase => ({
      name: `hand-drive-held-${body}`,
      location,
      performers: [{ subject: "a", body }],
      props: [scissors()],
      composition: playHumanOperand.compose({
        location,
        phases: [
          { name: "wait", length: 0.2 },
          { name: "open", length: 0.3, event: true },
          { name: "opened", length: 0.2, event: true },
          { name: "closing", length: 0.3, event: true },
          { name: "closed", length: 0.2, event: true },
        ],
        // The act carries the scissors in the hand that holds them, so that hand is its own.
        declare: () => [
          AutoMovieMotionHumanCustody.prepareCarry({ prop: "scissors", sides: ["right"], start: "start", end: "end" }),
          AutoMovieMotionHumanHand.driveHeld({
            prop: "scissors",
            side: "right",
            by: { digit: "thumb", site: "thumbRing" },
            start: "open",
            time: "opened",
            holdEnd: "closing",
            end: "closed",
          }),
        ],
      }),
      promises: [
        { type: "travel", point: ring, from: own("open"), to: own("opened"), minimum: SITE },
        { type: "travel", point: ring, from: own("open"), to: own("closed"), maximum: SITE },
        { type: "travel", point: { type: "joint", bone: "rightHand" }, from: own("open"), to: own("opened"), maximum: SITE },
        { type: "contact", part: "rightHand", kind: "grip", with: "scissors", open: true, during: { type: "between", from: FILM_START, to: FILM_END } },
      ],
    })));
  });

  test("fasten pinches the button and carries it its stroke through the opening, or draws the zip's pull its stroke, either way, with the hand on it, for any body", (): void => {
    const fixtures = fastenFeatures({ button: SLIDER_BODY, zip: SLIDER_BODY });
    const props = (name: string): readonly IAutoMovieMotionPerformance.IProp[] => fixtures.find((feature) => feature.name === name)!.props!;
    const site = (entity: string, id: string): IAutoMovieMotionFrameTargetSite => ({ type: "site", entity, site: id });
    const fastened = (
      body: string,
      name: string,
      fastener: IAutoMovieMotionHumanHand.IFastener,
      direction: "close" | "open",
    ): IMotionFeatureCase => ({
      name: `hand-${name}-${body}`,
      location,
      performers: [{ subject: "a", body }],
      props: [...props(name)],
      composition: playHumanOperand.compose({
        location,
        phases: [
          { name: "reach", length: 0.8 },
          { name: "pinch", length: 0.5, event: true },
          { name: "through", length: 0.5, event: true },
          { name: "back", length: 0.5, event: true },
        ],
        declare: () => [AutoMovieMotionHumanHand.fasten({ side: "right", fastener, direction, start: "reach", time: "pinch", holdEnd: "through", end: "back" })],
      }),
      promises: [
        { type: "order", instants: [own("pinched"), own("fastened")] },
        {
          type: "travel",
          point: { type: "site", prop: "placket", site: "face" },
          from: own("pinch"),
          to: own("through"),
          minimum: FASTEN_STROKE - RIGID,
        },
        { type: "contact", part: "rightHand", with: "placket", open: true, during: { type: "between", from: own("pinch"), to: own("through") } },
      ],
    });
    playHumanOperand.keeps(UNLIKE_PEOPLE.flatMap((body) => [
      fastened(body, "dress-button-close", { type: "button", button: site("placket", "face"), opening: site("placket", "opening") }, "close"),
      fastened(body, "dress-button-open", { type: "button", button: site("placket", "face"), opening: site("placket", "opening") }, "open"),
      fastened(body, "dress-zip-open", { type: "zip", pull: [site("placket", "face"), site("placket", "back")], articulation: "slider" }, "open"),
      fastened(body, "dress-zip-close", { type: "zip", pull: [site("placket", "face"), site("placket", "back")], articulation: "slider" }, "close"),
    ]));
  });

  test("separatingZip seats the pin its travel with one hand, then draws the pull its travel with the other, both pinches held to the finish, for any body", (): void => {
    const placed: readonly IAutoMovieMotionPerformance.IProp[] = fastenFeatures({
      separating: { pin: SLIDER_BODY, pull: SLIDER_BODY },
    }).find((feature) => feature.name === "dress-separating-zip-close")!.props!;
    const face = (id: string): IAutoMovieMotionFrameTargetSite => ({ type: "site", entity: "jacket", site: id });
    playHumanOperand.keeps(UNLIKE_PEOPLE.map((body): IMotionFeatureCase => ({
      name: `hand-separating-zip-${body}`,
      location,
      performers: [{ subject: "a", body }],
      props: [...placed],
      composition: playHumanOperand.compose({
        location,
        phases: [
          { name: "reach", length: 1 },
          { name: "first", length: 0.5, event: true },
          { name: "transfer", length: 1, event: true },
          { name: "finish", length: 0.5, event: true },
        ],
        declare: () => [AutoMovieMotionHumanHand.separatingZip({
          side: "right",
          pull: { pull: [face("pullFront"), face("pullBack")], articulation: "pull" },
          pin: { pull: [face("pinFront"), face("pinBack")], articulation: "pin" },
          mouth: "mouth",
          seat: "seat",
          dock: "dock",
          direction: "close",
          start: "reach",
          first: "first",
          transfer: "transfer",
          finish: "finish",
        })],
      }),
      promises: [
        { type: "travel", point: { type: "site", prop: "jacket", site: "pinFront" }, from: own("first"), to: own("transfer"), minimum: PIN_STROKE - RIGID },
        { type: "travel", point: { type: "site", prop: "jacket", site: "pullFront" }, from: own("transfer"), to: own("finish"), minimum: PULL_STROKE - RIGID },
        ...(["leftHand", "rightHand"] as const).map((part): IMotionFeaturePromise => ({
          type: "contact", part, with: "jacket", open: true, during: { type: "between", from: own("transfer"), to: own("finish") },
        })),
      ],
    })));
  });

  test("pressFacing lays the palm flat on the key field with the fingers along the performer's heading, for any body", (): void => {
    playHumanOperand.keeps(UNLIKE_PEOPLE.map((body): IMotionFeatureCase => ({
      name: `hand-press-facing-${body}`,
      location,
      performers: [{ subject: "a", body }],
      props: [keyboard()],
      composition: playHumanOperand.compose({
        location,
        phases: [
          { name: "reach", length: 0.8 },
          { name: "pressed", length: 0.6, event: true },
          { name: "lift", length: 0.6, event: true },
        ],
        declare: () => [AutoMovieMotionHumanReach.arm({
          side: "right",
          stages: [{
            type: "goal",
            start: "pressed",
            end: "lift",
            goal: {
              effector: { type: "hand", side: "right", surface: "palm" },
              target: AutoMovieMotionHumanHand.pressFacing({ target: { type: "site", entity: "keyboard", site: "homeRow" } }),
              align: "contact",
            },
          }],
          start: "start",
          back: "end",
        })],
      }),
      promises: [
        { type: "meet", a: { type: "socket", socket: "palmRight" }, b: { type: "site", prop: "keyboard", site: "homeRow" }, during: { type: "between", from: own("pressed"), to: own("lift") }, flat: true },
      ],
    })));
  });
});

/** The clock of a press on a key the arm has brought a tip to. */
const PRESS: readonly playHumanOperand.IPhase[] = [
  { name: "reach", length: 0.7 },
  { name: "touch", length: 0.3, event: true },
  { name: "press", length: 0.25, event: true },
  { name: "down", length: 0.2, event: true },
  { name: "up", length: 0.25, event: true },
  { name: "rest", length: 0.3, event: true },
];

/** A phase as long as the row of presses the case declares takes the performer. */
function paced(operations: readonly unknown[]): IAutoMovieMotionHumanOperationLength {
  return { type: "operation", operation: operations[0] as IAutoMovieMotionHumanPartPressSites<string> };
}

/** The piano's `key1` is A0, MIDI 21 (the piano's own numbering). */
const PIANO_ZERO: number = 20;

const PIANO_INPUTS = {
  width: 1.53,
  height: 1.21,
  depth: 0.61,
  mass: 228,
  keyHeight: 28 * 0.0254,
  octave: 0.165,
  keyLength: 0.15,
  blackLength: 0.095,
  dip: 0.01,
  blackRise: 0.5 * 0.0254,
  white: 0.02,
  blackWidth: 0.0137,
  gap: 0.001,
  cheek: 0.06,
  fallboard: 0.015,
  bedThickness: 0.04,
  pedal: {
    right: 0.09,
    restHeight: 0.067,
    projection: 0.095,
    width: 0.047,
    depth: 0.115,
    thickness: 0.012,
    travel: 7.256747307537,
  },
} as const;

const FILM_START: IMotionFeatureCase.Instant = { type: "film", bound: "start" };
const FILM_END: IMotionFeatureCase.Instant = { type: "film", bound: "end" };

/** A desktop keyboard 0.35 m ahead at standing typing height, its typing edge toward the performer. */
function keyboard(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "keyboard",
    location,
    subject: AutoMovieArchetypeKeyboard.create({
      location,
      id: "keyboard",
      kind: "keyboard",
      model: "numericKeypad",
      margin: 0.008,
    }),
    frame: {
      position: { x: 0, y: 0.95, z: 0.35 },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180),
    },
    fixed: true,
  });
}

/** A key of the keyboard. */
function key(site: AutoMovieArchetypeKeyboard.Key): IAutoMovieMotionFrameTarget {
  return { type: "site", entity: "keyboard", site };
}

/** An upright piano declaration with explicit measured construction inputs. */
function pianoModel() {
  return AutoMovieArchetypeUprightPiano.create({ location, id: "piano", ...PIANO_INPUTS }, 1);
}

/** A tool lying on its side to the right, its handle toward the performer. */
function laid(
  id: string,
  subject: AutoMovieMotionHumanObject.IPlacement["subject"],
): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id,
    location,
    subject,
    frame: {
      position: { x: -0.25, y: 0.9, z: 0.3 },
      // A quarter turn about +X lays the tool's +Y handle along +Z.
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
    },
    fixed: true,
  });
}

/** Held scissors with a fixed finger ring and a hinged thumb ring turning about +Y. */
function scissors(): IAutoMovieMotionPerformance.IProp {
  const rest = AutoMovieGeometryTransform.identity();
  const fingerRing = toolCaseContact(
    "fingerRing", "handle", { x: 0.015, y: 0, z: -0.07 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 },
    { grip: "precision", aperture: 0.022, length: 0.022 },
  );
  const thumbRing = toolCaseContact(
    "thumbRing", "handle", { x: -0.015, y: 0, z: -0.07 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 },
    { grip: "precision", aperture: 0.022, length: 0.022, rides: "pivot" },
  );
  const pivot = toolCaseContact(
    "pivot", "hinge", { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 },
    { travel: 30 },
  );
  return {
    id: "scissors",
    location,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    points: {},
    held: { subject: "a", side: "right", site: "fingerRing" },
    subject: {
      type: "supplied-model",
      id: "scissors",
      location,
      source: {
        type: "rig",
        entity: {
          profile: null,
          rig: {
            id: "scissors",
            bones: [
              { bone: "scissors", parent: null, rest, joint: { type: "fixed" } },
              {
                bone: "pivot",
                parent: "scissors",
                rest,
                joint: { type: "revolute", axis: { x: 0, y: 1, z: 0 }, limit: { type: "range", min: 0, max: 30 } },
              },
            ],
          },
          bodies: [
            { link: "scissors", body: { mass: 0.04, centerOfMass: null }, parts: [], shapes: [] },
            { link: "pivot", body: { mass: 0.04, centerOfMass: null }, parts: [], shapes: [] },
          ],
          sites: [
            { id: fingerRing.id, link: "scissors", affordance: fingerRing },
            { id: pivot.id, link: "scissors", affordance: pivot },
            { id: thumbRing.id, link: "pivot", affordance: thumbRing },
          ],
          slots: [],
          effectors: [],
        },
      },
    },
  };
}

/** The arm brings a digit's pad onto a key by `touch` and keeps it there until `rest`. */
function rested(
  side: "left" | "right",
  surface: IAutoMovieMotionHumanHand.DigitSurface,
  target: IAutoMovieMotionFrameTarget,
): ReturnType<typeof AutoMovieMotionHumanReach.arm<string>> {
  return AutoMovieMotionHumanReach.arm({
    side,
    stages: [{ type: "goal", start: "touch", end: "rest", goal: { effector: { type: "hand", side, surface }, target, align: "contact" } }],
    start: "start",
    back: "end",
  });
}

/** A digit joint's clinical flexion at an instant, as the key stated it. */
function flexion(
  bone: "rightIndexProximal" | "rightIndexIntermediate" | "rightMiddleProximal" | "rightMiddleIntermediate",
  instant: IMotionFeatureCase.Instant,
  degrees: number,
): IMotionFeaturePromise {
  return { type: "bend", bone, axis: "flexion", during: at(instant), minimum: degrees - ANGLE, maximum: degrees + ANGLE };
}

/** The metres from the right wrist to the index's last joint at an instant of a played case, or why it could not be read. */
function tipToWrist(feature: IMotionFeatureCase, instant: IMotionFeatureCase.Instant): number | string {
  const film = playMotionFeatureCase(motionSession(), feature);
  if (!film.success) return film.errors.map(({ reason }) => reason).join("; ");
  const time = readMotionFeatureInstant(film.value, instant);
  if (typeof time === "string") return time;
  const sample = film.value.read({ filmSecond: time });
  if (!sample.success) return sample.errors.map(({ reason }) => reason).join("; ");
  const bones = sample.value.performers.find(({ id }) => id === "a")?.bones;
  if (!bones) return "performer a has no retained bones";
  return AutoMovieGeometryVector3.distance(
    bones[AutoMovieGeometryBoneIndex.rightIndexDistal]!.worldPosition,
    bones[AutoMovieGeometryBoneIndex.rightHand]!.worldPosition,
  );
}

/** Whether the second reading lies nearer than the first by more than a site's tolerance, or why not. */
function closer(first: number | string, second: number | string): true | string {
  if (typeof first === "string" || typeof second === "string") return `${first} / ${second}`;
  return first - second > SITE || `${(first - second).toFixed(4)} m nearer`;
}

/** An event of `a`'s action. */
function own(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "act" };
}

/** At one instant. */
function at(instant: IMotionFeatureCase.Instant): IMotionFeatureCase.Span {
  return { type: "at", instants: [instant] };
}
