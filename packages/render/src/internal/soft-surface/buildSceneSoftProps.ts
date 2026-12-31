import type {
  IAutoMovieMaterial,
  IAutoMovieRenderSoftPropFrame,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderSceneSoftProps } from "../../scene/assembly/IAutoMovieRenderSceneSoftProps";
import type { IAutoMovieRenderSoftBodyObject } from "../../scene/geometry/IAutoMovieRenderSoftBodyObject";
import type { IAutoMovieRenderSoftPropView } from "../../scene/geometry/IAutoMovieRenderSoftPropView";
import type { AutoMovieRenderTextureResolver } from "../../scene/material/AutoMovieRenderTextureResolver";
import { bindCollisionCapsules } from "../collision-inspection/bindCollisionCapsules";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { applyShadowParticipation } from "../environment-lighting/applyShadowParticipation";
import { buildRenderMaterial } from "../material-textures/buildRenderMaterial";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";
import type { IMountedSoftProp } from "./IMountedSoftProp";
import type { IPreparedSoftProp } from "./IPreparedSoftProp";
import type { ISoftPropCordSurface } from "./ISoftPropCordSurface";
import { buildSoftBodyObject } from "./buildSoftBodyObject";
import { softPropCordSurface } from "./softPropCordSurface";

/**
 * Own a scene's soft props without retaining film samples. Each update supplies
 * the already evaluated world-space surfaces for one instant. A declared
 * material is built once and kept until the subject declares another.
 *
 * Of two frames of one subject the first is drawn, and the scene names the other by
 * the fault `soft-prop-doubled`. A line that is no cord is not drawn, and its mesh
 * says why by `cord-undrawn`.
 */
export function buildSceneSoftProps(
  scene: THREE.Scene,
  resolveTexture?: AutoMovieRenderTextureResolver,
): IAutoMovieRenderSceneSoftProps {
  const mounted: Map<string, IMountedSoftProp> = new Map();
  const doubled: Set<string> = new Set();
  let closed: boolean = false;
  return {
    update: (
      frames: readonly IAutoMovieRenderSoftPropFrame[],
      view?: IAutoMovieRenderSoftPropView,
    ): void => {
      if (closed) throw new Error("The scene's soft props are closed.");
      const incoming: Map<string, IPreparedSoftProp> = new Map();
      // Another set of soft props may stand in the scene with faults of its own.
      for (const subject of doubled)
        clearDrawFaults(scene, "soft-prop-doubled", subject);
      doubled.clear();
      for (const frame of frames) {
        if (incoming.has(frame.subject)) {
          doubled.add(frame.subject);
          setDrawFault(scene, {
            code: "soft-prop-doubled",
            about: frame.subject,
            message: `Two soft surfaces have the name "${frame.subject}" at one moment. The first one is drawn.`,
          });
          continue;
        }
        let fault: string | null = null;
        const cord: ISoftPropCordSurface | null =
          frame.shape?.type === "line"
            ? softPropCordSurface(
                frame.surface,
                frame.shape,
                mounted.get(frame.subject)?.topology,
                view,
                (reason) => { fault = reason; },
              )
            : null;
        incoming.set(frame.subject, { frame, cord, fault });
      }

      for (const [subject, { frame, cord, fault }] of incoming) {
        const drawable: Pick<IAutoMovieRenderSoftPropFrame, "surface" | "status"> = {
          // Refused particles must not become a fallback triangle mesh.
          // Preserve the subject's identity and status while it is hidden.
          surface: fault === null ? cord?.surface ?? frame.surface : {
            domain: frame.surface.domain,
            step: frame.surface.step,
            bounds: null,
            mesh: { positions: [], normals: null, uvs: null, indices: null, skin: null },
          },
          status: frame.status,
        };
        let entry: IMountedSoftProp | undefined = mounted.get(subject);
        if (entry === undefined) {
          const projection: IAutoMovieRenderSoftBodyObject =
            buildSoftBodyObject(drawable);
          projection.object.name = `soft:${subject}`;
          entry = {
            projection,
            topology: undefined,
            plain: projection.object.material,
            dressed: undefined,
          };
          mounted.set(subject, entry);
          applyShadowParticipation(projection.object);
          scene.add(projection.object);
        } else entry.projection.update(drawable);

        clearDrawFaults(entry.projection.object, "cord-undrawn");
        if (fault !== null)
          setDrawFault(entry.projection.object, { code: "cord-undrawn", message: fault });

        dress(entry, frame.material);

        // Keep the last visible topology through a fully collapsed frame.
        if (frame.shape?.type !== "line") entry.topology = undefined;
        else if (cord !== null) entry.topology = cord.topology;
        // Placed collision checks read the same points the tube was drawn through.
        bindCollisionCapsules(
          entry.projection.object,
          cord?.source ?? null,
        );
      }

      const removals: (() => void)[] = [];
      for (const [subject, entry] of mounted)
        if (!incoming.has(subject)) {
          mounted.delete(subject);
          removals.push(...retire(entry));
        }
      restoreRenderModeState(removals);
    },
    dispose: restoreSceneRenderModeOnce((): void => {
      closed = true;
      const removals: (() => void)[] = [];
      for (const entry of mounted.values()) removals.push(...retire(entry));
      mounted.clear();
      restoreRenderModeState(removals);
    }),
  };

  /** Draw a mounted prop with its declared material, or with its own again. */
  function dress(
    entry: IMountedSoftProp,
    declared: IAutoMovieMaterial | undefined,
  ): void {
    if (entry.dressed?.declared === declared) return;
    const mesh: IAutoMovieRenderSoftBodyObject["object"] = entry.projection.object;
    // A render mode that holds the mesh gives its material back when it ends.
    if (mesh.material !== (entry.dressed?.drawn ?? entry.plain)) return;
    const previous: THREE.Material | undefined = entry.dressed?.drawn;
    entry.dressed = declared === undefined
      ? undefined
      : { declared, drawn: buildRenderMaterial(declared, resolveTexture) };
    mesh.material = entry.dressed?.drawn ?? entry.plain;
    applyShadowParticipation(mesh);
    previous?.dispose();
  }

  function retire({ projection, dressed }: IMountedSoftProp): (() => void)[] {
    return [
      (): void => {
        scene.remove(projection.object);
      },
      projection.dispose,
      (): void => dressed?.drawn.dispose(),
    ];
  }
}
