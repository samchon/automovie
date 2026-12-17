import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import { vclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import { AutoMovieHumanBodyAnatomy, AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { HandOverlap } from "../../../executable/cases/HandOverlap";
import { m1 } from "../../../executable/population/human-parameters/internal/m1";
import { m2 } from "../../../executable/population/human-parameters/internal/m2";
import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanExchange,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
} from "../../../index";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { HUMAN_ARM_COORDINATE_RATES } from "../../../internal/arm-trajectory/timing/HUMAN_ARM_COORDINATE_RATES";
import { prepareHumanColliderPlacementPlace } from "../../../internal/collider-placement/prepareHumanColliderPlacementPlace";

test("a broad hand wraps the counter bottle without stopping the little finger on its neighbour", () => {
  const rig = AutoMovieHumanCanonicalBody.prepare(m2, { id: "m2", mass: 76 });
  const body = AutoMovieMotionHumanBody.create(
    rig.skeleton, rig.profile, rig.anthropometry, AutoMovieHumanBodyAnatomy.sexOf(m2),
  );
  const bottle = AutoMovieMotionHumanObject.prop(
    "bottle",
    requireArchetypeFixture(AutoMovieArchetypeDrinkware.create({ id: "bottle", kind: "waterBottle" })),
    { at: { x: -0.18, y: 0.914, z: 0.3 }, yaw: 0 },
  );
  const film = requireMotionValue(AutoMovieMotionHumanPerformance.prepare({
    seed: "sorting-recycling",
    performers: [{
      subject: "volunteer", body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    props: [bottle],
    composition: AutoMovieMotionHumanChain.subject("volunteer").play({
      name: "pickUp", template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop: "bottle", handle: "body" },
    }).node,
  }));
  const closed = film.segments("volunteer")[0]!.motion.events.find((event) => event.name === "gripClosed");
  assert.ok(closed);
  const band = bottle.shapes!.find((shape) => shape.id === "body")!;
  const poses = film.bones("volunteer");
  const frame = film.prop("bottle");
  const finger = prepareHumanColliderPlacementPlace(
    body.colliders.segments.filter(({ bone }) => bone.startsWith("rightLittle")),
    ({ shapes }) => shapes.map((shape) => AutoMovieCorePhysics.preparePhysicalShapePairDistance(shape, band)),
  );
  for (const time of [film.end, closed.time, (closed.time + film.end) / 2]) {
    let gap = Infinity;
    const bottlePose = frame(time);
    for (const part of finger(poses(time)))
      for (const distance of part.prepared)
        gap = Math.min(gap, distance(part.pose, bottlePose));
    assert.ok(gap >= -0.001 && gap <= AutoMovieCoreFilmTolerance.RIGID, `little finger gap ${gap} at ${time}`);
  }
});

test("two right hands exchange the stock bottle on the same handle in either placement order", () => {
  const rig = AutoMovieHumanCanonicalBody.prepare(m1, { id: "m1", mass: 75 });
  const body = AutoMovieMotionHumanBody.create(
    rig.skeleton, rig.profile, rig.anthropometry, AutoMovieHumanBodyAnatomy.sexOf(m1),
  );
  const bottle = AutoMovieMotionHumanObject.prop(
    "bottle",
    requireArchetypeFixture(AutoMovieArchetypeDrinkware.create({ id: "bottle", kind: "waterBottle" })),
    { at: { x: -0.22, y: 0.9, z: 0.3 }, yaw: 0 },
  );
  const site = { prop: "bottle", handle: "body" };
  const stand = { name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: { hold: 0.3 } };
  const receiving = {
    chain: AutoMovieMotionHumanChain.subject("b").play(stand),
    playing: {
      name: "receive", template: AutoMovieMotionHumanExchange.receive,
      params: { ...site, partner: "a" },
    },
  } as const;
  const giving = {
    chain: AutoMovieMotionHumanChain.subject("a").play(stand).play({
      name: "pickUp", template: AutoMovieMotionHumanHandling.pickUp,
      params: { ...site, hand: "right" },
    }),
    playing: {
      name: "handOver", template: AutoMovieMotionHumanExchange.handOver,
      params: { ...site, to: "b" },
    },
  } as const;
  const prepare = (receiverFirst: boolean) => requireMotionValue(AutoMovieMotionHumanPerformance.prepare({
    seed: "handOver",
    performers: (["a", "b"] as const).map((subject, i) => ({
      subject, body,
      at: { x: 0, y: 0, z: 0.85 * i },
      yaw: 180 * i,
      proficiency: { type: "level", level: "trained" },
    })),
    props: [bottle],
    composition: receiverFirst
      ? AutoMovieMotionHumanChain.together([receiving, giving] as const).node
      : AutoMovieMotionHumanChain.together([giving, receiving] as const).node,
  }));
  const film = prepare(true);
  const reversed = prepare(false);
  function instant(segment: IAutoMovieMotionHumanSegment, name: string): number {
    const event = segment.motion.events.find((candidate) => candidate.name === name);
    assert.ok(event, name);
    return segment.offset + event.time;
  }
  const offer = film.segments("a").at(-1)!;
  const receive = film.segments("b").at(-1)!;
  const take = instant(receive, "gripClosed");
  const release = instant(offer, "release");
  const pickup = instant(film.segments("a")[1]!, "gripClosed");
  assert.equal(take, instant(reversed.segments("b").at(-1)!, "gripClosed"));
  assert.equal(release, instant(reversed.segments("a").at(-1)!, "release"));
  assert.equal(take, instant(offer, "offered"));
  assert.ok(release - take >= 0.1);
  const prop = film.prop("bottle");
  const giver = film.bones("a");
  const receiver = film.bones("b");
  const gap = HandOverlap.prepareDeepest(body, body);
  const first = prop(film.end);
  const other = reversed.prop("bottle");
  const again = [reversed.bones("a"), reversed.bones("b")];
  const holder = offer.context.prop("bottle").holderAt;
  assert.ok(holder);
  assert.equal(holder(pickup - 1e-6), undefined);
  assert.deepEqual(holder(take), { subject: "a", side: "right" });
  assert.deepEqual(holder(take + 1e-6), { subject: "b", side: "right" });
  assert.deepEqual(holder(release), holder(film.end));
  for (const time of [release, take, pickup]) {
    const frame = prop(time);
    for (const dt of [-1e-6, 1e-6]) {
      const beside = prop(time + dt);
      assert.ok(AutoMovieCoreVector3.distance(frame.position, beside.position) < 1e-5, `jump at ${time}`);
      assert.ok(AutoMovieCoreQuaternion.angle(frame.rotation, beside.rotation) < 1e-4, `turn at ${time}`);
    }
  }
  const wrist = AutoMovieCoreBoneIndex.rightHand;
  // A rigid bottle can follow a discontinuous wrist without slipping. Bound
  // the wrist's own turn in the forearm and the bottle's travel independently
  // of the attachment reader, including the pickup-to-offer transition.
  const forearm = AutoMovieCoreBoneIndex.rightLowerArm;
  const wristRate = ((HUMAN_ARM_COORDINATE_RATES[6]! + HUMAN_ARM_COORDINATE_RATES[7]!) * Math.PI) / 180;
  function checkTravel(read: typeof giver, from: number, until: number): void {
    const steps = Math.ceil((until - from) * 120);
    const dt = (until - from) / steps;
    const sample = (time: number) => {
      const bones = read(time);
      const hand = bones[wrist]!;
      const lower = bones[forearm]!.worldRotation;
      return {
        wrist: hand.worldPosition,
        lower,
        relative: AutoMovieCoreQuaternion.multiply(AutoMovieCoreQuaternion.inverse(lower), hand.worldRotation),
        bottle: prop(time).position,
      };
    };
    let last = sample(from);
    const radius = AutoMovieCoreVector3.distance(last.wrist, last.bottle);
    for (let step = 1; step <= steps; ++step) {
      const time = step === steps ? until : from + step * dt;
      const next = sample(time);
      const turn = AutoMovieCoreQuaternion.angle(last.relative, next.relative);
      assert.ok(turn <= wristRate * dt, `wrist rate ${turn / dt} rad/s at ${time}`);
      // The orbital chord is bounded by the arc. Include the same 1 mm
      // attachment budget checked below at each of the two endpoints.
      const arc = radius * (AutoMovieCoreQuaternion.angle(last.lower, next.lower) + wristRate * dt);
      const travel = AutoMovieCoreVector3.distance(last.bottle, next.bottle);
      assert.ok(travel <= AutoMovieCoreVector3.distance(last.wrist, next.wrist) + arc + 2 * 0.001,
        `bottle speed ${travel / dt} m/s at ${time}`);
      last = next;
    }
  }
  checkTravel(giver, pickup, release);
  checkTravel(receiver, take, film.end);
  const up = { x: 0, y: 1, z: 0 };
  const carrySteps = Math.ceil((offer.offset - pickup) * 240);
  for (let i = 0; i <= carrySteps; ++i) {
    const time = pickup + (offer.offset - pickup) * i / carrySteps;
    const axis = AutoMovieCoreQuaternion.rotateVector(prop(time).rotation, up);
    const tilt = AutoMovieCoreVector3.angleBetween(axis, up) * 180 / Math.PI;
    assert.ok(tilt <= AutoMovieCoreRomTolerance, `upright carry at ${time}: ${tilt}`);
  }
  const digits = ["Thumb", "Index", "Middle", "Ring", "Little"].map((digit) =>
    body.profile.segments.filter((segment) => segment.bone.startsWith(`right${digit}`))
      .flatMap((segment) => segment.shapes.flatMap((shape) => bottle.shapes!.map((solid) => {
        const distance = AutoMovieCorePhysics.preparePhysicalShapePairDistance(shape, solid);
        return (bones: IAutoMovieResolvedBones, frame: IAutoMovieRigidTransform): number => {
          const part = bones[AutoMovieCoreBoneIndex[segment.bone as AutoMovieHumanoidBone]]!;
          return distance({ position: part.worldPosition, rotation: part.worldRotation }, frame);
        };
      }))),
  );
  function checkHand(read: typeof giver, from: number, until: number): void {
    let previous: IAutoMovieRigidTransform | undefined;
    const steps = Math.ceil((until - from) * 120);
    for (let step = 0; step <= steps; ++step) {
      const time = step === steps ? until : from + (until - from) * step / steps;
      const bones = read(time);
      const frame = prop(time);
      const hand = bones[wrist]!;
      const local = AutoMovieCoreRigidTransform.prepareRelative(frame)({
        position: hand.worldPosition, rotation: hand.worldRotation,
      });
      if (previous !== undefined) {
        assert.ok(AutoMovieCoreVector3.distance(previous.position, local.position) < 0.001, `slip at ${time}`);
        assert.ok(AutoMovieCoreQuaternion.angle(previous.rotation, local.rotation) < 0.01, `roll at ${time}`);
      }
      previous ??= local;
      const gaps = digits.map((parts) => Math.min(...parts.map((distance) => distance(bones, frame))));
      assert.ok(gaps.every((distance) => distance >= -0.001), `penetration at ${time}: ${gaps}`);
      assert.ok(gaps[0]! <= 0.002 && gaps.slice(1).some((distance) => distance <= 0.002),
        `lost opposition at ${time}: ${gaps}`);
    }
  }
  checkHand(giver, pickup, release);
  checkHand(receiver, take, film.end);
  // The held wrist can follow a rigid prop perfectly while its forearm
  // crosses the neck. Check the posed collision segments through approach
  // and withdrawal too. Opposition must exist on the named band itself.
  const material = prepareHumanColliderPlacementPlace(
    body.colliders.segments,
    ({ shapes }) => shapes.flatMap((shape) => bottle.shapes!.map((solid) => ({
      id: solid.id,
      distance: AutoMovieCorePhysics.preparePhysicalShapePairDistance(shape, solid),
    }))),
  );
  function checkMaterial(read: typeof giver, from: number, until: number): void {
    const steps: number = Math.ceil(film.end * 240);
    for (let i: number = steps; i >= 0; --i) {
      const time: number = i * film.end / steps;
      const frame = prop(time);
      let thumb = false;
      let index = false;
      for (const { bone, pose, prepared } of material(read(time))) {
        const digit = /^right(Thumb|Index|Middle|Ring|Little)/.test(bone);
        const limit = digit ? -0.001 : bone === "rightHand" ? -AutoMovieCoreFilmTolerance.RIGID : 0;
        for (const { id, distance } of prepared) {
          const separation = distance(pose, frame, 0.002);
          if (!(separation >= limit)) assert.fail(`${bone} inside ${id} at ${time}: ${separation}`);
          if (id === site.handle && separation <= 0.002) {
            thumb ||= bone.startsWith("rightThumb");
            index ||= bone.startsWith("rightIndex");
          }
        }
      }
      if (time >= from && time <= until) assert.ok(thumb && index, `lost band at ${time}`);
    }
  }
  checkMaterial(giver, pickup, release);
  checkMaterial(receiver, take, film.end);
  for (let time = offer.offset; time <= film.end; time += 1 / 120)
    assert.ok(gap(giver(time), receiver(time)) >= 0, `intersecting hands at ${time}`);
  const frames = Math.ceil(film.end * 24);
  const backward = Array.from({ length: frames }, (_, i) => (frames - 1 - i) / 24);
  for (const time of [film.end, release, take, pickup, (take + release) / 2, ...backward, 0, take, film.end]) {
    const target = time === film.end ? first : prop(time);
    assert.ok(vclose(other(time).position, target.position, 1e-9));
    assert.ok(AutoMovieCoreQuaternion.angle(other(time).rotation, target.rotation) < 1e-6);
    for (const [i, read] of [giver, receiver].entries()) {
      const bones = again[i]!(time);
      for (const [index, bone] of read(time).entries()) {
        if (bone === undefined) continue;
        assert.ok(vclose(bone.worldPosition, bones[index]!.worldPosition, 1e-9));
        assert.ok(AutoMovieCoreQuaternion.angle(bone.worldRotation, bones[index]!.worldRotation) < 1e-6);
      }
    }
  }
});
