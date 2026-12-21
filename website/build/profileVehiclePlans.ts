import type { AutoMovieCompiler } from "@automovie/compiler";
import { createProfileCompiler } from "./profileCompiler";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryTransform,
} from "@automovie/geometry";
import { SceneBuild } from "@automovie/gallery";
import { PlaygroundBodies, PlaygroundChain } from "@automovie/gallery/compute";
import type {
  AutoMovieHumanoidSocket,
  IAutoMovieAffordance,
  IAutoMovieDeclaration,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionMovement,
  IAutoMovieMotionPerformance,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieSuppliedModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { admitted, origin, profileEntityLocation } from "./profile-entities/plan";
import { type HumanCases, pose, rigProp, site, stage } from "./profile-human/stage";

const { act, person, to } = SceneBuild;

interface IMovingRig {
  readonly root: IAutoMovieSuppliedModel;
  readonly performer: IAutoMovieMotionPerformance.IPerformer;
}

interface IVehicleStage {
  readonly props?: readonly IAutoMovieMotionPerformance.IProp[];
  readonly moving?: readonly IMovingRig[];
}

const CARRIER_PROGRAM: IAutoMovieMotionDefinition = {
  type: "program",
  id: "profile-vehicle-movement",
  location: profileEntityLocation,
  parameters: [{ type: "movement", name: "movement" }],
  commands: [{
    type: "solve",
    id: "move",
    source: "move",
    location: profileEntityLocation,
    law: { type: "movement", movement: "movement" },
  }],
  outputs: ["move"],
};

function target(name: string, entity: string = "carrier") {
  return { type: "site", entity, site: name } as const;
}

function pointSite(id: string, point: IAutoMovieVector3): IAutoMovieAffordance {
  return site(id, "surface", point);
}

/** Build a supplied-model carrier that translates along +Z at 80 mm/s from `offset` seconds. */
function movingRig(
  id: string,
  affordances: readonly IAutoMovieAffordance[],
  shapes: readonly IAutoMoviePhysicalShape[],
  offset: number = 0,
  revolute?: {
    readonly id: string;
    readonly axis: IAutoMovieVector3;
    readonly position: IAutoMovieVector3;
    readonly travel: number;
    readonly shapes: readonly IAutoMoviePhysicalShape[];
  },
): IMovingRig {
  const identity = AutoMovieGeometryTransform.identity();
  const root: IAutoMovieSuppliedModel = {
    type: "supplied-model",
    id,
    location: profileEntityLocation,
    source: {
      type: "rig",
      entity: {
        profile: null,
        rig: {
          id,
          bones: [
            { bone: id, parent: null, rest: identity, joint: { type: "fixed" } },
            ...(revolute === undefined ? [] : [{
              bone: revolute.id,
              parent: id,
              rest: AutoMovieGeometryTransform.of(revolute.position, origin.rotation),
              joint: {
                type: "revolute" as const,
                axis: revolute.axis,
                limit: { type: "range" as const, min: 0, max: revolute.travel },
              },
            }]),
          ],
        },
        bodies: [
          ...(shapes.length === 0 ? [] : [{ link: id, body: null, shapes: [...shapes], parts: [] }]),
          ...(revolute === undefined ? [] : [{
            link: revolute.id,
            body: null,
            shapes: [...revolute.shapes],
            parts: [],
          }]),
        ],
        sites: affordances.map((affordance) => ({
          id: affordance.id,
          link: affordance.rides ?? (revolute !== undefined && affordance.id === revolute.id ? revolute.id : id),
          affordance,
        })),
        slots: [],
        effectors: [],
      },
    },
  };
  const movement: IAutoMovieMotionMovement = {
    type: "entity",
    model: { type: "reference", target: "supplied-model", id, location: profileEntityLocation },
    course: {
      type: "translation",
      frame: pose(0, 0, -0.08 * offset),
      velocity: { x: 0, y: 0, z: 0.08 },
    },
  };
  const performer: IAutoMovieMotionPerformance.IPerformer = {
    id,
    location: profileEntityLocation,
    source: {
      type: "spawn",
      subject: { type: "reference", target: "supplied-model", id, location: profileEntityLocation },
      frame: pose(0, 0, -0.08 * offset),
    },
    actions: [{
      id: "ride",
      location: profileEntityLocation,
      program: CARRIER_PROGRAM,
      bindings: [{ type: "movement", name: "movement", value: movement }],
    }],
  };
  return { root, performer };
}

/** Resolve named humanoid sites on resolved bones via the compiler model product. */
function resolveSockets(
  compiler: AutoMovieCompiler,
  bodyId: string,
  bones: IAutoMovieResolvedBones,
  names: readonly AutoMovieHumanoidSocket[],
): Record<string, IAutoMovieVector3> {
  const human = PlaygroundBodies.source(bodyId, "a");
  const result: Record<string, IAutoMovieVector3> = {};
  for (const name of names) {
    const measured = admitted(compiler.model.product(human, { type: "humanoidSite", site: name }));
    const bone = bones[AutoMovieGeometryBoneIndex[measured.bone]]!;
    result[name] = AutoMovieGeometryRigidTransform.preparePoint({
      position: bone.worldPosition,
      rotation: bone.worldRotation,
    })(measured.point);
  }
  return result;
}

/** Bind the rider's entry sockets once, before placing the equipment. */
function standing(): { bones: IAutoMovieResolvedBones; left: IAutoMovieVector3; right: IAutoMovieVector3 } {
  const compiler = createProfileCompiler();
  try {
    const performance = admitted(compiler.motion.prepare({
      type: "performance",
      id: "profile-vehicle-standing",
      location: profileEntityLocation,
      performers: [{
        id: "a",
        location: profileEntityLocation,
        seed: "rider",
        source: {
          type: "spawn",
          subject: PlaygroundBodies.source("m1", "a"),
          frame: origin,
        },
        profile: { proficiency: { type: "level", level: "trained" } },
        actions: [],
      }],
    }, { keypoints: ["a"] }));
    const bones = admitted(performance.read({ filmSecond: 0 })).performers[0]!.bones!;
    const points = resolveSockets(compiler, "m1", bones, ["soleLeft", "soleRight"]);
    return { bones, left: points.soleLeft!, right: points.soleRight! };
  } finally {
    compiler.close();
  }
}

/** A deck and its hand grips follow a shared, straight course at 80 mm/s. */
function deck(): IVehicleStage {
  const { bones, left, right } = standing();
  const grips = (["left", "right"] as const).map((side) => {
    const shoulder = bones[AutoMovieGeometryBoneIndex[`${side}UpperArm`]]!.worldPosition;
    return {
      ...site(side + "Grip", "bar", { x: shoulder.x, y: shoulder.y - 0.22, z: shoulder.z + 0.31 }),
      length: 0.18, aperture: 0.03,
    };
  });
  const shapes: IAutoMoviePhysicalShape[] = grips.map((grip) => ({
    id: grip.id, kind: "capsule", material: "steel", radius: grip.aperture / 2,
    halfLength: (grip.length - grip.aperture) / 2,
    transform: {
      position: grip.frame.translation,
      rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
    },
  }));
  const affordances: IAutoMovieAffordance[] = [
    ...grips,
    pointSite("left", left),
    pointSite("right", right),
  ];
  return { moving: [movingRig("carrier", affordances, shapes)] };
}

/** Stage one vehicle riding plan with moving carrier performers compiled in the same session. */
function stageVehicle(
  cases: HumanCases,
  action: SceneBuild.Action,
  setup: () => IVehicleStage,
  entry: SceneBuild.Action[] = [],
): void {
  const actions = [...entry, action];
  const names = actions.map((item) => item.name);
  if (cases.has(action.name)) throw new Error("Duplicate vehicle profile " + action.name);
  cases.set(action.name, {
    motions: [...new Set(names)],
    actionCount: names.length,
    prepare: () => {
      const staged = setup();
      const props = [...(staged.props ?? [])];
      const moving = [...(staged.moving ?? [])];
      const seed = names.join("/");
      const chains = admitted(PlaygroundChain.build({
        version: 3,
        seed,
        performers: [person("a", "m1", 0, 0, 0, actions)],
        mutuals: [],
      }));
      const source: IAutoMovieMotionPerformance = {
        type: "performance",
        id: `profile-vehicle-${action.name}`,
        location: profileEntityLocation,
        props,
        performers: [
          {
            id: "a",
            location: profileEntityLocation,
            seed,
            source: {
              type: "spawn",
              subject: PlaygroundBodies.source("m1", "a"),
              frame: origin,
            },
            profile: { proficiency: { type: "level", level: "trained" } },
            actions: chains.get("a")?.actions ?? [],
          },
          ...moving.map(({ performer }) => performer),
        ],
      };
      const roots: IAutoMovieDeclaration[] = moving.map(({ root }) => root);
      const compiler = createProfileCompiler();
      try {
        admitted(compiler.replace(roots));
        const film = admitted(compiler.motion.prepare(source, { keypoints: ["a"] }));
        const channels: Array<(time: number) => unknown> = [
          (time: number) => admitted(film.read({ filmSecond: time })).performers.find(({ id }) => id === "a")!,
          ...moving.map(({ root }) => (time: number) =>
            admitted(film.read({ filmSecond: time })).performers.find(({ id }) => id === root.id)!),
          ...props.map(({ id }) => (time: number) => admitted(film.prop(id, { filmSecond: time }))),
        ];
        return { duration: film.interval.end, read: (time: number) => channels.map((read) => read(time)) };
      } finally {
        compiler.close();
      }
    },
  });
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
    stageVehicle(cases, act(name, glide), deck);
  stage(cases, act("rollerSkate", {
    feet: { left: target("wheel", "left"), right: target("wheel", "right") },
    path: [to(0, 2)], speed: 1.01, leftPush: 0.5, rightPush: 0.5, coast: 1, crouch: 15,
  }), () => {
    const { bones } = standing();
    return (["left", "right"] as const).map((side): IAutoMovieMotionPerformance.IProp => {
      const bone = bones[AutoMovieGeometryBoneIndex[`${side}Foot`]]!;
      const wheel = AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(bone.worldRotation),
        { x: 0, y: -bone.worldPosition.y, z: 0 },
      );
      return rigProp(side, pose(0, 0, 0), [site("wheel", "surface", wheel)], [], {
        worn: { subject: "a", bone: `${side}Foot`, offset: pose(0, 0, 0) },
      });
    });
  });

  // The front edge and seat centre are distinct. Seat and controls refer
  // to the same support through the whole ride.
  const seat = { site: target("seat"), duration: 2, share: 0 };
  const entry = [act("everydaySit", {
    seat: { at: { x: 0, y: 0.48, z: -0.21 }, yaw: 0, depth: 0.22 },
    descent: 0.9,
    forward: 0.6,
    settle: 0.5,
    hold: 0.25,
  })];
  function cabin(): IVehicleStage {
    const leftGrip = { ...site("leftGrip", "bar", { x: 0.17, y: 0.92, z: 0.02 }), length: 0.16, aperture: 0.03 };
    const control = { ...site("control", "bar", { x: -0.17, y: 0.92, z: 0.02 }), length: 0.16, aperture: 0.03 };
    const leverPos = { x: 0.2, y: 0.77, z: 0 };
    const barShape = (grip: typeof control): IAutoMoviePhysicalShape => ({
      id: grip.id, kind: "capsule", material: "steel",
      radius: grip.aperture / 2,
      halfLength: (grip.length - grip.aperture) / 2,
      transform: {
        position: grip.frame.translation,
        rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    });
    const affordances: IAutoMovieAffordance[] = [
      leftGrip,
      control,
      { ...site("lever", "hinge", { x: 0, y: 0, z: 0 }), travel: 15, parts: ["leverBody"], rides: "lever" },
      pointSite("seat", { x: 0, y: 0.48, z: -0.32 }),
      pointSite("left", to(0.1, 0.1)),
      pointSite("right", to(-0.1, 0.1)),
      pointSite("mirror", { x: 0, y: 1.34, z: 0.21 }),
    ];
    return {
      moving: [movingRig("carrier", affordances, [barShape(leftGrip), barShape(control)], 0, {
        id: "lever",
        axis: { x: 1, y: 0, z: 0 },
        position: leverPos,
        travel: 15,
        shapes: [{
          id: "leverBody",
          kind: "box",
          material: "steel",
          transform: pose(0, 0, 0),
          halfExtents: { x: 0.012, y: 0.04, z: 0.012 },
        }],
      })],
    };
  }
  function motorcycleProps(): IVehicleStage {
    const compiler = createProfileCompiler();
    let offset: number;
    let points: Record<string, IAutoMovieVector3>;
    try {
      const chains = admitted(PlaygroundChain.build({
        version: 3, seed: "everydaySit/rideMotorcycle",
        performers: [person("a", "m1", 0, 0, 0, entry)],
        mutuals: [],
      }));
      const seated = admitted(compiler.motion.prepare({
        type: "performance",
        id: "profile-vehicle-motorcycle-entry",
        location: profileEntityLocation,
        performers: [{
          id: "a",
          location: profileEntityLocation,
          seed: "everydaySit/rideMotorcycle",
          source: {
            type: "spawn",
            subject: PlaygroundBodies.source("m1", "a"),
            frame: origin,
          },
          profile: { proficiency: { type: "level", level: "trained" } },
          actions: chains.get("a")?.actions ?? [],
        }],
      }, { keypoints: ["a"] }));
      offset = seated.interval.end;
      const bones = admitted(seated.read({ filmSecond: offset })).performers[0]!.bones!;
      points = resolveSockets(compiler, "m1", bones, ["seat", "soleLeft", "soleRight"]);
    } finally {
      compiler.close();
    }
    const leftGrip = { ...site("bar", "bar", { x: 0.17, y: 0.92, z: 0.02 }), length: 0.16, aperture: 0.03 };
    const rightGrip = { ...site("bar", "bar", { x: -0.17, y: 0.92, z: 0.02 }), length: 0.16, aperture: 0.03 };
    const gripRig = (id: string, grip: typeof leftGrip): IMovingRig =>
      movingRig(id, [grip], [{
        id: "bar", kind: "capsule", material: "steel",
        radius: grip.aperture / 2,
        halfLength: (grip.length - grip.aperture) / 2,
        transform: {
          position: grip.frame.translation,
          rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
        },
      }], offset);
    return {
      moving: [
        movingRig("carrier", [
          pointSite("seat", points.seat!),
          pointSite("left", points.soleLeft!),
          pointSite("right", points.soleRight!),
        ], [], offset),
        gripRig("left", leftGrip),
        gripRig("right", rightGrip),
      ],
    };
  }
  stageVehicle(cases, act("rideElephant", seat), cabin, entry);
  stageVehicle(cases, act("rideMotorcycle", {
    ...seat, approach: 0.75, duration: 1.25, feet,
    grips: { left: target("bar", "left"), right: target("bar", "right") },
  }), motorcycleProps, entry);
  stageVehicle(cases, act("rideScooter", {
    ...seat, approach: 0.75, duration: 1.25, feet,
    grips: { left: target("leftGrip"), right: target("control") },
  }), cabin, entry);
  stageVehicle(cases, act("rideMechanicalBull", {
    ...seat, approach: 0.75, duration: 1.25, handle: target("control"), hand: "right",
  }), cabin, entry);
  stageVehicle(cases, act("unicycle", { ...seat, pedals: feet }), cabin, entry);
  const base = {
    seat: { site: target("seat") }, feet, primaryHand: "right",
    approach: 0.75, scan: 0.75, stroke: 0.5, recover: 0.75,
  } as const;
  const lever = { target: target("lever"), angle: 4 };
  stageVehicle(cases, act("drive", {
    ...base, wheel: target("control"), mirror: target("mirror"), selector: lever,
  }), cabin, entry);
  stageVehicle(cases, act("pilot", {
    ...base, yoke: target("control"), instrument: target("mirror"), throttle: lever,
  }), cabin, entry);
}
