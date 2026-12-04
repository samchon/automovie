import { AutoMovieEngineProduction } from "@automovie/engine";
import type {
  IAutoMovieHumanSkeleton,
  IAutoMoviePhysicalProfile,
  IAutoMoviePolygonBodyCue,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionRenderLayer,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieShot,
  IAutoMovieVector3,
} from "@automovie/interface";
import type * as THREE from "three";
import { Quaternion, Vector3 } from "three";

import { AutoMovieRenderCollisionSource } from "./AutoMovieRenderCollisionSource";
import { AutoMovieRenderHumanCartoon } from "./AutoMovieRenderHumanCartoon";
import { buildHumanPolygon } from "./human-polygon/internal/buildHumanPolygon";
import { declareHumanPolygonFace } from "./human-polygon/internal/declareHumanPolygonFace";

/**
 * Actual Three drawing handles for the original polygon mannequin. Inputs use
 * the canonical Human skeleton bone and placement contracts directly.
 *
 * The mannequin stays deliberately simple: a fix corrects a wrong value within
 * the same primitives and segment count, never adds geometry, detail or
 * realism, because its job is a cheap, deterministic silhouette for motion
 * checks and diffusion hints.
 */
export namespace AutoMovieRenderHumanPolygon {
  /** Source-clock readers and authored cues for one actor's visible drawing. */
  export interface IPresentation {
  /** Exact staged actor identity. Only matching cues apply to this drawing. */
    subject: string;

  /**
     * Cues in shot-local source seconds. Selected bone subtrees must be
     * disjoint.
     */
    cues: readonly IAutoMoviePolygonBodyCue[];

  /**
     * Read the complete deterministic pose in Human body coordinates at
     * shot-local source seconds.
     */
    poseAt: (seconds: number) => Pick<IAutoMovieHumanSkeleton.IOutput, "posed">;

  /**
     * Read the actor-local to shot-world rigid frame at shot-local source
     * seconds. Omission means identity. The host applies this frame through the
     * drawing's parent.
     */
    actorFrameAt?: (seconds: number) => IAutoMovieRigidTransform;
  }

  /** Actual rigid polygon drawing and its owned resource lifetime. */
  export interface IDrawing {
  /** Actor-local root; the host applies actor placement through its parent. */
    object: THREE.Group;

  /** Flat rigid surface modules, individually bound by evaluator bone id. */
    surface: THREE.Group;

  /** Matching construction diagnostics; initially hidden. */
    sections: THREE.Group;

  /** Actual surface mesh by emitted bone identity, stable until disposal. */
    parts: ReadonlyMap<string, THREE.Mesh>;

  /**
     * Posed groups by original bone identity, including non-emitting joints.
     */
    bones: ReadonlyMap<string, THREE.Group>;

  /** Surface and diagnostic groups sharing each emitted bone placement. */
    bindings: ReadonlyMap<string, readonly THREE.Object3D[]>;

  /** Actual head group and its emitted, unposed local polygon extent. */
    head: IDrawingHead;

  /**
     * Apply an admitted complete pose to existing polygon groups and refresh
     * world matrices; a chest compression flattens the chest front to back,
     * and its absence restores it.
     */
    setPose: (
      output: Pick<IAutoMovieHumanSkeleton.IOutput, "posed" | "compression">,
    ) => void;

  /**
     * Draw the source pose with authored polygon cues at the given shot-local
     * seconds. Present when the drawing was built with a presentation.
     */
    drawAt?: (seconds: number) => void;

  /**
     * Replace emitted-part RGB overrides; undefined restores the borrowed clay
     * material.
     */
    setPartColors: (colors?: Readonly<Record<string, number>>) => void;

  /**
     * Attempt retirement of owned drawing resources once; attached faces remain
     * caller-owned.
     */
    dispose: () => void;
  }

  /** The unposed head front and posed attachment object of {@link IDrawing}. */
  export interface IDrawingHead extends AutoMovieRenderHumanCartoon.IHeadBounds {
    /** Attach separately owned geometry in head-local metres. */
    object: THREE.Group;
  }

  /** Display colours and optional source-clock pose presentation. */
  export interface IBuildOptions {
  /** RGB hex overrides keyed by emitted bone name; omitted parts retain clay. */
    partColors?: Readonly<Record<string, number>>;
  /** Source pose, actor frame and authored polygon cues for time-based drawing. */
    presentation?: IPresentation;
    /**
     * The body's contact profile (`IAutoMovieHumanCanonicalBody.IBody.profile`
     * of the body the bones come from). The drawing declares the pairs of its
     * own parts the profile never lets collide: the parts of one segment, a
     * joint's two segments and the profile's declared pairs. The placed-scene
     * collision check skips those pairs and still compares every other pair,
     * grading one within the human skin's give
     * (`AutoMovieEngineKinematics.HUMANOID_SKIN_GIVE`, the motion tangle
     * audit's limit) as a resting contact and a deeper one as an error.
     * Omitted, every pair of the drawing's parts is compared with no give.
     */
    profile?: IAutoMoviePhysicalProfile;
  }

  /** Inputs for building and sampling one polygon actor within a compiled shot. */
  export interface IBuildShotActorProps {
  /** Compiled shot and its optional body presentation cues. */
    shot: Pick<IAutoMovieShot, "id" | "polygonBodyCues">;
  /** Staged actor id. */
    subject: string;
  /** Bind bones and placements used to build the polygon drawing. */
    opening: Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed">;
  /** Canonical body-frame pose at a shot-local time. */
    poseAt: (seconds: number) => Pick<IAutoMovieHumanSkeleton.IOutput, "posed">;
  /** Deterministic actor rigid frame at shot-local time in scene-world axes. */
    actorFrameAt?: (seconds: number) => IAutoMovieRigidTransform;
  /** Production frame grid used by the layer's source frame. */
    frameRate: IAutoMovieProductionFrameRate;
  /** Optional palette by emitted bone name. */
    partColors?: Readonly<Record<string, number>>;
  }

  /** Polygon drawing and layer sampler for a compiled shot. */
  export interface IShotActor {
  /** Drawing to mount in the shot scene and dispose when finished. */
    drawing: IDrawing;
  /** Evaluate the visible actor for an admitted render layer of this shot. */
    drawLayer: (layer: IAutoMovieProductionRenderLayer) => void;
  }

  /** Input needed to create a posed polygon figure. */
  export interface ICreateFigureProps {
    /** Evaluate a pose to rest bones and placements; called once with neutral. */
    evaluate: (
      pose: Readonly<Record<string, never>>,
    ) => Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed">;
    /** RGB overrides by emitted bone. */
    partColors?: Readonly<Record<string, number>>;
    /** The evaluated body's contact profile, as in {@link IBuildOptions}. */
    profile?: IAutoMoviePhysicalProfile;
  }

  /** A posed polygon figure and its owned face/drawing lifecycle. */
  export interface IFigure {
  /** The figure's root; the host places the actor through its parent. */
    readonly object: THREE.Group;
  /** The underlying drawing, for colours, bone groups and attachments. */
    readonly drawing: IDrawing;
  /** Requested face fields outside the cartoon's supported subset. */
    unsupported: readonly string[];
  /** Apply an evaluated pose and the face for a head pose and expression. */
    place(
      output: Pick<IAutoMovieHumanSkeleton.IOutput, "posed" | "compression">,
      head?: AutoMovieRenderHumanCartoon.IHeadPose,
      expression?: AutoMovieRenderHumanCartoon.IExpression,
    ): void;
  /** Release the face and drawing once; later `place` calls throw. */
    dispose(): void;
  }

  /**
   * Build a rigid polygon drawing from Human-frame rest bones and placements.
   *
   * Every module is procedural and comes from the skeleton alone: joint
   * positions, tips and skin girth radii, never the Human's skin surfaces, so the
   * polygon figure keeps working however the realistic skin is built. The
   * engine's `resolveHumanoidRingModules` owns the rings and their
   * points, which the physical profile also takes its colliders from. Modules use
   * eight-sided sections at their selected levels. Joint spans set torso, palm
   * and foot breadth; girth radii set thickness. Stock chin and heel landmarks
   * shape their existing modules without changing the joint transforms. Each
   * rest-space module is moved once by its bone's world placement. Adjacent rigid
   * modules can overlap or separate when posed; this is not skin binding or a
   * watertight skin.
   *
   * The blockout stays deliberately simple: a fix corrects a wrong value (a
   * radius, a length, a frame) within the same primitives and section count,
   * never adds geometry, smoothing, anatomy or realism, because its job is a
   * cheap, deterministic silhouette for motion checks and diffusion hints.
   *
   * The head attachment uses the head joint's rest axes: +X forward, +Y up and +Z
   * left. Its bounds describe the emitted polygon, before the posed transform.
   * The caller may attach a face to `head.object` in that same local frame.
   *
   * @param output Generated bones and placements.
   * @param options Optional display colours keyed by emitted bone name,
   *   authored cues sampled on the shot-local source clock and the body's
   *   contact profile, whose never-colliding pairs of its own parts the
   *   drawing declares for the placed-scene collision check.
   * @returns Owned surface, actual bone/mesh registries, pose/palette ports,
   *   generating sections, head attachment and cleanup. Local probe points use
   *   registered rest point minus the corresponding rest joint; actor-root
   *   placement belongs to the parent.
   *   For a stock head with both rest eye joints, the attachment includes
   *   facial sites for the optional cartoon marks.
   * @throws {Error} When required bones, placements or dimensions are invalid.
   */
  export function build(
    output: Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed">,
    options: IBuildOptions = {},
  ): IDrawing {
    return buildHumanPolygon(output, options);
  }

  /**
   * Build a polygon actor and its source-frame sampler for a compiled shot. A
   * film host mounts the drawing in the shot scene and supplies `drawLayer` as a
   * layer preparation callback. Its source frame accounts for cuts and trims. If
   * an actor frame is supplied, the sampler also places the drawing at that world
   * frame under its rigid parent. Without a supplied frame the cue's shot axes
   * coincide with the drawing's axes at the origin. Dispose the drawing with the
   * usual polygon drawing owner.
   */
  export function buildShotActor(
    input: IBuildPolygonShotActorInput,
  ): IBuildPolygonShotActorResult {
    const {
      shot,
      subject,
      opening,
      poseAt,
      actorFrameAt,
      frameRate,
      partColors,
    } = input;
    const drawing: ReturnType<typeof buildHumanPolygon> = buildHumanPolygon(
      opening,
      {
        ...(partColors === undefined ? {} : { partColors }),
        presentation: {
          subject,
          cues: shot.polygonBodyCues ?? [],
          poseAt,
          ...(actorFrameAt === undefined ? {} : { actorFrameAt }),
        },
      },
    );
    const parentFrame: IPolygonShotParentFrame | undefined =
      actorFrameAt === undefined
        ? undefined
        : {
            position: new Vector3(),
            rotation: new Quaternion(),
            scale: new Vector3(),
          };
    const shotId: string = shot.id;
    return {
      drawing,
      drawLayer: (layer: IAutoMovieProductionRenderLayer): void => {
        if (layer.shot !== shotId)
          throw new Error(`Polygon actor ${subject} belongs to shot ${shotId}`);
        const seconds: number =
          AutoMovieEngineProduction.productionFrameBoundaryToSeconds({
            frame: layer.sourceFrame,
            frameRate,
          });
        if (actorFrameAt === undefined) {
          drawing.drawAt!(seconds);
          return;
        }
        const {
          position: translation,
          rotation: orientation,
        }: IAutoMovieRigidTransform = actorFrameAt(seconds);
        const { x: tx, y: ty, z: tz }: IAutoMovieVector3 = translation;
        const { x, y, z, w }: IAutoMovieQuaternion = orientation;
        if (Math.abs(x ** 2 + y ** 2 + z ** 2 + w ** 2 - 1) > 1e-6)
          throw new Error(`Invalid staging frame for polygon actor ${subject}`);
        const position: Vector3 = new Vector3(tx, ty, tz);
        const rotation: Quaternion = new Quaternion(x, y, z, w).normalize();
        const parent = drawing.object.parent;
        if (parent !== null) {
          parent.worldToLocal(position);
          const frame: IPolygonShotParentFrame = parentFrame!;
          parent.matrixWorld.decompose(
            frame.position,
            frame.rotation,
            frame.scale,
          );
          rotation.premultiply(frame.rotation.invert());
        }
        drawing.drawAt!(seconds, { position, rotation });
      },
    };
  }

  /**
   * A posed polygon figure with its cartoon face: the original polygon drawing
   * ({@link AutoMovieRenderHumanPolygon.build}) built once from the evaluator's neutral output,
   * and a face ({@link AutoMovieRenderHumanCartoon.buildFace}) on its actual head front.
   *
   * `place` applies an evaluated pose to the existing groups and rebuilds the
   * face only when the head pose or expression changes by value, disposing the
   * previous face, so a held expression costs no geometry. The evaluator is a
   * structural function (a Human skeleton evaluator fits); the Viewer imports no
   * figure generator.
   *
   * A supplied profile declares the same body joins as {@link build}. Each
   * face declares its fitted eye and nose joins to the head and each pupil's
   * join to its own eye for the placed-scene collision check.
   *
   * The figure stays deliberately simple: a fix corrects a wrong value within the
   * same primitives, never adds geometry, detail or realism, because its job is a
   * cheap, deterministic silhouette for motion checks and diffusion hints.
   *
   * @returns The figure's root object, its drawing, the pose port and disposal.
   */
  export function createFigure(input: ICreateFigureProps): IFigure {
    const { evaluate, partColors, profile } = input;
    const drawing: IDrawing = buildHumanPolygon(evaluate({}), {
      ...(partColors === undefined ? {} : { partColors }),
      ...(profile === undefined ? {} : { profile }),
    });
    let body: AutoMovieRenderCollisionSource.IJointedBody | undefined =
      AutoMovieRenderCollisionSource.jointedBody(drawing.object);
    let face: AutoMovieRenderHumanCartoon.IFace | null = null;
    let key: string | null = null;
    let disposed: boolean = false;
    const figure: AutoMovieRenderHumanPolygon.IFigure = {
      object: drawing.object,
      drawing,
      unsupported: [],
      place: (
        output: Pick<IAutoMovieHumanSkeleton.IOutput, "posed" | "compression">,
        head?: AutoMovieRenderHumanCartoon.IHeadPose,
        expression?: AutoMovieRenderHumanCartoon.IExpression,
      ): void => {
        if (disposed) throw new Error("The polygon figure is disposed");
        drawing.setPose(output);
        const next: string = JSON.stringify([head ?? null, expression ?? null]);
        if (next === key) return;
        const built: AutoMovieRenderHumanCartoon.IFace =
          AutoMovieRenderHumanCartoon.buildFace(drawing.head, expression, head);
        declareHumanPolygonFace(
          drawing.object,
          drawing.parts.get("head")!,
          built.object,
          body,
        );
        if (face !== null) {
          drawing.head.object.remove(face.object);
          face.dispose();
        }
        face = built;
        key = next;
        drawing.head.object.add(built.object);
        figure.unsupported = built.unsupported;
      },
      dispose: (): void => {
        if (disposed) return;
        disposed = true;
        body = undefined;
        if (face !== null) {
          drawing.head.object.remove(face.object);
          face.dispose();
          face = null;
        }
        drawing.dispose();
      },
    };
    return figure;
  }
}

interface IBuildPolygonShotActorInput {
  /*
   * Compiled shot and its optional body presentation cues.
   */
  shot: Pick<IAutoMovieShot, "id" | "polygonBodyCues">;
  /*
   * Staged actor id.
   */
  subject: string;
  /*
   * Bind bones and placements used to build the polygon drawing.
   */
  opening: Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed">;
  /*
   * Canonical body-frame pose at a shot-local time.
   */
  poseAt: (seconds: number) => Pick<IAutoMovieHumanSkeleton.IOutput, "posed">;
  /*
   * Deterministic, synchronous actor rigid frame at shot-local time in
   * scene-world axes. Detach sampling can read the same time again.
   */
  actorFrameAt?: (seconds: number) => IAutoMovieRigidTransform;
  /*
   * Production frame grid used by the layer's source frame.
   */
  frameRate: IAutoMovieProductionFrameRate;
  /*
   * Optional palette by emitted bone name.
   */
  partColors?: Readonly<Record<string, number>>;
}

interface IBuildPolygonShotActorResult {
  /*
   * Drawing to mount in the shot scene and dispose when finished.
   */
  drawing: AutoMovieRenderHumanPolygon.IDrawing;
  /*
   * Evaluate the visible actor for an admitted render layer of this shot.
   */
  drawLayer: (layer: IAutoMovieProductionRenderLayer) => void;
}

interface IPolygonShotParentFrame {
  position: Vector3;
  rotation: Quaternion;
  scale: Vector3;
}
