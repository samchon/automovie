import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanMeeting as Meeting,
  AutoMovieMotionHumanReach as Reach,
} from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { readMotionFeatureInstant } from "../../../../executable/cases/feature/readMotionFeatureInstant";
import { heldPose, humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts",
  line: 20,
  column: 3,
};

const BODIES = ["m-average", "f-small"] as const;
const PAIRS = [["m-average", "f-small"], ["f-small", "m-average"]] as const;

/** Role a palm faces +Z with fingers +Y; role b flips +Y by half turn about local +Z. */
const HIGH_FIVE_FRAME: IAutoMovieRigidTransform = {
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
        source: { type: "provisional", missing: "high-five contact duration" },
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

  test("share and dwell bring both roles' right palms together at an authored high-five frame on one agreed clock", () => {
    const shared = Meeting.share({
      kind: "highFive",
      width: 0.1,
      dwell: 0.15,
      at: { type: "world", transform: HIGH_FIVE_FRAME },
      roles: [
        { name: "initiator", subject: "a", side: "right" },
        { name: "responder", subject: "b", side: "right" },
      ],
    });
    assert.equal(Meeting.dwell(shared), 0.15);
    assert.deepEqual(Object.keys(shared.frames).sort(), ["initiator", "responder"]);

    const agreed = (): IAutoMovieMotionHumanAgreedRole<string, string> => ({
      action: "highFive",
      props: {
        phases: [
          { name: "approach", length: 0.5, fixed: true, event: false },
          { name: "contact", length: Meeting.dwell(shared), fixed: true },
          { name: "part", length: 0.4, fixed: true },
        ],
      },
    });
    const roles = { initiator: agreed(), responder: agreed() };
    const track = (subject: "a" | "b", role: "initiator" | "responder") =>
      AutoMovieMotionHumanChain.subject(subject).play({
        id: "highFive",
        name: "highFive",
        role,
        location,
        law: {
          type: "human",
          timing: { type: "agreed", act: "highFive", role, roles },
          base: { type: "entered", props: {} },
          parts: [{ type: "inputs", name: "reach", over: ["base"] }],
          policy: {},
        },
        binding: {
          partners: [{
            role: role === "initiator" ? "responder" : "initiator",
            performer: subject === "a" ? "b" : "a",
            action: "highFive",
          }],
          groups: {
            reach: [
              Reach.arm<string>({
                side: "right",
                stages: [{
                  type: "goal",
                  goal: {
                    effector: { type: "hand", side: "right", surface: "palm" },
                    target: shared.frames[role]!,
                    align: "frame",
                  },
                  start: "contact",
                  end: "part",
                  touch: true,
                }],
                back: "end",
              }),
            ],
          },
        },
      });

    playHumanOperand.keeps(
      PAIRS.map(([first, second]): IMotionFeatureCase => ({
        name: `meeting-high-five-${first}-${second}`,
        location,
        performers: [
          { subject: "a", body: first, at: { x: 0, y: 0, z: 0 }, yaw: 0 },
          { subject: "b", body: second, at: { x: 0, y: 0, z: 0.6 }, yaw: 180 },
        ],
        composition: [track("a", "initiator"), track("b", "responder")],
        promises: [
          { type: "order", instants: [own("a", "highFive", "contact"), own("b", "highFive", "contact")] },
          { type: "order", instants: [own("b", "highFive", "contact"), own("a", "highFive", "contact")] },
          {
            type: "meet",
            a: { type: "socket", subject: "a", socket: "palmRight" },
            b: { type: "socket", subject: "b", socket: "palmRight" },
            during: { type: "at", instants: [own("a", "highFive", "contact")] },
          },
          {
            type: "last",
            from: own("a", "highFive", "contact"),
            to: own("a", "highFive", "part"),
            minimum: 0.15,
            maximum: 0.15,
          },
        ],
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
      BODIES.flatMap((body) => [0.25, 0.5].map((delay): IMotionFeatureCase => ({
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
          declare: () => [],
          alongside: [signal],
        }),
        promises: [{ type: "last", from: cueEvent, to: goEvent, minimum: delay, maximum: delay }],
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
      body: string,
      change: Partial<Parameters<typeof Meeting.link<string>>[0]>,
      promises: readonly IMotionFeaturePromise[],
    ): IMotionFeatureCase => ({
      name,
      location,
      performers: [
        { subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0 },
        { subject: "b", body, at: { x: -0.5, y: 0, z: 0 }, yaw: 0 },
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
      BODIES.flatMap((body) => [
        linked(`meeting-link-${body}`, body, {}, [
          {
            type: "meet",
            a: { type: "socket", subject: "a", socket: "palmRight" },
            b: { type: "region", subject: "b", region: "kidneyLeft" },
            during: { type: "between", from: "held", to: { type: "film", bound: "end" } },
          },
        ]),
        linked(`meeting-link-no-holds-${body}`, body, { holds: [] }, [{ type: "refuse", axis: "holds" }]),
        linked(`meeting-link-self-${body}`, body, { partner: "a" }, [{ type: "refuse", axis: "partner" }]),
        linked(`meeting-link-compliant-lead-${body}`, body, {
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
      frame: { type: "world", transform: HIGH_FIVE_FRAME },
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

function own(subject: string, action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject, event, action };
}
