import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanMeeting as Meeting,
  AutoMovieMotionHumanPose as Pose,
  AutoMovieMotionHumanReach as Reach,
} from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { playMotionFeatureCase } from "../../../../executable/cases/feature/playMotionFeatureCase";
import { readMotionFeatureInstant } from "../../../../executable/cases/feature/readMotionFeatureInstant";
import { here } from "../../../../internal/test/here";
import { heldPose, humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";
import { lasts } from "../../../../internal/test/motions/lasts";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { UNLIKE_PEOPLE } from "../../../../internal/test/people/UNLIKE_PEOPLE";

const location = here();

/** Two people of unlike proportions, each in each role. */
const PAIRS = [[UNLIKE_PEOPLE[0], UNLIKE_PEOPLE[1]], [UNLIKE_PEOPLE[1], UNLIKE_PEOPLE[0]]] as const;

/** Where the admitted key pose stands. */
const KEY_FRAME: IAutoMovieRigidTransform = {
  position: { x: -0.1, y: 1.25, z: 0.3 },
  rotation: { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2, w: 0 },
};

const KIND_ENTRY: IAutoMovieMotionHumanMeeting.IKind = {
  roles: [
    { name: "initiator", contact: { type: "hand", surface: "palm", shape: "flat", facing: "partner", height: "shoulder" } },
    { name: "responder", contact: { type: "hand", surface: "palm", shape: "flat", facing: "partner", height: "shoulder" } },
  ],
  timing: {
    width: 0.1,
    dwell: {
      type: "rebound",
      seconds: {
        key: "meeting.highFive.dwell",
        novice: 0.12,
        elite: 0.08,
        unit: "s",
        source: { type: "derived", formula: "the two ends that this test states", from: [] },
      },
    },
  },
  source: "authored test table",
};

describe("AutoMovieMotionHumanMeeting", () => {
  test("kinds returns an isolated clone of the supplied contact table", () => {
    const entries = Object.fromEntries(
      ([
        "handshake", "highFive", "lowFive", "fistBump", "kissHand",
        "toast", "handover", "relayPass", "backToBack", "armWrestle",
      ] as const).map((kind) => [kind, KIND_ENTRY]),
    ) as Record<IAutoMovieMotionHumanMeeting.Kind, IAutoMovieMotionHumanMeeting.IKind>;
    const copy = Meeting.kinds(entries);
    assert.deepEqual(copy, entries);
    assert.notStrictEqual(copy, entries);
    (copy.highFive.timing as { width: number }).width = 0.5;
    assert.equal(entries.highFive.timing.width, 0.1);
  });

  test("share finds the place from both bodies and brings both right palms there on one agreed clock for as long as dwell says", () => {
    playHumanOperand.keeps(PAIRS.flatMap(([first, second]) => [0.15, 0.6].map((dwell) =>
      together(`meeting-palms-${first}-${second}-${dwell}`, first, second, {
        dwell,
        placement: { height: "shoulder", facing: "partner", roll: "up" },
        shape: "flat",
      }))));
  });

  test("clasp closes each hand round the hand it was given, which it leaves open without it", () => {
    const cases = PAIRS.map(([first, second]) => {
      const name = `meeting-clasp-${first}-${second}`;
      const props = { dwell: 0.6, placement: { height: "waist", facing: "medial" } } as const;
      return {
        clasped: together(name, first, second, {
          ...props,
          also: (partner) => Meeting.clasp<string>({ partner, side: "right", start: "contact", end: "part" }),
        }),
        open: together(`${name}-open`, first, second, props),
      };
    });
    playHumanOperand.keeps(
      cases.map(({ clasped }) => clasped),
      Object.fromEntries(cases.map(({ clasped, open }) => {
        const closed = fingertips(clasped);
        const flat = fingertips(open);
        return [clasped.name, [
          typeof closed === "string" || typeof flat === "string"
            ? [closed, flat]
            : closed.map((metres, i) => metres < flat[i]!),
          [true, true],
        ]];
      })),
    );
  });

  test("wait ends a phase after the partner's event by the authored delay and declares latency when omitted", () => {
    const latent = Meeting.wait({ partner: { performer: "a", action: "signal" }, event: "cue" });
    assert.deepEqual(latent, {
      type: "until",
      against: { performer: "a", action: "signal" },
      event: "cue",
      after: { type: "latency", stimulus: "a.signal.cue" },
    });

    const signal = AutoMovieMotionHumanChain.subject("a").play({
      id: "signal",
      name: "signal",
      location,
      law: { type: "human", timing: { type: "input" }, base: { type: "entered", props: {} }, parts: [], policy: {} },
      binding: {
        timing: {
          phases: [
            { name: "rest", length: 0.5, fixed: true, event: false },
            { name: "cue", length: 0.5, fixed: true },
          ],
        },
      },
    });
    const cueEvent = own("a", "signal", "cue");
    const goEvent = own("b", "answer", "go");

    playHumanOperand.keeps(
      UNLIKE_PEOPLE.flatMap((body) => [0.25, 0.5].map((delay): IMotionFeatureCase => ({
        name: `meeting-wait-${body}-${delay}`,
        location,
        performers: [
          { subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0 },
          { subject: "b", body, at: { x: 0, y: 0, z: 1.5 }, yaw: 180 },
        ],
        composition: playHumanOperand.compose({
          location,
          subject: "b",
          action: "answer",
          phases: {
            phases: [
              {
                name: "wait",
                length: Meeting.wait({ partner: { performer: "a", action: "signal" }, event: "cue", delay }),
                fixed: true,
                event: false,
              },
              { name: "go", length: 0.3, fixed: true },
            ],
          },
          // The answer is a nod.
          declare: () => [Pose.add<string>({ angles: { head: [10, 0, 0] }, start: "go", end: "end", rise: 0.2, fall: 0 })],
          alongside: [signal],
        }),
        promises: [
          lasts(cueEvent, goEvent, delay),
          // The head is still up when the answer begins, and is down in it.
          ...([[goEvent, 0], [own("b", "answer", "end"), 10]] as const).map(([instant, degrees]): IMotionFeaturePromise => ({
            type: "bend", subject: "b", bone: "head", axis: "flexion", since: { type: "film", bound: "start" },
            during: { type: "at", instants: [instant] },
            minimum: degrees - Tolerance.FILM_REFINEMENT_ANGLE, maximum: degrees + Tolerance.FILM_REFINEMENT_ANGLE,
          })),
        ],
      }))),
    );
  });

  test("cue delivers the named cue to the receiver track on the film clock", () => {
    const operation = Meeting.cue<string>({ entity: "horse", name: "trot", time: "signal" });
    assert.deepEqual(operation, { type: "cue", props: { entity: "horse", name: "trot", time: "signal" } });

    const performance: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "meeting-cue",
      location,
      performers: [
        humanPerformer(location, "horse", []),
        humanPerformer(location, "rider", [{
          name: "aid",
          law: {
            type: "human",
            timing: { type: "input" },
            base: { type: "entered", props: {} },
            parts: [{ type: "input", operation: "cue", name: "aid" }],
            policy: {},
          },
          binding: {
            timing: {
              phases: [
                { name: "wait", length: 0.4, fixed: true, event: false },
                { name: "signal", length: 0.3, fixed: true },
              ],
            },
            operands: { aid: operation },
          },
        }]),
      ],
    };
    const prepared = motionSession().motion.author.prepare(performance);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const delivered = prepared.value.cues.find(({ track, event }) => track === "horse" && event === "trot");
    assert.ok(delivered !== undefined);
    const signalAt = readMotionFeatureInstant(prepared.value, own("rider", "aid", "signal"));
    assert.equal(delivered.filmSecond, signalAt);
  });

  test("link keeps the right hand bearing on the partner's waist and refuses empty holds, self partner and lead compliance", () => {
    const linked = (
      name: string,
      [body, other]: readonly [string, string],
      change: Partial<Parameters<typeof Meeting.link<string>>[0]>,
      promises: readonly IMotionFeaturePromise[],
    ): IMotionFeatureCase => ({
      name: `meeting-link-${name}-${body}`,
      location,
      performers: [
        { subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0 },
        { subject: "b", body: other, at: { x: -0.5, y: 0, z: 0 }, yaw: 0 },
      ],
      composition: playHumanOperand.compose({
        location,
        phases: [{ name: "reach", length: 0.8 }, { name: "held", length: 0.8, event: true }],
        declare: () => [
          Meeting.link<string>({
            partner: "b",
            holds: [{
              effector: { type: "hand", side: "right", surface: "palm" },
              on: { type: "site", entity: "b", site: "kidneyLeft" },
              kind: "bear",
            }],
            role: "lead",
            start: "held",
            end: "end",
            ...change,
          }),
        ],
        alongside: [AutoMovieMotionHumanChain.subject("b").play({ id: "stand", location, ...heldPose("stand", 1.6) })],
      }),
      promises,
    });

    playHumanOperand.keeps(
      PAIRS.flatMap((pair) => [
        linked("waist", pair, {}, [
          {
            type: "meet",
            a: { type: "socket", subject: "a", socket: "palmRight" },
            b: { type: "region", subject: "b", region: "kidneyLeft" },
            during: { type: "between", from: "held", to: { type: "film", bound: "end" } },
          },
        ]),
        linked("no-holds", pair, { holds: [] }, [{ type: "refuse", axis: "holds" }]),
        linked("self", pair, { partner: "a" }, [{ type: "refuse", axis: "partner" }]),
        linked("compliant-lead", pair, {
          compliance: { delay: 0.1, frequency: 2, damping: 0.5 },
        }, [{ type: "refuse", axis: "compliance" }]),
      ]),
    );
  });

  test("clasp and mesh declare handClose and meetingPose operations that admit in programs", () => {
    const clasp = Meeting.clasp<string>({ partner: "b", side: "right", start: "contact", end: "part" });
    assert.deepEqual(clasp, {
      type: "handClose",
      props: {
        side: "right",
        start: "contact",
        end: "part",
        target: { type: "site", entity: "b", site: "palmRight" },
      },
    });
    const fingers = { type: "interlaced", first: { performer: "a", side: "right" } } as const;
    const beside = Meeting.clasp<string>({ partner: "b", side: "right", partnerSide: "left", fingers, start: "contact" });
    assert.deepEqual(beside.props, {
      side: "right", start: "contact", fingers, target: { type: "site", entity: "b", site: "palmLeft" },
    });
    const mesh = Meeting.mesh<string>({
      role: "lead",
      roles: [{ name: "lead", subject: "a" }, { name: "follow", subject: "b" }],
      frame: { type: "world", transform: KEY_FRAME },
      pose: {},
      contacts: [{ a: { role: "lead", bone: "rightHand" }, b: { role: "follow", bone: "leftHand" } }],
      start: "contact",
      end: "part",
    });
    assert.equal(mesh.type, "meetingPose");

    for (const op of [clasp, mesh]) {
      const [action] = humanPerformer(location, "a", [{
        name: op.type,
        law: {
          type: "human",
          timing: { type: "input" },
          base: { type: "entered", props: {} },
          parts: [{ type: "input", operation: op.type, name: "op" }],
          policy: {},
        },
        binding: {
          timing: {
            phases: [
              { name: "approach", length: 0.4, fixed: true, event: false },
              { name: "contact", length: 0.4, fixed: true },
              { name: "part", length: 0.4, fixed: true },
            ],
          },
          operands: { op },
        },
      }]).actions;
      assert.ok(action?.program.type === "program");
      const compiled = motionSession().motion.author.program(action.program);
      if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
    }
  });
});

/**
 * Two people who face each other bring their right palms together at a place
 * found from both bodies, hold them for `dwell` seconds and take them back.
 */
function together(name: string, first: string, second: string, props: {
  dwell: number;
  placement: IAutoMovieMotionHumanMeeting.ISharePlacement;
  shape?: "flat";
  /** What each does while the palms are together, given the partner. */
  also?: (partner: string) => IAutoMovieMotionHumanOperand;
}): IMotionFeatureCase {
  const shared = Meeting.share({
    kind: "highFive", width: 0.1, dwell: props.dwell, placement: props.placement,
    roles: [
      { name: "initiator", subject: "a", side: "right" },
      { name: "responder", subject: "b", side: "right" },
    ],
  });
  const agreed = (): IAutoMovieMotionHumanAgreedRole<string, string> => ({
    action: "meet",
    props: {
      phases: [
        { name: "approach", length: 0.8, fixed: true, event: false },
        { name: "contact", length: Meeting.dwell(shared), fixed: true },
        { name: "part", length: 0.8, fixed: true },
      ],
    },
  });
  const roles = { initiator: agreed(), responder: agreed() };
  const track = (subject: "a" | "b", role: "initiator" | "responder") => {
    const partner = subject === "a" ? "b" : "a";
    return AutoMovieMotionHumanChain.subject(subject).play({
      id: "meet", name: "meet", role, location,
      law: {
        type: "human",
        timing: { type: "agreed", act: "meet", role, roles },
        base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "hand", over: ["base"] }],
        policy: {},
      },
      binding: {
        partners: [{ role: role === "initiator" ? "responder" : "initiator", performer: partner, action: "meet" }],
        groups: {
          hand: [
            Reach.arm<string>({
              side: "right", back: "end", ...(props.shape === undefined ? {} : { shape: props.shape }),
              stages: [{
                type: "goal", start: "contact", end: "part", touch: true,
                goal: {
                  effector: { type: "hand", side: "right", surface: "palm" },
                  target: shared.frames[role]!, align: "frame",
                },
              }],
            }),
            ...(props.also === undefined ? [] : [props.also(partner)]),
          ],
        },
      },
    });
  };
  return {
    name, location,
    performers: [
      { subject: "a", body: first, at: { x: 0, y: 0, z: 0 }, yaw: 0 },
      { subject: "b", body: second, at: { x: 0, y: 0, z: 0.8 }, yaw: 180 },
    ],
    composition: [track("a", "initiator"), track("b", "responder")],
    promises: [
      lasts(own("a", "meet", "contact"), own("b", "meet", "contact"), 0),
      lasts(own("a", "meet", "contact"), own("a", "meet", "part"), props.dwell),
      {
        type: "meet",
        a: { type: "socket", subject: "a", socket: "palmRight" },
        b: { type: "socket", subject: "b", socket: "palmRight" },
        during: { type: "between", from: own("a", "meet", "contact"), to: own("a", "meet", "part") },
      },
      // Each fingertip lies within a hand's length of the other hand. The film shows both places for this.
      ...([["a", "b"], ["b", "a"]] as const).map(([mine, other]): IMotionFeaturePromise => ({
        type: "apart", maximum: 1, per: { measures: ["hand"], subject: mine },
        a: { type: "region", subject: mine, region: "middleTipRight" },
        b: { type: "region", subject: other, region: "handBackRight" },
        during: { type: "at", instants: [own("a", "meet", "contact")] },
      })),
    ],
  };
}

/** How far each person's right middle fingertip lies from the back of the other's hand halfway through the contact, or why it is unknown. */
function fingertips(feature: IMotionFeatureCase): number[] | string {
  const film = playMotionFeatureCase(motionSession(), feature);
  if (!film.success) return film.errors.map(({ reason }) => reason).join("; ");
  const filmSecond = readMotionFeatureInstant(film.value, {
    type: "share", from: own("a", "meet", "contact"), to: own("a", "meet", "part"), share: 0.5,
  });
  if (typeof filmSecond === "string") return filmSecond;
  const sample = film.value.read({ filmSecond });
  if (!sample.success) return sample.errors.map(({ reason }) => reason).join("; ");
  const place = (subject: string, region: AutoMovieHumanoidRegion): IAutoMovieVector3 | undefined =>
    sample.value.performers.find(({ id }) => id === subject)
      ?.frames.find((item) => item.type === "site" && item.path[0] === region)?.world.translation;
  const metres: number[] = [];
  for (const [mine, other] of [["a", "b"], ["b", "a"]] as const) {
    const tip = place(mine, "middleTipRight");
    const back = place(other, "handBackRight");
    if (!tip || !back) return `no fingertip of ${mine} or hand of ${other}`;
    metres.push(Math.hypot(tip.x - back.x, tip.y - back.y, tip.z - back.z));
  }
  return metres;
}

function own(subject: string, action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject, event, action };
}
