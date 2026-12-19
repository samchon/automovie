import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreEntity,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieScheduleCue,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { FamilyCaseKit } from "../../../../executable/cases/FamilyCaseKit";
import { readMotionFeatureInstant } from "../../../../executable/cases/feature/readMotionFeatureInstant";
import { requireArchetypeFixture } from "../../../../internal/test/requireArchetypeFixture";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import { AutoMovieMotionCompiler } from "../../../../compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import {
  AutoMovieMotionHumanMeeting,
} from "../../../../index";

const layers = AutoMovieMotionCompiler.human<string, string>({
  type: "human",
  timing: { type: "input" },
  base: { type: "entered", props: {} },
  parts: [{ type: "inputs", index: 0, over: [0] }],
  policy: {},
});

/** A leg aid given at the second the rider's `aid` phase ends. */
function legAid(context: IAutoMovieMotionHumanActionContext<object>): ReturnType<typeof layers> {
  return layers(context, {
    timing: {
      phases: [
        { name: "sit", length: 0.6, fixed: true, event: false },
        { name: "aid", length: 0.5, fixed: true },
      ],
      names: {},
    },
    groups: [[AutoMovieMotionHumanMeeting.cue({ entity: "horse", name: "legAid", time: "aid" })]],
  });
}

test("a cue reaches the cued entity's track once, at its instant", (): void => {
  const model: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(
    requireArchetypeFixture(AutoMovieArchetypeHorse.create({}, 3)),
  );
  let heard: readonly IAutoMovieScheduleCue[] = [];
  const played = AutoMovieMotionHumanPerformance.prepare({
    seed: "leg aid",
    performers: [{
      subject: "a",
      body: FamilyCaseKit.body("m-average").body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    entities: [{
      id: "horse",
      model,
      plan: ({ cues }) => {
        heard = cues;
        return {
          entity: model,
          start: 0,
          end: 2,
          pose: () => ({
            root: { position: { x: 2, y: 0, z: 0 }, rotation: AutoMovieCoreQuaternion.identity() },
            links: {},
            travels: {},
          }),
          rate: () => null,
          cycles: [],
          instants: [],
        };
      },
    }],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({ name: "aid", template: legAid, params: {} }).node,
  });
  if (!played.success) assert.fail(played.errors[0]!.reason);
  const given: number | string = readMotionFeatureInstant(played.value, {
    type: "event",
    subject: "a",
    event: "aid",
    action: "aid",
  });
  assert.equal(typeof given, "number");
  assert.deepEqual(heard.map(({ name, time }) => [name, time]), [["legAid", given]]);
});

let averageBody: IAutoMovieMotionHumanBody;

beforeAll(async (): Promise<void> => {
  averageBody = await humanFixtureBody("m-average");
});

function compileMeeting(
  operation: IAutoMovieMotionHumanOperand<string>,
  context: IAutoMovieMotionHumanActionContext,
  phases: readonly { name: string; length: number; fixed: boolean; event?: boolean }[] = [
    { name: "hold", length: 1, fixed: true },
  ],
) {
  const prepare = AutoMovieMotionCompiler.human<string>({
    type: "human",
    timing: {
      type: "sequence",
      props: { phases: phases.map((phase) => ({ ...phase })) },
    },
    base: { type: "input", operation: operation.type, index: 0 },
    parts: [],
    policy: {},
  });
  return prepare(context, { operands: [operation] });
}

function meetingContext(
  subject: string,
  partners: readonly string[] = ["partner"],
  body: IAutoMovieMotionHumanBody = averageBody,
): IAutoMovieMotionHumanActionContext {
  const partnerContexts = partners.map((partner) =>
    motionActionContext(body, {}, {
      subject: partner,
      at: { x: 0, y: 0, z: 0.15 },
      yaw: 180,
    }),
  );
  return motionActionContext(body, {}, {
    subject,
    partners: partnerContexts.map((partner, index) => ({
      subject: partners[index]!,
      body,
      plan: {
        end: 6,
        events: [],
        contacts: [],
        posture: () => partner.entry.posture,
        base: { kind: "standing" as const },
      },
    })),
  });
}

describe("AutoMovieMotionHumanMeeting declarations", () => {
  test("returns isolated copies of every meeting kind with its roles, timing and source", () => {
    const first = AutoMovieMotionHumanMeeting.kinds();
    const second = AutoMovieMotionHumanMeeting.kinds();
    assert.notStrictEqual(first, second);
    assert.deepEqual(first, second);
    const expected: readonly IAutoMovieMotionHumanMeeting.Kind[] = [
      "handshake", "highFive", "lowFive", "fistBump", "kissHand",
      "toast", "handover", "relayPass", "backToBack", "armWrestle",
    ];
    assert.deepEqual(Object.keys(first).sort(), [...expected].sort());
    for (const kind of expected) {
      const record = first[kind];
      assert.ok(record.roles.length >= 2);
      assert.equal(new Set(record.roles.map(({ name }) => name)).size, record.roles.length);
      assert.ok(record.timing.width > 0);
      assert.ok(record.timing.dwell.seconds.novice >= 0);
      assert.ok(record.timing.dwell.seconds.elite >= 0);
      assert.equal(record.timing.dwell.seconds.unit, "s");
      assert.equal(typeof record.source, "string");
      assert.ok(record.source.length > 0);
    }
    assert.equal(first.armWrestle.timing.dwell.seconds.novice, 0);
    assert.ok(first.handshake.timing.dwell.seconds.novice > 0);
    assert.ok(first.handshake.amplitude !== undefined && first.handshake.amplitude > 0);
    const original: number = first.handshake.timing.width;
    (first.handshake.timing as { width: number }).width = original + 1;
    assert.equal(AutoMovieMotionHumanMeeting.kinds().handshake.timing.width, original);
  });

  test("closes the named hand on the partner's same-side palm and compiles as a handClose part", () => {
    for (const side of ["left", "right"] as const) {
      const clasp = AutoMovieMotionHumanMeeting.clasp({
        partner: "partner",
        side,
        start: "start",
        end: "end",
      });
      assert.equal(clasp.type, "handClose");
      assert.deepEqual(clasp.props.target, {
        type: "site",
        entity: "partner",
        site: side === "left" ? "palmLeft" : "palmRight",
      });
      assert.equal(clasp.props.side, side);
      assert.equal(clasp.props.start, "start");
      assert.equal(clasp.props.end, "end");
    }
    const withoutEnd = AutoMovieMotionHumanMeeting.clasp({
      partner: "partner",
      side: "right",
      start: "start",
    });
    assert.equal(withoutEnd.props.end, undefined);
    const context = meetingContext("actor");
    const prepared = requireMotionValue(compileMeeting(
      AutoMovieMotionHumanMeeting.clasp({
        partner: "partner",
        side: "right",
        start: "start",
        end: "end",
      }),
      context,
    ));
    assert.ok(prepared.end > 0);
    assert.ok(prepared.tracks.length > 0);
    assert.deepEqual(
      compileMeeting(
        AutoMovieMotionHumanMeeting.clasp({
          partner: "partner",
          side: "right",
          start: "start",
          end: "end",
        }),
        context,
      ),
      { success: true, value: prepared },
    );
  });

  test("declares a link with its partner, holds, role and compliance and compiles or refuses it", () => {
    const link = AutoMovieMotionHumanMeeting.link({
      partner: "partner",
      holds: [{
        effector: { type: "hand", side: "right" },
        on: { type: "site", entity: "partner", site: "palmLeft" },
        kind: "grip",
      }],
      role: "lead",
      anchor: "walk",
      delay: 0.1,
      start: "start",
      end: "end",
    });
    assert.equal(link.type, "meetingLink");
    assert.equal(link.props.partner, "partner");
    assert.equal(link.props.role, "lead");
    assert.equal(link.props.anchor, "walk");
    assert.equal(link.props.delay, 0.1);
    const context = meetingContext("actor");
    const held = AutoMovieMotionHumanMeeting.link({
      ...link.props,
      holds: [{
        effector: { type: "hand", side: "right" },
        on: { type: "site", entity: "partner", site: "sternum" },
        kind: "bear",
      }],
    });
    const compiled = compileMeeting(held, context);
    assert.ok(compiled.success, compiled.success ? "" : JSON.stringify(compiled.errors));
    assert.ok(compiled.value !== null);
    assert.ok(compiled.value!.tracks.length > 0);
    assert.ok(compiled.value!.contacts.length > 0);
    const noHolds = compileMeeting(
      AutoMovieMotionHumanMeeting.link({ ...link.props, holds: [] }),
      context,
    );
    assert.ok(!noHolds.success);
    assert.match(readMotionFinding(noHolds).path, /holds/);
    const self = compileMeeting(
      AutoMovieMotionHumanMeeting.link({ ...link.props, partner: "actor" }),
      context,
    );
    assert.ok(!self.success);
    assert.equal(readMotionFinding(self).kind, "participant");
    const compliant = compileMeeting(
      AutoMovieMotionHumanMeeting.link({
        ...link.props,
        compliance: { delay: 0.1, frequency: 2, damping: 0.5 },
      }),
      context,
    );
    assert.ok(!compliant.success);
    assert.equal(readMotionFinding(compliant).path, "compliance");
  });

  test("declares a mesh key pose and compiles it while refusing missing roles or joints", () => {
    const FRAME: { type: "world"; transform: IAutoMovieRigidTransform } = {
      type: "world",
      transform: {
        position: { x: 2, y: 0, z: 1 },
        rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
      },
    };
    function key(
      body: IAutoMovieMotionHumanBody,
      z: number,
      yaw: number,
    ): IAutoMovieMotionHumanMeeting.IMeshKey {
      const context = motionActionContext(body, {}, { at: { x: 0, y: 0, z }, yaw });
      const joints: IAutoMovieMotionHumanPosture["joints"] = {};
      for (const { bone, flexion, abduction, twist } of context.entry.pose.joints)
        joints[bone] = [flexion ?? 0, abduction ?? 0, twist ?? 0];
      for (const side of ["left", "right"] as const) {
        joints[`${side}UpperArm`] = [35, 5, 0];
        joints[`${side}LowerArm`] = [70, 0, 0];
      }
      return {
        body,
        bones: motionActionContext.prepareDisplay(body)({
          ...context.entry.posture,
          joints,
          limbs: {},
        }).bones,
      };
    }
    const lead = key(averageBody, -0.35, 0);
    const follow = key(averageBody, 0.35, 180);
    const declared = AutoMovieMotionHumanMeeting.mesh<"start" | "end" | "come" | "hold" | "back">({
      role: "lead",
      roles: [
        { name: "lead", subject: "ada" },
        { name: "follow", subject: "ben" },
      ],
      frame: FRAME,
      pose: { lead, follow },
      contacts: [{ a: { role: "lead", bone: "rightHand" }, b: { role: "follow", bone: "leftHand" } }],
      anchors: [{ role: "lead", bone: "leftFoot", point: lead.bones[AutoMovieCoreBoneIndex.leftFoot]!.worldPosition }],
      start: "hold",
      end: "back",
    });
    assert.equal(declared.type, "meetingPose");
    assert.equal(declared.props.role, "lead");
    assert.equal(declared.props.roles.length, 2);
    assert.deepEqual(declared.props.contacts, [
      { a: { role: "lead", bone: "rightHand" }, b: { role: "follow", bone: "leftHand" } },
    ]);
    const stand = motionActionContext(averageBody, {}, {
      subject: "ben",
      at: { x: 2, y: 0, z: 1 },
      yaw: 90,
    });
    const context = motionActionContext(averageBody, {}, {
      subject: "ada",
      at: { x: 2, y: 0, z: 1 },
      yaw: 90,
      partners: [{
        subject: "ben",
        body: averageBody,
        plan: {
          end: 2,
          events: [],
          contacts: [],
          posture: () => stand.entry.posture,
          base: { kind: "standing" as const },
        },
      }],
    });
    const compiled = compileMeeting(declared, context, [
      { name: "come", length: 0.8, fixed: true, event: false },
      { name: "hold", length: 0.6, fixed: true, event: false },
      { name: "back", length: 0.6, fixed: true, event: false },
    ]);
    assert.ok(compiled.success, compiled.success ? "" : JSON.stringify(compiled.errors));
    assert.ok(compiled.value !== null);
    const missingRole = compileMeeting(
      AutoMovieMotionHumanMeeting.mesh({ ...declared.props, role: "absent" }),
      context,
      [
        { name: "come", length: 0.8, fixed: true, event: false },
        { name: "hold", length: 0.6, fixed: true, event: false },
        { name: "back", length: 0.6, fixed: true, event: false },
      ],
    );
    assert.ok(!missingRole.success);
    assert.equal(readMotionFinding(missingRole).kind, "participant");
  });

  test("waits for a partner event with a stated delay or the partner's reaction latency", () => {
    const delayed = AutoMovieMotionHumanMeeting.wait({
      partner: "partner",
      event: "release",
      delay: 0.25,
    });
    assert.deepEqual(delayed, {
      type: "until",
      against: "partner",
      event: "release",
      after: 0.25,
    });
    const reactive = AutoMovieMotionHumanMeeting.wait({
      partner: "partner",
      event: "release",
    });
    assert.deepEqual(reactive, {
      type: "until",
      against: "partner",
      event: "release",
      after: { type: "latency", stimulus: "partner.release" },
    });
    assert.deepEqual(
      AutoMovieMotionHumanMeeting.wait({ partner: "partner", event: "release", delay: 0.25 }),
      delayed,
    );
    assert.deepEqual(
      AutoMovieMotionHumanMeeting.wait({ partner: "partner", event: "release" }),
      reactive,
    );
  });
});

/** kinds returns a fresh copy of the meeting contact table. */
test("meeting kinds returns an independent copy of every contact kind", (): void => {
  const first = AutoMovieMotionHumanMeeting.kinds();
  const keys = Object.keys(first) as (keyof typeof first)[];
  assert.ok(keys.length > 0);
  const second = AutoMovieMotionHumanMeeting.kinds();
  const sample = keys[0]!;
  first[sample]!.roles[0]!.name = "changed";
  assert.notEqual(second[sample]!.roles[0]!.name, "changed");
});

/** clasp closes the same-side hand on the partner's palm site. */
test("meeting clasp closes the hand on the partner's same-side palm", (): void => {
  const right = AutoMovieMotionHumanMeeting.clasp({
    partner: "ben",
    side: "right",
    start: "contact",
    end: "release",
  } as never);
  assert.equal(right.type, "handClose");
  assert.deepEqual(right.props.target, { type: "site", entity: "ben", site: "palmRight" });
  const left = AutoMovieMotionHumanMeeting.clasp({
    partner: "ben",
    side: "left",
    start: "contact",
    end: "release",
  } as never);
  assert.deepEqual(left.props.target, { type: "site", entity: "ben", site: "palmLeft" });
});

/** link keeps the partner holds, role and window of the step. */
test("meeting link keeps the partner, holds and role in a meetingLink operation", (): void => {
  const props = {
    partner: "ben",
    holds: [],
    role: "lead",
    start: "start",
    end: "end",
  };
  const operation = AutoMovieMotionHumanMeeting.link(props as never);
  assert.equal(operation.type, "meetingLink");
  assert.deepEqual(operation.props, props);
});

/** mesh keeps the roles, frame and key pose of the group pose. */
test("meeting mesh keeps the roles, frame and key pose in a meetingPose operation", (): void => {
  const props = { role: "a", roles: [], frame: {}, pose: {}, contacts: [], start: "start", end: "end" };
  const operation = AutoMovieMotionHumanMeeting.mesh(props as never);
  assert.equal(operation.type, "meetingPose");
  assert.deepEqual(operation.props, props);
});

/** wait yields until phases with the partner's event and the authored delay. */
test("meeting wait waits for the partner event with the authored delay", (): void => {
  const delayed = AutoMovieMotionHumanMeeting.wait({ partner: "ben", event: "impact", delay: 0.2 });
  assert.equal(delayed.type, "until");
  assert.equal(delayed.against, "ben");
  assert.equal(delayed.event, "impact");
  assert.equal(delayed.after, 0.2);
  const reacted = AutoMovieMotionHumanMeeting.wait({ partner: "ben", event: "impact" });
  assert.deepEqual(reacted.after, { type: "latency", stimulus: "ben.impact" });
  assert.notDeepEqual(delayed.after, reacted.after);
});

/** dwell returns the contact's shared dwell range unchanged. */
test("meeting dwell returns the shared contact dwell range", (): void => {
  const range = { seconds: { novice: 0.4, elite: 0.25, unit: "s" } };
  const shared = { dwell: range } as never;
  const dwell = AutoMovieMotionHumanMeeting.dwell(shared);
  assert.equal(dwell, range);
});
