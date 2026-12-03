import { AutoMovieEngineComposition } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/**
 * Stage and observe contacts among three performers with fixed relative poses
 * and exact film boundaries, using a sphere on each pelvis for clearance.
 *
 * Scenarios:
 * 1. A anchors B and C at successive sphere diameters, independent of order.
 * 2. The first touch ends when the second starts, including a reverse seek.
 * 3. All three translate on a shared authored curve and retain displayed
 *    clearance and contact at interior seconds. Different motion refuses.
 * 4. Penetration, off-material sites, inconsistent cycles, uncovered windows
 *    and physical overrides refuse.
 */
export async function test_motions_perform_group_contacts(): Promise<void> {
  const source = await humanFixtureBody("m-average");
  const origin = { x: 0, y: 0, z: 0 };
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const body: IAutoMovieMotionHumanBody = {
    ...source,
    colliders: {
      bones: ["hips"],
      segments: [{
        bone: "hips",
        offset: origin,
        rotation: identity,
        shapes: [{
          kind: "sphere",
          id: "pelvis",
          material: "skin",
          radius: 0.1,
          transform: { position: origin, rotation: identity },
        }],
      }],
    },
    surfaces: {
      ...source.surfaces,
      regions: {
        ...source.surfaces.regions,
        hipLeft: {
          bone: "hips",
          point: { x: 0.1, y: 0, z: 0 },
          normal: { x: 1, y: 0, z: 0 },
        },
        hipRight: {
          bone: "hips",
          point: { x: -0.1, y: 0, z: 0 },
          normal: { x: -1, y: 0, z: 0 },
        },
      },
    },
  };
  const members = ["a", "b", "c"];
  const group: IAutoMovieMotionHumanPerformance.IGroupContacts = {
    members,
    anchor: "a",
    contacts: [
      {
        a: { subject: "a", part: "seat", region: "hipLeft" },
        b: { subject: "b", part: "seat", region: "hipRight" },
        start: 0.125,
        end: 0.625,
      },
      {
        a: { subject: "b", part: "seat", region: "hipLeft" },
        b: { subject: "c", part: "seat", region: "hipRight" },
        start: 0.625,
        end: 1.125,
      },
    ],
  };
  const make = (
    order: readonly string[],
    positions: readonly number[] = [0, 3, 6],
    input: IAutoMovieMotionHumanPerformance.IGroupContacts = group,
    lastEnd: number = 2,
    stagedBody: IAutoMovieMotionHumanBody = body,
    travel?: readonly number[],
  ): AutoMovieMotionHumanPerformance => {
    const performers: IAutoMovieMotionHumanPerformer[] = order.map((subject) => ({
      subject,
      body: stagedBody,
      at: { x: positions[members.indexOf(subject)]!, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }));
    return new AutoMovieMotionHumanPerformance({
      seed: "group-contacts",
      performers,
      composition: AutoMovieEngineComposition.parallel(...order.map((subject) =>
        AutoMovieMotionHumanChain.subject(subject).play({
          name: "groupHeldPose",
          template: hold,
          params: {
            end: subject === "c" ? lastEnd : 2,
            travel: travel?.[members.indexOf(subject)],
          },
        }).node,
      )),
      groupContacts: [input],
    });
  };

  const film = make(members);
  const reversed = make([...members].reverse(), undefined, {
    ...group,
    members: [...members].reverse(),
  });
  const centres = members.map((subject) => film.pose(subject)(0.5).root!.translation.x);
  assert.ok(nclose(centres[1]! - centres[0]!, 0.2, 1e-9));
  assert.ok(nclose(centres[2]! - centres[0]!, 0.4, 1e-9));
  for (const [index, subject] of members.entries())
    assert.ok(nclose(reversed.pose(subject)(0.5).root!.translation.x, centres[index]!, 1e-9));

  const reader = film.frame({ people: members.map((subject) => ({ subject, contacts: true })) });
  assert.ok(reader.success);
  const show = (time: number) => reader.value(time).people.map(({ contacts }) =>
    contacts!.active.filter(({ window }) => window.contact.support.kind === "person"),
  );
  const handoff = reader.value(0.625).people[1]!.contacts!;
  assert.deepEqual(
    handoff.events.filter(({ event }) => event.contact.window.contact.support.kind === "person")
      .map(({ event }) => event.type),
    ["end", "start"],
  );
  assert.deepEqual(show(0.625).map((items) => items.length), [0, 1, 1]);
  assert.deepEqual(show(1.125).map((items) => items.length), [0, 0, 0]);
  const before = show(0.125);
  assert.deepEqual(before.map((items) => items.length), [1, 1, 0]);
  for (const pair of before.flat()) {
    assert.equal(pair.effector.geometry.type, "normal");
    assert.equal(pair.support.geometry.type, "normal");
    assert.ok(nclose(pair.effector.geometry.point.x, pair.support.geometry.point.x, 1e-9));
  }

  const moving = make(members, undefined, group, undefined, body, [1, 1, 1]);
  const movingReader = moving.frame({
    people: members.map((subject) => ({ subject, contacts: true })),
  });
  assert.ok(movingReader.success);
  const readMoving: IAutoMovieMotionHumanPerformance.IDisplayReader =
    movingReader.value;
  const startZ = moving.pose("a")(0).root!.translation.z;
  for (const time of [1, 0.25, 0.625]) {
    const progress = time / 2;
    const translated = progress ** 3 * (10 - 15 * progress + 6 * progress ** 2);
    for (const [index, subject] of members.entries()) {
      const root = moving.pose(subject)(time).root!.translation;
      assert.ok(nclose(root.x, centres[0]! + 0.2 * index, 1e-9));
      assert.ok(nclose(root.z, startZ + translated, 1e-9));
    }
    const active: IAutoMovieMotionHumanPerformance.IDisplayedContact[][] =
      readMoving(time).people.map(({ contacts }) =>
        contacts!.active.filter(
          ({ window }) => window.contact.support.kind === "person",
        ),
      );
    assert.deepEqual(
      active.map((items) => items.length),
      time < 0.625 ? [1, 1, 0] : [0, 1, 1],
    );
    for (const pair of active.flat()) {
      const { effector, support } = pair;
      assert.equal(effector.geometry.type, "normal");
      assert.equal(support.geometry.type, "normal");
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(nclose(effector.geometry.point[axis], support.geometry.point[axis], 1e-9));
    }
  }
  assert.throws(
    () => make(members, undefined, group, undefined, body, [1, 1, 0.75]),
    (error) => error instanceof AutoMovieMotionHumanRefusal &&
      error.reason.includes("common prepared translation"),
  );
  assert.throws(
    () => make(members, [0, 0.1, 0.4], { members, contacts: group.contacts }),
    (error) => error instanceof AutoMovieMotionHumanRefusal &&
      error.reason.includes("interpenetrate"),
  );
  const offMaterial: IAutoMovieMotionHumanBody = {
    ...body,
    surfaces: {
      ...body.surfaces,
      regions: {
        ...body.surfaces.regions,
        hipLeft: {
          ...body.surfaces.regions.hipLeft!,
          point: { x: 0.1, y: 0, z: 0.1 },
        },
        hipRight: {
          ...body.surfaces.regions.hipRight!,
          point: { x: -0.1, y: 0, z: 0.1 },
        },
      },
    },
  };
  assert.throws(
    () => make(members, undefined, group, undefined, offMaterial),
    (error) => error instanceof AutoMovieMotionHumanRefusal &&
      error.reason.includes("no corresponding material contact"),
  );
  assert.throws(
    () => make(members, undefined, {
      ...group,
      contacts: [...group.contacts, {
        ...group.contacts[0]!,
        a: { subject: "c", part: "seat", region: "hipLeft" },
        b: { subject: "a", part: "seat", region: "hipRight" },
      }],
    }),
    (error) => error instanceof AutoMovieMotionHumanRefusal &&
      error.reason.includes("cycle cannot close"),
  );
  assert.throws(
    () => make(members, undefined, group, 0.5),
    (error) => error instanceof AutoMovieMotionHumanRefusal &&
      error.reason.includes("stationary root-and-joint pose"),
  );
  await assert.rejects(
    film.simulate({ start: 0.25, end: 0.5, subjects: ["c"] }, { kind: "simulated" }),
    (error) => error instanceof AutoMovieMotionHumanRefusal && error.axis === "window",
  );
}

function hold(
  context: IAutoMovieMotionHumanActionContext<{ end: number; travel?: number }>,
): IAutoMovieMotionHumanPrepared {
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "hold", length: context.params.end, fixed: true, event: false }],
  });
  const entered = AutoMovieMotionHumanBase.entered(context, { phases });
  const travel = context.params.travel;
  if (travel === undefined)
    return AutoMovieMotionHumanAuthoring.prepare(context, { phases, base: entered, parts: [] });
  const position = { x: 0, y: 0, z: 0 };
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: {
      ...entered,
      tracks: entered.tracks.filter((track) => track.type !== "root"),
      contacts: [],
    },
    parts: [AutoMovieMotionHumanPose.root(context, {
      phases,
      keys: [
        { time: "start", root: { position, rotation } },
        { time: "end", root: { position: { ...position, z: travel }, rotation } },
      ],
    })],
  });
}
