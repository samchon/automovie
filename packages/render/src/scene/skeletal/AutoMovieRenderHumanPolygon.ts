import type { AutoMovieHumanModel } from "@automovie/human";
import type { IAutoMovieHumanProducts } from "@automovie/interface";
import type * as THREE from "three";

import { buildRenderHumanPolygon } from "../../internal/polygon-body/buildRenderHumanPolygon";
import { createRenderPolygonFigure } from "../../internal/polygon-body/createRenderPolygonFigure";
import type { IAutoMovieRenderBody } from "../mesh/IAutoMovieRenderBody";
import type { IAutoMovieRenderBodyBinding } from "../mesh/IAutoMovieRenderBodyBinding";
import type { AutoMovieRenderHumanCartoon } from "./AutoMovieRenderHumanCartoon";
import type { IAutoMovieRenderFigureSkeleton } from "./IAutoMovieRenderFigureSkeleton";

/**
 * Three drawing handles for the rigid polygon mannequin.
 *
 * Octagonal sections follow the canonical Human bones and joint placements. A
 * drawing states its bones by the ids of their links, so `AutoMovieRenderBody.bind`
 * moves it with a compiled motion like any other model. A figure has `bindBody`,
 * which also moves its face.
 */
export namespace AutoMovieRenderHumanPolygon {
  /** Coarse hair fitted to this drawing's head. The color is RGB hex. */
  export interface IHair {
    color: number;
    /** A preset of `bun`: none for `crop`, one at the back for `bun`. */
    style: "crop" | "bun";
    /** The bun, or null for none. Absent, that of `style`. */
    bun?: IBun | null;
  }

  /** A ball of hair on the head, in shares of the head's own extents. */
  export interface IBun {
    /** Its radius over the width of the head. */
    radius: number;
    /** From the middle of the head up to its middle, over the height of the head. */
    rise: number;
    /** From the middle of the head back to its middle, over the depth of the head. */
    back: number;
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

    /** Matching diagnostic groups by bone, which a bound body moves with it. */
    helpers: ReadonlyMap<string, THREE.Object3D>;

  /** Surface and diagnostic groups sharing each emitted bone placement. */
    bindings: ReadonlyMap<string, readonly THREE.Object3D[]>;

  /** Actual head group and its emitted, unposed local polygon extent. */
    head: IDrawingHead;

    /**
     * Empty replacement sets for visual-only layers. A figure adds its face at
     * the first placement. Without this map a figure's solid face keeps its
     * fitted joins and can still touch external objects.
     */
    readonly opaque: ReadonlyMap<THREE.Object3D, readonly never[]>;

    /**
     * Attach a caller-owned decoration in bone-local metres and return its
     * detach function. The decoration contributes no solid collision parts.
     */
    attachAccessory: (bone: string, accessory: THREE.Object3D) => () => void;

    /** Attach drawing-owned hair and return its detach and disposal function. */
    attachHair: (hair: IHair) => () => void;

  /**
     * Apply an admitted complete pose to existing polygon groups and refresh
     * world matrices; a chest compression flattens the chest front to back,
     * and its absence restores it.
     */
    setPose: (
      output: Pick<IAutoMovieRenderFigureSkeleton.IOutput, "posed" | "compression">,
    ) => void;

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

  /** Display colours and contact profile. */
  export interface IBuildOptions {
  /** RGB hex overrides keyed by emitted bone name; omitted parts retain clay. */
    partColors?: Readonly<Record<string, number>>;
    /**
     * The body's contact profile (product `rig` of the body
     * the bones come from). The drawing declares the pairs of its
     * own parts the profile never lets collide: the parts of one link, a
     * joint's two links and links that lie in each other anyway. The placed-scene
     * collision check skips those pairs and still compares every other pair,
     * grading one within the human skin's give
     * (`AutoMovieHumanModel.rings`, the motion tangle
     * audit's limit) as a resting contact and a deeper one as an error.
     * Omitted, every pair of the drawing's parts is compared with no give.
     */
    profile?: AutoMovieHumanModel.IPolygonContactProfile;
  }

  /** Input needed to create a posed polygon figure. */
  export interface ICreateFigureProps {
    /** Evaluate a pose to rest bones and placements; called once with neutral. */
    evaluate: (
      pose: Readonly<Record<string, never>>,
    ) => Pick<IAutoMovieRenderFigureSkeleton.IOutput, "bones" | "posed">;
    /** RGB overrides by emitted bone. */
    partColors?: Readonly<Record<string, number>>;
    /** The evaluated body's contact profile, as in {@link IBuildOptions}. */
    profile?: AutoMovieHumanModel.IPolygonContactProfile;
  }

  /** A figure measured at the bind, before the rig takes its rest pose. */
  export interface IBindFigureProps extends IBuildOptions {
    /** The measured bind in model metres, as given by `polygonBind`. */
    readonly bones: IAutoMovieHumanProducts["polygonBind"];
    /** Unit-scale carrier frames and the joints that ride them, from the same model. */
    readonly humanoid: IAutoMovieHumanProducts["humanoid"];
  }

  /** A posed polygon figure and its owned face/drawing lifecycle. */
  export interface IFigure {
  /** The figure's root; the host places the actor through its parent. */
    readonly object: THREE.Group;
  /** The underlying drawing, for colours, bone groups and attachments. */
    readonly drawing: IDrawing;
  /** Requested face fields outside the cartoon's supported subset. */
    unsupported: readonly string[];
  /**
   * Apply an evaluated pose and the face for a head pose and expression.
   * Without `head.eyes` the pupils follow the placed eye joints.
   */
    place(
      output: Pick<IAutoMovieRenderFigureSkeleton.IOutput, "posed" | "compression">,
      head?: AutoMovieRenderHumanCartoon.IHeadPose,
      expression?: AutoMovieRenderHumanCartoon.IExpression,
    ): void;
    /**
     * Bind the figure to the rig of its body, as
     * {@link IAutoMovieRenderModelInstance.bindBody} binds any model. The figure
     * comes to rest first. A figure supplied at the bind takes the rig's
     * rest pose here. Any joint without a matching rigid carrier stays on
     * the object with a `carrier-unbound` draw fault.
     * The channels of the rig move the marks of the face, and
     * the pupils follow the links of the eyes. A channel `compression`, metres,
     * presses the part that a pose compresses, as `place` does.
     */
    bindBody(body: IAutoMovieRenderBody): IAutoMovieRenderBodyBinding;

  /** Release the face and drawing once; later `place` calls throw. */
    dispose(): void;
  }

  /**
   * Build a rigid polygon drawing from rest bones and placements, left/up/forward in metres.
   *
   * Every module is procedural and comes from the skeleton alone: joint
   * positions, tips and skin girth radii, never the Human's skin surfaces, so the
   * polygon figure keeps working however the realistic skin is built. The
   * human package's `AutoMovieHumanModel.rings` owns the rings and their
   * points, which the physical profile also takes its colliders from. Modules use
   * eight-sided sections at their selected levels. Joint spans set torso, palm
   * and foot breadth; girth radii set thickness. Stock chin and heel landmarks
   * shape their existing modules without changing the joint transforms. Each
   * rest-space module is moved once by its bone's world placement. Adjacent rigid
   * modules can overlap or separate when posed; this is not skin binding or a
   * watertight skin.
   *
   * The chest includes an intermediate shoulder section. Rounded elbow, knee
   * and wrist ends use beveled rings around their original pivots.
   *
   * The head attachment uses the head joint's rest axes: +X to the left, +Y up and
   * +Z ahead. Its bounds describe the emitted polygon, before the posed transform.
   * The caller may attach a face to `head.object` in that same local frame.
   *
   * @param output Generated bones and placements.
   * @param options Display colours and the body's contact profile.
   * @returns Owned surface, actual bone/mesh registries, pose/palette ports,
   *   generating sections, head attachment and cleanup. Local probe points use
   *   registered rest point minus the corresponding rest joint; actor-root
   *   placement belongs to the parent.
   *   For a stock head with both rest eye joints, the attachment includes
   *   facial sites for the optional cartoon marks.
   * @throws {Error} When required bones, placements or dimensions are invalid.
   */
  export function build(
    output: Pick<IAutoMovieRenderFigureSkeleton.IOutput, "bones" | "posed">,
    options?: IBuildOptions,
  ): IDrawing {
    return buildRenderHumanPolygon(output, options);
  }

  /**
   * Build the polygon drawing once from an evaluated neutral pose or a
   * measured bind. With a measured bind, call `bindBody` to take the rig's
   * rest pose and place its face before the first sample.
   *
   * `place` applies a pose to the existing rigid groups and writes the changed
   * marks of the existing face. A head pose without `eyes` takes the gaze of
   * the placed joints that the figure states as its eyes.
   *
   * The optional body profile supplies its original joins. Each fitted mark
   * is excluded from contact with the head and the other marks.
   *
   * @returns The figure's root object, its drawing, the pose port and disposal.
   */
  export function createFigure(
    input: ICreateFigureProps | IBindFigureProps,
  ): IFigure {
    return createRenderPolygonFigure(input);
  }
}
