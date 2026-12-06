import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineSoftBody,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanReach,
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
import type { IGloveProbes } from "./prepare-human-material-glove/IGloveProbes";
import { placeGloveProbe } from "./prepare-human-material-glove/placeGloveProbe";
import { vector } from "./prepare-human-material-glove/vector";
import { prepareGloveStallArm } from "./prepare-human-material-glove/prepareGloveStallArm";
import { prepareGloveJoints } from "./prepare-human-material-glove/prepareGloveJoints";
import { readSoftClothCuff } from "../soft-prop-boundary/readSoftClothCuff";
import { prepareGloveProbes } from "./prepare-human-material-glove/prepareGloveProbes";
import { measureHandEnvelope } from "./prepare-human-material-glove/measureHandEnvelope";
import { prepareGloveFaces } from "./prepare-human-material-glove/prepareGloveFaces";
import { measureChamberGap } from "./prepare-human-material-glove/measureChamberGap";
import { asVector } from "./prepare-human-material-glove/asVector";
import { refuse } from "./prepare-human-material-glove/refuse";
import type { IGloveTimes } from "./prepare-human-material-glove/IGloveTimes";
import type { IGloveGap } from "./prepare-human-material-glove/IGloveGap";
import type { IGloveTarget } from "./prepare-human-material-glove/IGloveTarget";
import type { IBodyEnvelope } from "./prepare-human-material-glove/IBodyEnvelope";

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

  const cuff: readonly number[] =
    readSoftClothCuff(AutoMovieEngineSoftBody.measureDomainPieces(domain), marker) ??
    refuse("opening", marker, "the glove needs one connected fabric chamber with the cuff as its sole opening");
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
  const { probes, place: placeBones }: IGloveProbes = prepareGloveProbes(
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
  const flatFrames: IAutoMovieRigidTransform[] = placeBones(flat);
  const facePoints: IAutoMovieVector3[] = probes
    .filter(({ digit }): boolean => digit)
    .flatMap((probe): IAutoMovieVector3[] =>
      probe.corners.map(AutoMovieEngineRigidTransform.preparePoint(placeGloveProbe(flatFrames, probe))));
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
  if (firstCuff < -AutoMovieEngineFilmTolerance.SITE || lastCuff > AutoMovieEngineFilmTolerance.SITE)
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
        place: placeBones,
        clearance: samples.find(({ time }): boolean => time === clear)!.points,
        palm: measured.centre,
        axis,
      });
  const cloth = assigned === undefined
    ? prepareGloveFaces(domain.indices, projected, firstCuff, offset)
    : undefined;
  const rear: number = firstCuff - Math.max(...lengths) - 2 * AutoMovieEngineFilmTolerance.SITE;
  const inside: number = lastCuff - Math.min(...lengths) + 2 * AutoMovieEngineFilmTolerance.SITE;
  const outline: IAutoMovieVector3[] = rim.map(project);
  const widths: number[] = (["x", "y"] as const).map((coordinate): number => {
    const values: number[] = outline.map((point): number => point[coordinate]);
    return Math.max(...values) - Math.min(...values);
  });
  const halfBreadth: number | undefined = humanHandHalfBreadth(body, side);
  if (halfBreadth !== undefined) {
    const gap: number = Math.hypot(...widths) - 2 * halfBreadth;
    if (gap < 2 * AutoMovieEngineFilmTolerance.SITE)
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
          relative(put(inHand(placeGloveProbe(flatFrames, probe)))),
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
        if (miss > AutoMovieEngineFilmTolerance.SITE) refuse("opening", miss, "land the palm centre on the measured cuff at the opening cue");
        const outside: IAutoMovieMotionHumanPosture = read(ready);
        const inside: IAutoMovieMotionHumanPosture = read(clear);
        const outsideFrames: IAutoMovieRigidTransform[] = placeBones(outside);
        const insideFrames: IAutoMovieRigidTransform[] = placeBones(inside);
        for (const probe of probes) {
          if (!probe.digit) continue;
          if (probe.bounds(relative(placeGloveProbe(outsideFrames, probe))).max.z >= firstCuff)
            refuse("opening", ready, "align the entire hand outside the material cuff before insertion");
          if (probe.bounds(relative(placeGloveProbe(insideFrames, probe))).min.z <= lastCuff)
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
        placeBones,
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
