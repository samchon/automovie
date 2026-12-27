import type {
  IAutoMovieRenderContent,
  IAutoMovieResult,
  IAutoMovieSceneDisplay,
  IAutoMovieSemanticMask,
  IAutoMovieSemanticMaskBinding,
  IAutoMovieSemanticMaskCapacityError,
  IAutoMovieSemanticMaskCoverage,
  IAutoMovieSemanticMaskError,
  IAutoMovieSemanticMaskResolution,
} from "@automovie/interface";
import type * as THREE from "three";

import { SCENE_NODE_IDS } from "../../internal/semantic-mask/SCENE_NODE_IDS";
import { SEMANTIC_MASK_COLORS } from "../../internal/semantic-mask/SEMANTIC_MASK_COLORS";
import { SEMANTIC_MASK_SPACE_NODE } from "../../internal/semantic-mask/SEMANTIC_MASK_SPACE_NODE";
import { admitSemanticMaskCapacity as admitSemanticMaskCapacityInternal } from "../../internal/semantic-mask/admitSemanticMaskCapacity";
import { applySceneSemanticMask } from "../../internal/semantic-mask/applySceneSemanticMask";
import { attachSceneSemanticMask } from "../../internal/semantic-mask/attachSceneSemanticMask";
import { auditSceneSemanticMask } from "../../internal/semantic-mask/auditSceneSemanticMask";
import { canonicalSemanticMaskPayload as canonicalSemanticMaskPayloadInternal } from "../../internal/semantic-mask/canonicalSemanticMaskPayload";
import { colorForSemanticMaskIndex } from "../../internal/semantic-mask/colorForSemanticMaskIndex";
import { deriveSemanticMask as deriveSemanticMaskInternal } from "../../internal/semantic-mask/deriveSemanticMask";
import { digestSemanticMask as digestSemanticMaskInternal } from "../../internal/semantic-mask/digestSemanticMask";
import { readSceneSemanticMask } from "../../internal/semantic-mask/readSceneSemanticMask";
import { renderSemanticMaskSidecar as renderSemanticMaskSidecarInternal } from "../../internal/semantic-mask/renderSemanticMaskSidecar";
import { resolveSemanticMask as resolveSemanticMaskInternal } from "../../internal/semantic-mask/resolveSemanticMask";
import { verifySemanticMask as verifySemanticMaskInternal } from "../../internal/semantic-mask/verifySemanticMask";
import type { IAutoMovieRenderSemanticMaskHandle } from "./IAutoMovieRenderSemanticMaskHandle";

/** Public operations for Auto Movie Render Semantic Mask. */
export namespace AutoMovieRenderSemanticMask {
  /** Props for auditing a palette against its built scene. */
  export interface IAuditSceneProps {
    /** The built scene. */
    scene: THREE.Scene;
    /** The design the scene was built from. */
    design: IAutoMovieSceneDisplay;
    /** Palette derived from the same production. */
    mask: IAutoMovieSemanticMask;
  }

  /** Props for painting a built scene with its stable semantic palette. */
  export interface IApplyProps {
    /** The built scene. */
    scene: THREE.Scene;
    /** The design the scene was built from. */
    design: IAutoMovieSceneDisplay;
    /** Palette derived from the same production. */
    mask: IAutoMovieSemanticMask;
  }

  /**
   * Join a supplied palette to assembled scene roots in both directions without
   * painting or mutating the scene. Unresolved lists drawable entries with no
   * claimed object root; unaddressed counts Mesh objects lacking a nearest
   * semantic owner, including hidden geometry. Ownership-only room/opening/slot
   * entries do not require their own drawable. Empty unresolved establishes root
   * membership, while actual visibility, submission and pixels remain separate
   * observations; a cached build audit needs renewal after relevant graph
   * changes.
   */
  export function auditScene(
    props: AutoMovieRenderSemanticMask.IAuditSceneProps,
  ): IAutoMovieSemanticMaskCoverage {
    return auditSceneSemanticMask(props);
  }

  /**
   * Paint a built scene with its stable semantic palette.
   *
   * An attached palette gives each entity the colour of its semantic id. The nearest claimed root determines each mesh's identity; a
   * correctly rebuilt design can preserve those palette colours despite changed
   * traversal order. A mesh no entry claims is painted the reserved background
   * colour so a segmentation consumer never reads a lit beauty surface as a
   * class. Compiled slots use instanceColor to keep member identities; a supplied
   * baked formation cycle is carried onto replacement materials through the
   * beauty hook. Compilation and delivered pixels remain rendering observations.
   */
  export function apply(
    props: AutoMovieRenderSemanticMask.IApplyProps,
  ): IAutoMovieRenderSemanticMaskHandle {
    return applySceneSemanticMask(props);
  }
  /**
   * Hand a built scene the palette its `mask` pass must paint it with.
   *
   * The scene carries it, rather than every caller passing it down, for the same
   * reason a formation's baked cycle rides on its own mesh: the pass boundary
   * that needs it is several calls below whoever knows it. A compiled shot's
   * runtime hands `applyRenderMode` a pass name and nothing else, so a mask that
   * had to arrive as an argument could only arrive by widening every signature
   * between the page and the pass. A scene given no palette colours each
   * top-level object by its own id or name, which is what an asset turntable
   * and any host without a compiled design draw.
   */
  export function attach(
    scene: THREE.Scene,
    binding: IAutoMovieSemanticMaskBinding,
  ): void {
    attachSceneSemanticMask(scene, binding);
  }

  /**
   * State the declared node an object was built for, so that a mask finds it
   * wherever it stands and whatever it is called. `buildScene` states it for
   * every node; a host that assembles its own scene states it here or names the
   * object after the node.
   */
  export function bindNode(object: THREE.Object3D, node: string): void {
    SCENE_NODE_IDS.set(object, node);
  }

  /** The palette a scene was given, or `null` when it was given none. */
  export function of(
    scene: THREE.Scene,
  ): IAutoMovieSemanticMaskBinding | null {
    return readSceneSemanticMask(scene);
  }
  /**
   * The deterministic flat color of mask index `i`: golden-angle hue stepping,
   * full saturation, mid lightness. Adjacent nodes land far apart on the hue
   * wheel, and the same scene always gets the same colors.
   */
  export function colorForIndex(index: number): THREE.Color {
    return colorForSemanticMaskIndex(index);
  }

  /** Distinct assignable RGB palette colours excluding reserved background `#000000`. */
  export const COLORS: number = SEMANTIC_MASK_COLORS;

  /** Wire node identifier of the viewer group holding standable ground (`"__automovie_space"`). */
  export const SPACE_NODE: typeof SEMANTIC_MASK_SPACE_NODE =
    SEMANTIC_MASK_SPACE_NODE;

  /** Admit entity-claim count before allocating palette colours or instance slots. */
  export function admitAutoMovieSemanticMaskCapacity(
    entities: number,
  ): IAutoMovieResult<null, IAutoMovieSemanticMaskCapacityError> {
    return admitSemanticMaskCapacityInternal(entities);
  }

  /** Project the semantic payload into canonical field and collection order. */
  export function canonicalAutoMovieSemanticMaskPayload(
    mask: Omit<IAutoMovieSemanticMask, "digest">,
  ): Omit<IAutoMovieSemanticMask, "digest"> {
    return canonicalSemanticMaskPayloadInternal(mask);
  }

  /** Derive the stable semantic palette for one render subject. */
  export function deriveAutoMovieSemanticMask(
    subject: IAutoMovieRenderContent,
  ): IAutoMovieResult<IAutoMovieSemanticMask, IAutoMovieSemanticMaskError, null> {
    return deriveSemanticMaskInternal(subject);
  }

  /** Return the canonical payload digest for one semantic mask. */
  export function digestAutoMovieSemanticMask(
    mask: Omit<IAutoMovieSemanticMask, "digest">,
  ): string {
    return digestSemanticMaskInternal(mask);
  }

  /** Serialize a verified semantic mask as a canonical JSON sidecar string. */
  export function renderAutoMovieSemanticMaskSidecar(
    mask: unknown,
  ): IAutoMovieResult<string, IAutoMovieSemanticMaskError, null> {
    return renderSemanticMaskSidecarInternal(mask);
  }

  /** Resolve one rendered hex colour back to its claimed entity and ownership chain. */
  export function resolveAutoMovieSemanticMask(
    mask: IAutoMovieSemanticMask,
    color: string,
  ): IAutoMovieSemanticMaskResolution | null {
    return resolveSemanticMaskInternal(mask, color);
  }

  /** Verify a semantic mask's format, structure and canonical digest. */
  export function verifyAutoMovieSemanticMask(
    mask: unknown,
  ): IAutoMovieResult<IAutoMovieSemanticMask, IAutoMovieSemanticMaskError, null> {
    return verifySemanticMaskInternal(mask);
  }
}
