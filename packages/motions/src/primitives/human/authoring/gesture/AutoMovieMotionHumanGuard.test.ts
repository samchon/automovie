import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPartSided,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import {
  AutoMovieMotionHumanGuard,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanStrike,
  AutoMovieMotionHumanWeapon,
} from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { listMotionFeatureTimes } from "../../../../executable/cases/feature/listMotionFeatureTimes";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

/** The bodies every played case runs on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

describe("AutoMovieMotionHumanGuard", () => {
  let bodies: Record<(typeof BODIES)[number], IAutoMovieMotionHumanBody>;
  beforeAll(async (): Promise<void> => {
    bodies = { "m-average": await humanFixtureBody("m-average"), "f-small": await humanFixtureBody("f-small") };
  });

  test("take steps the rear foot and then the lead foot ahead, turns the lead shoulder forward, tucks the chin, softens the knees and holds the stance, for either lead and any body", (): void => {
    const cases = BODIES.flatMap((name) => SIDES.map((lead) => ({ name, lead })));
    keeps(
      Object.fromEntries(cases.map(({ name, lead }): [string, readonly [unknown, unknown]] => [
        `${name}-${lead}`,
        [stanceAt(bodies[name], `guard-take-stance-${name}-${lead}`, { lead }, FORWARD), { foot: true, shoulder: true }],
      ])),
      cases.map(({ name, lead }) => taken(`guard-take-${name}-${lead}`, name, { lead })),
    );
  });

  test("take sets the stance's line on what it faces, for any body", (): void => {
    keeps(
      Object.fromEntries(BODIES.map((name): [string, readonly [unknown, unknown]] => [
        name,
        [stanceAt(bodies[name], `guard-take-facing-stance-${name}`, { lead: "left", facing: FACED }, FACED_LINE), { foot: true, shoulder: true }],
      ])),
      BODIES.map((name) => taken(`guard-take-facing-${name}`, name, { lead: "left", facing: FACED })),
    );
  });

  test("hold raises the stated gloves to the guard by the ready instant and keeps them there, leaving the other hand, for any body", (): void => {
    const HOLDS: readonly [label: string, hold: Pick<IAutoMovieMotionHumanGuard.IHold, "lead" | "hand">, held: readonly AutoMovieHumanSide[]][] = [
      ["both", { lead: "left" }, ["left", "right"]],
      ["lead-of-right", { lead: "right", hand: "lead" }, ["right"]],
      ["rear-of-right", { lead: "right", hand: "rear" }, ["left"]],
      ["left", { lead: "right", hand: "left" }, ["left"]],
    ];
    keeps({}, BODIES.flatMap((name) => HOLDS.map(([label, hold, held]): playHumanOperand.IProps => ({
      name: `guard-hold-${name}-${label}`,
      performers: [{ subject: "a", body: name }],
      phases: RAISE,
      declare: () => [AutoMovieMotionHumanGuard.hold({ start: "start", ready: "set", end: "end", ...hold })],
      promises: SIDES.flatMap((side): IMotionFeaturePromise[] =>
        held.includes(side)
          ? [
              { type: "travel", point: hand(side), from: { type: "film", bound: "start" }, to: "set", minimum: AutoMovieCoreFilmTolerance.SITE },
              { type: "travel", point: hand(side), from: "set", to: { type: "film", bound: "end" }, maximum: AutoMovieCoreFilmTolerance.SITE },
            ]
          : [{ type: "travel", point: hand(side), from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" }, maximum: AutoMovieCoreFilmTolerance.SITE }]),
    }))));
  });

  test("hold carries a boxing glove nearer the head than a kickboxing glove, for any body", (): void => {
    const gap = (name: (typeof BODIES)[number], style: IAutoMovieMotionHumanGuard.Style): number | string => {
      const film = AutoMovieMotionHumanPerformance.prepare({
        seed: `guard-hold-${style}-${name}`,
        performers: [performer(bodies[name])],
        composition: playHumanOperand.compose({
          phases: RAISE,
          declare: () => [AutoMovieMotionHumanGuard.hold({ start: "start", ready: "set", end: "end", lead: "left", hand: "left", style })],
        }),
      });
      if (!film.success) return refusal(film.errors);
      const at: readonly number[] | string = listMotionFeatureTimes(film.value, { type: "at", instants: ["set"] });
      if (typeof at === "string") return at;
      const pose = film.value.bones("a")(at[0]!);
      return AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(
        pose[AutoMovieGeometryBoneIndex.leftHand]!.worldPosition,
        pose[AutoMovieGeometryBoneIndex.head]!.worldPosition,
      ));
    };
    keeps(
      Object.fromEntries(BODIES.map((name): [string, readonly [unknown, unknown]] => {
        const [boxing, kickboxing] = [gap(name, "boxing"), gap(name, "kickboxing")];
        return [name, [typeof boxing === "number" && typeof kickboxing === "number" ? boxing < kickboxing : [boxing, kickboxing], true]];
      })),
      [],
    );
  });

  test("stance names the lead or the rear side by the stance the performer stands in, for any body", (): void => {
    const STANCES = [["orthodox", "left"], ["southpaw", "right"]] as const;
    keeps({}, BODIES.flatMap((name) => STANCES.flatMap(([stance, lead]) => (["lead", "rear"] as const).map((foot): playHumanOperand.IProps => {
      const acting: AutoMovieHumanSide = foot === "lead" ? lead : other(lead);
      return {
        name: `guard-stance-${name}-${stance}-${foot}`,
        performers: [{ subject: "a", body: name }],
        before: (chain) => chain.play({ name: "guard", template: AutoMovieMotionHumanStrike.guard, params: { stance, duration: 1.2 } }),
        phases: RAISE,
        declare: (): readonly IAutoMovieMotionHumanPartSided<string>[] => [{
          type: "sided",
          by: AutoMovieMotionHumanGuard.stance(foot),
          left: lift("left"),
          right: lift("right"),
        }],
        // Over the act's raise, the stated side's hand rises and the other
        // keeps its place.
        promises: [
          { type: "travel", point: hand(acting), from: ACT_RISE, to: ACT_SET, minimum: AutoMovieCoreFilmTolerance.SITE },
          { type: "travel", point: hand(other(acting)), from: ACT_RISE, to: ACT_SET, maximum: AutoMovieCoreFilmTolerance.SITE },
        ],
      };
    }))));
  });

  test("opponent places a blow at nobody on its stated line, so a high line is struck above the middle one, for any body", (): void => {
    const reach = (name: (typeof BODIES)[number], line: "high" | undefined): number | string => {
      const film = AutoMovieMotionHumanPerformance.prepare({
        seed: `guard-opponent-${line ?? "middle"}-${name}`,
        performers: [performer(bodies[name])],
        composition: playHumanOperand.compose({
          phases: BLOW,
          declare: () => [AutoMovieMotionHumanWeapon.strike({
            limb: "rightArm",
            target: AutoMovieMotionHumanGuard.opponent(line === undefined ? {} : { line }),
            outcome: { type: "extend" },
            start: "start",
            time: "impact",
            end: "end",
          })],
        }),
      });
      if (!film.success) return refusal(film.errors);
      const at: readonly number[] | string = listMotionFeatureTimes(film.value, { type: "at", instants: ["impact"] });
      return typeof at === "string" ? at : film.value.bones("a")(at[0]!)[AutoMovieGeometryBoneIndex.rightHand]!.worldPosition.y;
    };
    keeps(
      Object.fromEntries(BODIES.map((name): [string, readonly [unknown, unknown]] => {
        const [high, middle] = [reach(name, "high"), reach(name, undefined)];
        return [name, [typeof high === "number" && typeof middle === "number" ? high > middle : [high, middle], true]];
      })),
      [],
    );
  });

  test("delivery times a lone blow within its stated range, so a slower range lands later, and times a follow-up from the blow before by the stated interval", (): void => {
    const lone = (range: IAutoMovieMotionHumanVariation.IRange): number | string => impactOf(`guard-delivery-${range.key}`, undefined, range);
    const [quick, slow] = [lone(LONE), lone(SLOW)];
    const followed = impactOf("guard-delivery-combination", "jab", LONE);
    keeps(
      {
        quick: [typeof quick === "number" ? within(quick, LONE) : quick, true],
        later: [typeof quick === "number" && typeof slow === "number" ? slow > quick : [quick, slow], true],
        interval: [typeof followed === "number" ? within(followed, SAME) : followed, true],
      },
      [],
    );

    /**
     * The seconds from the start of the timed act to its contact, or from the
     * contact of the jab before it, or why it was refused.
     */
    function impactOf(seed: string, before: "jab" | undefined, range: IAutoMovieMotionHumanVariation.IRange): number | string {
      const film = AutoMovieMotionHumanPerformance.prepare({
        seed,
        performers: [performer(bodies["m-average"])],
        composition: playHumanOperand.compose({
          ...(before === undefined
            ? {}
            : {
                // A jab thrown from the guard, as a punch keeps its free glove
                // at the guard from its start.
                before: (chain) => chain
                  .play({ name: "guard", template: AutoMovieMotionHumanStrike.guard, params: { stance: "orthodox" } })
                  .play({
                    name: "jab",
                    template: AutoMovieMotionHumanStrike.punch,
                    params: { technique: "straight", hand: "lead", at: { kind: "none" } },
                  }),
              }),
          phases: {
            phases: [
              {
                name: "deliver",
                length: AutoMovieMotionHumanGuard.delivery({
                  family: "punch",
                  contact: "impact",
                  side: AutoMovieMotionHumanGuard.stance("lead"),
                  lone: range,
                  intervals: { same: SAME, alternating: ALTERNATING },
                  least: LEAST,
                }),
                event: false,
              },
              { name: "impact", length: 0.3 },
            ],
          },
          declare: () => [],
        }),
      });
      if (!film.success) return refusal(film.errors);
      const at: readonly number[] | string = listMotionFeatureTimes(film.value, {
        type: "at",
        instants: [
          before === undefined ? { type: "film", bound: "start" } : { type: "event", subject: "a", event: "impact", action: "jab" },
          { type: "event", subject: "a", event: "impact", action: "act" },
        ],
      });
      return typeof at === "string" ? at : at[1]! - at[0]!;
    }
  });
});

/** Both sides. */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Straight ahead of a performer entered at yaw 0. */
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** A point to the performer's right, which a stance can turn to face. */
const FACED: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: { position: { x: -3, y: 1.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};

/** The line from the performer to {@link FACED}. */
const FACED_LINE: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };

/** The stance's clock: the rear foot's step, the lead foot's step, the stance held. */
const STANCE: readonly playHumanOperand.IPhase[] = [
  { name: "rear", length: 0.3 },
  { name: "lead", length: 0.3, event: true },
  { name: "set", length: 0.6, event: true },
];

/** A raise to a ready instant, then a hold. */
const RAISE: readonly playHumanOperand.IPhase[] = [
  { name: "rise", length: 0.5, event: true },
  { name: "set", length: 0.5, event: true },
];

/** The opening of the act that follows the guard. */
const ACT_RISE: IMotionFeatureCase.Instant = { type: "event", subject: "a", event: "rise", action: "act" };

/** The act's own ready instant. */
const ACT_SET: IMotionFeatureCase.Instant = { type: "event", subject: "a", event: "set", action: "act" };

/** A blow's drive to its contact and its return. */
const BLOW: readonly playHumanOperand.IPhase[] = [
  { name: "drive", length: 0.3 },
  { name: "impact", length: 0.4, event: true },
];

/** A lone blow's delivery, the case's own input. */
const LONE: IAutoMovieMotionHumanVariation.IRange = {
  key: "guard.test.lone",
  novice: 0.45,
  elite: 0.3,
  unit: "s",
  source: { type: "provisional", missing: "a case input, not a law" },
};

/** A slower lone delivery, wholly after {@link LONE}. */
const SLOW: IAutoMovieMotionHumanVariation.IRange = { ...LONE, key: "guard.test.slow", novice: 0.8, elite: 0.6 };

/** The interval after a blow of the same hand. */
const SAME: IAutoMovieMotionHumanVariation.IRange = { ...LONE, key: "guard.test.same", novice: 0.6, elite: 0.5 };

/** The interval after a blow of the other hand. */
const ALTERNATING: IAutoMovieMotionHumanVariation.IRange = { ...LONE, key: "guard.test.alternating", novice: 0.4, elite: 0.35 };

/** The shortest delivery a combination leaves, the case's own input. */
const LEAST: number = 0.1;

/** The performer entered at the origin, facing +Z. */
function performer(body: IAutoMovieMotionHumanBody) {
  return { subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } } as const;
}

/** The other side. */
function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}

/** A hand's joint. */
function hand(side: AutoMovieHumanSide): IMotionFeaturePromise.ITravel["point"] {
  return { type: "joint", bone: `${side}Hand` };
}

/** A sole's socket. */
function sole(side: AutoMovieHumanSide): IMotionFeaturePromise.ITravel["point"] {
  return { type: "socket", socket: side === "left" ? "soleLeft" : "soleRight" };
}

/** Raise one arm forward by the ready instant, the case's own consumer of a side rule. */
function lift(side: AutoMovieHumanSide) {
  return AutoMovieMotionHumanPose.add<string>({
    start: "start",
    end: "end",
    rise: { start: "start", end: "set" },
    fall: 0,
    angles: { [`${side}UpperArm` as AutoMovieHumanoidBone]: [60, 0, 0] },
  });
}

/** Whether seconds lie within a range's two ends. */
function within(seconds: number, range: IAutoMovieMotionHumanVariation.IRange): true | string {
  const [low, high] = [Math.min(range.novice, range.elite), Math.max(range.novice, range.elite)];
  return (seconds >= low && seconds <= high) || `${seconds.toFixed(3)} s, outside ${low} to ${high} s`;
}

/** A refusal's reasons, one a line. */
function refusal(errors: readonly { axis: string; reason: string }[]): string {
  return errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n");
}

/** The stance taken and held, played as one case with the promises every stance keeps. */
function taken(
  name: string,
  body: (typeof BODIES)[number],
  props: Pick<IAutoMovieMotionHumanGuard.ITake, "lead" | "facing"> & { lead: AutoMovieHumanSide },
): playHumanOperand.IProps {
  const lead: AutoMovieHumanSide = props.lead;
  const from: IMotionFeatureCase.Instant = { type: "film", bound: "start" };
  const end: IMotionFeatureCase.Instant = { type: "film", bound: "end" };
  return {
    name,
    performers: [{ subject: "a", body }],
    phases: STANCE,
    declare: () => AutoMovieMotionHumanGuard.take({ start: "start", time: "lead", end: "set", holdEnd: "end", ...props }),
    promises: [
      { type: "order", instants: ["lead", "set"] },
      { type: "travel", point: sole(other(lead)), from, to: "lead", measure: "floor", minimum: AutoMovieCoreFilmTolerance.SITE },
      { type: "travel", point: sole(lead), from, to: "lead", measure: "floor", maximum: AutoMovieCoreFilmTolerance.SLIP },
      { type: "travel", point: sole(lead), from: "lead", to: "set", measure: "floor", minimum: AutoMovieCoreFilmTolerance.SITE },
      ...SIDES.map((side): IMotionFeaturePromise => ({ type: "travel", point: sole(side), from: "set", to: end, measure: "floor", maximum: AutoMovieCoreFilmTolerance.SLIP })),
      ...(["neck", "leftLowerLeg", "rightLowerLeg"] as const).map((bone): IMotionFeaturePromise => ({
        type: "bend",
        bone,
        axis: "flexion",
        since: from,
        minimum: AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE,
        during: { type: "at", instants: ["set"] },
      })),
    ],
  };
}

/**
 * Whether, as the stance is set, the lead foot and the lead shoulder stand
 * ahead of the rear ones along a line by more than the site tolerance, or why
 * the stance was refused.
 */
function stanceAt(
  body: IAutoMovieMotionHumanBody,
  seed: string,
  props: Pick<IAutoMovieMotionHumanGuard.ITake, "lead" | "facing"> & { lead: AutoMovieHumanSide },
  line: IAutoMovieVector3,
): { foot: true | string; shoulder: true | string } | string {
  const film = AutoMovieMotionHumanPerformance.prepare({
    seed,
    performers: [performer(body)],
    composition: playHumanOperand.compose({
      phases: STANCE,
      declare: () => AutoMovieMotionHumanGuard.take({ start: "start", time: "lead", end: "set", holdEnd: "end", ...props }),
    }),
  });
  if (!film.success) return refusal(film.errors);
  const at: readonly number[] | string = listMotionFeatureTimes(film.value, { type: "at", instants: ["set"] });
  if (typeof at === "string") return at;
  const pose = film.value.bones("a")(at[0]!);
  const ahead = (bone: "Foot" | "UpperArm"): true | string => {
    const by: number = AutoMovieGeometryVector3.dot(
      AutoMovieGeometryVector3.subtract(
        pose[AutoMovieGeometryBoneIndex[`${props.lead}${bone}`]]!.worldPosition,
        pose[AutoMovieGeometryBoneIndex[`${other(props.lead)}${bone}`]]!.worldPosition,
      ),
      line,
    );
    return by > AutoMovieCoreFilmTolerance.SITE || `${(by * 1000).toFixed(1)} mm ahead`;
  };
  return { foot: ahead("Foot"), shoulder: ahead("UpperArm") };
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
