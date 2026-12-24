import type {
  AutoMovieFacialControlChannel,
  AutoMovieHumanoidBone,
  AutoMovieSkinHelperBone,
  IAutoMovieExpressionJoint,
  IAutoMovieGeometryError,
  IAutoMovieLight,
  IAutoMovieLookAt,
  IAutoMovieMaterial,
  IAutoMovieModelOutput,
  IAutoMovieVisemeJoint,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderRollHelper } from "../animation/IAutoMovieRenderRollHelper";
import type { IAutoMovieRenderExpressionTarget } from "../skeletal/IAutoMovieRenderExpressionTarget";
import type { IAutoMovieRenderViewerFrame } from "../viewer/IAutoMovieRenderViewerFrame";
import type { IAutoMovieRenderImportedNode } from "./IAutoMovieRenderImportedNode";

/** A built model: its `three.js` root object and a lookup of its bones. */
export interface IAutoMovieRenderModelObject {
  /** Root group; add this to a scene (or a node group) to display the model. */
  object: THREE.Group;

  /** Bones by humanoid slot, for posing. Empty for a non-rigged object. */
  bones: ReadonlyMap<AutoMovieHumanoidBone, THREE.Object3D>;

  /**
   * The skeleton's helper bones by name, {@link IAutoMovieSkeleton.helpers},
   * which a pose's `helpers` turn and slide. Omitted when it declares none.
   */
  helpers?: ReadonlyMap<AutoMovieSkinHelperBone, THREE.Object3D>;

  /**
   * Parts by {@link IAutoMovieModelPart.id}, for a caller that has to move one.
   *
   * A prop's articulation joint names the part that rides it, and the only way
   * to make that reference true on screen is to reparent that part under the
   * joint's own object. Found by id rather than by traversing for a name,
   * because a part's `name` is optional and a model may carry two parts sharing
   * one, so a name search would move whichever it reached first.
   *
   * An imported model lists every node of its file here by its path of names, as
   * {@link IAutoMovieRenderModelObject.importedNodes} describes them.
   */
  parts: ReadonlyMap<string, THREE.Object3D>;

  /**
   * The nodes of an imported model by path, a parent before its children.
   * Omitted for a generated model.
   *
   * A path joins the names from the import's root with `/`, as in `box/lid`. A
   * node without a name is called `node`. Where a path is already taken, the
   * later node adds its number in file order: `box/lid~2`.
   */
  importedNodes?: ReadonlyMap<string, IAutoMovieRenderImportedNode>;

  /** Original geometry findings by part. An omitted surface retains its placement group. */
  geometryFindings?: ReadonlyMap<string, readonly IAutoMovieGeometryError[]>;

  /** What the channels of its rig move, {@link IAutoMovieModel.outputs}. */
  outputs?: readonly IAutoMovieModelOutput[];

  /** The materials of this copy whose numbers an output moves, by id. No other copy has them. */
  materials?: ReadonlyMap<string, IAutoMovieRenderModelObject.IMaterial>;

  /** The lights that it carries. */
  lights?: readonly IAutoMovieRenderModelObject.ILight[];

  /** Optional expression sinks: morph managers, VRM expression managers, etc. */
  expressionTargets?: readonly IAutoMovieRenderExpressionTarget[];

  /**
   * The model's gaze declaration, {@link IAutoMovieModel.lookAt}; `buildModel`
   * copies it. When it is `"bone"`, `AutoMovieRenderPlayer` turns the eye bones
   * for the gaze channels instead of writing them to morphs and sinks; omitted,
   * gaze stays on morphs and sinks.
   */
  lookAt?: IAutoMovieLookAt;

  /**
   * The joints the model's expression channels move,
   * {@link IAutoMovieModel.expressionJoints}; `buildModel` copies them.
   * `AutoMovieRenderPlayer` adds them to each sampled pose before gaze.
   */
  expressionJoints?: readonly IAutoMovieExpressionJoint[];

  /**
   * The joints the model's visemes move, {@link IAutoMovieModel.visemeJoints};
   * `buildModel` copies them. While the model speaks,
   * `AutoMovieRenderPlayer` moves them by the visemes in place of their
   * expression channels.
   */
  visemeJoints?: readonly IAutoMovieVisemeJoint[];

  /**
   * Whether the model carries `viseme_<name>` morph targets, which its
   * visemes weigh in place of the expression presets `compiler.motion.author.visemes`
   * maps them to; `buildModel` reads it from the parts' targets.
   */
  visemeTargets?: boolean;

  /**
   * The channels past ARKit's 52 the model has morph targets of its own for;
   * the builder reads them from the targets' names. A channel outside this list
   * plays on its neighbours, as {@link AutoMovieFacialControlChannel} states.
   */
  facialChannels?: readonly AutoMovieFacialControlChannel[];

  /** Optional VRM-style roll-constrained helper bones driven from humanoid bones. */
  rollHelpers?: readonly IAutoMovieRenderRollHelper[];

  /** Optional imported-runtime flush after pose and expression are written. */
  afterAutoMovieFrame?: (frame: IAutoMovieRenderViewerFrame) => void;
}

/** What a drawn copy of a model has alone. */
export namespace IAutoMovieRenderModelObject {
  /** A material with the ones of `three.js` that this copy draws it with. */
  export interface IMaterial {
    /** As the model states it. */
    readonly stated: IAutoMovieMaterial;

    /** One for each kind of surface that has it. */
    readonly drawn: readonly THREE.MeshStandardMaterial[];
  }

  /** A light with the node that holds it in the frame of its link. */
  export interface ILight {
    /** Id of the link that carries it, or `null` for the frame of the model. */
    readonly link: string | null;

    /** As the model states it. */
    readonly stated: IAutoMovieLight;

    /** The frame of the link. */
    readonly holder: THREE.Object3D;

    /** The drawn light in that frame. */
    readonly light: THREE.Light;
  }
}
