import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanWeapon,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanReach, AutoMovieMotionHumanWeapon } from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

/** The bodies every played case runs on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

const SITE: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.test.ts",
  line: 20,
  column: 3,
};

/** The blow's clock: a guard, the launch, the contact and the return. */
const BLOW: readonly playHumanOperand.IPhase[] = [
  { name: "guard", length: 0.4 },
  { name: "launch", length: 0.35, event: true },
  { name: "impact", length: 0.5, event: true },
];

/** A full delivery's time from a novice to an elite (test input). */
const DELIVERY: IAutoMovieMotionHumanVariation.IRange = {
  novice: 0.5,
  elite: 0.3,
  unit: "s",
  key: "test.delivery",
  source: { type: "provisional", missing: "a staged test input" },
};

describe("AutoMovieMotionHumanWeapon", () => {
  test("strike lands the fist on the partner's sternum at its contact, or passes it by the stated clearance on a miss, for any body", (): void => {
    playHumanOperand.keeps(BODIES.flatMap((body): IMotionFeatureCase[] => [
      struck(`weapon-strike-land-${body}`, body, { type: "land" }, [
        { type: "meet", a: FIST, b: STERNUM, during: at("a", "impact") },
      ]),
      ...[0.1, 0.2].map((clearance): IMotionFeatureCase =>
        struck(`weapon-strike-miss-${body}-${clearance}`, body, { type: "miss", clearance }, [
          {
            type: "apart",
            a: FIST,
            b: STERNUM,
            during: at("a", "impact"),
            minimum: clearance - SITE,
            maximum: clearance + SITE,
          },
        ])),
    ]));
  });

  test("feint shows the blow for its share of a full delivery's time, short of the partner, and withdraws it to where it started, for any body and share", (): void => {
    playHumanOperand.keeps(BODIES.flatMap((body) => [0.3, 0.6].map((share): IMotionFeatureCase => ({
      name: `weapon-feint-${body}-${share}`,
      location,
      performers: pair(body),
      composition: playHumanOperand.compose({
        location,
        phases: AutoMovieMotionHumanWeapon.feint({ delivery: DELIVERY, share }),
        declare: () => [blow({ type: "feint", share }, "delivery", "shown")],
        alongside: [stand()],
      }),
      promises: [
        { type: "order", instants: [own("a", "delivery"), own("a", "shown")] },
        // The shown part lasts the share of a full delivery, between an elite's and a novice's.
        { type: "last", from: own("a", "delivery"), to: own("a", "shown"), minimum: share * DELIVERY.elite, maximum: share * DELIVERY.novice },
        { type: "travel", point: FIST, from: own("a", "delivery"), to: own("a", "shown"), minimum: SITE },
        { type: "apart", a: FIST, b: STERNUM, during: at("a", "shown"), minimum: SITE },
        { type: "travel", point: FIST, from: own("a", "delivery"), to: { type: "film", bound: "end" }, maximum: SITE },
      ],
    }))));
  });

  test("defend reads the partner's placed blow, is set before its contact and holds from that contact until it releases, for any body and movement", (): void => {
    playHumanOperand.keeps(BODIES.flatMap((body) => [0.15, 0.25].map((movement): IMotionFeatureCase => ({
      name: `weapon-defend-${body}-${movement}`,
      location,
      performers: pair(body),
      composition: playHumanOperand.compose({
        location,
        subject: "b",
        action: "blow",
        playing: { anchor: "blow" },
        phases: BLOW,
        declare: () => [AutoMovieMotionHumanWeapon.strike({
          limb: "rightArm",
          effector: { type: "hand", side: "right", surface: "fist" },
          target: patch("a"),
          outcome: { type: "stop" },
          speed: 6,
          start: "launch",
          time: "impact",
          end: "end",
        })],
        alongside: [playHumanOperand.compose({
          location,
          phases: AutoMovieMotionHumanWeapon.defend({ against: { performer: "b", action: "blow" }, movement, hold: 0.3, recovery: 0.4 }),
          declare: () => [AutoMovieMotionHumanWeapon.offer({ limb: "leftArm", start: "set", end: "release" })],
        })],
      }),
      promises: [
        { type: "order", instants: [own("a", "read"), own("a", "set"), own("b", "impact"), own("a", "contact"), own("a", "release")] },
        { type: "order", instants: [own("a", "contact"), own("b", "impact")] },
        // The offered forearm takes the blow at its contact and keeps it until the release.
        {
          type: "meet",
          a: { type: "socket", subject: "b", socket: "fistRight" },
          b: { type: "region", subject: "a", region: "forearmLeft" },
          during: { type: "between", from: own("b", "impact"), to: own("a", "release") },
        },
      ],
    }))));
  });

  test("offer stops a hand driven into the partner where it first meets the chest, the hand no further in, for any body", (): void => {
    playHumanOperand.keeps(BODIES.map((body): IMotionFeatureCase => ({
      name: `weapon-offer-${body}`,
      location,
      performers: pair(body),
      composition: playHumanOperand.compose({
        location,
        phases: [
          { name: "reach", length: 0.6 },
          { name: "press", length: 0.6, event: true },
          { name: "release", length: 0.6, event: true },
        ],
        declare: () => [
          AutoMovieMotionHumanReach.arm({
            side: "left",
            stages: [{
              type: "goal",
              start: "press",
              end: "release",
              goal: {
                effector: { type: "hand", side: "left", surface: "palm" },
                target: {
                  type: "offset",
                  of: patch("b"),
                  transform: { position: { x: 0, y: -0.1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
                },
                align: "contact",
              },
            }],
            start: "start",
            back: "end",
          }),
          AutoMovieMotionHumanWeapon.offer({ limb: "leftArm", start: "reach", end: "release" }),
        ],
        alongside: [stand()],
      }),
      promises: [
        { type: "meet", a: { type: "region", region: "palmLeft" }, b: STERNUM, during: at("a", "press") },
      ],
    })));
  });
});

/** The striker's fist. */
const FIST = { type: "socket", socket: "fistRight" } as const;

/** The struck partner's sternum. */
const STERNUM = { type: "region", subject: "b", region: "sternum" } as const;

/** Face to face at arm's length: `b` 0.6 m ahead of `a`, turned to face it. */
function pair(body: string): IMotionFeatureCase["performers"] {
  return [
    { subject: "a", body },
    { subject: "b", body, at: { x: 0, y: 0, z: 0.6 }, yaw: 180 },
  ];
}

/** A standing track for the passive partner `b`, retaining floor contacts. */
function stand() {
  return playHumanOperand.compose({
    location,
    subject: "b",
    action: "stand",
    phases: [{ name: "stand", length: 0.1 }],
    declare: () => [],
  });
}

/** Performer `a` throws a right straight at `b`'s sternum, launched at `launch`, contact at `impact`. */
function struck(
  name: string,
  body: string,
  outcome: IAutoMovieMotionHumanWeapon.IOutcome,
  promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name,
    location,
    performers: pair(body),
    composition: playHumanOperand.compose({
      location,
      phases: BLOW,
      declare: () => [blow(outcome, "launch", "impact")],
      alongside: [stand()],
    }),
    promises: [{ type: "order", instants: [own("a", "launch"), own("a", "impact")] }, ...promises],
  };
}

/** `a`'s right straight at `b`'s sternum, its fist at 6 m/s at contact (test input). */
function blow(
  outcome: IAutoMovieMotionHumanWeapon.IOutcome,
  start: string,
  time: string,
): ReturnType<typeof AutoMovieMotionHumanWeapon.strike<string>> {
  return AutoMovieMotionHumanWeapon.strike({
    limb: "rightArm",
    effector: { type: "hand", side: "right", surface: "fist" },
    target: patch("b"),
    outcome,
    speed: 6,
    start,
    time,
    end: "end",
  });
}

/** The sternum of a person, on the skin. */
function patch(subject: string): IAutoMovieMotionFrameTarget {
  return { type: "surfacePatch", of: { kind: "person", subject, region: "sternum" }, placement: { type: "offset", up: 0, out: 0 } };
}

/** An event of a performer's action: `a`'s `act`, `b`'s `blow`. */
function own(subject: "a" | "b", event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject, event, action: subject === "a" ? "act" : "blow" };
}

/** The instant of one of `a`'s events. */
function at(subject: "a", event: string): IMotionFeatureCase.Span {
  return { type: "at", instants: [own(subject, event)] };
}
