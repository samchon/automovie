import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryGravity,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRandom,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreKinematics } from "@automovie/core";
import { ArchetypeRegistry, SceneBuild } from "@automovie/gallery";
import { PlaygroundBodies } from "@automovie/gallery/compute";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionHumanSupportTransfer,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRandom,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanApparatus,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCarrier,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFloor,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanLadderTreeClimb,
  AutoMovieMotionHumanLedge,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanTerrain,
  AutoMovieMotionHumanWorkout,
} from "@automovie/motions";

import { admitted, origin } from "./profile-entities/plan";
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
  cases.set("swing", {
    motions: ["swing"],
    actionCount: 1,
    prepare: () => {
      const body = PlaygroundBodies.get("m1").body;
      const standing = admitted(AutoMovieMotionHumanPerformance.prepare({
        seed: "swing-entry",
        performers: [{
          subject: "a", body, at: origin.position, yaw: 0,
          proficiency: { type: "level", level: "trained" },
        }],
        composition: { type: "sequence", parts: [] },
      }));
      const basePosture = standing.posture("a")(0);
      const raised: IAutoMovieMotionHumanPosture = {
        ...basePosture,
        root: { x: 0, y: 2, z: 0 },
        joints: { ...basePosture.joints, leftUpperArm: [155, 0, 0] },
        limbs: {},
      };
      const raisedPose = AutoMovieMotionHumanPosture.prepareDisplay(body)(raised);
      const raisedBones = body.poseResolution.resolveMap(raisedPose);
      const palm = body.surfaces.sockets.gripLeft;
      const mark = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(palm)(
        raisedBones[AutoMovieGeometryBoneIndex[palm.bone]]!,
      );
      const center = AutoMovieCoreKinematics.prepareAutoMovieMassModel(body.massModel).pose(
        raisedBones,
      ).centre;
      const opening = Math.atan2(mark.z - center.z, mark.y - center.y) / AutoMovieGeometryQuaternion.DEG2RAD;
      const amplitude = 20;
      const pitch = amplitude - opening;
      const root = AutoMovieGeometryVector3.add(
        mark,
        AutoMovieGeometryQuaternion.rotateVector(
          AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(pitch),
          AutoMovieGeometryVector3.subtract(raised.root, mark),
        ),
      );
      const posture: IAutoMovieMotionHumanPosture = { ...raised, root, pitch };
      const entryPose = AutoMovieMotionHumanPosture.prepareDisplay(body)(posture);
      const bones = body.poseResolution.resolveMap(entryPose);
      const swingBar: IAutoMovieMotionHumanProp = {
        subject: "bar",
        fixed: true,
        frame: { position: mark, rotation: origin.rotation },
        points: {
          grip: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
        },
        affordances: [],
      };
      const params: AutoMovieMotionHumanApparatus.ISwing = {
        grips: [{ side: "left", target: point("bar", "grip") }],
        amplitude,
        seconds: 2,
      };
      const film = admitted(AutoMovieMotionHumanPerformance.prepare({
        seed: "swing",
        performers: [{
          subject: "a", body, at: origin.position, yaw: 0,
          proficiency: { type: "level", level: "trained" },
        }],
        props: [swingBar],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "swing",
          params,
          template: (ctx: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.ISwing>) =>
            AutoMovieMotionHumanApparatus.swing({
              ...ctx,
              entry: {
                ...ctx.entry,
                pose: entryPose,
                posture,
                base: { kind: "hanging" },
                feet: { left: footAt(bones, "left", false), right: footAt(bones, "right", false) },
                supports: [{
                  part: "leftHand",
                  kind: "grip",
                  support: { kind: "prop", subject: "bar", point: "grip", carries: false },
                }],
              },
            }),
        }).node,
      }));
      const readPose = film.pose("a");
      return { duration: film.end, read: readPose };
    },
  });
  const next = { left: point("rail", "nextLeft"), right: point("rail", "nextRight") };
  stage(cases, act("shimmy", {
    grips, next, lead: "left", shift: 0.125, leadReach: 0.25,
    transfer: 0.125, followReach: 0.25, hold: 0.25,
  }), rail, [mount]);
  cases.set("ropeTraverse", {
    motions: ["ropeTraverse"],
    actionCount: 1,
    prepare: () => {
      const body = PlaygroundBodies.get("m1").body;
      const standing = admitted(AutoMovieMotionHumanPerformance.prepare({
        seed: "ropeTraverse-entry",
        performers: [{
          subject: "a", body, at: origin.position, yaw: 0,
          proficiency: { type: "level", level: "trained" },
        }],
        composition: { type: "sequence", parts: [] },
      }));
      const basePosture = standing.posture("a")(0);
      const posture: IAutoMovieMotionHumanPosture = {
        ...basePosture,
        root: { x: 0, y: 1, z: 0 },
        joints: {
          ...basePosture.joints,
          rightUpperArm: [118, 18, 0],
          leftUpperArm: [108, 0, 0],
          rightLowerArm: [94, 0, 0],
          leftLowerArm: [75, 0, 0],
        },
        limbs: {},
      };
      const entryPose = AutoMovieMotionHumanPosture.prepareDisplay(body)(posture);
      const bones = body.poseResolution.resolveMap(entryPose);
      const first = AutoMovieMotionHumanObject.prepareGrip(body, { side: "right" })(bones).position;
      const traverseRail: IAutoMovieMotionHumanProp = {
        subject: "rail",
        fixed: true,
        frame: origin,
        points: {
          first: { point: first, normal: { x: 0, y: 1, z: 0 } },
          second: { point: { ...first, x: first.x + 0.22 }, normal: { x: 0, y: 1, z: 0 } },
        },
        affordances: [],
      };
      const params: AutoMovieMotionHumanApparatus.IRopeTraverse = {
        holds: [point("rail", "first"), point("rail", "second")],
        seconds: 1.5,
        hold: 0.2,
      };
      const film = admitted(AutoMovieMotionHumanPerformance.prepare({
        seed: "ropeTraverse",
        performers: [{
          subject: "a", body, at: origin.position, yaw: 0,
          proficiency: { type: "level", level: "trained" },
        }],
        props: [traverseRail],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "ropeTraverse",
          params,
          template: (ctx: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.IRopeTraverse>) =>
            AutoMovieMotionHumanApparatus.ropeTraverse({
              ...ctx,
              entry: {
                ...ctx.entry,
                pose: entryPose,
                posture,
                base: { kind: "hanging" },
                feet: { left: footAt(bones, "left", false), right: footAt(bones, "right", false) },
                supports: [{
                  part: "rightHand",
                  kind: "grip",
                  support: { kind: "prop", subject: "rail", point: "first", carries: false },
                }],
              },
            }),
        }).node,
      }));
      const readPose = film.pose("a");
      return { duration: film.end, read: readPose };
    },
  });
  cases.set("dropDown", {
    motions: ["deadHang", "dropDown"],
    actionCount: 2,
    prepare: () => {
      const body = PlaygroundBodies.get("m1").body;
      const standing = admitted(AutoMovieMotionHumanPerformance.prepare({
        seed: "dropDown-entry",
        performers: [{
          subject: "a", body, at: origin.position, yaw: 0,
          proficiency: { type: "level", level: "trained" },
        }],
        composition: { type: "sequence", parts: [] },
      }));
      const landingRootHeight = standing.posture("a")(0).root.y;
      return humanPlan(
        [person("a", "m1", 0, 0, 0, [
          mount,
          act("dropDown", { holdSeconds: 0.5, dropSeconds: 0.5, landingRootHeight }),
        ])],
        rail(),
      ).prepare();
    },
  });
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
  for (const [name, fn, lead, finishPose] of [
    ["mantle", AutoMovieMotionHumanLedge.mantle, "left", crouch],
    ["climbUp", AutoMovieMotionHumanLedge.climbUp, "right", { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: {} }],
  ] as const) {
    cases.set(name, {
      motions: [name],
      actionCount: 1,
      prepare: () => {
        const body = PlaygroundBodies.get("m1").body;
        const standing = admitted(AutoMovieMotionHumanPerformance.prepare({
          seed: `${name}-entry`,
          performers: [{
            subject: "a", body, at: origin.position, yaw: 0,
            proficiency: { type: "level", level: "trained" },
          }],
          composition: { type: "sequence", parts: [] },
        }));
        const basePosture = standing.posture("a")(0);
        const posture: IAutoMovieMotionHumanPosture = {
          ...basePosture,
          root: { x: 0, y: 0.1, z: 0 },
          joints: {
            leftUpperArm: [155, 5, 0],
            rightUpperArm: [155, 5, 0],
            leftLowerArm: [35, 0, 0],
            rightLowerArm: [35, 0, 0],
          },
          limbs: {},
        };
        const entryPose = AutoMovieMotionHumanPosture.prepareDisplay(body)(posture);
        const bones = body.poseResolution.resolveMap(entryPose);
        const atGrip = (side: AutoMovieHumanSide): IAutoMovieMotionFrameTargetWorld => {
          const grip = AutoMovieMotionHumanHandFrame.prepareOfPose(body, side, "grip")(entryPose);
          return {
            type: "world",
            transform: {
              position: grip.point,
              rotation: AutoMovieGeometryMath.rotationBetween(
                { x: 0, y: 1, z: 0 },
                AutoMovieGeometryVector3.scale(grip.normal, -1),
              ),
            },
          };
        };
        const params: AutoMovieMotionHumanLedge.IAscent = {
          grips: { left: atGrip("left"), right: atGrip("right") },
          feet: { left: world(0.14, 1.9, 0.34), right: world(-0.14, 1.9, 0.34) },
          lead,
          pull: 0.5, step: 0.25, follow: 0.25, transfer: 0.25, settle: 0.25,
          pressPose: press, stepPose: crouch, transferPose: crouch, finishPose,
        };
        const context = directContext({
          seed: name,
          body,
          params,
          pose: entryPose,
          posture,
          base: { kind: "hanging" },
          feet: { left: footAt(bones, "left", false), right: footAt(bones, "right", false) },
          supports: [
            { part: "leftHand", kind: "grip", support: { kind: "ground", height: 1.9 } },
            { part: "rightHand", kind: "grip", support: { kind: "ground", height: 1.9 } },
          ],
        });
        const plan = admitted(fn(context));
        const evaluate = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
        return {
          duration: plan.end,
          read: (time: number) => evaluate(time, [], undefined, posture),
        };
      },
    });
  }
  stage(cases, act("monkeyTraverse", { rope: "rope", line: "line", along: 0.75 }), () => {
    const body = PlaygroundBodies.get("m1").body.measure;
    return [support("rope", [{
      ...site("line", "bar", { x: 0, y: body.shoulderHeight + body.upperArm, z: body.footLength }),
      length: 3.8,
    }])];
  });
}

function footAt(
  bones: IAutoMovieResolvedBones,
  side: AutoMovieHumanSide,
  planted: boolean,
): IAutoMovieMotionHumanEntryState.IFoot {
  const b = bones[AutoMovieGeometryBoneIndex[`${side}Foot`]]!;
  return {
    ankle: b.worldPosition,
    rotation: b.worldRotation,
    planted,
    velocity: origin.position,
    acceleration: origin.position,
    spin: origin.position,
  };
}

function directContext<P extends object>(options: {
  seed: string;
  body: IAutoMovieMotionHumanBody;
  params: P;
  pose: IAutoMoviePose;
  posture: IAutoMovieMotionHumanPosture;
  base: IAutoMovieMotionHumanBase;
  feet: IAutoMovieMotionHumanEntryState["feet"];
  supports: IAutoMovieMotionHumanEntryState["supports"];
  props?: readonly IAutoMovieMotionHumanProp[];
  prepareAim?: IAutoMovieMotionHumanActionContext<P>["prepareAim"];
}): IAutoMovieMotionHumanActionContext<P> {
  const { seed, body, params, pose: entryPose, posture, base, feet, supports } = options;
  const zero: IAutoMovieVector3 = origin.position;
  const p = 2 / 3;
  const props = new Map((options.props ?? []).map((item) => [item.subject, item]));
  return {
    subject: "a",
    body,
    params,
    skill: {
      p,
      seed,
      axes: {
        timing: p, path: p, balance: p, guard: p, power: p,
        speed: p, recovery: p, reaction: p, anticipation: p, sequencing: p,
      },
    },
    entry: {
      time: 0,
      pose: entryPose,
      velocity: { joints: [], spins: [], linear: zero, angular: zero },
      acceleration: zero,
      posture,
      feet,
      supports,
      base,
      holds: {},
      uses: {},
    },
    offset: 0,
    prepareAim: options.prepareAim ?? (() => () => ({ success: false, value: null, errors: [] })),
    action: () => ({ success: false, value: null, errors: [] }),
    performer: () => { throw new Error(`No partner in ${seed} fixture`); },
    prop: (subject: string) => {
      const prop = props.get(subject);
      if (prop === undefined) throw new Error(`Missing prop ${subject} in ${seed} fixture`);
      return { prop, frame: () => prop.frame, state: () => ({}) };
    },
    meeting: () => { throw new Error(`No meeting in ${seed} fixture`); },
    cue: () => ({ success: true, value: [] }),
    obstacles: () => [],
    random: (channel?: string): IAutoMovieRandom =>
      AutoMovieGeometryRandom.createRandom(AutoMovieGeometryRandom.deriveSeed(seed, "a", "unit", "1", channel ?? "")),
    series: (channel?: string) => ({
      random: AutoMovieGeometryRandom.createRandom(AutoMovieGeometryRandom.deriveSeed(seed, "a", "unit", "series", channel ?? "")),
      index: 1,
    }),
  };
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
  cases.set("carrierSupportTransfer", {
    motions: ["carrierSupportTransfer"],
    actionCount: 1,
    prepare: () => {
      const body = PlaygroundBodies.get("m1").body;
      const film = admitted(AutoMovieMotionHumanPerformance.prepare({
        seed: "dock",
        performers: [{
          subject: "a", body, at: SceneBuild.to(0, 0), yaw: 0,
          proficiency: { type: "level", level: "trained" },
        }],
        composition: { type: "sequence", parts: [] },
      }));
      const entryBones = film.bones("a")(0);
      const socketAt = (socket: IAutoMovieHumanoidSurfaces.IFrame): IAutoMovieVector3 =>
        AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket)(
          entryBones[AutoMovieGeometryBoneIndex[socket.bone]]!,
        );
      const sourceEdge: number = Math.max(
        socketAt(body.surfaces.sockets.toeLeft).z,
        socketAt(body.surfaces.sockets.toeRight).z,
      ) + 0.008;
      const heelInset: number = Math.max(
        socketAt(body.surfaces.sockets.soleLeft).z - socketAt(body.surfaces.sockets.heelLeft).z,
        socketAt(body.surfaces.sockets.soleRight).z - socketAt(body.surfaces.sockets.heelRight).z,
      ) + 0.018;
      const deckEdge: number = sourceEdge + 0.015;
      const deckCenter: number = deckEdge + 0.4;
      const landing: number = deckEdge + heelInset;
      const dock = support("dock", [{ ...site("top", "surface", { x: 0, y: 0, z: sourceEdge - 0.4 }), width: 0.8, depth: 0.8 }]);
      const deck = support("deck", [{ ...site("top", "surface", { x: 0, y: 0, z: deckCenter }), width: 0.8, depth: 0.8 }]);
      const params: IAutoMovieMotionHumanSupportTransfer = {
        from: { prop: "dock", surface: "top" },
        to: { prop: "deck", surface: "top" },
        landing: { x: 0, z: landing - deckCenter },
        duration: 2.2,
        lead: "left",
        docking: "stationary",
      };
      const entryPosture = film.posture("a")(0);
      const context = directContext({
        seed: "carrierSupportTransfer",
        body,
        params,
        pose: film.pose("a")(0),
        posture: entryPosture,
        base: { kind: "standing" },
        feet: { left: footAt(entryBones, "left", true), right: footAt(entryBones, "right", true) },
        supports: [
          { part: "leftFoot", kind: "plant", support: { kind: "prop", subject: "dock" } },
          { part: "rightFoot", kind: "plant", support: { kind: "prop", subject: "dock" } },
        ],
        props: [dock, deck],
      });
      const plan = admitted(AutoMovieMotionHumanCarrier.supportTransfer(context));
      const evaluate = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
      const inputs = plan.inputs.map(() => ({
        transform: origin,
        velocity: origin.position,
        angularVelocity: origin.position,
        acceleration: origin.position,
      }));
      return {
        duration: plan.end,
        read: (time: number) => evaluate(time, inputs, undefined, entryPosture),
      };
    },
  });
  cases.set("dropFromBranch", {
    motions: ["dropFromBranch"],
    actionCount: 1,
    prepare: () => {
      const body = PlaygroundBodies.get("m1").body;
      const standing = admitted(AutoMovieMotionHumanPerformance.prepare({
        seed: "dropFromBranch",
        performers: [{
          subject: "a", body, at: SceneBuild.to(0, 0), yaw: 0,
          proficiency: { type: "level", level: "trained" },
        }],
        composition: { type: "sequence", parts: [] },
      }));
      const basePosture = standing.posture("a")(0);
      const landingY = basePosture.root.y;
      const hangingPosture: IAutoMovieMotionHumanPosture = {
        ...basePosture,
        root: { ...basePosture.root, y: landingY + 0.6 },
        limbs: {},
      };
      const entryPose = AutoMovieMotionHumanPosture.prepareDisplay(body)(hangingPosture);
      const bones = body.poseResolution.resolveMap(entryPose);
      const context = directContext({
        seed: "dropFromBranch",
        body,
        params: { holdSeconds: 0.3, dropSeconds: 1.0, landingRootHeight: landingY },
        pose: entryPose,
        posture: hangingPosture,
        base: { kind: "hanging" },
        feet: { left: footAt(bones, "left", false), right: footAt(bones, "right", false) },
        supports: [
          { part: "leftHand", kind: "grip", support: { kind: "prop", subject: "tree", point: "bough" } },
          { part: "rightHand", kind: "grip", support: { kind: "prop", subject: "tree", point: "bough" } },
        ],
      });
      const plan = admitted(AutoMovieMotionHumanLadderTreeClimb.dropFromBranch(context));
      const evaluate = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
      return {
        duration: plan.end,
        read: (time: number) => evaluate(time, [], undefined, hangingPosture),
      };
    },
  });
  cases.set("lieOnSurface", {
    motions: ["lieOnSurface"],
    actionCount: 1,
    prepare: () => {
      const body = PlaygroundBodies.get("f1").body;
      const bedModel = ArchetypeRegistry.build("createBed", { kind: "single", height: 0.39 });
      const bed = AutoMovieMotionHumanObject.prop("bed", bedModel, {
        at: { x: 0, y: -0.06, z: 0 }, yaw: 0, fixed: true,
      });
      const seatTarget = admitted(AutoMovieMotionHumanObject.prepareSeat(bedModel, "rightSide", "bed"))(bed.frame);
      const standing = admitted(AutoMovieMotionHumanPerformance.prepare({
        seed: "lieOnSurface",
        performers: [{
          subject: "a", body, at: { x: -0.72, y: 0, z: 0 }, yaw: 270,
          proficiency: { type: "level", level: "trained" },
        }],
        composition: { type: "sequence", parts: [] },
      }));
      const standPosture = standing.posture("a")(0);
      const standBones = standing.bones("a")(0);
      const standContext = directContext({
        seed: "lieOnSurface",
        body,
        params: {},
        pose: standing.pose("a")(0),
        posture: standPosture,
        base: { kind: "standing" },
        feet: { left: footAt(standBones, "left", true), right: footAt(standBones, "right", true) },
        supports: [
          { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
          { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
        ],
        props: [bed],
      });
      const seating = admitted(AutoMovieMotionHumanBase.prepareSeating(
        standContext, { seat: seatTarget }, { contact: 1, seated: 2, end: 2.5 },
      ));
      const seatedPosture = seating.read(seating.times.seated);
      const seatedPose = AutoMovieMotionHumanPosture.prepareDisplay(body)(seatedPosture);
      const seatedBones = body.poseResolution.resolveMap(seatedPose);
      const lieContext = directContext({
        seed: "lieOnSurface",
        body,
        params: { prop: "bed", edge: "rightSide", hold: 1 },
        pose: seatedPose,
        posture: seatedPosture,
        base: { kind: "seated" },
        feet: { left: footAt(seatedBones, "left", true), right: footAt(seatedBones, "right", true) },
        supports: [
          { part: "seat", kind: "seat", support: { kind: "prop", subject: "bed", point: "rightSide" } },
          { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
          { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
        ],
        props: [bed],
      });
      const plan = admitted(AutoMovieMotionHumanFloor.lieOnSurface(lieContext));
      const evaluate = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
      return {
        duration: plan.end,
        read: (time: number) => evaluate(time, [], undefined, seatedPosture),
      };
    },
  });
  stage(cases, act("trampolineBounce", {
    bed: { type: "root", entity: "bed" }, stiffness: { linear: 5000, cubic: 40000 },
    keep: 0.5, push: 0.25, apex: 0.3, count: 2, seconds: 3,
  }), () => [{ subject: "bed", frame: pose(0, 0, 0), points: {} }]);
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
      const body: IAutoMovieMotionHumanBody = PlaygroundBodies.get("m1").body;
      const table = AutoMovieMotionHumanObject.prop(
        "table",
        ArchetypeRegistry.build("createTable", { kind: "coffee" }),
        { at: { x: 0, y: 0, z: -0.4 }, yaw: 0, fixed: true },
      );
      const frontPoint = table.points.front!.point;
      const front: IAutoMovieVector3 = AutoMovieGeometryVector3.add(table.frame.position, frontPoint);
      const seatPoint: IAutoMovieVector3 = {
        ...front,
        z: front.z - (body.measure.forearm + body.measure.hand) / 2,
      };
      const seatFrame = body.surfaces.regions.seat;
      function plantedPalm(side: AutoMovieHumanSide): IAutoMovieHumanLimbGoal {
        const pt: IAutoMovieVector3 = {
          ...seatPoint,
          x: front.x + (side === "left" ? 1 : -1) * body.measure.shoulderHalfWidth,
        };
        const contact = body.surfaces.sockets[side === "left" ? "palmLeft" : "palmRight"].point;
        const rotation: IAutoMovieQuaternion = AutoMovieMotionHumanHand.pressFacing({
          side, point: pt, normal: { x: 0, y: 1, z: 0 }, from: { ...pt, z: pt.z - 1 },
        });
        return {
          point: AutoMovieGeometryVector3.subtract(pt, AutoMovieGeometryQuaternion.rotateVector(rotation, contact)),
          bend: { ...pt, y: pt.y + body.measure.forearm, z: pt.z - body.measure.hand },
          rotation,
          contact,
          planted: true,
        };
      }
      const seated: IAutoMovieMotionHumanPosture = {
        root: AutoMovieGeometryVector3.subtract(
          seatPoint,
          AutoMovieGeometryVector3.add(body.rest[AutoMovieGeometryBoneIndex.hips]!, seatFrame.point),
        ),
        yaw: 0, pitch: 0, roll: 0,
        joints: {
          ...body.relaxed,
          leftUpperLeg: [90, 0, 0], rightUpperLeg: [90, 0, 0],
          leftLowerLeg: [90, 0, 0], rightLowerLeg: [90, 0, 0],
        },
        limbs: { leftArm: plantedPalm("left"), rightArm: plantedPalm("right") },
      };
      const entryPose = AutoMovieMotionHumanPosture.prepareDisplay(body)(seated);
      const bones = body.poseResolution.resolveMap(entryPose);
      const on: NonNullable<IAutoMovieMotionHumanSupport.IRow["on"]> = {
        kind: "prop", subject: "table", point: "front",
      };
      const context = directContext<IAutoMovieMotionHumanSupport.IRow>({
        seed: "slideOff",
        body,
        params: { on },
        pose: entryPose,
        posture: seated,
        base: { kind: "seated" },
        feet: { left: footAt(bones, "left", false), right: footAt(bones, "right", false) },
        supports: [
          { part: "seat", kind: "seat", support: on },
          { part: "leftHand", kind: "plant", support: on },
          { part: "rightHand", kind: "plant", support: on },
        ],
        props: [table],
        prepareAim: () => () => ({
          success: true, value: { point: front, normal: { x: 0, y: 1, z: 0 } },
        }),
      });
      const plan = admitted(AutoMovieMotionHumanTerrain.slideOff(context));
      const evaluate = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
      return {
        duration: plan.end,
        read: (time: number) => evaluate(time, [], undefined, seated),
      };
    },
  });
  cases.set("floorHold", {
    motions: ["floorHold"],
    actionCount: 1,
    prepare: () => {
      const body: IAutoMovieMotionHumanBody = PlaygroundBodies.get("m1").body;
      const standing = admitted(AutoMovieMotionHumanPerformance.prepare({
        seed: "floorHold",
        performers: [{
          subject: "a", body, at: SceneBuild.to(0, 0), yaw: 0,
          proficiency: { type: "level", level: "trained" },
        }],
        composition: { type: "sequence", parts: [] },
      }));
      const basePosture = standing.posture("a")(0);
      const baseBones = standing.bones("a")(0);
      const plankPosture: IAutoMovieMotionHumanPosture = {
        ...basePosture,
        pitch: 68,
        limbs: {},
        joints: {
          leftUpperArm: [68, 5, 0], rightUpperArm: [68, 5, 0],
          leftLowerArm: [5, 0, 0], rightLowerArm: [5, 0, 0],
          leftHand: [-90, 0, 0], rightHand: [-90, 0, 0],
          leftToes: [70, 0, 0], rightToes: [70, 0, 0],
          leftUpperLeg: [0, 0, 0], rightUpperLeg: [0, 0, 0],
          leftFoot: [0, 0, 0], rightFoot: [0, 0, 0],
        },
      };
      const baseContext = directContext({
        seed: "floorHold",
        body,
        params: {},
        pose: standing.pose("a")(0),
        posture: basePosture,
        base: { kind: "standing" },
        feet: { left: footAt(baseBones, "left", true), right: footAt(baseBones, "right", true) },
        supports: [],
      });
      const rest = admitted(AutoMovieMotionHumanPose.prepareRest(baseContext, {
        support: { type: "world", transform: origin },
      }));
      const grounded: IAutoMovieMotionHumanPosture = {
        ...plankPosture,
        root: { ...plankPosture.root, y: rest(plankPosture) },
      };
      const entryPose = AutoMovieMotionHumanPosture.prepareDisplay(body)(grounded);
      const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(entryPose);
      function station(frame: IAutoMovieHumanoidSurfaces.IFrame): IAutoMovieMotionFrameTargetWorld {
        const placed = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(frame)(
          bones[AutoMovieGeometryBoneIndex[frame.bone]]!,
        );
        return {
          type: "world",
          transform: {
            position: placed.point,
            rotation: AutoMovieGeometryMath.rotationBetween(
              { x: 0, y: 1, z: 0 },
              AutoMovieGeometryVector3.scale(placed.normal, -1),
            ),
          },
        };
      }
      const { regions, sockets } = body.surfaces;
      const params: AutoMovieMotionHumanWorkout.IFloorHold = {
        kind: "plank",
        approach: 0.25,
        hold: 2,
        palms: { left: station(regions.palmLeft), right: station(regions.palmRight) },
        feet: { left: station(sockets.toeLeft), right: station(sockets.toeRight) },
      };
      const plan = admitted(AutoMovieMotionHumanWorkout.floorHold(directContext({
        seed: "floorHold",
        body,
        params,
        pose: entryPose,
        posture: grounded,
        base: { kind: "leaning" },
        feet: { left: footAt(bones, "left", true), right: footAt(bones, "right", true) },
        supports: [],
      })));
      const evaluate = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
      return {
        duration: plan.end,
        read: (time: number) => evaluate(time, [], undefined, grounded),
      };
    },
  });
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
  const hips = bones[AutoMovieGeometryBoneIndex.hips]!.worldPosition;
  const pivot = world(hips.x + 0.8, hips.y + 2, hips.z);
  const origin = pivot.transform.position;
  const radius: number = Math.hypot(0.8, 2);
  const g: number = AutoMovieGeometryGravity.STANDARD;
  const omega: number = Math.sqrt(g / radius);
  const release: number = Math.PI / (2 * omega);
  const air: number = Math.sqrt(0.5 / g);
  const speed: number = radius * Math.atan(0.8 / 2) * omega;
  const rest = body.rest[AutoMovieGeometryBoneIndex.hips]!;
  function palm(name: "palmLeft" | "palmRight"): IAutoMovieVector3 {
    const frame = body.surfaces.regions[name];
    return AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(frame)(
      bones[AutoMovieGeometryBoneIndex[frame.bone]]!,
    );
  }
  const left = palm("palmLeft");
  const right = palm("palmRight");
  const span = AutoMovieGeometryVector3.subtract(right, left);
  const grip = site("grip", "bar", AutoMovieGeometryVector3.subtract(
    AutoMovieGeometryVector3.prepareLerp(left, right)(0.5), origin,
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
      ...grip, length: AutoMovieGeometryVector3.length(span),
      frame: { ...grip.frame, rotation: AutoMovieGeometryMath.rotationBetween({ x: 1, y: 0, z: 0 }, span) },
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
