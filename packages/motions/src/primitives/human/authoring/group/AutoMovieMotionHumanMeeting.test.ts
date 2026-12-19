import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreEntity,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieComposition,
  IAutoMovieEntity,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieScheduleCue,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanMeeting,
  AutoMovieMotionHumanPerformance,
} from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { readMotionFeatureInstant } from "../../../../executable/cases/feature/readMotionFeatureInstant";
import { requireArchetypeFixture } from "../../../../internal/test/requireArchetypeFixture";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

/** The bodies every played case runs on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

/** Each pairing of the bodies, first performer then second. */
const PAIRS = [["m-average", "f-small"], ["f-small", "m-average"]] as const;

/** The meeting kinds the played cases make: a held contact and a rebound. */
const MET = ["handshake", "highFive"] as const;

/** The right hand's fingers a clasp closes, by the joint at their knuckles. */
const FINGERS = ["rightIndexProximal", "rightMiddleProximal", "rightRingProximal", "rightLittleProximal"] as const;

describe("AutoMovieMotionHumanMeeting", () => {
  let bodies: Record<(typeof BODIES)[number], IAutoMovieMotionHumanBody>;
  beforeAll(async (): Promise<void> => {
    bodies = { "m-average": await humanFixtureBody("m-average"), "f-small": await humanFixtureBody("f-small") };
  });

  test("kinds lists each kind's roles, timing and source as a copy the caller cannot change", (): void => {
    const first = AutoMovieMotionHumanMeeting.kinds();
    const width: number = first.handshake.timing.width;
    (first.handshake.timing as { width: number }).width = width + 1;
    assert.deepEqual(
      {
        width: AutoMovieMotionHumanMeeting.kinds().handshake.timing.width,
        sourced: Object.values(first).every(({ source, roles }) => source.length > 0 && roles.length >= 2),
      },
      { width, sourced: true },
    );
  });

  test("share brings both roles' palms together between the two bodies on one agreed clock, and dwell holds them for the kind's dwell, for each pairing of bodies", (): void => {
    keeps(PAIRS.flatMap(([first, second]) => MET.map((kind): IMotionFeatureCase => {
      const range = AutoMovieMotionHumanMeeting.kinds()[kind].timing.dwell.seconds;
      return {
        name: `meeting-share-${kind}-${first}-${second}`,
        performers: FACING(first, second),
        composition: met(kind, false),
        promises: [
          { type: "order", instants: [own("a", kind, "contact"), own("b", kind, "contact")] },
          { type: "order", instants: [own("b", kind, "contact"), own("a", kind, "contact")] },
          {
            type: "meet",
            a: { type: "socket", subject: "a", socket: "palmRight" },
            b: { type: "socket", subject: "b", socket: "palmRight" },
            during: { type: "at", instants: [own("a", kind, "contact")] },
          },
          {
            type: "last",
            from: own("a", kind, "contact"),
            to: own("a", kind, "part"),
            minimum: Math.min(range.novice, range.elite),
            maximum: Math.max(range.novice, range.elite),
          },
        ],
      };
    })));
  });

  test("clasp closes each hand's fingers round the partner's same-side hand from the contact until it parts, beyond the same meeting without it, for each pairing of bodies", (): void => {
    const flexed = (first: (typeof BODIES)[number], second: (typeof BODIES)[number], clasped: boolean) => {
      const film = AutoMovieMotionHumanPerformance.prepare({
        seed: `meeting-clasp-${first}-${second}`,
        performers: [performer("a", bodies[first], 0, 0), performer("b", bodies[second], APART, 180)],
        composition: met("handshake", clasped),
      });
      if (!film.success) return refusal(film.errors);
      return Object.fromEntries((["a", "b"] as const).flatMap((subject) => (["contact", "part"] as const).map((event): [string, number[] | string] => {
        const at: number | string = readMotionFeatureInstant(film.value, own(subject, "handshake", event));
        if (typeof at === "string") return [`${subject}-${event}`, at];
        const joints = film.value.pose(subject)(at).joints;
        return [`${subject}-${event}`, FINGERS.map((bone) => joints.find((joint) => joint.bone === bone)?.flexion ?? 0)];
      })));
    };
    keeps(
      PAIRS.map(([first, second]): IMotionFeatureCase => ({
        name: `meeting-clasp-${first}-${second}`,
        performers: FACING(first, second),
        composition: met("handshake", true),
        promises: [{
          type: "meet",
          a: { type: "socket", subject: "a", socket: "palmRight" },
          b: { type: "socket", subject: "b", socket: "palmRight" },
          during: { type: "between", from: own("a", "handshake", "contact"), to: own("a", "handshake", "part") },
        }],
      })),
      Object.fromEntries(PAIRS.map(([first, second]): [string, readonly [unknown, unknown]] => {
        const [closed, open] = [flexed(first, second, true), flexed(first, second, false)];
        if (typeof closed === "string" || typeof open === "string") return [`${first}-${second}`, [[closed, open], "both played"]];
        return [`${first}-${second}`, [
          Object.fromEntries(Object.entries(closed).map(([at, angles]) => [at, typeof angles === "string" || typeof open[at] === "string"
            ? [angles, open[at]]
            : FINGERS.filter((_, index) => angles[index]! - (open[at] as number[])[index]! < AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE)])),
          Object.fromEntries(Object.keys(closed).map((at) => [at, []])),
        ]];
      })),
    );
  });

  test("wait ends a phase the stated delay after the partner's event, or after the performer's own reaction, for any body", (): void => {
    const waited = (body: string, delay: number | undefined, promises: readonly IMotionFeaturePromise[]): IMotionFeatureCase => ({
      name: `meeting-wait-${body}-${delay ?? "reaction"}`,
      performers: [
        { subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0 },
        { subject: "b", body, at: { x: 0, y: 0, z: 1.5 }, yaw: 180 },
      ],
      composition: waiting(delay),
      promises,
    });
    const cue: IMotionFeatureCase.IEvent = own("a", "signal", "cue");
    const go: IMotionFeatureCase.IEvent = own("b", "answer", "go");
    keeps(
      BODIES.flatMap((body) => [
        ...[0.25, 0.5].map((delay) => waited(body, delay, [{ type: "last", from: cue, to: go, minimum: delay, maximum: delay }])),
        waited(body, undefined, [{ type: "order", instants: [cue, go] }]),
      ]),
      Object.fromEntries(BODIES.map((body): [string, readonly [unknown, unknown]] => {
        const film = AutoMovieMotionHumanPerformance.prepare({
          seed: `meeting-wait-${body}-reaction`,
          performers: [performer("a", bodies[body], 0, 0), performer("b", bodies[body], 1.5, 180)],
          composition: waiting(undefined),
        });
        if (!film.success) return [`reaction-${body}`, [refusal(film.errors), true]];
        const [heard, answered] = [readMotionFeatureInstant(film.value, cue), readMotionFeatureInstant(film.value, go)];
        return [`reaction-${body}`, [
          typeof heard === "number" && typeof answered === "number" ? answered > heard || `${answered} s at ${heard} s` : [heard, answered],
          true,
        ]];
      })),
    );
  });

  test("cue reaches the cued entity's track once, at its instant", (): void => {
    const model: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(requireArchetypeFixture(AutoMovieArchetypeHorse.create({}, 3)));
    let heard: readonly IAutoMovieScheduleCue[] = [];
    const played = AutoMovieMotionHumanPerformance.prepare({
      seed: "leg aid",
      performers: [performer("a", bodies["m-average"], 0, 0)],
      entities: [{
        id: "horse",
        model,
        plan: ({ cues }) => {
          heard = cues;
          return {
            entity: model,
            start: 0,
            end: 2,
            pose: () => ({ root: { position: { x: 2, y: 0, z: 0 }, rotation: AutoMovieCoreQuaternion.identity() }, links: {}, travels: {} }),
            rate: () => null,
            cycles: [],
            instants: [],
          };
        },
      }],
      composition: playHumanOperand.compose({
        action: "aid",
        phases: [{ name: "sit", length: 0.6 }, { name: "aid", length: 0.5, event: true }],
        declare: () => [AutoMovieMotionHumanMeeting.cue({ entity: "horse", name: "legAid", time: "aid" })],
      }),
    });
    if (!played.success) assert.fail(refusal(played.errors));
    const given: number | string = readMotionFeatureInstant(played.value, own("a", "aid", "aid"));
    assert.deepEqual(heard.map(({ name, time }) => [name, time]), [["legAid", given]]);
  });

  test("link keeps the stated hand on the partner's waist through its window, and refuses no holds, the performer itself as partner, or compliance on the lead, for any body", (): void => {
    const linked = (
      name: string,
      body: string,
      change: Partial<Parameters<typeof AutoMovieMotionHumanMeeting.link<string>>[0]>,
      promises: readonly IMotionFeaturePromise[],
    ): IMotionFeatureCase => ({
      name,
      // Side by side, b at a's right, a's arm about b's waist.
      performers: [
        { subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0 },
        { subject: "b", body, at: { x: -0.5, y: 0, z: 0 }, yaw: 0 },
      ],
      composition: playHumanOperand.compose({
        phases: [{ name: "reach", length: 0.8 }, { name: "held", length: 0.8, event: true }],
        declare: () => [AutoMovieMotionHumanMeeting.link<string>({
          partner: "b",
          holds: [{ effector: { type: "hand", side: "right" }, on: { type: "site", entity: "b", site: "kidneyLeft" }, kind: "bear" }],
          role: "lead",
          start: "held",
          end: "end",
          ...change,
        })],
        alongside: [AutoMovieMotionHumanChain.subject("b").play({ name: "stand", template: STAND, params: {} })],
      }),
      promises,
    });
    keeps(BODIES.flatMap((body) => [
      linked(`meeting-link-${body}`, body, {}, [
        {
          type: "meet",
          a: { type: "socket", subject: "a", socket: "palmRight" },
          b: { type: "region", subject: "b", region: "kidneyLeft" },
          during: { type: "between", from: "held", to: { type: "film", bound: "end" } },
        },
        { type: "contact", subject: "a", part: "rightHand", kind: "bear", with: "b", open: true, during: { type: "at", instants: ["held"] } },
      ]),
      linked(`meeting-link-no-holds-${body}`, body, { holds: [] }, [{ type: "refuse", axis: "groups[0][0].props.holds" }]),
      linked(`meeting-link-self-${body}`, body, { partner: "a" }, [{ type: "refuse", axis: "groups[0][0].props.partner" }]),
      linked(`meeting-link-compliant-lead-${body}`, body, { compliance: { delay: 0.1, frequency: 2, damping: 0.5 } }, [
        { type: "refuse", axis: "groups[0][0].props.compliance" },
      ]),
    ]));
  });

  test("mesh fits a key pose of two performers to their bodies, keeping its contact's offset and its anchored ankle at their places in the frame, and refuses an absent role", (): void => {
    const lead = key(bodies["m-average"], -0.35, 0);
    const follow = key(bodies["m-average"], 0.35, 180);
    const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      lead.bones[AutoMovieCoreBoneIndex.rightHand]!.worldPosition,
      follow.bones[AutoMovieCoreBoneIndex.leftHand]!.worldPosition,
    );
    const anchored: IAutoMovieVector3 = lead.bones[AutoMovieCoreBoneIndex.leftFoot]!.worldPosition;
    const placed = (point: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieCoreVector3.add(FRAME.position, AutoMovieCoreQuaternion.rotateVector(FRAME.rotation, point));
    const meshed = (role: string): IAutoMovieComposition => AutoMovieMotionHumanChain.together(
      (["a", "b"] as const).map((subject) => {
        const played: string = subject === "a" ? "lead" : "follow";
        return {
          chain: AutoMovieMotionHumanChain.subject(subject),
          playing: {
            name: "embrace",
            params: {},
            template: mutual("embrace", played, { lead: EMBRACE, follow: EMBRACE }, [
              subject === "a" ? { role: "follow", subject: "b" } : { role: "lead", subject: "a" },
            ], [
              AutoMovieMotionHumanMeeting.mesh<string>({
                role: subject === "a" ? role : played,
                roles: [{ name: "lead", subject: "a" }, { name: "follow", subject: "b" }],
                frame: { type: "world", transform: FRAME },
                pose: { lead, follow },
                contacts: [{ a: { role: "lead", bone: "rightHand" }, b: { role: "follow", bone: "leftHand" } }],
                anchors: [{ role: "lead", bone: "leftFoot", point: anchored }],
                start: "hold",
                end: "back",
              }),
            ]),
          },
        };
      }),
    ).node;
    const entered = [
      { ...performer("a", bodies["m-average"], 0, 90), at: placed({ x: 0, y: 0, z: -0.35 }) },
      { ...performer("b", bodies["m-average"], 0, 270), at: placed({ x: 0, y: 0, z: 0.35 }) },
    ];
    const film = AutoMovieMotionHumanPerformance.prepare({ seed: "meeting-mesh", performers: entered, composition: meshed("lead") });
    const kept = ((): Record<"contact" | "anchor", true | string> | string => {
      if (!film.success) return refusal(film.errors);
      const at: number | string = readMotionFeatureInstant(film.value, own("a", "embrace", "hold"));
      if (typeof at === "string") return at;
      const [a, b] = [film.value.bones("a")(at), film.value.bones("b")(at)];
      const contact: number = AutoMovieCoreVector3.distance(
        AutoMovieCoreVector3.subtract(a[AutoMovieCoreBoneIndex.rightHand]!.worldPosition, b[AutoMovieCoreBoneIndex.leftHand]!.worldPosition),
        AutoMovieCoreQuaternion.rotateVector(FRAME.rotation, offset),
      );
      const anchor: number = AutoMovieCoreVector3.distance(a[AutoMovieCoreBoneIndex.leftFoot]!.worldPosition, placed(anchored));
      return {
        contact: contact <= AutoMovieCoreFilmTolerance.SITE || `${(contact * 1000).toFixed(1)} mm off`,
        anchor: anchor <= AutoMovieCoreFilmTolerance.SITE || `${(anchor * 1000).toFixed(1)} mm off`,
      };
    })();
    const absent = AutoMovieMotionHumanPerformance.prepare({ seed: "meeting-mesh-absent", performers: entered, composition: meshed("absent") });
    assert.deepEqual(
      { kept, refused: absent.success ? "played" : absent.errors[0]!.axis },
      { kept: { contact: true, anchor: true }, refused: "groups[0][0].props.role" },
    );
  });
});

/** The frame the key pose stands in: two metres aside, turned a quarter. */
const FRAME: IAutoMovieRigidTransform = {
  position: { x: 2, y: 0, z: 1 },
  rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
};

/** The key pose's clock, the same for both roles: come together, hold, part. */
const EMBRACE: IAutoMovieMotionHumanAgreedRole<string, string> = {
  action: "embrace",
  props: {
    phases: [
      { name: "come", length: 0.8, fixed: true, event: false },
      { name: "hold", length: 0.6, fixed: true },
      { name: "back", length: 0.6, fixed: true },
    ],
  },
};

/** Metres between two people face to face at an arm's length, as the other meeting cases stand. */
const APART: number = 0.6;

/** Two people face to face at an arm's length. */
function FACING(first: string, second: string): IMotionFeatureCase["performers"] {
  return [
    { subject: "a", body: first, at: { x: 0, y: 0, z: 0 }, yaw: 0 },
    { subject: "b", body: second, at: { x: 0, y: 0, z: APART }, yaw: 180 },
  ];
}

/** One layer of declared operations over the entered body. */
const LAYER = AutoMovieMotionCompiler.human<string, string>({
  type: "human",
  timing: { type: "input" },
  base: { type: "entered", props: {} },
  parts: [{ type: "inputs", index: 0, over: [0] }],
  policy: {},
});

/** A performer who publishes `cue` after half a second. */
function SIGNAL(context: IAutoMovieMotionHumanActionContext<object>): ReturnType<typeof LAYER> {
  return LAYER(context, {
    timing: { phases: [{ name: "rest", length: 0.5, fixed: true, event: false }, { name: "cue", length: 0.5, fixed: true }], names: {} },
    groups: [[]],
  });
}

/** A performer who stands where entered for two seconds. */
function STAND(context: IAutoMovieMotionHumanActionContext<object>): ReturnType<typeof LAYER> {
  return LAYER(context, { timing: { phases: [{ name: "stand", length: 2, fixed: true }], names: {} }, groups: [[]] });
}

/** One role's operations on the clock every role of an act agrees on. */
function mutual(
  act: string,
  role: string,
  roles: Readonly<Record<string, IAutoMovieMotionHumanAgreedRole<string, string>>>,
  partners: readonly IAutoMovieMotionHumanActionContext.IPartner[],
  operands: readonly IAutoMovieMotionHumanOperand<string>[],
): (context: IAutoMovieMotionHumanActionContext<object>) => ReturnType<typeof LAYER> {
  const prepare = AutoMovieMotionCompiler.human<string, string>({
    type: "human",
    timing: { type: "agreed", act, role, roles },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0, over: [0] }],
    policy: {},
  });
  return (context) => prepare(context, { partners, groups: [operands] });
}

/**
 * Both performers meet with their right palms in a contact of the kind: each
 * palm goes to its role's place on the agreed clock, stays for the kind's
 * dwell, and closes round the partner's hand when `clasped`.
 */
function met(kind: (typeof MET)[number], clasped: boolean): IAutoMovieComposition {
  const [first, second] = AutoMovieMotionHumanMeeting.kinds()[kind].roles.map(({ name }) => name);
  const roleOf: Readonly<Record<"a" | "b", string>> = { a: first!, b: second! };
  const shared: IAutoMovieMotionHumanMeeting.IShared = AutoMovieMotionHumanMeeting.share({
    kind,
    roles: [
      { name: roleOf.a, subject: "a", side: "right" },
      { name: roleOf.b, subject: "b", side: "right" },
    ],
  });
  const timed = (role: string): IAutoMovieMotionHumanAgreedRole<string, string> => ({
    action: kind,
    props: {
      phases: [
        {
          name: "approach",
          length: {
            type: "aimed",
            reach: {
              type: "effector",
              limb: "rightArm",
              side: "right",
              target: shared.frames[role]!,
              effector: { type: "hand", side: "right", surface: "palm" },
            },
            target: shared.width,
          },
          event: false,
        },
        { name: "contact", length: AutoMovieMotionHumanMeeting.dwell(shared), still: true },
        { name: "part", length: 0.5 },
      ],
    },
  });
  const roles = { [roleOf.a]: timed(roleOf.a), [roleOf.b]: timed(roleOf.b) };
  return AutoMovieMotionHumanChain.together(
    (["a", "b"] as const).map((subject) => {
      const partner: "a" | "b" = subject === "a" ? "b" : "a";
      return {
        chain: AutoMovieMotionHumanChain.subject(subject),
        playing: {
          name: kind,
          params: {},
          template: mutual(kind, roleOf[subject], roles, [{ role: roleOf[partner], subject: partner }], [
            {
              type: "reachArm",
              props: {
                side: "right",
                stages: [{
                  type: "goal",
                  goal: { effector: { type: "hand", side: "right", surface: "palm" }, target: shared.frames[roleOf[subject]]!, align: "frame" },
                  start: "contact",
                  end: "part",
                  touch: true,
                }],
                back: "end",
              },
            },
            ...(clasped ? [AutoMovieMotionHumanMeeting.clasp<string>({ partner, side: "right", start: "contact", end: "part" })] : []),
          ]),
        },
      };
    }),
  ).node;
}

/**
 * Performer `b` answers on `go`, which opens once `b` has waited for `a`'s
 * `cue`, by `delay` or by its own reaction.
 */
function waiting(delay: number | undefined): IAutoMovieComposition {
  return playHumanOperand.compose({
    subject: "b",
    action: "answer",
    phases: {
      phases: [
        {
          name: "wait",
          length: AutoMovieMotionHumanMeeting.wait({ partner: "signal", event: "cue", ...(delay === undefined ? {} : { delay }) }),
          event: false,
        },
        { name: "go", length: 0.3, fixed: true },
      ],
    },
    declare: () => [],
    alongside: [AutoMovieMotionHumanChain.subject("a").play({ name: "signal", anchor: "signal", template: SIGNAL, params: {} })],
  });
}

/** A key pose of one role: its entered stand with both arms brought forward. */
function key(body: IAutoMovieMotionHumanBody, z: number, yaw: number): IAutoMovieMotionHumanMeeting.IMeshKey {
  const context = motionActionContext(body, {}, { at: { x: 0, y: 0, z }, yaw });
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const { bone, flexion, abduction, twist } of context.entry.pose.joints)
    joints[bone] = [flexion ?? 0, abduction ?? 0, twist ?? 0];
  for (const side of ["left", "right"] as const) {
    joints[`${side}UpperArm`] = [35, 5, 0];
    joints[`${side}LowerArm`] = [70, 0, 0];
  }
  return { body, bones: motionActionContext.prepareDisplay(body)({ ...context.entry.posture, joints, limbs: {} }).bones };
}

/** A trained performer entered on the Z axis. */
function performer(subject: string, body: IAutoMovieMotionHumanBody, z: number, yaw: number) {
  return { subject, body, at: { x: 0, y: 0, z }, yaw, proficiency: { type: "level", level: "trained" } } as const;
}

/** An event of a performer's named action. */
function own(subject: string, action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject, event, action };
}

/** A refusal's findings, one a line. */
function refusal(errors: readonly { axis: string; reason: string }[]): string {
  return errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n");
}

/**
 * Require each played case to keep its promises and each stated outcome to be
 * as expected, judging all of them together so one failure hides no other.
 */
function keeps(
  cases: readonly IMotionFeatureCase[],
  stated: Readonly<Record<string, readonly [actual: unknown, expected: unknown]>> = {},
): void {
  assert.deepEqual(
    {
      stated: Object.fromEntries(Object.entries(stated).map(([name, [actual]]) => [name, actual])),
      played: Object.fromEntries(cases.map((feature) => [feature.name, playHumanOperand.feature(feature)])),
    },
    {
      stated: Object.fromEntries(Object.entries(stated).map(([name, [, expected]]) => [name, expected])),
      played: Object.fromEntries(cases.map(({ name }) => [name, []])),
    },
  );
}
