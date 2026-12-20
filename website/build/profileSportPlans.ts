import { createProfileCompiler } from "./profileCompiler";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryGravity,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { ArchetypeRegistry, SceneBuild } from "@automovie/gallery";
import { PlaygroundBodies } from "@automovie/gallery/compute";
import type {
  AutoMovieHumanoidSocket,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanSupportTransfer,
  IAutoMovieMotionPerformance,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanCarrier,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanTerrain,
} from "@automovie/motions";

import { admitted, origin, profileEntityLocation } from "./profile-entities/plan";
import {
  type HumanCases,
  bodyMeasure,
  held,
  humanPlan,
  pose,
  rigProp,
  site,
  stage,
  stock,
} from "./profile-human/stage";
import { profileVehiclePlans } from "./profileVehiclePlans";

const { act, person } = SceneBuild;

/** A named contact on the fixture's support. */
function point(entity: string, name: string) {
  return { type: "site", entity, site: name } as const;
}

/** An upright station in the fixed stage frame. */
function world(x: number, y: number, z: number): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: pose(x, y, z) };
}

function support(subject: string, affordances: IAutoMovieAffordance[]): IAutoMovieMotionPerformance.IProp {
  return rigProp(subject, pose(0, 0, 0), affordances, [], { fixed: true });
}

/** Measure named humanoid sites in a standing pose through the compiler. */
function standingSockets(
  bodyId: string,
  names: readonly AutoMovieHumanoidSocket[],
): { bones: IAutoMovieResolvedBones; points: Record<string, IAutoMovieVector3> } {
  const compiler = createProfileCompiler();
  try {
    const human = PlaygroundBodies.source(bodyId, "a");
    const film = admitted(compiler.motion.prepare({
      type: "performance",
      id: `profile-sport-standing-${bodyId}`,
      location: profileEntityLocation,
      performers: [{
        id: "a",
        location: profileEntityLocation,
        seed: "standing",
        source: { type: "spawn", subject: human, frame: origin },
        profile: { proficiency: { type: "level", level: "trained" } },
        actions: [],
      }],
    }, { keypoints: ["a"] }));
    const bones = admitted(film.read({ filmSecond: 0 })).performers[0]!.bones!;
    const points: Record<string, IAutoMovieVector3> = {};
    for (const name of names) {
      const measured = admitted(compiler.model.product(human, { type: "humanoidSite", site: name }));
      const bone = bones[AutoMovieGeometryBoneIndex[measured.bone]]!;
      points[name] = AutoMovieGeometryRigidTransform.preparePoint({
        position: bone.worldPosition,
        rotation: bone.worldRotation,
      })(measured.point);
    }
    return { bones, points };
  } finally {
    compiler.close();
  }
}

/** The ledge and bar actions share a real mount, then follow different exits. */
function climbing(cases: HumanCases): void {
  const grips = { left: point("rail", "left"), right: point("rail", "right") };
  function rail(): IAutoMovieMotionPerformance.IProp[] {
    return [support("rail", [
      { ...site("left", "bar", { x: 0.22, y: 2, z: 0.08 }), length: 0.18 },
      { ...site("right", "bar", { x: -0.22, y: 2, z: 0.08 }), length: 0.18 },
      { ...site("nextLeft", "bar", { x: 0.44, y: 2, z: 0.08 }), length: 0.18 },
      { ...site("nextRight", "bar", { x: 0, y: 2, z: 0.08 }), length: 0.18 },
    ])];
  }
  const approach = { ...grips, approach: 0.8, hold: 1 };
  stage(cases, act("hangRings", approach), rail);
  stage(cases, act("apparatusHold", { ...approach, apparatus: "bar" }), rail);
  const mount = act("deadHang", approach);
  stage(cases, act("hang", { grips, hold: 1 }), rail, [mount]);
  stage(cases, act("swing", {
    grips: [{ side: "left", target: grips.left }, { side: "right", target: grips.right }],
    amplitude: 20,
    seconds: 2,
  }), rail, [mount]);
  const next = { left: point("rail", "nextLeft"), right: point("rail", "nextRight") };
  stage(cases, act("shimmy", {
    grips, next, lead: "left", shift: 0.125, leadReach: 0.25,
    transfer: 0.125, followReach: 0.25, hold: 0.25,
  }), rail, [mount]);
  stage(cases, act("ropeTraverse", {
    holds: [point("rail", "left"), point("rail", "nextLeft")],
    seconds: 1.5,
    hold: 0.2,
  }), rail, [mount]);
  stage(cases, act("dropDown", { holdSeconds: 0.5, recover: 0.5 }), rail, [mount]);
  stage(cases, act("dropFromBranch", { holdSeconds: 0.3, recover: 1.0 }), rail, [mount]);

  const press: IAutoMovieMotionHumanExerciseKey.IKey = {
    pitch: 30, roll: 0, yaw: 0, lift: 0,
    joints: {
      leftUpperArm: [10, 15, 0], rightUpperArm: [10, 15, 0],
      leftLowerArm: [35, 0, 0], rightLowerArm: [35, 0, 0],
    },
  };
  const crouch: IAutoMovieMotionHumanExerciseKey.IKey = {
    ...press,
    joints: {
      ...press.joints,
      leftUpperLeg: [90, 8, 0], rightUpperLeg: [90, 8, 0],
      leftLowerLeg: [100, 0, 0], rightLowerLeg: [100, 0, 0],
    },
  };
  for (const [name, lead, finishPose] of [
    ["mantle", "left", crouch],
    ["climbUp", "right", { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: {} }],
  ] as const) {
    stage(cases, act(name, {
      grips,
      feet: { left: world(0.14, 1.9, 0.34), right: world(-0.14, 1.9, 0.34) },
      lead,
      pull: 0.5, step: 0.25, follow: 0.25, transfer: 0.25, settle: 0.25,
      pressPose: press, stepPose: crouch, transferPose: crouch, finishPose,
    }), rail, [mount]);
  }
  stage(cases, act("monkeyTraverse", { rope: "rope", line: "line", along: 0.75 }), () => {
    const shoulderHeight = bodyMeasure("m1", "shoulderHeight");
    const upperArm = bodyMeasure("m1", "upperArm");
    const footLength = bodyMeasure("m1", "footLength");
    return [support("rope", [{
      ...site("line", "bar", { x: 0, y: shoulderHeight + upperArm, z: footLength }),
      length: 3.8,
    }])];
  });
}

/** The stations sit on a fixed course, so each target is known before motion. */
function footwork(cases: HumanCases): void {
  stage(cases, act("lineWalk", {
    type: "footwork", on: "beam", lift: 0.035,
    phases: [
      { name: "ready", length: 0.25, still: true, event: false },
      { name: "firstLift", length: 0.5, fixed: true, event: false },
      { name: "firstLand", length: 0.75, fixed: true },
      { name: "secondLand", length: 0.5, still: true },
    ],
    steps: [
      { side: "left", event: "footfall1", leave: "firstLift", time: "firstLand", target: pose(0.1, 0, 0.22) },
      { side: "right", event: "footfall2", time: "secondLand", target: pose(-0.1, 0, 0.22) },
    ],
  }), () => [support("beam", [])]);
  stage(cases, act("traverse", {
    steps: [
      { side: "left", seconds: 0.75, target: world(0.1, 0, 0.26) },
      { side: "right", seconds: 0.75, target: world(-0.1, 0, 0.4) },
    ],
    settle: 0.5, lift: 0.05,
  }), () => []);
  cases.set("carrierSupportTransfer", {
    motions: ["carrierSupportTransfer"],
    actionCount: 1,
    prepare: () => {
      const { points } = standingSockets("m1", [
        "toeLeft", "toeRight", "soleLeft", "soleRight", "heelLeft", "heelRight",
      ]);
      const sourceEdge: number = Math.max(points.toeLeft!.z, points.toeRight!.z) + 0.008;
      const heelInset: number = Math.max(
        points.soleLeft!.z - points.heelLeft!.z,
        points.soleRight!.z - points.heelRight!.z,
      ) + 0.018;
      const deckEdge: number = sourceEdge + 0.015;
      const deckCenter: number = deckEdge + 0.4;
      const landing: number = deckEdge + heelInset;
      const params: IAutoMovieMotionHumanSupportTransfer = {
        from: { prop: "dock", surface: "top" },
        to: { prop: "deck", surface: "top" },
        landing: { x: 0, z: landing - deckCenter },
        duration: 2.2,
        lead: "left",
        docking: "stationary",
      };
      return admitted(AutoMovieMotionHumanCarrier.supportTransfer(params));
    },
  });
  cases.set("lieOnSurface", {
    motions: ["seatedTransitionsSit", "lieOnSurface"],
    actionCount: 2,
    prepare: () => {
      const bedFrame = pose(0.8, 0, 0);
      const bedModel = ArchetypeRegistry.build("createBed", { kind: "single", height: 0.39 });
      const edge = AutoMovieGeometryTransform.compose(
        AutoMovieGeometryTransform.of(bedFrame.position, bedFrame.rotation),
        bedModel.affordance("rightSide").frame,
      );
      const ankle = bodyMeasure("f1", "ankleHeight");
      const outward = AutoMovieGeometryQuaternion.rotateVector(edge.rotation, { x: 0, y: 0, z: 1 });
      const entry = AutoMovieGeometryTransform.compose(
        edge,
        AutoMovieGeometryTransform.of({ x: 0, y: 0, z: ankle }, origin.rotation),
      ).translation;
      const bed: IAutoMovieMotionPerformance.IProp = {
        ...stock("bed", "createBed", bedFrame, { kind: "single", height: 0.39 }),
        fixed: true,
      };
      return humanPlan([
        person("a", "f1", entry.x, entry.z, AutoMovieGeometryVector3.heading(outward), [
          act("seatedTransitionsSit", { seat: point("bed", "rightSide"), descent: 0.9, forward: 0.6, settle: 0.5, hold: 0 }),
          act("lieOnSurface", {
            prop: "bed", edge: "rightSide", position: "supine", rise: false, stage: 1.5, hold: 1,
          }),
        ]),
      ], [bed]).prepare();
    },
  });
  stage(cases, act("trampolineBounce", {
    bed: { type: "root", entity: "bed" }, stiffness: { linear: 5000, cubic: 40000 },
    keep: 0.5, push: 0.25, apex: 0.3, blend: 0.2, count: 2, seconds: 3,
  }), () => [{ id: "bed", location: profileEntityLocation, frame: pose(0, 0, 0), points: {} }]);
  cases.set("canopyDescent", humanPlan([{
    ...person("a", "m1", 0, 0, 0, [
      act("aerialJump", { apex: 0.3, push: 0.672 }),
      act("canopyDescent", {
        drag: 0.01, canopy: { height: 30, drag: 0.25, inflation: 1 },
      }),
    ]),
    y: 60,
  }], []));
  cases.set("slideOff", {
    motions: ["slideOff"],
    actionCount: 1,
    prepare: () => {
      const table: IAutoMovieMotionPerformance.IProp = {
        ...stock("table", "createTable", pose(0, 0, -0.4), { kind: "coffee" }),
        fixed: true,
      };
      const on = { kind: "prop" as const, subject: "table", point: "top" };
      const feet = [{ part: "leftFoot" as const, kind: "bear" as const }, { part: "rightFoot" as const, kind: "bear" as const }];
      const insets = { seat: -0.25, palms: 0.05 };
      const seated = [
        { part: "seat" as const, kind: "bear" as const, target: "on" as const, inset: insets.seat },
        { part: "leftHand" as const, kind: "bear" as const, target: "on" as const, inset: insets.palms },
        { part: "rightHand" as const, kind: "bear" as const, target: "on" as const, inset: insets.palms },
      ];
      const track = AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "seat",
          location: profileEntityLocation,
          ...AutoMovieMotionHumanTerrain.support({
            on,
            stances: [
              { contacts: feet, duration: 0.3 },
              { contacts: [...seated, ...feet], duration: 0.7 },
              { contacts: seated, free: ["leftFoot", "rightFoot"], duration: 0.4 },
            ],
            ends: { kind: "seated" },
          }),
        })
        .play({
          id: "slideOff",
          location: profileEntityLocation,
          ...AutoMovieMotionHumanTerrain.slideOff({
            on,
            durations: [0.5, 0.75, 0.5],
            bear: 0.3,
            insets,
          }),
        });
      const compiler = createProfileCompiler();
      try {
        const film = admitted(compiler.motion.prepare({
          type: "performance",
          id: "profile-sport-slide-off",
          location: profileEntityLocation,
          props: [table],
          performers: [{
            id: "a",
            location: profileEntityLocation,
            seed: "slideOff",
            source: { type: "spawn", subject: PlaygroundBodies.source("m1", "a"), frame: origin },
            profile: { proficiency: { type: "level", level: "trained" } },
            actions: track.actions,
          }],
        }, { keypoints: ["a"] }));
        return {
          duration: film.interval.end,
          read: (time: number) => admitted(film.read({ filmSecond: time })).performers[0]!,
        };
      } finally {
        compiler.close();
      }
    },
  });
  stage(cases, act("floorHold", {
    kind: "plank",
    approach: 2,
    hold: 2,
    palms: { left: world(0.2, 0, 0.45), right: world(-0.2, 0, 0.45) },
    feet: { left: world(0.1, 0, -0.75), right: world(-0.1, 0, -0.75) },
  }), () => []);
}

/**
 * Release at the low point of the quarter swing. The landing is 25 cm
 * below that point after accounting for the hips in the final heading.
 */
function ropeSwing() {
  const { bones, points } = standingSockets("m1", ["palmLeft", "palmRight"]);
  const hips = bones[AutoMovieGeometryBoneIndex.hips]!.worldPosition;
  const pivot = world(hips.x + 0.8, hips.y + 2, hips.z);
  const pivotPos = pivot.transform.position;
  const radius: number = Math.hypot(0.8, 2);
  const g: number = AutoMovieGeometryGravity.STANDARD;
  const omega: number = Math.sqrt(g / radius);
  const release: number = Math.PI / (2 * omega);
  const air: number = Math.sqrt(0.5 / g);
  const speed: number = radius * Math.atan(0.8 / 2) * omega;
  const left = points.palmLeft!;
  const right = points.palmRight!;
  const span = AutoMovieGeometryVector3.subtract(right, left);
  const grip = site("grip", "bar", AutoMovieGeometryVector3.subtract(
    AutoMovieGeometryVector3.prepareLerp(left, right)(0.5), pivotPos,
  ));
  return humanPlan([person("a", "m1", 0, 0, 0, [
    act("ropeSwing", {
      anchor: pivot,
      landing: world(
        pivotPos.x + speed * air - hips.z,
        pivotPos.y - radius - 0.25 - (hips.y - 0.005),
        hips.z + hips.x,
      ),
      rope: point("rope", "grip"), blend: 0.2, release, seconds: release + air + 0.35,
    }),
  ])], [rigProp("rope", pivot.transform, [{
    ...grip,
    length: AutoMovieGeometryVector3.length(span),
    frame: { ...grip.frame, rotation: AutoMovieGeometryMath.rotationBetween({ x: 1, y: 0, z: 0 }, span) },
  }])]).prepare();
}

/** Direct SDK fixtures whose authored supports have no gallery archetype. */
export function profileSportPlans(): HumanCases {
  const cases: HumanCases = new Map();
  climbing(cases);
  footwork(cases);
  profileVehiclePlans(cases);
  cases.set("ropeSwing", { motions: ["ropeSwing"], actionCount: 1, prepare: ropeSwing });
  stage(cases, act("stageProp", {
    performer: "a",
    prop: "ribbon",
    hand: "right",
    frame: { type: "root" },
    path: [
      { time: "start", pose: { type: "root", entity: "ribbon" } },
      { time: "stroke", pose: pose(-0.18, 1.35, 0.42) },
      { time: "end", pose: { type: "root", entity: "ribbon" } },
    ],
    windup: 0.3,
    approach: 0.5,
    hold: 0.7,
    recover: 0.5,
  }), () => [held("ribbon", "right", [site("tip", "surface", { x: 0, y: 0.055, z: 0 })])]);
  return cases;
}
