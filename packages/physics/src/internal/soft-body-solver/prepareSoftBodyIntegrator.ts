import type {
  IAutoMovieApplySoftBodyFriction,
  IAutoMovieIndexedSoftCloth,
  IAutoMovieResolvedBones,
  IAutoMovieSoftAerodynamics,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyObserver,
  IAutoMovieSoftBodyResolvedAnchor,
  IAutoMovieSoftBodyResolvedCapsule,
  IAutoMovieSoftBodyState,
  IAutoMovieSoftCollider,
  IAutoMovieSoftCompliance,
  IAutoMovieSoftContact,
  IAutoMovieSoftPressure,
  IAutoMovieSoftSkin,
  IAutoMovieSoftTethers,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareSoftBodyAerodynamics,
} from "../soft-body-aerodynamics/prepareSoftBodyAerodynamics";
import { projectSoftBodyJoins } from "./projectSoftBodyJoins";
import {
  prepareSoftBodyDihedralAngle,
} from "../soft-body-bending/prepareSoftBodyDihedralAngle";
import {
  prepareSolveSoftBodyDihedralSweep,
} from "../soft-body-bending/prepareSolveSoftBodyDihedralSweep";
import {
  softBodyDihedralBends,
} from "../soft-body-bending/softBodyDihedralBends";
import {
  applySoftBodyResolvedAnchors,
} from "../soft-body-boundary/applySoftBodyResolvedAnchors";
import {
  softBodyBonesByIndex,
} from "../soft-body-boundary/softBodyBonesByIndex";
import type {
  SoftBodyContactProjection,
} from "../soft-body-colliders/SoftBodyContactProjection";
import {
  prepareSoftBodyContactProjection,
} from "../soft-body-colliders/prepareSoftBodyContactProjection";
import type { IndexedClothMoment } from "../soft-body-contact/IndexedClothMoment";
import {
  prepareIndexedClothSelfContact,
} from "../soft-body-contact/prepareIndexedClothSelfContact";
import {
  prepareSoftClothSelfContact,
} from "../soft-body-contact/prepareSoftClothSelfContact";
import {
  prepareProjectSoftCordSelfContact,
} from "../soft-body-cord-contact/prepareProjectSoftCordSelfContact";
import {
  prepareApplySoftBodyFriction,
} from "../soft-body-friction/prepareApplySoftBodyFriction";
import {
  prepareHeldSoftBodyLoads,
} from "../soft-body-held-loads/prepareHeldSoftBodyLoads";
import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";
import type { ISoftBodyEdge } from "../soft-body-lattice/ISoftBodyEdge";
import {
  SOFT_BODY_NEIGHBOURS,
} from "../soft-body-lattice/SOFT_BODY_NEIGHBOURS";
import {
  indexedSoftBodyEdges,
} from "../soft-body-lattice/indexedSoftBodyEdges";
import { softBodyEdges } from "../soft-body-lattice/softBodyEdges";
import { softBodyNeighbourOf } from "../soft-body-lattice/softBodyNeighbourOf";
import {
  softBodyParticleCount,
} from "../soft-body-lattice/softBodyParticleCount";
import {
  softBodyParticleDistance,
} from "../soft-body-lattice/softBodyParticleDistance";
import { softBodyRestBuffer } from "../soft-body-lattice/softBodyRestBuffer";
import {
  softBodyTriangleIndices,
} from "../soft-body-lattice/softBodyTriangleIndices";
import type {
  ISoftBodySkinProjection,
} from "../soft-body-skin/ISoftBodySkinProjection";
import type {
  ISoftBodySkinTargets,
} from "../soft-body-skin/ISoftBodySkinTargets";
import {
  prepareProjectSoftBodySkin,
} from "../soft-body-skin/prepareProjectSoftBodySkin";
import {
  prepareSoftBodySkinOffsets,
} from "../soft-body-skin/prepareSoftBodySkinOffsets";
import {
  prepareSoftBodySkinTargets,
} from "../soft-body-skin/prepareSoftBodySkinTargets";
import {
  declaresSoftBodyState,
} from "../soft-body-states/declaresSoftBodyState";
import {
  undeclaredSoftBodyState,
} from "../soft-body-states/undeclaredSoftBodyState";
import type {
  ISoftBodyTetherState,
} from "../soft-body-tethers/ISoftBodyTetherState";
import {
  prepareProjectSoftBodyTethers,
} from "../soft-body-tethers/prepareProjectSoftBodyTethers";
import {
  prepareSoftBodyTethers,
} from "../soft-body-tethers/prepareSoftBodyTethers";
import type {
  IIndexedSoftClothTopology,
} from "../soft-body-topology/IIndexedSoftClothTopology";
import type { ISoftClothEdge } from "../soft-body-topology/ISoftClothEdge";
import {
  prepareIndexedSoftCloth,
} from "../soft-body-topology/prepareIndexedSoftCloth";
import {
  prepareSoftBodyPressure,
} from "../soft-body-volume/prepareSoftBodyPressure";
import {
  prepareSoftBodyWindAcceleration,
} from "../soft-body-wind/prepareSoftBodyWindAcceleration";
import { softBodyWindAxis } from "../soft-body-wind/softBodyWindAxis";
import type { ISoftBodyCheckpoint } from "./ISoftBodyCheckpoint";
import type { ISoftBodyCompliant } from "./ISoftBodyCompliant";
import type { ISoftBodyIntegrator } from "./ISoftBodyIntegrator";
import type { ISoftBodyMovingMass } from "./ISoftBodyMovingMass";
import type { ISoftBodySkinned } from "./ISoftBodySkinned";
import type { ISoftBodyTethered } from "./ISoftBodyTethered";
import { SOFT_BODY_NO_LOADS } from "./SOFT_BODY_NO_LOADS";
import { prepareClothContactSweep } from "./prepareClothContactSweep";
import {
  prepareGatherSoftBodyCorrections,
} from "./prepareGatherSoftBodyCorrections";
import {
  prepareSoftBodyCompliantSweepSolve,
} from "./prepareSoftBodyCompliantSweepSolve";
import { saveSoftBodyCheckpoint } from "./saveSoftBodyCheckpoint";

/** Prepare fixed topology and open an independent integration. */
export function prepareSoftBodyIntegrator(
  domain: ISoftBodyDomainOrCloth,
  state: string | null,
  authored: ReadonlySet<number> | undefined,
  hasExternalCapsules: boolean = false,
  admittedTopology?: IIndexedSoftClothTopology,
): (boundary: IAutoMovieSoftBodyBoundarySample | null) => ISoftBodyIntegrator {
  const lattice: IAutoMovieSoftBodyDomain | null = "lattice" in domain
    ? domain
    : null;
  const indexed: IAutoMovieIndexedSoftCloth | null = "lattice" in domain
    ? null
    : domain;
  const topology: IIndexedSoftClothTopology | null =
    indexed === null
      ? null
      : (admittedTopology ?? prepareIndexedSoftCloth(indexed));
  const columns: number = lattice?.lattice.columns ?? 0;
  const rows: number = lattice?.lattice.rows ?? 0;
  const count: number = softBodyParticleCount(domain);
  const domainId: string = domain.id;
  const masses: readonly number[] = domain.mass;
  const dt: number = domain.solver.fixedStepDuration;
  const iterations: number = domain.solver.iterations;
  const aero: IAutoMovieSoftAerodynamics | null = lattice?.aerodynamics ?? null;
  const prepareAerodynamics: ReturnType<
    typeof prepareSoftBodyAerodynamics
  > | null =
    aero === null || (aero.drag === 0 && aero.lift === 0)
      ? null
      : prepareSoftBodyAerodynamics(
          softBodyTriangleIndices(columns, rows),
          count,
          aero,
          dt,
        );
  const pressure: IAutoMovieSoftPressure | null = lattice?.pressure ?? null;
  const preparePressure: ReturnType<typeof prepareSoftBodyPressure> | null =
    pressure === null || (pressure.amount === 0 && pressure.ambient === 0)
      ? null
      : prepareSoftBodyPressure(columns, rows, pressure, dt);
  const damping: number = 1 + dt * domain.solver.drag;

  // Anchors are resolved once: a named state is a boundary condition held for
  // the whole solve, not a keyframe that moves while it is being integrated.
  const declaredState: boolean = declaresSoftBodyState(domain, state);
  const initial: Float64Array<ArrayBufferLike> = softBodyRestBuffer(
    domain,
    declaredState ? state : null,
  );
  const anchoredMass: Float64Array<ArrayBuffer> = new Float64Array(count);
  const declared: IAutoMovieSoftCompliance | null = lattice?.solver.compliance ??
    null;
  const valence: Int32Array<ArrayBuffer> | null =
    lattice === null || declared !== null ? null : new Int32Array(count);
  const restLength: Float64Array<ArrayBuffer> | null = lattice === null
    ? null
    : new Float64Array(count * SOFT_BODY_NEIGHBOURS.length);

  for (let particle: number = 0; particle < count; ++particle)
    anchoredMass[particle] = 1 / masses[particle]!;
  for (const anchor of domain.anchors) anchoredMass[anchor.particle] = 0;

  if (restLength !== null)
    for (let row: number = 0; row < rows; ++row)
      for (let column: number = 0; column < columns; ++column) {
        const particle: number = row * columns + column;
        for (
          let at: number = 0;
          at < SOFT_BODY_NEIGHBOURS.length;
          ++at
        ) {
          const other: number = softBodyNeighbourOf(
            columns,
            rows,
            column,
            row,
            at,
          );
          restLength[particle * SOFT_BODY_NEIGHBOURS.length + at] =
            other < 0 ? -1 : softBodyParticleDistance(domain.rest, particle, other);
          if (other >= 0 && valence !== null) ++valence[particle];
        }
      }

  // The compliant solve (XPBD) when the domain declares compliance, with one
  // multiplier per particle and neighbour slot, reset at every step; the
  // plain weighted sweeps otherwise, unchanged.
  const compliance: readonly number[] | null =
    indexed !== null
      ? [indexed.solver.stretchCompliance]
      : declared === null
        ? null
        : [declared.structural, declared.shear, declared.bend];

  // A sheet's dihedral bends replace its second-neighbour distance bend, as
  // Jolt's dihedral bend type creates no distance bend edge; marking those
  // slots missing removes them from the sweep and the held loads alike.
  const dihedral: number | null = indexed !== null
    ? (indexed.solver.dihedralCompliance ?? null)
    : columns > 1 && rows > 1
      ? (declared?.dihedral ?? null)
      : null;
  const bends: Int32Array<ArrayBuffer> | null =
    dihedral === null
      ? null
      : (topology?.bends ?? softBodyDihedralBends(columns, rows));
  const restAngle: Float64Array<ArrayBuffer> = new Float64Array(
    bends === null ? 0 : bends.length / 4,
  );
  for (let at: number = 0; at < restAngle.length; ++at)
    restAngle[at] = prepareSoftBodyDihedralAngle(
      bends![at * 4],
      bends![at * 4 + 1],
      bends![at * 4 + 2],
      bends![at * 4 + 3],
    )(domain.rest);
  if (bends !== null && restLength !== null)
    for (let particle: number = 0; particle < count; ++particle)
      for (
        let at: number = 0;
        at < SOFT_BODY_NEIGHBOURS.length;
        ++at
      )
        if (SOFT_BODY_NEIGHBOURS[at][2] === 2)
          restLength[particle * SOFT_BODY_NEIGHBOURS.length + at] =
            -1;

  const tethers: IAutoMovieSoftTethers | null = lattice?.tethers ?? null;
  const tether:
    | ((
        inverseMass: Float64Array<ArrayBufferLike>,
      ) => ISoftBodyTetherState)
    | null = tethers === null
      ? null
      : prepareSoftBodyTethers(lattice!, tethers);
  function buildTethers(
    mass: Float64Array<ArrayBufferLike>,
  ): ISoftBodyTethered {
    const { root, length }: ISoftBodyTetherState = tether!(mass);
    return { root, project: prepareProjectSoftBodyTethers(root, length) };
  }
  const fixedTethers: ISoftBodyTethered | null =
    tether !== null &&
    domain.anchors.every(
      (anchor: IAutoMovieSoftAnchor): boolean => anchor.binding === undefined,
    )
      ? buildTethers(anchoredMass)
      : null;

  // The skin binds to the actor's bones at step 0 and follows them at every
  // later step's boundary.
  const skin: IAutoMovieSoftSkin | null = lattice?.skin ?? null;
  const skinSlot: Int32Array<ArrayBuffer> | null =
    skin === null ? null : new Int32Array(count).fill(-1);
  if (skin !== null)
    for (const [index, entry] of skin.particles.entries())
      skinSlot![entry.particle] = index;
  let skinned: ISoftBodySkinned | null = null;
  if (skin !== null) {
    const projection: ReturnType<typeof prepareProjectSoftBodySkin> =
      prepareProjectSoftBodySkin(skin);
    skinned = {
      offsets: prepareSoftBodySkinOffsets(domain.rest, skin),
      targets: prepareSoftBodySkinTargets(
        columns,
        rows,
        skin,
        skinSlot!,
        projection.normalSlots,
      ),
      projection: projection.open,
    };
  }
  const contact: IAutoMovieSoftContact | null = domain.contact ?? null;
  const friction: number = contact?.friction ?? 0;
  const applyFriction: (
    moment: Omit<IAutoMovieApplySoftBodyFriction.IProps, "friction">,
  ) => void = prepareApplySoftBodyFriction(friction);
  const openSelfContact: ReturnType<typeof prepareSelfContact> =
    prepareSelfContact();
  function prepareSelfContact(): ((moment: IndexedClothMoment) => () => void) | null {
    if (contact === null || !domain.selfCollision) return null;
    if (topology === null && (columns === 1 || rows === 1)) {
      const project: ReturnType<typeof prepareProjectSoftCordSelfContact> =
        prepareProjectSoftCordSelfContact({
          count,
          radius: contact.thickness,
          friction,
        });
      return (moment: IndexedClothMoment) => (): void => {
        project(moment);
      };
    }
    const open: ReturnType<typeof prepareIndexedClothSelfContact> = topology === null
      ? prepareSoftClothSelfContact({
          columns,
          rows,
          thickness: contact.thickness,
          friction,
        })
      : prepareIndexedClothSelfContact({
          count,
          triangles: topology.triangles,
          edges: topology.edges.map(
            ({ vertices }: ISoftClothEdge): [number, number] => vertices,
          ),
          thickness: contact.thickness,
          friction,
        });
    return (moment: IndexedClothMoment) => prepareClothContactSweep(
      open(),
      moment,
    );
  }
  const projectContacts: ReturnType<typeof prepareSoftBodyContactProjection> =
    prepareSoftBodyContactProjection(domain.colliders);
  const fixedContacts: SoftBodyContactProjection | undefined =
    !hasExternalCapsules && domain.colliders.every(
      (collider: IAutoMovieSoftCollider): boolean =>
        collider.kind !== "body-capsule",
    )
      ? projectContacts(null)
      : undefined;
  const sweepBends:
    | ((
        predicted: Float64Array<ArrayBufferLike>,
        inverseMass: Float64Array<ArrayBufferLike>,
        lambda: Float64Array<ArrayBufferLike>,
      ) => void)
    | null =
    bends === null
      ? null
      : prepareSolveSoftBodyDihedralSweep(bends, restAngle, dihedral!, dt);
  const edges: ISoftBodyEdge[][] = topology === null
    ? softBodyEdges(columns, rows, restLength!)
    : indexedSoftBodyEdges(count, topology.edges);
  const compliant: ISoftBodyCompliant | null =
    compliance === null
      ? null
      : {
          sweep: prepareSoftBodyCompliantSweepSolve(edges, compliance, dt),
          loads: prepareHeldSoftBodyLoads(edges, dt, bends ?? []),
        };
  const gatherCorrections: ReturnType<typeof prepareGatherSoftBodyCorrections> | null =
    compliant === null
      ? prepareGatherSoftBodyCorrections({
          columns,
          rows,
          valence: valence!,
          restLength: restLength!,
          stiffness: [
            lattice!.solver.stiffness.structural,
            lattice!.solver.stiffness.shear,
            lattice!.solver.stiffness.bend,
          ],
        })
      : null;

  // A moving anchor a boundary releases regains its mass and leaves with
  // the velocity its target last moved at, so a dropped corner keeps the
  // hand's motion instead of starting from rest.
  const moving: number[] = domain.anchors
    .filter(
      (anchor: IAutoMovieSoftAnchor): boolean => anchor.binding !== undefined,
    )
    .map((anchor: IAutoMovieSoftAnchor): number => anchor.particle);
  const movingMass: ISoftBodyMovingMass[] = moving.map(
    (particle: number): ISoftBodyMovingMass => ({
      particle,
      inverseMass: 1 / masses[particle]!,
    }),
  );

  const gravity: IAutoMovieVector3 = domain.solver.gravity;
  const draught: IAutoMovieVector3 = softBodyWindAxis(domain);
  const windAcceleration: (t: number) => number =
    prepareSoftBodyWindAcceleration(domain);
  // The structural edges, the first four neighbour slots; strain is a
  // statement about stretch, and a diagonal or a second neighbour bending is
  // not stretch.
  const structural: ISoftBodyEdge[][] = topology !== null
    ? edges
    : edges.map((around: ISoftBodyEdge[]): ISoftBodyEdge[] =>
        around.filter(
          (edge: ISoftBodyEdge): boolean => edge.at < 4 && edge.rest > 0,
        ),
      );

  return (
    first: IAutoMovieSoftBodyBoundarySample | null,
  ): ISoftBodyIntegrator => {
    if (!declaredState) throw undeclaredSoftBodyState(domain, state);
    if (skinned !== null && first === null)
    throw new Error(
      `soft body "${domainId}" needs resolved moving boundaries for its skin`,
    );

    const position: Float64Array<ArrayBuffer> = Float64Array.from(initial);
    if (first !== null) applySoftBodyResolvedAnchors(position, first.anchors);
    const velocity: Float64Array<ArrayBuffer> = new Float64Array(count * 3);
    const predicted: Float64Array<ArrayBuffer> = new Float64Array(count * 3);
    const inverseMass: Float64Array<ArrayBuffer> = Float64Array.from(
      anchoredMass,
    );
    const projectSelfContact: (() => void) | undefined =
      openSelfContact?.({ position, predicted, inverseMass });
    const applyAerodynamics: ReturnType<
    ReturnType<typeof prepareSoftBodyAerodynamics>
  > | undefined = prepareAerodynamics?.();
    const applyPressure:
    | ReturnType<ReturnType<typeof prepareSoftBodyPressure>>
    | undefined = preparePressure?.();
    const lambda: Float64Array<ArrayBuffer> = new Float64Array(
      compliant === null ? 0 : (topology?.edges.length ?? restLength!.length),
    );
    const bendLambda: Float64Array<ArrayBuffer> = new Float64Array(
      restAngle.length,
    );
    const tetherLambda: Float64Array<ArrayBuffer> = new Float64Array(
      tether === null ? 0 : count,
    );
    const carried: Float64Array<ArrayBuffer> = new Float64Array(count * 3);
    const free: Uint8Array<ArrayBuffer> = new Uint8Array(count);
    const boundaryAnchors: (IAutoMovieSoftBodyResolvedAnchor | undefined)[] | null =
      first === null
        ? null
        : new Array<IAutoMovieSoftBodyResolvedAnchor | undefined>(count);
    const boundaryReleased: Uint8Array<ArrayBuffer> | null =
      first === null ? null : new Uint8Array(count);
    const skinTargets:
    | ((bones: IAutoMovieResolvedBones) => ISoftBodySkinTargets)
    | null =
    skinned === null
      ? null
      : skinned.targets(skinned.offsets(softBodyBonesByIndex(first!.bones!)));
    const skinProjection: ISoftBodySkinProjection | undefined =
    skinned?.projection();
    const external: Set<number> = new Set();
    if (authored !== undefined && first !== null)
    for (const { particle } of first.anchors)
      if (!authored.has(particle)) {
        inverseMass[particle] = 0;
        external.add(particle);
      }
    let ticks: number = 0;
    let contacts: number = 0;
    let tethered: ISoftBodyTethered | null = external.size === 0
      ? fixedTethers
      : null;
    const buffers: Pick<
      ISoftBodyCheckpoint,
      "position" | "velocity" | "carried" | "inverseMass" | "free"
    > = { position, velocity, carried, inverseMass, free };
    const scratchBefore: [number, number, number] = [0, 0, 0];
    const frictionMoment: {
      particle: number;
      position: Float64Array<ArrayBuffer>;
      predicted: Float64Array<ArrayBuffer>;
      before: readonly [number, number, number];
    } = {
      particle: 0,
      position,
      predicted,
      before: scratchBefore,
    };
    const compliantMoment = { predicted, inverseMass, lambda };

    function advance(
    boundary: IAutoMovieSoftBodyBoundarySample | null,
    observer: IAutoMovieSoftBodyObserver | null,
  ): void {
      const index: number = ticks;
    // The step's moving anchors by particle, the first where one repeats.
      const anchors: (IAutoMovieSoftBodyResolvedAnchor | undefined)[] | null =
        boundary === null ? null : boundaryAnchors!;
      let changed: boolean = false;
      if (boundary !== null && anchors !== null) {
        anchors.fill(undefined);
        for (const anchor of boundary.anchors) {
          if (anchors[anchor.particle] === undefined)
          anchors[anchor.particle] = anchor;
          const base: number = anchor.particle * 3;
          carried[base] = (anchor.position.x - position[base]) / dt;
          carried[base + 1] = (anchor.position.y - position[base + 1]) / dt;
          carried[base + 2] = (anchor.position.z - position[base + 2]) / dt;
        }
        applySoftBodyResolvedAnchors(position, boundary.anchors);
        const released: Uint8Array<ArrayBuffer> = boundaryReleased!;
        released.fill(0);
        for (const particle of boundary.released ?? []) released[particle] = 1;
        for (const { particle, inverseMass: unheldMass } of movingMass) {
          const now: number = released[particle];
          if (now === 1 && free[particle] === 0)
          for (let axis: number = 0; axis < 3; ++axis)
            velocity[particle * 3 + axis] = carried[particle * 3 + axis];
          changed = changed || now !== free[particle];
          free[particle] = now;
          inverseMass[particle] = now === 1 ? unheldMass : 0;
        }
        if (authored !== undefined) {
          for (const particle of external)
          if (anchors[particle] === undefined) {
            const base: number = particle * 3;
            velocity[base] = carried[base];
            velocity[base + 1] = carried[base + 1];
            velocity[base + 2] = carried[base + 2];
            inverseMass[particle] = anchoredMass[particle];
            external.delete(particle);
            changed = true;
          }
          for (const { particle } of boundary.anchors)
          if (!authored.has(particle) && !external.has(particle)) {
            inverseMass[particle] = 0;
            external.add(particle);
            changed = true;
          }
        }
      }
    // The tethers are built again when a moving anchor is held or released.
      if (tether !== null && (tethered === null || changed))
      tethered = buildTethers(inverseMass);
      const posed: ISoftBodySkinTargets | null =
      skinTargets === null
        ? null
        : skinTargets(softBodyBonesByIndex(boundary!.bones!));
      const gust: number = windAcceleration(index * dt);
      const impulseX: number = (gravity.x + draught.x * gust) * dt;
      const impulseY: number = (gravity.y + draught.y * gust) * dt;
      const impulseZ: number = (gravity.z + draught.z * gust) * dt;
      contacts = 0;
      applyAerodynamics?.(
        index * dt,
        position,
        velocity,
        inverseMass,
        anchors,
        carried,
      );
      applyPressure?.(position, inverseMass, velocity);

      for (let particle: number = 0; particle < count; ++particle) {
        const base: number = particle * 3;
        if (inverseMass[particle] === 0) {
          const anchor: IAutoMovieSoftBodyResolvedAnchor | undefined =
          anchors?.[particle];
          predicted[base] = anchor?.position.x ?? position[base];
          predicted[base + 1] = anchor?.position.y ?? position[base + 1];
          predicted[base + 2] = anchor?.position.z ?? position[base + 2];
          continue;
        }
        velocity[base] = (velocity[base] + impulseX) / damping;
        velocity[base + 1] = (velocity[base + 1] + impulseY) / damping;
        velocity[base + 2] = (velocity[base + 2] + impulseZ) / damping;
        predicted[base] = position[base] + velocity[base] * dt;
        predicted[base + 1] = position[base + 1] + velocity[base + 1] * dt;
        predicted[base + 2] = position[base + 2] + velocity[base + 2] * dt;
      // A diverging prediction overflows binary64 here, before the constraint
      // sweeps would difference two infinities into an unreadable state.
        if (
        Math.abs(predicted[base]) === Infinity ||
        Math.abs(predicted[base + 1]) === Infinity ||
        Math.abs(predicted[base + 2]) === Infinity
      )
        throw new Error(
          `soft body "${domainId}" overflowed binary64 at step ${index + 1}`,
        );
      }

      if (lambda.length > 0) lambda.fill(0);
      if (bendLambda.length > 0) bendLambda.fill(0);
      if (tetherLambda.length > 0) tetherLambda.fill(0);
      if (posed?.normal !== undefined)
        skinProjection?.placeBackStops(inverseMass, posed.target, posed.normal);
      for (let sweep: number = 0; sweep < iterations; ++sweep) {
        if (sweepBends !== null) sweepBends(predicted, inverseMass, bendLambda);
        if (compliant !== null)
          compliant.sweep(compliantMoment);
        else {
          const correction: Float64Array<ArrayBufferLike> = gatherCorrections!({
            predicted,
            inverseMass,
          });
          for (let value: number = 0; value < predicted.length; ++value)
          predicted[value] += correction[value];
        }
        if (tethered !== null)
        tethered.project(predicted, inverseMass, tetherLambda);
        projectSelfContact?.();
        skinProjection?.project(predicted, inverseMass, posed!.target);
        if (boundary?.joins?.length)
          projectSoftBodyJoins(domainId, boundary.joins, predicted, inverseMass, sweep === 0);
      }

      const capsules: readonly IAutoMovieSoftBodyResolvedCapsule[] | null =
      boundary?.capsules ?? null;
      const hasCapsules: boolean = capsules !== null && capsules.length > 0;
      const spatial: Map<string, IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse> | null =
      hasCapsules && observer?.capsuleSpatialImpulses !== undefined
        ? new Map()
        : null;
      const reaction: Map<string, IAutoMovieSoftBodyObserver.ICapsuleImpulse> | null =
      hasCapsules && spatial === null && observer?.capsuleImpulses !== undefined
        ? new Map()
        : null;
    // PBD reconstructs velocity from displacement over the step (Müller
    // et al. 2007, Algorithm 1). Each capsule receives the opposite momentum
    // change of its projection, before particle friction.
      const resolve: SoftBodyContactProjection = fixedContacts ?? projectContacts(
      capsules,
      reaction === null
        ? undefined
        : (
            id: string,
            particle: number,
            dx: number,
            dy: number,
            dz: number,
          ): void => {
            const mass: number = masses[particle]!;
            let entry: IAutoMovieSoftBodyObserver.ICapsuleImpulse | undefined =
              reaction.get(id);
            if (entry === undefined) {
              entry = { id, impulse: { x: 0, y: 0, z: 0 } };
              reaction.set(id, entry);
            }
            entry.impulse.x -= mass * (dx / dt);
            entry.impulse.y -= mass * (dy / dt);
            entry.impulse.z -= mass * (dz / dt);
          },
      spatial === null
        ? undefined
        : (
            id: string,
            particle: number,
            dx: number,
            dy: number,
            dz: number,
            rx: number,
            ry: number,
            rz: number,
          ): void => {
            const mass: number = masses[particle]!;
            const ix: number = -mass * (dx / dt);
            const iy: number = -mass * (dy / dt);
            const iz: number = -mass * (dz / dt);
            const mx: number = ry * iz - rz * iy;
            const my: number = rz * ix - rx * iz;
            const mz: number = rx * iy - ry * ix;
            let entry: IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse | undefined =
              spatial.get(id);
            if (entry === undefined) {
              entry = {
                id,
                impulse: { x: ix, y: iy, z: iz },
                angularImpulse: { x: mx, y: my, z: mz },
              };
              spatial.set(id, entry);
            } else {
              entry.impulse.x += ix;
              entry.impulse.y += iy;
              entry.impulse.z += iz;
              entry.angularImpulse.x += mx;
              entry.angularImpulse.y += my;
              entry.angularImpulse.z += mz;
            }
          },
    );
      for (let particle: number = 0; particle < count; ++particle) {
        if (inverseMass[particle] === 0) continue;
        const slot: number = skinSlot?.[particle] ?? -1;
        const trackBefore: boolean = friction > 0 || slot >= 0;
        if (trackBefore) {
          const base: number = particle * 3;
          scratchBefore[0] = predicted[base];
          scratchBefore[1] = predicted[base + 1];
          scratchBefore[2] = predicted[base + 2];
        }
        contacts = resolve(predicted, particle, contacts);
        if (!trackBefore) continue;
        if (friction > 0) {
          frictionMoment.particle = particle;
          applyFriction(frictionMoment);
        }
      // A collider push can carry a skinned particle back into its back stop,
      // so a particle a collider moved takes its skin once more and the back
      // stop holds at the end of the step. A particle no collider moved
      // already satisfies its skin from the last sweep.
        if (
        slot >= 0 &&
        (predicted[particle * 3] !== scratchBefore[0] ||
          predicted[particle * 3 + 1] !== scratchBefore[1] ||
          predicted[particle * 3 + 2] !== scratchBefore[2])
      )
        skinProjection!.particles[slot]!.project(predicted, posed!.target);
      }

      // A contact or skin correction must never silently tear an engaged pair.
      if (boundary?.joins)
        for (const { left, right } of boundary.joins)
          for (let axis = 0; axis < 3; ++axis)
            if (predicted[3 * left + axis] !== predicted[3 * right + axis])
              throw new Error(`soft body "${domainId}" contact separated join ${left},${right}`);
      for (let particle: number = 0; particle < count; ++particle) {
        const base: number = particle * 3;
        const held: boolean = inverseMass[particle] === 0;
        const nx: number = predicted[base]!;
        const ny: number = predicted[base + 1]!;
        const nz: number = predicted[base + 2]!;
        const rx: number = held ? 0 : (nx - position[base]!) / dt;
        const ry: number = held ? 0 : (ny - position[base + 1]!) / dt;
        const rz: number = held ? 0 : (nz - position[base + 2]!) / dt;
        if (
          Math.abs(nx) === Infinity || Math.abs(rx) === Infinity ||
          Math.abs(ny) === Infinity || Math.abs(ry) === Infinity ||
          Math.abs(nz) === Infinity || Math.abs(rz) === Infinity
        )
          throw new Error(
            `soft body "${domainId}" overflowed binary64 at step ${index + 1}`,
          );
        velocity[base] = rx;
        velocity[base + 1] = ry;
        velocity[base + 2] = rz;
        position[base] = nx;
        position[base + 1] = ny;
        position[base + 2] = nz;
      }

      ++ticks;
      observer?.step(
      ticks,
      position,
      velocity,
      compliant === null
        ? SOFT_BODY_NO_LOADS
        : compliant.loads({
            position,
            inverseMass,
            lambda,
            tethers:
              tethered === null
                ? null
                : { root: tethered.root, lambda: tetherLambda },
            bendLambda,
          }),
    );
      if (observer?.capsuleSpatialImpulses !== undefined) {
        const impulses: readonly IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse[] =
        spatial === null ? [] : Array.from(spatial.values());
        observer.capsuleImpulses?.(ticks, impulses);
        observer.capsuleSpatialImpulses(ticks, impulses);
      } else
      observer?.capsuleImpulses?.(
        ticks,
        reaction === null ? [] : Array.from(reaction.values()),
      );
    }

    function read(): IAutoMovieSoftBodyState {
      let maxSpeed: number = 0;
      for (let particle: number = 0; particle < count; ++particle) {
        const base: number = particle * 3;
        const speed: number = Math.sqrt(
      velocity[base] * velocity[base] +
        velocity[base + 1] * velocity[base + 1] +
        velocity[base + 2] * velocity[base + 2],
    );
        if (speed > maxSpeed) maxSpeed = speed;
      }

      let maxStrain: number = 0;
      for (const [particle, around] of structural.entries())
    for (const { other, rest } of around) {
      const strain: number =
        Math.abs(softBodyParticleDistance(position, particle, other) - rest) /
        rest;
      if (strain > maxStrain) maxStrain = strain;
    }

      return {
        domain: domainId,
        state,
        step: ticks,
        time: ticks * dt,
        positions: Array.from(position),
        velocities: Array.from(velocity),
        maxSpeed,
        maxStrain,
        contacts,
      };
    }

    return {
    get step(): number {
      return ticks;
    },
    advance,
    read,
    // A checkpoint holds the complete integration state, as in MuJoCo's
    // mj_getState/mj_setState (da8449a12f4c, src/engine/engine_support.c).
    save: (into: ISoftBodyCheckpoint | undefined): ISoftBodyCheckpoint =>
      saveSoftBodyCheckpoint(into, buffers, external, contacts, tethered),
    load: (state: ISoftBodyCheckpoint, step: number): void => {
      position.set(state.position);
      velocity.set(state.velocity);
      carried.set(state.carried);
      inverseMass.set(state.inverseMass);
      free.set(state.free);
      external.clear();
      for (const particle of state.external) external.add(particle);
      contacts = state.contacts;
      tethered = state.tethered;
      ticks = step;
    },
  };
  };
}
