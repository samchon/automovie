import { AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { SceneBuild } from "@automovie/gallery";
import { PlaygroundBodies, PlaygroundChain } from "@automovie/gallery/compute";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanPerformance } from "@automovie/motions";

import { admitted } from "./profile-entities/plan";
import { type HumanCases, pose, site, stage } from "./profile-human/stage";

const { act, to } = SceneBuild;

function target(name: string, entity: string = "carrier") {
  return { type: "site", entity, site: name } as const;
}

/** Bind the rider's entry sockets once, before placing the equipment. */
function standing() {
  const body = PlaygroundBodies.get("m1").body;
  const performance = admitted(AutoMovieMotionHumanPerformance.prepare({
    seed: "rider",
    performers: [{
      subject: "a", body, at: to(0, 0), yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    composition: { type: "sequence", parts: [] },
  }));
  const bones = performance.bones("a")(0);
  const sockets = body.surfaces.sockets;
  function position(socket: typeof sockets.soleLeft): IAutoMovieVector3 {
    return AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket)(
      bones[AutoMovieGeometryBoneIndex[socket.bone]]!,
    );
  }
  return { bones, left: position(sockets.soleLeft), right: position(sockets.soleRight) };
}

/** A deck and its hand grips follow a shared, straight course at 80 mm/s. */
function deck(): IAutoMovieMotionHumanProp[] {
  const { bones, left, right } = standing();
  const normal = { x: 0, y: 1, z: 0 };
  const frame = pose(0, 0, 0);
  const motion = (seconds: number): IAutoMovieRigidTransform => pose(0, 0, 0.08 * seconds);
  const grips = (["left", "right"] as const).map((side) => {
    const shoulder = bones[AutoMovieGeometryBoneIndex[`${side}UpperArm`]]!.worldPosition;
    return {
      ...site(side + "Grip", "bar", { x: shoulder.x, y: shoulder.y - 0.22, z: shoulder.z + 0.31 }),
      length: 0.18, aperture: 0.03,
    };
  });
  return [{
    subject: "carrier", frame, motion, affordances: grips,
    shapes: grips.map((grip) => ({
      id: grip.id, kind: "capsule", material: "steel", radius: grip.aperture / 2,
      halfLength: (grip.length - grip.aperture) / 2,
      transform: {
        position: grip.frame.translation,
        rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    })),
    points: { left: { point: left, normal }, right: { point: right, normal } },
  }];
}

/** Moving foot supports and controls for the dedicated riding templates. */
export function profileVehiclePlans(cases: HumanCases): void {
  const feet = { left: target("left"), right: target("right") };
  const grips = { left: target("leftGrip"), right: target("rightGrip") };
  const glide = {
    feet, grips, approach: 0.75, duration: 1.25, crouch: 18,
    pull: { toward: grips.right, newtons: 10 },
  };
  for (const name of ["windsurf", "kitesurf", "waterSki"] as const)
    stage(cases, act(name, glide), deck);
  stage(cases, act("rollerSkate", {
    feet: { left: target("wheel", "left"), right: target("wheel", "right") },
    path: [to(0, 2)], speed: 1.01, leftPush: 0.5, rightPush: 0.5, coast: 1, crouch: 15,
  }), () => {
    const { bones } = standing();
    return (["left", "right"] as const).map((side): IAutoMovieMotionHumanProp => {
      const bone = bones[AutoMovieGeometryBoneIndex[`${side}Foot`]]!;
      const wheel = AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(bone.worldRotation),
        { x: 0, y: -bone.worldPosition.y, z: 0 },
      );
      return {
        subject: side, frame: pose(0, 0, 0), points: {},
        worn: { subject: "a", bone: `${side}Foot`, offset: pose(0, 0, 0) },
        affordances: [site("wheel", "surface", wheel)],
      };
    });
  });

  // The front edge and seat centre are distinct. Seat and controls refer
  // to the same support through the whole ride.
  const seat = { site: target("seat"), duration: 2, share: 0 };
  const entry = [act("everydaySit", {
    seat: { at: { x: 0, y: 0.48, z: -0.21 }, yaw: 0, depth: 0.22 }, hold: 0.25,
  })];
  function cabin(): IAutoMovieMotionHumanProp[] {
    const normal = { x: 0, y: 1, z: 0 };
    const leftGrip = { ...site("leftGrip", "bar", { x: 0.17, y: 0.92, z: 0.02 }), length: 0.16, aperture: 0.03 };
    const control = { ...site("control", "bar", { x: -0.17, y: 0.92, z: 0.02 }), length: 0.16, aperture: 0.03 };
    const leverPos = { x: 0.2, y: 0.77, z: 0 };
    const barShape = (grip: typeof control) => ({
      id: grip.id, kind: "capsule" as const, material: "steel",
      radius: grip.aperture / 2,
      halfLength: (grip.length - grip.aperture) / 2,
      transform: {
        position: grip.frame.translation,
        rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    });
    const leftGripShape = barShape(leftGrip);
    const controlShape = barShape(control);
    function model(drives: Readonly<Record<string, number>>) {
      const turn = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(drives.lever ?? 0);
      const leverSite = {
        ...site("lever", "hinge", leverPos),
        travel: 15,
        parts: ["leverBody"],
        frame: { translation: leverPos, rotation: turn, scale: { x: 1, y: 1, z: 1 } },
      };
      return {
        affordances: [leftGrip, control, leverSite],
        shapes: [
          leftGripShape,
          controlShape,
          {
            id: "leverBody", kind: "box" as const, material: "steel",
            transform: { position: leverPos, rotation: turn },
            halfExtents: { x: 0.012, y: 0.04, z: 0.012 },
          },
        ],
      };
    }
    const rest = model({});
    return [{
      subject: "carrier", frame: pose(0, 0, 0),
      motion: (seconds: number): IAutoMovieRigidTransform => pose(0, 0, 0.08 * seconds),
      points: {
        seat: { point: { x: 0, y: 0.48, z: -0.32 }, normal },
        left: { point: to(0.1, 0.1), normal },
        right: { point: to(-0.1, 0.1), normal },
        mirror: { point: { x: 0, y: 1.34, z: 0.21 }, normal },
      },
      affordances: rest.affordances,
      shapes: rest.shapes,
      articulate: model,
    }];
  }
  function motorcycleProps(): IAutoMovieMotionHumanProp[] {
    const body = PlaygroundBodies.get("m1").body;
    const seated = admitted(AutoMovieMotionHumanPerformance.prepare({
      seed: "everydaySit/rideMotorcycle",
      performers: [{
        subject: "a", body, at: to(0, 0), yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      composition: admitted(PlaygroundChain.build({
        version: 3, seed: "everydaySit/rideMotorcycle",
        performers: [SceneBuild.person("a", "m1", 0, 0, 0, entry)],
        mutuals: [],
      })),
    }));
    const offset = seated.end;
    const bones = seated.bones("a")(offset);
    const sockets = body.surfaces.sockets;
    const pointOf = (socket: typeof sockets.soleLeft): IAutoMovieVector3 =>
      AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket)(
        bones[AutoMovieGeometryBoneIndex[socket.bone]]!,
      );
    const normal = { x: 0, y: 1, z: 0 };
    const travel = (seconds: number): IAutoMovieRigidTransform => pose(0, 0, 0.08 * (seconds - offset));
    const leftGrip = { ...site("bar", "bar", { x: 0.17, y: 0.92, z: 0.02 }), length: 0.16, aperture: 0.03 };
    const rightGrip = { ...site("bar", "bar", { x: -0.17, y: 0.92, z: 0.02 }), length: 0.16, aperture: 0.03 };
    const gripProp = (subject: string, grip: typeof leftGrip): IAutoMovieMotionHumanProp => ({
      subject,
      frame: pose(0, 0, 0),
      motion: travel,
      points: {},
      affordances: [grip],
      shapes: [{
        id: "bar", kind: "capsule", material: "steel",
        radius: grip.aperture / 2,
        halfLength: (grip.length - grip.aperture) / 2,
        transform: {
          position: grip.frame.translation,
          rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
        },
      }],
    });
    return [
      {
        subject: "carrier",
        frame: pose(0, 0, 0),
        motion: travel,
        points: {
          seat: { point: pointOf(sockets.seat), normal },
          left: { point: pointOf(sockets.soleLeft), normal },
          right: { point: pointOf(sockets.soleRight), normal },
        },
      },
      gripProp("left", leftGrip),
      gripProp("right", rightGrip),
    ];
  }
  stage(cases, act("rideElephant", seat), cabin, entry);
  stage(cases, act("rideMotorcycle", {
    ...seat, approach: 0.75, duration: 1.25, feet,
    grips: { left: target("bar", "left"), right: target("bar", "right") },
  }), motorcycleProps, entry);
  stage(cases, act("rideScooter", {
    ...seat, approach: 0.75, duration: 1.25, feet,
    grips: { left: target("leftGrip"), right: target("control") },
  }), cabin, entry);
  stage(cases, act("rideMechanicalBull", {
    ...seat, approach: 0.75, duration: 1.25, handle: target("control"), hand: "right",
  }), cabin, entry);
  stage(cases, act("unicycle", { ...seat, pedals: feet }), cabin, entry);
  const base = {
    seat: { site: target("seat") }, feet, primaryHand: "right",
    approach: 0.75, scan: 0.75, stroke: 0.5, recover: 0.75,
  } as const;
  const lever = { target: target("lever"), angle: 4 };
  stage(cases, act("drive", {
    ...base, wheel: target("control"), mirror: target("mirror"), selector: lever,
  }), cabin, entry);
  stage(cases, act("pilot", {
    ...base, yoke: target("control"), instrument: target("mirror"), throttle: lever,
  }), cabin, entry);
}
