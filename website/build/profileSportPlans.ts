import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import { SceneBuild } from "@automovie/gallery";
import { PlaygroundBodies } from "@automovie/gallery/compute";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanPerformance } from "@automovie/motions";

import { admitted } from "./profile-entities/plan";
import { type HumanCases, held, humanPlan, pose, site, stage } from "./profile-human/stage";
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

function support(subject: string, affordances: IAutoMovieAffordance[]): IAutoMovieMotionHumanProp {
  return { subject, fixed: true, frame: pose(0, 0, 0), points: {}, affordances };
}

/** The ledge and bar actions share a real mount, then follow different exits. */
function climbing(cases: HumanCases): void {
  const grips = { left: point("rail", "left"), right: point("rail", "right") };
  function rail(): IAutoMovieMotionHumanProp[] {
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
    amplitude: 15, seconds: 2,
  }), rail, [mount]);
  const next = { left: point("rail", "nextLeft"), right: point("rail", "nextRight") };
  stage(cases, act("shimmy", {
    grips, next, lead: "left", shift: 0.125, leadReach: 0.25,
    transfer: 0.125, followReach: 0.25, hold: 0.25,
  }), rail, [mount]);
  stage(cases, act("ropeTraverse", {
    holds: [next.left, next.right], seconds: 1.5, hold: 0.2,
  }), rail, [mount]);
  stage(cases, act("dropDown", {
    holdSeconds: 0.5, dropSeconds: 0.5, landingRootHeight: 0,
  }), rail, [mount]);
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
  const ascent = {
    grips, feet: { left: world(0.14, 2, 0.34), right: world(-0.14, 2, 0.34) },
    pull: 0.5, step: 0.25, follow: 0.25, transfer: 0.25, settle: 0.25,
    pressPose: press, stepPose: crouch, transferPose: crouch,
  };
  stage(cases, act("mantle", { ...ascent, lead: "left", finishPose: crouch }), rail, [mount]);
  stage(cases, act("climbUp", {
    ...ascent, lead: "right", finishPose: { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: {} },
  }), rail, [mount]);
  stage(cases, act("monkeyTraverse", { rope: "rope", line: "line", along: 0.75 }), () => {
    const body = PlaygroundBodies.get("m1").body.measure;
    return [support("rope", [{
      ...site("line", "bar", { x: 0, y: body.shoulderHeight + body.upperArm, z: body.footLength }),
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
      { side: "left", leave: "firstLift", time: "firstLand", target: pose(0.1, 0, 0.22) },
      { side: "right", time: "secondLand", target: pose(-0.1, 0, 0.22) },
    ],
  }), () => [support("beam", [])]);
  stage(cases, act("traverse", {
    steps: [
      { side: "left", seconds: 0.75, target: world(0.1, 0, 0.26) },
      { side: "right", seconds: 0.75, target: world(-0.1, 0, 0.4) },
    ],
    settle: 0.5, lift: 0.05,
  }), () => []);
  stage(cases, act("carrierSupportTransfer", {
    from: { prop: "dock", surface: "top" }, to: { prop: "deck", surface: "top" },
    duration: 2.2, lead: "left", docking: "stationary",
  }), () => [support("dock", [{ ...site("top", "surface"), width: 1, depth: 0.5 }]),
    support("deck", [{ ...site("top", "surface", { x: 0, y: 0, z: 0.52 }), width: 1, depth: 0.5 }])]);
  stage(cases, act("trampolineBounce", {
    bed: { type: "root", entity: "bed" }, stiffness: { linear: 5000, cubic: 40000 },
    keep: 0.5, push: 0.25, apex: 0.3, count: 2, seconds: 3,
  }), () => [{ subject: "bed", frame: pose(0, 0, 0), points: {} }]);
  cases.set("canopyDescent", humanPlan([{
    ...person("a", "m1", 0, 0, 0, [
      act("aerialJump", { apex: 0.3, push: 0.672 }),
      act("canopyDescent", {
        drag: 0.01, canopy: { height: 30, drag: 0.25, inflation: 1 }, land: world(0, 0, 0),
      }),
    ]),
    y: 60,
  }], []));
}

/**
 * Release at the low point of the quarter swing. The landing is 25 cm
 * below that point after accounting for the hips in the final heading.
 */
function ropeSwing() {
  const body = PlaygroundBodies.get("m1").body;
  const standing = admitted(AutoMovieMotionHumanPerformance.prepare({
    seed: "swing",
    performers: [{
      subject: "a", body, at: SceneBuild.to(0, 0), yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    composition: { type: "sequence", parts: [] },
  }));
  const bones = standing.bones("a")(0);
  const hips = bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const pivot = world(hips.x + 0.8, hips.y + 2, hips.z);
  const origin = pivot.transform.position;
  const radius: number = Math.hypot(0.8, 2);
  const g: number = AutoMovieEngineGravity.STANDARD;
  const omega: number = Math.sqrt(g / radius);
  const release: number = Math.PI / (2 * omega);
  const air: number = Math.sqrt(0.5 / g);
  const speed: number = radius * Math.atan(0.8 / 2) * omega;
  const rest = body.rest[AutoMovieEngineBoneIndex.hips]!;
  function palm(name: "palmLeft" | "palmRight"): IAutoMovieVector3 {
    const frame = body.surfaces.regions[name];
    return AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(frame)(
      bones[AutoMovieEngineBoneIndex[frame.bone]]!,
    );
  }
  const left = palm("palmLeft");
  const right = palm("palmRight");
  const span = AutoMovieEngineVector3.subtract(right, left);
  const grip = site("grip", "bar", AutoMovieEngineVector3.subtract(
    AutoMovieEngineVector3.prepareLerp(left, right)(0.5), origin,
  ));
  return humanPlan([person("a", "m1", 0, 0, 0, [
    act("ropeSwing", {
      anchor: pivot,
      landing: world(
        origin.x + speed * air - rest.z - body.upright.lean,
        origin.y - radius - 0.25 - (rest.y - 0.005),
        hips.z + rest.x,
      ),
      rope: point("rope", "grip"), release, seconds: release + air + 0.35,
    }),
  ])], [{
    subject: "rope", frame: pivot.transform, points: {},
    affordances: [{
      ...grip, length: AutoMovieEngineVector3.length(span),
      frame: { ...grip.frame, rotation: AutoMovieEngineMath.rotationBetween({ x: 1, y: 0, z: 0 }, span) },
    }],
  }]).prepare();
}

/** Direct SDK fixtures whose authored supports have no gallery archetype. */
export function profileSportPlans(): HumanCases {
  const cases: HumanCases = new Map();
  climbing(cases);
  footwork(cases);
  profileVehiclePlans(cases);
  cases.set("ropeSwing", { motions: ["ropeSwing"], actionCount: 1, prepare: ropeSwing });
  stage(cases, act("stageProp", {
    beat: "figureEight", prop: "ribbon", mark: "tip", duration: 2,
  }), () => [held("ribbon", "right", [site("tip", "surface", { x: 0, y: 0.055, z: 0 })])]);
  return cases;
}
