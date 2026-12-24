import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryPopulationFormation,
  AutoMovieGeometryPopulationRuntime,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerLocation,
  IAutoMovieFormationDesign,
  IAutoMovieFormationMotion,
  IAutoMovieFormationMotionState,
  IAutoMovieGait,
  IAutoMovieHumanInput,
  IAutoMovieModel,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPose,
  type AutoMovieMotionHumanChainCore,
} from "@automovie/motions";
import { AutoMovieRenderFormation } from "@automovie/render";
import assert from "node:assert/strict";

import { crowdBodies } from "./internal/crowdBodies";

/**
 * How the background walkers are shown. `individual` and `instanced` draw one compiled
 * performance, a mesh for each part of each figure or one instanced batch, so their costs
 * differ by the drawing alone. `formation` moves a group on its own declaration without
 * performing its members, so its costs are read alone and never against the other two.
 */
type Representation = "individual" | "instanced" | "formation";
type Density = "sparse" | "dense";
type GroupMaterial = "markers" | "canonical";
type Body = keyof ReturnType<typeof crowdBodies>;
const ORIGIN = { x: 0, y: 0, z: 0 };
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const BODY_IDS = ["man", "woman"] as const satisfies readonly Body[];
const location: IAutoMovieCompilerLocation = {
  file: "test/src/benchmarks/motion/StagedCrowdScenario.ts",
  line: 1,
  column: 1,
};
const yaw = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

/** Film seconds in which the members of a group touch. */
const TOUCH = { start: 2, end: 7 } as const;

/** Film seconds in which one member leaves its place in the refused sequence and comes back. */
const INVASION = { start: 3, end: 6 } as const;

/** The second at which the intruder stands in the other member and the nodding head is lowest. */
const MIDDLE: number = (INVASION.start + INVASION.end) / 2;

/** Degrees that the second member of each group nods. */
const NOD = 0.8;

/** Staged crowd benchmark scenario builders and contact refusal verifier. */
export namespace StagedCrowdScenario {
  /** A person of the crowd: where they stand, and the places they walk to in turn. */
  export interface IPerson {
    /** Id of the performer. */
    readonly subject: string;

    /** Which of the crowd's bodies performs. */
    readonly body: Body;

    /** Metres along the world's X where the person starts. */
    readonly x: number;

    /** Metres above the world's origin. Zero when absent. */
    readonly y?: number;

    /** Metres along the world's Z where the person starts. */
    readonly z: number;

    /** Degrees turned about the up axis from facing `+Z`. */
    readonly yaw: number;

    /** Level of the performer's profile. */
    readonly proficiency: "novice" | "trained";

    /** World places in metres. Empty for a member of a contact group. */
    readonly to: readonly IAutoMovieVector3[];
  }

  /** What the crowd is made from. */
  export interface IOptions {
    /** How many people there are in all, at least twelve. */
    readonly count: number;

    /** Seed of the performers and of the formations' layouts. */
    readonly seed: number;

    /** Whether the touching people form one large group or many of three. */
    readonly density: Density;

    /** What the group members touch with: markers at the hips, or their skin's own shapes. */
    readonly material: GroupMaterial;
  }

  /** Specification for a staged crowd benchmark run. */
  export interface IStagedCrowdSpecification {
    /** Total actor count across featured performers, contact groups, and formations. */
    count: number;
    /** Deterministic seed for formation layouts and variation. */
    seed: number;
    /** Scenario duration in seconds. */
    duration: number;
    /** The two people in the foreground, who pass each other. */
    featured: readonly IPerson[];
    /** Contact collider geometry mode for group-contact performers. */
    groupMaterial: GroupMaterial;
    /** Contact-coupled performer groups beside the foreground. */
    groupPeople: readonly (readonly IPerson[])[];
    /** Background crowd formations instantiated for the run. */
    formations: readonly IFormation[];
  }

  /** The instant between two contact windows at which each group's second member has nodded. */
  export const NODDED: { readonly filmSecond: number; readonly degrees: number } = {
    filmSecond: MIDDLE,
    degrees: NOD,
  };

  /** Build a staged crowd specification for the requested count, seed, density, and collider mode. */
  export function specifyStagedCrowd(
    { count, seed, density, material }: IOptions,
  ): IStagedCrowdSpecification {
    if (!Number.isSafeInteger(count) || count < 12)
      throw new Error("A staged crowd needs at least twelve actors");
    const featured: IPerson[] = [
      passer("featured-0", "man", -11.6, [-1, 2, 5]),
      passer("featured-1", "woman", -10.4, [5, 2, -1]),
    ];
    const groupCount = density === "dense"
      ? 1
      : Math.max(1, Math.floor(count / 40));
    const groupSize = density === "dense" ? Math.min(24, count - 6) : 3;
    const groupPeople = Array.from({ length: groupCount }, (_, group) =>
      contactPeople(groupSize, group),
    );
    const background = count - featured.length - groupCount * groupSize;
    const formations = BODY_IDS.map((body, index) =>
      formation(
        body,
        index,
        Math.floor((background + BODY_IDS.length - 1 - index) / BODY_IDS.length),
        seed,
      ),
    );
    return {
      count,
      seed,
      duration: 10,
      featured,
      groupMaterial: material,
      groupPeople,
      formations,
    };
  }

  /** The declaration of every body the crowd holds. */
  export function prepareStagedCrowdBodies(): ReadonlyMap<Body, IAutoMovieHumanInput> {
    return new Map(
      Object.entries(crowdBodies()) as [Body, IAutoMovieHumanInput][],
    );
  }

  /** Compile the foreground, the material contacts and every walker that performs together. */
  export function buildStagedCrowdPerformance(
    input: IStagedCrowdSpecification,
    representation: Representation,
    bodies: ReturnType<typeof prepareStagedCrowdBodies>,
    polygon = false,
  ) {
    const exact = representation === "formation"
      ? []
      : input.formations.flatMap(({ people }) => people);
    const groupPeople = input.groupPeople.flat();
    const people = [...input.featured, ...groupPeople, ...exact];
    const articulated = input.groupPeople.map((members) => members[1]!.subject);
    const movingHeads = new Set(articulated);
    const groups = input.groupPeople.map((members) =>
      groupContacts(members, input.groupMaterial),
    );
    const performers = people.map((person) =>
      performer(
        person,
        bodies.get(person.body)!,
        person.to.length === 0
          ? contactSpan(
              person,
              input.duration,
              undefined,
              movingHeads.has(person.subject),
            )
          : walkThrough(person),
        String(input.seed),
      ),
    );
    const ids = people.map(({ subject }) => subject);
    const compiler = new AutoMovieCompiler();
    try {
      const result = compiler.motion.author.prepare(
        {
          type: "performance",
          id: "crowd",
          location,
          performers,
          groupContacts: groups,
        },
        polygon
          ? { polygon: ids }
          : { keypoints: ids, shapes: [groupPeople[0]!.subject] },
      );
      if (!result.success) throw new Error(JSON.stringify(result.errors));
      const performance = result.value;
      return { performance, people, groupPeople, groups, articulated };
    } finally {
      compiler.close();
    }
  }

  /**
   * Drive the third member of a group into the first between two accepted
   * windows, and require a finding that names both and an instant of that
   * interval.
   *
   * @returns The collision the compiler found.
   */
  export function verifyStagedCrowdRefusal(
    input: IStagedCrowdSpecification,
    accepted: IAutoMoviePerformanceReader,
  ) {
    const people = contactPeople(3, 0);
    const [entered, , intruder] = people;
    const group = groupContacts(people, input.groupMaterial);
    const middle = accepted.read({ filmSecond: MIDDLE });
    if (!middle.success) throw new Error(JSON.stringify(middle.errors));
    const position = ({ subject }: IPerson) =>
      middle.value.performers.find(({ id }) => id === subject)!.root.position;
    const displacement = AutoMovieGeometryVector3.subtract(
      position(entered!),
      position(intruder!),
    );
    const bodies = prepareStagedCrowdBodies();
    const compiler = new AutoMovieCompiler();
    try {
      const attempted = compiler.motion.author.prepare({
        type: "performance",
        id: "staged-crowd-contact-refusal",
        location,
        performers: people.map((person) =>
          performer(
            person,
            bodies.get(person.body)!,
            contactSpan(
              person,
              input.duration,
              person === intruder ? displacement : undefined,
            ),
            "staged-crowd-contact-refusal",
          ),
        ),
        groupContacts: [
          {
            ...group,
            contacts: group.contacts.map((edge, index) =>
              index === 0
                ? { ...edge, end: INVASION.start }
                : { ...edge, start: INVASION.end },
            ),
          },
        ],
      });
      if (attempted.success)
        throw new Error("The intrusive native contact sequence was admitted");
      const collision = attempted.errors.find((error) =>
        "axis" in error && error.axis === "groupContacts[0]" && error.reason.includes("interpenetrate"));
      const value = collision?.value;
      if (
        typeof value !== "object" || value === null ||
        !("time" in value) || typeof value.time !== "number" ||
        !("distance" in value) || typeof value.distance !== "number" ||
        !("first" in value) || !("second" in value) ||
        value.time <= INVASION.start || value.time >= INVASION.end || value.distance >= -0.01
      ) throw new Error(JSON.stringify(attempted.errors));
      const named = new Set(
        [value.first, value.second].map(
          (end) => (end as { subject?: string }).subject,
        ),
      );
      assert.deepEqual(named, new Set([entered!.subject, intruder!.subject]));
      assert.ok(attempted.value);
      const read = attempted.value.read({ filmSecond: value.time });
      assert.ok(read.success && read.value.performers[0]?.motion);
      return value;
    } finally {
      compiler.close();
    }
  }

  /** Materialize both levels of detail against the same resolved skeleton. */
  export function buildStagedFormations(input: IStagedCrowdSpecification) {
    const bodies = prepareStagedCrowdBodies();
    const compiler = new AutoMovieCompiler();
    try {
      return input.formations.map(({ body, design, motions }) => {
        const rig = compiler.model.product(bodies.get(body)!, {
          type: "humanoid",
        });
        if (!rig.success) throw new Error(JSON.stringify(rig.errors));
        const models = new Map([
          [
            body as string,
            backgroundModel(body, body, true, rig.value.skeleton),
          ],
          [
            `${body}-far`,
            backgroundModel(`${body}-far`, body, false, rig.value.skeleton),
          ],
        ]);
        const compiled = AutoMovieGeometryPopulationRuntime.materializeCompiledFormation(
          { formation: design, models },
        );
        return AutoMovieRenderFormation.buildInstancedFormation({
          formation: compiled,
          models: new Map(
            compiled.lod.map(({ model, runtimeModel }) => [
              runtimeModel,
              models.get(model)!,
            ]),
          ),
          motions,
        });
      });
    } finally {
      compiler.close();
    }
  }
}

interface IFormation {
  body: Body;
  design: IAutoMovieFormationDesign;
  motions: IAutoMovieFormationMotion[];
  people: StagedCrowdScenario.IPerson[];
}

/** Someone who walks along z through the given places. */
function passer(
  subject: string,
  body: Body,
  x: number,
  [z, ...rest]: readonly [number, ...number[]],
): StagedCrowdScenario.IPerson {
  return {
    subject,
    body,
    x,
    z,
    yaw: rest[0]! > z ? 0 : 180,
    proficiency: "trained",
    to: rest.map((next) => ({ x, y: 0, z: next })),
  };
}

function walkThrough(
  { subject, to }: StagedCrowdScenario.IPerson,
): readonly IAutoMovieMotionPerformance.IAction[] {
  return to.reduce(
    (chain: AutoMovieMotionHumanChainCore, place, index) =>
      chain.play({
        id: `walk-${index}`,
        location,
        ...AutoMovieMotionHumanGait.walk({ to: place }),
      }),
    AutoMovieMotionHumanChain.subject(subject),
  ).actions;
}

function contactPeople(
  count: number,
  group: number,
): StagedCrowdScenario.IPerson[] {
  return Array.from({ length: count }, (_, index) => ({
    subject: `contact-${group}-${index}`,
    body: "man",
    x: -6,
    z: 5 + 4 * group,
    yaw: index % 2 === 0 ? 0 : 180,
    proficiency: "trained",
    to: [],
  }));
}

/**
 * Every member touches the next one while the group turns in place.
 *
 * @todo Waits for the engine to take contacts between the surfaces of any two
 *   subjects. Then a group is any subjects of the cast, the marker is a site of
 *   its model, and the bone and the sides named here go.
 */
function groupContacts(
  people: readonly StagedCrowdScenario.IPerson[],
  material: GroupMaterial,
): IAutoMovieMotionHumanPerformance.IGroupContacts {
  const members = people.map(({ subject }) => subject);
  return {
    members,
    anchor: members[0]!,
    ...(material === "markers" ? {
      material: { type: "markers" as const, bone: "hips" as const, radius: 0.1 },
    } : {}),
    contacts: members.slice(1).map((subject, index) => {
      // A facing pair meets on the same anatomical side, even for an asymmetric rig.
      const lateral = index % 2 === 0 ? "left" as const : "right" as const;
      return {
        a: { subject: members[index]!, lateral }, b: { subject, lateral },
        ...TOUCH,
      };
    }),
  };
}

function formation(
  body: Body,
  index: number,
  count: number,
  seed: number,
): IFormation {
  const id = `formation-${body}`;
  const files = Math.min(10, count);
  const ranks = Math.ceil(count / files);
  const design: IAutoMovieFormationDesign = {
    id,
    model: body,
    count,
    layout: {
      kind: "line",
      files,
      ranks,
      spacing: { lateral: 1.25, depth: 1.6 },
    },
    anchor: { x: 9 + 24 * (index % 2), y: 0, z: 24 * Math.floor(index / 2) },
    facingDeg: 0,
    seed: seed + index,
    capabilities: ["advance", "hold"],
    heroOverrides: [],
    lod: [
      { tier: "near", minimumPixels: 33, deadband: 0.1, model: body },
      { tier: "far", minimumPixels: 0, deadband: 0, model: `${body}-far` },
    ],
  };
  const from: IAutoMovieFormationMotionState = {
    translation: ORIGIN,
    facingOffsetDeg: 0,
    spacingScale: { lateral: 1, depth: 1 },
  };
  const middle: IAutoMovieFormationMotionState = {
    ...from,
    translation: { x: 0, y: 0, z: 2 },
  };
  const to: IAutoMovieFormationMotionState = {
    ...middle,
    translation: { x: 0, y: 0, z: 4 },
    facingOffsetDeg: 12,
    spacingScale: { lateral: 1.15, depth: 1 },
  };
  const layout: IAutoMovieFormationDesign["layout"] = {
    kind: "line",
    files,
    ranks,
    spacing: { lateral: 1.5, depth: 1.85 },
  };
  const motions: IAutoMovieFormationMotion[] = [
    {
      id: `${id}-advance`,
      formation: id,
      action: "advance",
      gait: "walk",
      start: 0,
      end: 4,
      from,
      to: middle,
      easing: "easeInOut",
    },
    {
      id: `${id}-reform`,
      formation: id,
      action: "advance",
      gait: "walk",
      layout,
      start: 4,
      end: 8,
      from: middle,
      to,
      easing: "easeInOut",
    },
    {
      id: `${id}-hold`,
      formation: id,
      action: "hold",
      gait: "stand",
      start: 8,
      end: 10,
      from: to,
      to,
      easing: "linear",
    },
  ];
  const state = AutoMovieGeometryPopulationFormation.prepareSampleFormationMotion(
    motions,
    id,
  );
  const slots = state.prepareSlots(design);
  const transform = AutoMovieGeometryPopulationFormation.prepareTransformFormationPoints(
    design.anchor,
    design.facingDeg,
  );
  const first = state.sample(4);
  const second = state.sample(8);
  const advancing = transform(first.motion);
  const reforming = transform(second.motion);
  const people: StagedCrowdScenario.IPerson[] = Array.from(
    { length: count },
    (_, member) => {
      const at = slots.rest(member);
      const place = slots.prepareMember(member, at);
      return {
        subject: `${id}-${member}`,
        body,
        x: at.x,
        y: at.y,
        z: at.z,
        yaw: 0,
        proficiency: member % 3 === 0 ? "novice" : "trained",
        to: [
          advancing(place(first.arrangement)),
          reforming(place(second.arrangement)),
        ],
      };
    },
  );
  return { body, design, motions, people };
}

function performer(
  person: StagedCrowdScenario.IPerson,
  body: IAutoMovieHumanInput,
  actions: readonly IAutoMovieMotionPerformance.IAction[],
  seed: string,
): IAutoMovieMotionPerformance.IPerformer {
  return {
    id: person.subject,
    seed,
    location,
    source: {
      type: "spawn",
      subject: body,
      frame: {
        position: { x: person.x, y: person.y ?? 0, z: person.z },
        rotation: yaw(person.yaw),
      },
    },
    profile: { proficiency: { type: "level", level: person.proficiency } },
    actions,
  };
}

function contactSpan(
  person: StagedCrowdScenario.IPerson,
  duration: number,
  invade?: IAutoMovieVector3,
  nod: boolean = false,
): readonly IAutoMovieMotionPerformance.IAction[] {
  const distance = person.yaw === 0 ? 0.5 : -0.5;
  const position = (time: number): number => {
    const t = time / duration;
    return distance * t * t * (3 - 2 * t);
  };
  const velocity = (time: number): IAutoMovieVector3 => {
    const t = time / duration;
    return { ...ORIGIN, z: 6 * distance / duration * t * (1 - t) };
  };
  type ProbeInstant = "start" | "end" | "opening" | "crossing" | "intrusion" | "return";
  const rootKey = (
    time: ProbeInstant,
    root: IAutoMovieVector3,
    key: Pick<IAutoMovieMotionHumanPartPoseKeys.IKey<ProbeInstant>, "velocity" | "after"> = {},
  ): IAutoMovieMotionHumanPartPoseKeys.IKey<ProbeInstant> => ({
    time,
    posture: { root, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} },
    ...key,
  });
  const travel = AutoMovieMotionHumanPose.root<ProbeInstant>({
    frame: "entry",
    keys: [
      rootKey("start", ORIGIN),
      ...(invade === undefined ? [] : [
        rootKey(
          "crossing",
          { ...ORIGIN, z: position(INVASION.start) },
          { velocity: velocity(INVASION.start), after: ORIGIN },
        ),
        rootKey(
          "intrusion",
          { ...invade, z: invade.z + position(MIDDLE) },
          { velocity: ORIGIN },
        ),
        rootKey(
          "return",
          { ...ORIGIN, z: position(INVASION.end) },
          { velocity: ORIGIN, after: velocity(INVASION.end) },
        ),
      ]),
      rootKey("end", { ...ORIGIN, z: distance }),
    ],
  });
  const posture = (delta: number) => ({
    root: ORIGIN,
    yaw: 0,
    pitch: 0,
    roll: 0,
    limbs: {},
    joints: { head: [delta, 0, 0] as const },
  });
  const head = nod
    ? AutoMovieMotionHumanPose.keys<ProbeInstant>({
        frame: "entry",
        channels: ["head"],
        keys: [
          { time: "start", posture: posture(0) },
          { time: "intrusion", posture: posture(NOD), stop: true },
          { time: "end", posture: posture(0) },
        ],
      })
    : undefined;
  return AutoMovieMotionHumanChain.subject(person.subject).play({
    id: "probe",
    name: "contact-probe",
    location,
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "inputs", name: "probe" }],
      policy: {},
    },
    binding: {
      timing: {
        phases: [
          { name: "opening", length: INVASION.start, fixed: true, event: false },
          {
            name: "crossing",
            length: MIDDLE - INVASION.start,
            fixed: true,
            event: false,
          },
          {
            name: "intrusion",
            length: INVASION.end - MIDDLE,
            fixed: true,
            event: false,
          },
          {
            name: "return",
            length: duration - INVASION.end,
            fixed: true,
            event: false,
          },
        ],
      },
      groups: { probe: head === undefined ? [travel] : [travel, head] },
    },
  }).actions;
}

const PARTS: readonly { bone: AutoMovieHumanoidBone; dimensions: readonly [number, number, number]; offset: number }[] = [
  { bone: "hips", dimensions: [0.36, 0.46, 0.24], offset: 0.23 },
  { bone: "head", dimensions: [0.17, 0.22, 0.17], offset: 0.08 },
  { bone: "leftUpperLeg", dimensions: [0.16, 0.45, 0.16], offset: -0.22 },
  { bone: "rightUpperLeg", dimensions: [0.16, 0.45, 0.16], offset: -0.22 },
  { bone: "leftLowerLeg", dimensions: [0.11, 0.42, 0.11], offset: -0.21 },
  { bone: "rightLowerLeg", dimensions: [0.11, 0.42, 0.11], offset: -0.21 },
  { bone: "leftUpperArm", dimensions: [0.11, 0.35, 0.11], offset: -0.15 },
  { bone: "rightUpperArm", dimensions: [0.11, 0.35, 0.11], offset: -0.15 },
];

/** The step cycle in seconds and the cloth of each body's figure in the distance. */
const DISTANT: Readonly<Record<Body, { readonly period: number; readonly cloth: { r: number; g: number; b: number } }>> = {
  man: { period: 1.12, cloth: { r: 0.18, g: 0.28, b: 0.53 } },
  woman: { period: 0.95, cloth: { r: 0.36, g: 0.45, b: 0.53 } },
};

/**
 * A figure of boxes that stands for a person in the background.
 *
 * @todo Waits for `render` to derive the distant figure from the compiled model,
 *   its mesh simplified within a pixel and its motion the subject's own, sampled
 *   for many instances. Then `PARTS`, `DISTANT` and this function go, and a herd
 *   is drawn as a crowd is.
 */
function backgroundModel(
  id: string,
  body: Body,
  near: boolean,
  skeleton: IAutoMovieSkeleton,
): IAutoMovieModel {
  const walk: IAutoMovieGait = {
    name: "walk",
    period: DISTANT[body].period,
    limbs: [
      { bone: "leftUpperLeg", phase: 0, duty: 0.6, amplitude: 21 },
      { bone: "rightUpperLeg", phase: 0.5, duty: 0.6, amplitude: 21 },
      { bone: "leftUpperArm", phase: 0.5, duty: 0.6, amplitude: 16 },
      { bone: "rightUpperArm", phase: 0, duty: 0.6, amplitude: 16 },
    ],
  };
  return {
    id,
    name: body,
    origin: "generated",
    skeleton,
    body: null,
    asset: null,
    parts: PARTS.filter(({ bone }) => near || !bone.includes("LowerLeg")).map(
      ({ bone, dimensions: [width, height, depth], offset }) => ({
        id: bone,
        name: bone,
        geometry: {
          type: "primitive",
          shape: { type: "box", width, height, depth },
        },
        material: "cloth",
        attachedBone: bone,
        transform: AutoMovieGeometryTransform.of(
          { x: 0, y: offset, z: 0 },
          IDENTITY,
        ),
      }),
    ),
    materials: [
      {
        id: "cloth",
        name: "Formation cloth",
        baseColor: {
          ...DISTANT[body].cloth,
          a: 1,
          hex: null,
        },
        metallic: 0,
        roughness: 0.85,
        emissive: null,
        opacity: 1,
        baseColorTexture: null,
      },
    ],
    profiles: [
      {
        id: "cadence",
        name: "Formation cadence",
        drivers: [],
        limits: [],
        gaits: [walk, { name: "stand", period: 1, limbs: [] }],
      },
    ],
  };
}
