import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieArchetypeDie,
  AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import { nclose, qclose, vclose } from "@automovie/config";

import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieMotionHumanSelectiveSetDown,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanObject,
  type AutoMovieMotionHumanChainCore,
  AutoMovieMotionHumanSelectiveSetDown,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { sdkBody } from "../../../fixtures/e2e-template-sdk/internal/sdkBody";
import type { MotionObservation } from "./MotionObservation";

type Prop = IAutoMovieMotionPerformance.IProp;

/** Release only the pinched die while preserving palm and opposite-hand custody. */
export async function selectiveSetDown(observe: MotionObservation): Promise<void> {
  const compiler = new AutoMovieCompiler();
  try {
    placeDice(compiler, observe);
  } finally {
    compiler.close();
  }
}

function placeDice(compiler: AutoMovieCompiler, observe: MotionObservation): void {
  const location: IAutoMovieCompilerLocation = { file: "selectiveSetDown.ts", line: 47, column: 3 };
  const body = sdkBody("m-average");
  const bench = AutoMovieArchetypeTable.create({
    kind: "workbench", id: "bench", location, height: 0.92, mass: 52,
  }, 1);
  const sites = compiler.model.product(bench, { type: "affordances" });
  if (!sites.success) assert.fail(JSON.stringify(sites.errors));
  const benchAt = { x: 0, y: 0, z: 0.72 };
  const top = AutoMovieGeometryVector3.add(
    benchAt, sites.value.find((site) => site.id === "top")!.frame.translation,
  );
  const rotation = AutoMovieGeometryQuaternion.identity();
  const tabletop = AutoMovieMotionHumanObject.prop({
    id: "bench", location, subject: bench, fixed: true, frame: { position: benchAt, rotation },
  });
  const cube = AutoMovieArchetypeDie.create({ id: "die", location, mass: 0.005 });
  const selected = die("chosen", { x: -0.28, y: top.y, z: 0.48 });
  const retained = die("keeper", { x: -0.18, y: top.y, z: 0.49 });
  const other = die("other", { x: 0.26, y: top.y, z: 0.47 });
  const params: IAutoMovieMotionHumanSelectiveSetDown.IStage = {
    id: "two-dice",
    performer: "worker",
    hand: "right",
    selected: { prop: selected.id, grip: "grip" },
    retained: { prop: retained.id, grip: "grip" },
    table: {
      prop: tabletop.id,
      face: "top",
      mark: { x: -0.29, y: 0, z: -0.12 },
    },
  };
  const retainedMark: IAutoMovieVector3 = { x: -0.06, y: top.y, z: 0.61 };
  const base = AutoMovieMotionHumanChain.subject(params.performer).play({
    id: "ready", location, ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3, sway: 0 }),
  });
  const lead = take(base, other, "left", 0.06);
  const staged = AutoMovieMotionHumanSelectiveSetDown.stage({
    ...params, location,
    timing: { reach: 0.7, load: 0.4, stow: 0.5, carry: 0.8, open: 0.3, withdraw: 0.5 },
  });
  const follow = AutoMovieMotionHumanChain.subject(params.performer)
    .play({
      id: "pause", location, ...AutoMovieMotionHumanEveryday.stand({ hold: 0.2, sway: 0 }),
    })
    .play({
      id: "place-keeper", location,
      ...AutoMovieMotionHumanHandling.putDown({
        type: "world", prop: retained.id, hand: "right", to: retainedMark,
      }),
    });
  const performance = film(
    [...lead.actions, ...staged.actions, ...follow.actions],
    [tabletop, selected, retained, other],
  );
  const action = performance.actions.find((row) => row.action === params.id)!;
  const time = (event: string): number =>
    action.events.find(({ name }) => name === event)!.filmSecond;
  const retainedGrip = time("retainedGrip");
  const selectedGrip = time("selectedGrip");
  const settled = time("settled");
  const released = time("release");
  const end = action.interval.end;
  assert.ok(action.entry < retainedGrip && retainedGrip < selectedGrip);
  assert.ok(selectedGrip < settled && settled < released && released < end);
  const step = 1e-5;
  const millimetre = 0.001;
  const shownSelected = (t: number) => frame(performance, selected, t);
  const shownRetained = (t: number) => frame(performance, retained, t);
  const shownOther = (t: number) => frame(performance, other, t);
  const hand = { carrier: params.performer, site: "gripRight" };
  const left = { carrier: params.performer, site: "gripLeft" };
  const table = { carrier: tabletop.id, site: "top" };
  const custody = (prop: Prop, t: number) => holders(performance, prop, t);
  assert.deepEqual(custody(retained, retainedGrip - step), []);
  assert.deepEqual(custody(retained, retainedGrip + step), [hand]);
  assert.deepEqual(custody(selected, selectedGrip - step), []);
  assert.deepEqual(custody(selected, selectedGrip + step), [hand]);
  assert.deepEqual(custody(retained, selectedGrip + step), [hand]);
  assert.deepEqual(custody(selected, settled + step), [table]);
  assert.deepEqual(custody(retained, released + step), [hand]);
  for (const t of [end - step, end + step]) {
    assert.deepEqual(custody(retained, t), [hand]);
    assert.deepEqual(custody(other, t), [left]);
    assert.deepEqual(custody(selected, t), [table]);
  }

  function bones(t: number): IAutoMovieResolvedBones {
    const actor = sample(performance, t);
    assert.ok(actor.bones);
    observe("bones", [params.performer, t], actor.bones);
    return actor.bones;
  }
  const entryFeet: IAutoMovieResolvedBones = bones(action.entry);
  for (const t of [retainedGrip, selectedGrip, settled, released]) {
    const shown: IAutoMovieResolvedBones = bones(t);
    for (const index of [
      AutoMovieGeometryBoneIndex.leftFoot,
      AutoMovieGeometryBoneIndex.rightFoot,
    ])
      sameFrame(
        AutoMovieGeometryRigidTransform.bone(shown[index]!),
        AutoMovieGeometryRigidTransform.bone(entryFeet[index]!),
        millimetre,
      );
  }
  function inHand(
    side: "leftHand" | "rightHand",
    prop: IAutoMovieRigidTransform,
    t: number,
  ): IAutoMovieRigidTransform {
    return AutoMovieGeometryRigidTransform.prepareRelative(
      AutoMovieGeometryRigidTransform.bone(bones(t)[AutoMovieGeometryBoneIndex[side]]!),
    )(prop);
  }
  sameFrame(shownRetained(retainedGrip - step), retained.frame, millimetre);
  sameFrame(shownSelected(selectedGrip - step), selected.frame, millimetre);
  const selectedLock: IAutoMovieRigidTransform = inHand(
    "rightHand",
    shownSelected(selectedGrip + step),
    selectedGrip + step,
  );
  const retainedLock: IAutoMovieRigidTransform = inHand(
    "rightHand",
    shownRetained(selectedGrip + step),
    selectedGrip + step,
  );
  const leftLock: IAutoMovieRigidTransform = inHand(
    "leftHand",
    shownOther(action.entry),
    action.entry,
  );
  const slab = compiler.model.product(bench, { type: "solids" });
  if (!slab.success) assert.fail(JSON.stringify(slab.errors));
  const benchTop = slab.value.top![0]!;
  const dice = compiler.model.product(cube, { type: "solids" });
  if (!dice.success) assert.fail(JSON.stringify(dice.errors));
  const selectedShape: IAutoMoviePhysicalShape = dice.value.cube![0]!;
  assert.equal(selectedShape.kind, "box");
  const profile = compiler.model.product(body, { type: "profile" });
  if (!profile.success) assert.fail(JSON.stringify(profile.errors));
  const thumbBone: AutoMovieHumanoidBone = "leftThumbDistal";
  const thumb = profile.value.segments.find(({ bone }) => bone === thumbBone);
  assert.ok(thumb && thumb.shapes.length);
  const thumbGaps = thumb.shapes.map((shape) =>
    AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(shape, benchTop),
  );
  for (const t of [
    retainedGrip,
    selectedGrip,
    settled,
    released,
    end - step,
  ]) {
    const thumbFrame = AutoMovieGeometryRigidTransform.bone(
      bones(t)[AutoMovieGeometryBoneIndex[thumbBone]]!,
    );
    assert.ok(
      thumbGaps.every((gap) => gap(thumbFrame, tabletop.frame) >= 0),
      `the opposite hand's thumb clears the bench at ${t.toFixed(3)} s`,
    );
    assert.deepEqual(custody(other, t), [left]);
    sameFrame(inHand("leftHand", shownOther(t), t), leftLock, millimetre);
  }
  assert.ok(AutoMovieGeometryVector3.distance(
    retainedLock.position,
    inHand("rightHand", shownRetained(retainedGrip + step), retainedGrip + step).position,
  ) > millimetre, "the keeper moves from the pinch into the palm");
  const separation = AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(
    selectedShape,
    selectedShape,
  );
  for (const t of [
    settled - step,
    selectedGrip + step,
    (settled + selectedGrip) / 2,
  ]) {
    sameFrame(
      inHand("rightHand", shownSelected(t), t),
      selectedLock,
      millimetre,
    );
    sameFrame(
      inHand("rightHand", shownRetained(t), t),
      retainedLock,
      millimetre,
    );
    assert.ok(separation(shownSelected(t), shownRetained(t)) > millimetre);
  }
  const landed: IAutoMovieRigidTransform = shownSelected(settled + step);
  sameFrame(landed, shownSelected(settled - step), millimetre);
  for (const t of [released + step, settled + step, end + step]) {
    sameFrame(shownSelected(t), landed, millimetre);
    sameFrame(
      inHand("rightHand", shownRetained(t), t),
      retainedLock,
      millimetre,
    );
    sameFrame(inHand("leftHand", shownOther(t), t), leftLock, millimetre);
  }
  const centre: IAutoMovieVector3 = AutoMovieGeometryRigidTransform
    .prepareCompose(landed)(selectedShape.transform).position;
  const tableSite = frame(performance, tabletop, settled, "top");
  const mark: IAutoMovieVector3 = AutoMovieGeometryRigidTransform
    .prepareCompose(tableSite)({
      position: params.table.mark,
      rotation: AutoMovieGeometryQuaternion.identity(),
    }).position;
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  assert.ok(
    Math.hypot(centre.x - mark.x, centre.z - mark.z) <=
      0.01,
  );
  const selectedBottom: number =
    AutoMovieGeometryPhysics.preparePhysicalShapeSpan(selectedShape)(landed, up)[0];
  const retainedBottom: number = AutoMovieGeometryPhysics.preparePhysicalShapeSpan(
    selectedShape,
  )(shownRetained(settled), up)[0];
  assert.ok(nclose(selectedBottom, top.y, millimetre));
  assert.ok(retainedBottom > top.y + millimetre);

  function pose(t: number): IAutoMoviePose {
    const { motion } = sample(performance, t);
    assert.ok(motion);
    observe("pose", [params.performer, t], motion.pose);
    return motion.pose;
  }
  const before: IAutoMoviePose = pose(settled);
  const after: IAutoMoviePose = pose(released);
  const pinch: AutoMovieHumanoidBone[] = [
    "rightThumbProximal",
    "rightIndexProximal",
    "rightIndexIntermediate",
  ];
  const pocket: AutoMovieHumanoidBone[] = [
    "rightRingProximal",
    "rightRingIntermediate",
    "rightLittleProximal",
    "rightLittleIntermediate",
  ];
  assert.ok(
    pinch.some(
      (bone) => !nclose(flexion(before, bone), flexion(after, bone), 1),
    ),
    "the pinch opens",
  );
  assert.ok(
    pocket.every((bone) =>
      nclose(flexion(before, bone), flexion(after, bone), 1e-6),
    ),
    "the palm grip remains closed",
  );
  assert.ok(
    vclose(shownRetained(performance.interval.end).position, retainedMark, 0.01),
  );
  sameFrame(shownSelected(performance.interval.end), landed, millimetre);

  const occupied = attempt(
    take(take(base, selected, "right", 0.05), retained, "right", 0.04).actions,
    [tabletop, selected, retained],
  );
  assert.ok(!occupied.success);
  assert.ok(occupied.errors.some((error) =>
    "axis" in error && error.axis === "hand" &&
    error.reason.includes("right hand, which holds chosen") &&
    error.feasible?.kind === "alternatives" &&
    error.feasible.values.includes("left")));
  assert.ok(occupied.value);
  assert.deepEqual(occupied.value.actions.map(({ program }) => program), ["stand", "pickUp"]);

  const missing = attempt(staged.actions, [tabletop, selected]);
  assert.ok(!missing.success && missing.errors.some((error) => error.reason.includes(retained.id)));
  const oversized: Prop = {
    ...retained,
    subject: {
      ...cube, id: "large-cube",
      draw: { family: "large-cube", units: { mass: "kg" }, fixed: { mass: 0.005 } },
      parts: [{ id: "cube", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } }],
      sites: cube.sites!.map((site) => site.kind === "handle"
        ? { ...site, aperture: 0.1, length: 0.1 } : site),
    },
  };
  const oversizedTake = attempt(staged.actions, [tabletop, selected, oversized]);
  assert.ok(!oversizedTake.success && oversizedTake.errors.length !== 0);
  assert.ok(oversizedTake.value);
  assert.ok(sample(oversizedTake.value, oversizedTake.value.interval.end).motion);

  const stackTop: Prop = {
    ...retained,
    mounted: {
      prop: selected.id,
      point: "top",
      offset: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieGeometryQuaternion.identity(),
      },
    },
  };
  const peelMark: IAutoMovieVector3 = { x: 0.12, y: top.y, z: 0.53 };
  const peeled = film(
    take(take(base, selected, "right", 0.05), stackTop, "left", 0.04)
      .play({
        id: "peel", location,
        ...AutoMovieMotionHumanHandling.putDown({
          type: "world", prop: stackTop.id, hand: "left", to: peelMark,
        }),
      }).actions,
    [tabletop, selected, stackTop],
  );
  const lift = peeled.actions.find(({ action }) => action === "take-chosen")!.interval.end;
  assert.ok(nclose(AutoMovieGeometryVector3.distance(
    frame(peeled, selected, lift).position,
    frame(peeled, stackTop, lift).position,
  ), 0.016, millimetre));
  assert.ok(vclose(frame(peeled, stackTop, peeled.interval.end).position, peelMark, 0.01));
  assert.deepEqual(holders(peeled, selected, peeled.interval.end), [hand]);

  function die(id: string, position: IAutoMovieVector3): Prop {
    return AutoMovieMotionHumanObject.prop({
      id, location, subject: cube, frame: { position, rotation },
    });
  }

  function take(
    chain: AutoMovieMotionHumanChainCore,
    prop: Prop,
    side: "left" | "right",
    lift: number,
  ): AutoMovieMotionHumanChainCore {
    return chain.play({
      id: "take-" + prop.id, location,
      ...AutoMovieMotionHumanHandling.pickUp({ prop: prop.id, handle: "grip", hand: side, lift }),
    });
  }

  function attempt(actions: readonly IAutoMovieMotionPerformance.IAction[], props: readonly Prop[]) {
    const result = compiler.motion.prepare({
      type: "performance", id: params.id, location, props,
      performers: [{
        id: params.performer, location, seed: "two-loose-dice", actions,
        source: {
          type: "spawn", subject: body,
          frame: { position: { x: 0, y: 0, z: 0 }, rotation },
        },
        profile: { proficiency: { type: "level", level: "trained" } },
      }],
    }, { keypoints: [params.performer] });
    observe("segments", actions.map(({ id }) => id), result.success
      ? [result.value.actions, result.value.custody] : result.errors);
    return result;
  }

  function film(actions: readonly IAutoMovieMotionPerformance.IAction[], props: readonly Prop[]) {
    const prepared = attempt(actions, props);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    return prepared.value;
  }

  function frame(reader: IAutoMoviePerformanceReader, prop: Prop, filmSecond: number, site?: string) {
    const result = reader.prop(prop.id, { filmSecond }, site);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    observe(site ? "site" : "prop", [prop.id, filmSecond, site], result.value);
    return result.value;
  }

  function sample(reader: IAutoMoviePerformanceReader, filmSecond: number) {
    const result = reader.read({ filmSecond });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value.performers[0]!;
  }

  function holders(reader: IAutoMoviePerformanceReader, prop: Prop, t: number) {
    return reader.custody.filter(({ interval, prop: id }) =>
      id === prop.id && interval.start <= t &&
      (t < interval.end || (t === interval.end && t === reader.interval.end)),
    ).map(({ carrier, site }) => ({ carrier, site }));
  }
}

function sameFrame(
  actual: IAutoMovieRigidTransform,
  expected: IAutoMovieRigidTransform,
  tolerance: number,
): void {
  assert.ok(vclose(actual.position, expected.position, tolerance));
  assert.ok(qclose(actual.rotation, expected.rotation, tolerance));
}

function flexion(pose: IAutoMoviePose, bone: AutoMovieHumanoidBone): number {
  return pose.joints.find((joint) => joint.bone === bone)?.flexion ?? 0;
}
