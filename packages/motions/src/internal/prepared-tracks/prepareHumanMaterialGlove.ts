import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGeometry,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMeshPhysicalSource,
  IAutoMovieMeshPiece,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanReach,
  IAutoMoviePropBox,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "./IHumanLimbKey";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "./prepareHumanLimbTrack";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import { preparePlacePreparedBone } from "../prepared-track-sampling/preparePlacePreparedBone";
import { prepareWritePreparedJoint } from "../prepared-track-sampling/prepareWritePreparedJoint";
import { HUMAN_HAND_OWN_BONES } from "../hand-kinematics/HUMAN_HAND_OWN_BONES";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import type { IHumanGloveMaterialKey } from "../glove-fit/IHumanGloveMaterialKey";
import type { IHumanGloveProbe } from "../glove-fit/IHumanGloveProbe";
import { frameHumanSurface } from "../reference-frames/frameHumanSurface";
import { measureHumanThreadOpening } from "../apparel/overhead/measureHumanThreadOpening";
import { prepareHumanGloveStalls } from "../glove-fit/prepareHumanGloveStalls";
import { prepareBone as humanHandPrepareBone } from "../hand-placement/human-hand/prepareBone";
import { DIGIT_SURFACES as HUMAN_HAND_DIGIT_SURFACES } from "../hand-placement/human-hand/DIGIT_SURFACES";
import { halfBreadth as humanHandHalfBreadth } from "../hand-placement/human-hand/halfBreadth";
import { prepareRotation } from "../hand-placement/human-hand/prepareRotation";

const vector: typeof AutoMovieEngineVector3 = AutoMovieEngineVector3;
const site: number = AutoMovieEngineFilmTolerance.SITE;
const identity: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Insert one hand through a prior indexed glove solve into its common chamber.
 *
 * Align the hand to the observed opening as in Clegg et al., Animating Human
 * Dressing (2015), §5.1. A straight passage needs room for the posed hand and
 * forearm at the cuff and for the entire hand behind it. The fabric bounds
 * cover each linear material interval, including the faces between its edges.
 */
export function prepareHumanMaterialGlove<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IThread<Instant>,
  material: IAutoMovieMotionHumanReach.IThreadGloveMaterial<Instant>,
  { ready, opening, clear, end }: IGloveTimes,
): IAutoMovieMotionHumanPreparedPart {
  const { body, entry, offset } = context;
  const { limb } = props;
  if (limb !== "leftArm" && limb !== "rightArm")
    refuse("limb", limb, "insert a free hand into the glove");
  const side: AutoMovieHumanSide = limb === "leftArm" ? "left" : "right";
  if (context.carrier !== undefined || entry.base.kind !== "standing" ||
      !entry.feet.left.planted || !entry.feet.right.planted)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base", axis: "base", value: entry.base.kind,
      reason: "glove insertion requires both feet planted on the floor",
      fix: "enter from a stationary standing base",
    });
  if (entry.holds[side] !== undefined || props.direction === "off" || props.held !== undefined)
    refuse("limb", limb, "don the glove with a free hand and the holder already placed");
  if (offset < 0 || offset + end > material.end)
    refuse("times", end, "place the entire glove insertion inside the prepared film span");

  const domain: IAutoMovieMotionHumanProp.ISoftDomain | undefined =
    context.prop(props.garment).prop.soft;
  if (domain === undefined || "lattice" in domain || domain.rims?.[props.opening] === undefined)
    refuse("opening", props.opening, "name a cuff on the glove's indexed cloth");
  const marker: number = domain.rims[props.opening]!;
  if (!domain.anchors.some(({ particle, binding }): boolean =>
    particle === marker && binding?.kind === "actor-bone" &&
    binding.actor !== context.subject &&
    (binding.bone === "leftHand" || binding.bone === "rightHand")))
    refuse("opening", props.opening, "bind the named cuff particle to a separate holder's hand");
  if (domain.anchors.some(({ binding }): boolean =>
    binding?.kind === "actor-bone" && binding.actor === context.subject) ||
    domain.colliders.some((collider): boolean =>
      collider.kind === "body-capsule" && collider.actor === context.subject))
    refuse("opening", props.opening, "solve the glove independently of the wearer");

  const cuff: readonly number[] = readCuff(domain, marker);
  const times: Set<number> = new Set([0, ready, opening, clear, end]);
  const step: number = domain.solver.fixedStepDuration;
  for (let k: number = Math.floor(offset / step) + 1; k * step < offset + end; ++k)
    if (k * step > offset) times.add(k * step - offset);
  const samples: IHumanGloveMaterialKey[] = [...times].sort((a, b) => a - b).map(
    (time: number): IHumanGloveMaterialKey => {
      const positions: readonly number[] = material.glove.particles(
        offset + time,
      );
      return {
        time,
        points: domain.mass.map(
          (_, i): IAutoMovieVector3 => ({
            x: positions[3 * i]!,
            y: positions[3 * i + 1]!,
            z: positions[3 * i + 2]!,
          }),
        ),
      };
    },
  );
  const cue: IHumanGloveMaterialKey = samples.find(
    ({ time }): boolean => time === opening,
  )!;
  const rim: IAutoMovieVector3[] = cuff.map(
    (index): IAutoMovieVector3 => cue.points[index]!,
  );
  const measured: IAutoMovieMotionHumanReach.IThreadOpening = measureHumanThreadOpening(
    rim,
  );
  const axis: IAutoMovieVector3 = vector.dot(
    vector.subtract(vector.mean(cue.points), measured.centre), measured.normal,
  ) < 0 ? vector.scale(measured.normal, -1) : measured.normal;
  const edge: IAutoMovieVector3 = vector.subtract(rim[1]!, rim[0]!);
  const x: IAutoMovieVector3 = vector.normalize(
    vector.addScaled(edge, axis, -vector.dot(edge, axis)),
  );
  const y: IAutoMovieVector3 = vector.cross(axis, x);
  const materialFrame: IAutoMovieRigidTransform = frameHumanSurface(
    measured.centre,
    y,
    axis,
  );
  const relative = AutoMovieEngineRigidTransform.prepareRelative(materialFrame);
  function project(point: IAutoMovieVector3): IAutoMovieVector3 {
    const q: IAutoMovieVector3 = vector.subtract(point, measured.centre);
    return { x: vector.dot(q, x), y: vector.dot(q, y), z: vector.dot(q, axis) };
  }

  const fingers: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    side,
    "flat",
  );
  const wrist = preparePlacePreparedBone(body, `${side}Hand`);
  const bend: IAutoMovieVector3 = preparePlacePreparedBone(body, `${side}LowerArm`)(
    entry.posture,
  ).position;
  const palm: IAutoMovieVector3 = body.surfaces.sockets[side === "left"
    ? "palmLeft"
    : "palmRight"].point;
  const home: IAutoMovieRigidTransform = wrist(entry.posture);
  const digitTracks: IAutoMovieMotionHumanPreparedJoint[] =
    (Object.keys(fingers) as AutoMovieHumanoidBone[]).map(
      (bone): IAutoMovieMotionHumanPreparedJoint => {
        const angles: AutoMovieEngineMotionKeyCurve.IVectorKey[] = [
          { type: "stop", time: 0, value: asVector(entry.posture.joints[bone]) },
          { type: "stop", time: ready, value: asVector(fingers[bone]) },
        ];
        return prepareHumanJointTrack({
          bone,
          start: 0,
          end,
          angles,
          blend: "replace",
        });
      },
    );
  const writeDigits = digitTracks.map((track) =>
    prepareWritePreparedJoint(body, track),
  );
  function withDigits(time: number): IAutoMovieMotionHumanPosture {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...entry.posture.joints,
    };
    for (const write of writeDigits) write(time, joints);
    return { ...entry.posture, joints };
  }
  const flat: IAutoMovieMotionHumanPosture = withDigits(ready);
  const stalls = material.glove.stalls;
  const probes: IHumanGloveProbe[] = prepareGloveProbes(
    body,
    side,
    stalls !== undefined,
  );
  const ownBone = humanHandPrepareBone(side);
  const admitted: ReadonlySet<string> = new Set(
    probes.map(({ bone }): string => bone),
  );
  if (!admitted.has(ownBone("palm")) || !admitted.has(`${side}LowerArm`) ||
      HUMAN_HAND_DIGIT_SURFACES.some((surface): boolean => !admitted.has(ownBone(surface))))
    refuse("limb", limb, "supply collision geometry for the palm, every digit and the forearm");
  const facePoints: IAutoMovieVector3[] = probes
    .filter(({ digit }): boolean => digit)
    .flatMap((probe): IAutoMovieVector3[] =>
      probe.corners.map(AutoMovieEngineRigidTransform.preparePoint(probe.place(flat))));
  const natural: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    home.rotation,
    { x: side === "left" ? 1 : -1, y: 0, z: 0 },
  );
  const homePalm: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(home)(
    palm,
  );
  const lengths: number[] = facePoints.map((point): number =>
    vector.dot(vector.subtract(point, homePalm), natural),
  );
  const projected: IHumanGloveMaterialKey[] = samples.map(
    ({ time, points }): IHumanGloveMaterialKey => ({
      time,
      points: points.map(project),
    }),
  );
  let lastCuff: number = -Infinity;
  let firstCuff: number = Infinity;
  for (const { points } of projected) {
    for (const index of cuff) {
      firstCuff = Math.min(firstCuff, points[index]!.z);
      lastCuff = Math.max(lastCuff, points[index]!.z);
    }
  }
  if (firstCuff < -site || lastCuff > site)
    refuse("opening", lastCuff - firstCuff, "keep the flexing cuff within one passage plane");
  if (stalls !== undefined && (context.beneath?.some((part): boolean => part.tracks.length !== 0) ?? false))
    refuse("opening", props.opening, "keep the body under a named-stall passage stationary");
  const assigned = stalls === undefined
    ? undefined
    : prepareHumanGloveStalls({
        stalls,
        side,
        body,
        indices: domain.indices,
        samples,
        probes,
        clearance: samples.find(({ time }): boolean => time === clear)!.points,
        palm: measured.centre,
        axis,
      });
  const cloth = assigned === undefined
    ? prepareGloveFaces(domain.indices, projected, firstCuff, offset)
    : undefined;
  const rear: number = firstCuff - Math.max(...lengths) - 2 * site;
  const inside: number = lastCuff - Math.min(...lengths) + 2 * site;
  const outline: IAutoMovieVector3[] = rim.map(project);
  const widths: number[] = (["x", "y"] as const).map((coordinate): number => {
    const values: number[] = outline.map((point): number => point[coordinate]);
    return Math.max(...values) - Math.min(...values);
  });
  const halfBreadth: number | undefined = humanHandHalfBreadth(body, side);
  if (halfBreadth !== undefined) {
    const gap: number = Math.hypot(...widths) - 2 * halfBreadth;
    if (gap < 2 * site)
      refuse("opening", gap, "the cuff diagonal leaves insufficient clearance for the palm");
  }
  const acrossPalm: IAutoMovieVector3 = widths[0]! <= widths[1]! ? x : y;
  const rotate = prepareRotation(side);
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  const inHand = assigned === undefined
    ? undefined
    : AutoMovieEngineRigidTransform.prepareRelative(home);
  const initial: IHumanLimbKey = {
    type: "stop",
    time: 0,
    pose: entry.pose,
    goal: {
      point: home.position,
      rotation: home.rotation,
      bend,
      reach: "exact",
    },
    retainFittedWrist: true,
  };
  let nearest: IGloveGap | undefined;
  let unreachable: AutoMovieMotionHumanRefusal | undefined;
  let blockedStall: AutoMovieMotionHumanRefusal | undefined;
  let blockedPassage: AutoMovieMotionHumanRefusal | undefined;
  for (const angle of [0, 180, 45, -45, 90, -90, 135, -135]) {
    const rotation: IAutoMovieQuaternion = rotate({
      fingers: axis,
      palm: AutoMovieEngineQuaternion.rotateVector(turn(angle), acrossPalm),
    });
    const handOffset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      palm,
    );
    let depth: number = inside;
    if (assigned !== undefined && inHand !== undefined) {
      const put = AutoMovieEngineRigidTransform.prepareCompose({
        position: vector.subtract(measured.centre, handOffset),
        rotation,
      });
      const fitted: number | undefined = assigned.depth(
        (probe): IAutoMovieRigidTransform =>
          relative(put(inHand(probe.place(flat)))),
        inside,
      );
      if (fitted === undefined) continue;
      depth = fitted;
    }
    const targets: readonly IGloveTarget[] = [
      { time: ready, depth: rear },
      { time: opening, depth: 0 },
      { time: clear, depth },
    ];
    const keys: IHumanLimbKey[] = [initial, ...targets.map(({ time, depth }): IHumanLimbKey => ({
      type: time === opening ? "pass" : "stop", time, pose: entry.pose,
      goal: {
        point: vector.subtract(vector.addScaled(measured.centre, axis, depth), handOffset),
        rotation, bend, contact: palm, reach: "exact",
      },
      retainFittedWrist: true,
    }))];
    let fitsStalls: boolean = false;
    try {
      const track = prepareHumanLimbTrack({
        body,
        limb,
        start: 0,
        end,
        keys,
        command: "AutoMovieMotionHumanReach.thread",
        ...(context.work === undefined ? {} : { work: context.work }),
      });
      const lay = prepareLayPreparedLimb(body, track);
      if (assigned !== undefined) {
        const direct = prepareGloveStallArm(
          body,
          track,
          (time) => lay(time, [], withDigits(time)),
          [0, ready, opening, clear],
          end,
        );
        const tracks: IAutoMovieMotionHumanPreparedJoint[] = [
          ...direct,
          ...digitTracks,
        ];
        const read = prepareGloveJoints(body, entry.posture, tracks);
        const miss: number = vector.length(
          project(
            AutoMovieEngineRigidTransform.preparePoint(wrist(read(opening)))(
              palm,
            ),
          ),
        );
        if (miss > site) refuse("opening", miss, "land the palm centre on the measured cuff at the opening cue");
        const outside: IAutoMovieMotionHumanPosture = read(ready);
        const inside: IAutoMovieMotionHumanPosture = read(clear);
        for (const probe of probes) {
          if (!probe.digit) continue;
          if (probe.bounds(relative(probe.place(outside))).max.z >= firstCuff)
            refuse("opening", ready, "align the entire hand outside the material cuff before insertion");
          if (probe.bounds(relative(probe.place(inside))).min.z <= lastCuff)
            refuse("opening", clear, "place the entire displayed hand past the material cuff at clear");
        }
        assigned.admitClear(inside);
        fitsStalls = true;
        assigned.certifyPassage(tracks, read, clear);
        return prepareHumanPart({
          tracks,
          events: [
            { name: "opening", time: opening },
            { name: "clear", time: clear },
          ],
        });
      }
      const limbBounds: readonly (readonly IBodyEnvelope[])[] = measureHandEnvelope(
        probes,
        project,
        relative,
        (time: number): IAutoMovieMotionHumanPosture =>
          lay(time, [], withDigits(time)),
        wrist,
        palm,
        projected,
        { ready, opening, clear, end },
        firstCuff,
        lastCuff,
      );
      const blocked: IGloveGap | undefined = measureChamberGap(
        cloth!,
        limbBounds,
        offset,
      );
      if (blocked === undefined)
        return prepareHumanPart({
          tracks: [track, ...digitTracks],
          events: [{ name: "opening", time: opening }, { name: "clear", time: clear }],
        });
      if (nearest === undefined || blocked.gap > nearest.gap) nearest = blocked;
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal) ||
        (error.kind !== "reach" && (error.kind !== "affordance" || error.axis !== "opening")))
        throw error;
      if (assigned !== undefined && error.kind === "affordance") {
        if (fitsStalls) blockedPassage ??= error;
        else blockedStall ??= error;
      }
      unreachable ??= error;
    }
  }
  if (nearest !== undefined) {
    const { bone, shape }: IHumanGloveProbe = probes[nearest.shape]!;
    refuse(
      "opening",
      nearest.gap,
      `glove face ${nearest.face} leaves insufficient clearance for ${bone}/${shape} at film second ${nearest.time}`,
    );
  }
  if (blockedPassage !== undefined) throw blockedPassage;
  if (blockedStall !== undefined) throw blockedStall;
  if (unreachable !== undefined) throw unreachable;
  return refuse(
    "opening",
    clear,
    "five named stalls have no common displayed insertion depth",
  );
}

/** Freeze the fitted clinical key poses into the same curves used in playback. */
function prepareGloveStallArm(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedLimb,
  read: (t: number) => IAutoMovieMotionHumanPosture,
  times: readonly number[],
  end: number,
): IAutoMovieMotionHumanPreparedJoint[] {
  const { upper, lower, effector } = body.chains[track.limb]!.chain;
  const poses: IAutoMovieMotionHumanPosture[] = times.map(read);
  return [upper, lower, effector].map((bone): IAutoMovieMotionHumanPreparedJoint =>
    prepareHumanJointTrack({
      bone, start: 0, end, blend: "replace",
      angles: times.map((time, index): AutoMovieEngineMotionKeyCurve.IVectorKey =>
        ({ type: "stop", time, value: asVector(poses[index]!.joints[bone]) })),
    }));
}

/** The direct writer used for the same prepared joint tracks during evaluation. */
function prepareGloveJoints(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  tracks: readonly IAutoMovieMotionHumanPreparedJoint[],
): (time: number) => IAutoMovieMotionHumanPosture {
  const writers = tracks.map((track) => prepareWritePreparedJoint(body, track));
  return (time): IAutoMovieMotionHumanPosture => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...entry.joints };
    for (const write of writers) write(time, joints);
    return { ...entry, joints };
  };
}

/** Admit the glove as a connected fabric chamber with just one open rim. */
function readCuff(domain: IAutoMovieMotionHumanProp.IIndexedSoftCloth, marker: number): readonly number[] {
  const vertices: number[] = domain.mass.map((_, i): number => i);
  const pieces: IAutoMovieMeshPiece[] = AutoMovieEngineGeometry.measureMeshPieces(
    {
      positions: domain.rest,
      indices: domain.indices,
      normals: null,
      uvs: null,
      skin: null,
      physicalVertices: {
        sources: vertices.map(
          (id): IAutoMovieMeshPhysicalSource => ({ domain: domain.id, id }),
        ),
        vertices,
      },
    },
    true,
  );
  const loops: number[][] | null | undefined = pieces[0]?.boundaryCycles;
  const cuff: number[] | undefined = loops?.[0];
  if (pieces.length !== 1 || loops?.length !== 1 || !cuff?.includes(marker))
    refuse("opening", marker, "the glove needs one connected fabric chamber with the cuff as its sole opening");
  return cuff;
}

/** Prepare the body's own palm, digit and forearm solid bounds. */
function prepareGloveProbes(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  bounded: boolean,
): IHumanGloveProbe[] {
  return body.colliders.segments.flatMap(
    ({ bone, offset, rotation, shapes }): IHumanGloveProbe[] => {
      const digit: boolean = bone.startsWith(side) && HUMAN_HAND_OWN_BONES.test(bone.slice(side.length));
      if (!digit && bone !== `${side}LowerArm`) return [];
      const frame = preparePlacePreparedBone(
        body,
        bone as AutoMovieHumanoidBone,
      );
      const local: IAutoMovieRigidTransform = { position: offset, rotation };
      const placed = AutoMovieEngineRigidTransform.preparePoint(local);
      return shapes.map((shape): IHumanGloveProbe => {
        const bounds = AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape);
        const box: IAutoMoviePropBox = bounds(identity);
        const corners: IAutoMovieVector3[] = [box.min.x, box.max.x].flatMap(
          (x: number): IAutoMovieVector3[] =>
            [box.min.y, box.max.y].flatMap((y: number): IAutoMovieVector3[] =>
              [box.min.z, box.max.z].map(
                (z: number): IAutoMovieVector3 => ({ x, y, z }),
              ),
            ),
        );
        return {
          bone: bone as AutoMovieHumanoidBone,
          shape: shape.id,
          digit,
          bounds,
          corners,
          lever: bounded
            ? Math.max(
                ...corners.map((point): number => vector.length(placed(point))),
              )
            : 0,
          place(posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform {
            return AutoMovieEngineRigidTransform.prepareCompose(frame(posture))(
              local,
            );
          },
        };
      });
    },
  );
}

/** Measure the actual laid limb against the cuff and the common chamber. */
function measureHandEnvelope(
  probes: readonly IHumanGloveProbe[],
  project: (point: IAutoMovieVector3) => IAutoMovieVector3,
  relative: (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform,
  readPosture: (time: number) => IAutoMovieMotionHumanPosture,
  wrist: ReturnType<typeof preparePlacePreparedBone>,
  palm: IAutoMovieVector3,
  samples: readonly IHumanGloveMaterialKey[],
  { ready, opening, clear }: IGloveTimes,
  firstCuff: number,
  lastCuff: number,
): readonly (readonly IBodyEnvelope[])[] {
  const plane: number = firstCuff - site;
  function read(time: number): IBodyEnvelope[] {
    const posture: IAutoMovieMotionHumanPosture = readPosture(time);
    if (time === opening) {
      const point: IAutoMovieVector3 = project(
        AutoMovieEngineRigidTransform.preparePoint(wrist(posture))(palm),
      );
      const gap: number = vector.length(point);
      if (gap > site) refuse("opening", gap, "land the palm centre on the measured cuff at the opening cue");
    }
    return probes.map((probe: IHumanGloveProbe): IBodyEnvelope => {
      const transform: IAutoMovieRigidTransform = relative(probe.place(posture));
      const tight: IAutoMoviePropBox = probe.bounds(transform);
      if (probe.digit && time === ready && tight.max.z >= firstCuff)
        refuse("opening", time, "align the entire hand outside the material cuff before insertion");
      if (probe.digit && time >= clear && tight.min.z <= lastCuff)
        refuse("opening", time, "place the entire displayed hand past the material cuff at clear");
      return projectSection(probe.corners, transform, tight, plane);
    });
  }
  const observations: readonly (readonly IBodyEnvelope[])[] = samples.map(
    ({ time }) => read(time),
  );
  return observations.map((at, index): readonly IBodyEnvelope[] => {
    if (index === 0) return at;
    const before: readonly IBodyEnvelope[] = observations[index - 1]!;
    const midway: readonly IBodyEnvelope[] = read(
      (samples[index - 1]!.time + samples[index]!.time) / 2,
    );
    return at.map((current, shape): IBodyEnvelope => {
      const first: IBodyEnvelope = before[shape]!;
      const middle: IBodyEnvelope = midway[shape]!;
      return {
        minX: Math.min(first.minX, middle.minX, current.minX),
        maxX: Math.max(first.maxX, middle.maxX, current.maxX),
        minY: Math.min(first.minY, middle.minY, current.minY),
        maxY: Math.max(first.maxY, middle.maxY, current.maxY),
        near: Math.min(first.near, middle.near, current.near),
        depth: Math.max(first.depth, middle.depth, current.depth),
      };
    });
  });
}

/** Intersect the clipped oriented bounds with the solid's exact axis bounds. */
function projectSection(
  corners: readonly IAutoMovieVector3[],
  transform: IAutoMovieRigidTransform,
  tight: IAutoMoviePropBox,
  plane: number,
): IBodyEnvelope {
  const box: IBodyEnvelope = {
    minX: Infinity,
    maxX: -Infinity,
    minY: Infinity,
    maxY: -Infinity,
    near: Math.max(tight.min.z, plane),
    depth: tight.max.z,
  };
  if (box.depth < plane) return box;
  const points: IAutoMovieVector3[] = corners.map(
    AutoMovieEngineRigidTransform.preparePoint(transform),
  );
  function include(x: number, y: number): void {
    box.minX = Math.min(box.minX, x);
    box.maxX = Math.max(box.maxX, x);
    box.minY = Math.min(box.minY, y);
    box.maxY = Math.max(box.maxY, y);
  }
  for (const [index, point] of points.entries()) {
    if (point.z >= plane) include(point.x, point.y);
    for (const bit of [1, 2, 4]) {
      if ((index & bit) !== 0) continue;
      const other: IAutoMovieVector3 = points[index | bit]!;
      if ((point.z < plane) === (other.z < plane)) continue;
      const share: number = (plane - point.z) / (other.z - point.z);
      include(
        point.x + (other.x - point.x) * share,
        point.y + (other.y - point.y) * share,
      );
    }
  }
  return {
    ...box,
    minX: Math.max(box.minX, tight.min.x),
    maxX: Math.min(box.maxX, tight.max.x),
    minY: Math.max(box.minY, tight.min.y),
    maxY: Math.min(box.maxY, tight.max.y),
  };
}

/** Each moving face stays in the box of its two endpoint triangles. */
function prepareGloveFaces(
  indices: readonly number[],
  samples: readonly IHumanGloveMaterialKey[],
  firstCuff: number,
  offset: number,
): IGloveInterval[] {
  return samples.map(({ time, points }, index): IGloveInterval => {
    const previous: readonly IAutoMovieVector3[] = samples[Math.max(0, index - 1)]!.points;
    const faces: IBodyEnvelope[] = [];
    for (let face: number = 0; face < indices.length; face += 3) {
      const vertices: IAutoMovieVector3[] = indices.slice(face, face + 3).flatMap(
        (particle: number): IAutoMovieVector3[] => [previous[particle]!, points[particle]!],
      );
      const minZ: number = Math.min(...vertices.map(({ z }): number => z));
      if (minZ < firstCuff - site)
        refuse("opening", offset + time, "the fabric folds behind the cuff into the approach");
      faces.push({
        minX: Math.min(...vertices.map(({ x }): number => x)),
        maxX: Math.max(...vertices.map(({ x }): number => x)),
        minY: Math.min(...vertices.map(({ y }): number => y)),
        maxY: Math.max(...vertices.map(({ y }): number => y)),
        near: minZ,
        depth: Math.max(...vertices.map(({ z }): number => z)),
      });
    }
    return { time, faces };
  });
}

/** Find the solid and face with the least separation for this wrist roll. */
function measureChamberGap(
  cloth: readonly IGloveInterval[],
  body: readonly (readonly IBodyEnvelope[])[],
  offset: number,
): IGloveGap | undefined {
  let worst: IGloveGap | undefined;
  for (const [index, { time, faces }] of cloth.entries()) {
    const occupied: readonly IBodyEnvelope[] = body[index]!;
    const depth: number = Math.max(
      ...occupied.map((bounds): number => bounds.depth),
    );
    for (const [face, box] of faces.entries()) {
      if (box.near >= depth + site) continue;
      for (const [shape, bounds] of occupied.entries()) {
        const gap: number = Math.max(
          box.minX - bounds.maxX,
          bounds.minX - box.maxX,
          box.minY - bounds.maxY,
          bounds.minY - box.maxY,
          box.near - bounds.depth,
          bounds.near - box.depth,
        );
        if (gap < site && (worst === undefined || gap < worst.gap))
          worst = { gap, face, shape, time: offset + time };
      }
    }
  }
  return worst;
}

function asVector(angles: readonly [number, number, number] | undefined): IAutoMovieVector3 {
  const [x, y, z] = angles ?? [0, 0, 0];
  return { x, y, z };
}

function refuse(axis: string, value: string | number, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "stage a clear glove chamber with a separately held cuff",
  });
}

interface IGloveTimes {
  ready: number;
  opening: number;
  clear: number;
  end: number;
}

interface IGloveInterval {
  time: number;
  faces: readonly IBodyEnvelope[];
}

interface IGloveGap {
  gap: number;
  face: number;
  shape: number;
  time: number;
}

interface IGloveTarget {
  time: number;
  depth: number;
}

interface IBodyEnvelope {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  near: number;
  depth: number;
}
