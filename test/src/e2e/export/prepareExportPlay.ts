import { AutoMovieRenderExport } from "@automovie/render";
import type * as THREE from "three";

import { deliverExport } from "../../fixtures/e2e-template-sdk/internal/deliverExport";
import type { IPlayedModel } from "../../internal/export/IPlayedModel";
import type { drawPlayed } from "../../internal/export/drawPlayed";
import { exportProbes } from "../../internal/export/exportProbes";
import { findExportedFrames } from "../../internal/export/findExportedFrames";
import { playedNodes } from "../../internal/export/playedNodes";
import { playedRadii } from "../../internal/export/playedRadii";
import type { IExportPlay } from "./IExportPlay";

/**
 * Read a moving skinned model at every probe and make its files on demand.
 *
 * @param skin World coordinates of every vertex of its one skin at a second,
 *   drawn without the exporter.
 */
export function prepareExportPlay(
  name: string,
  played: drawPlayed.IDrawn,
  recipient: string,
  skin: (seconds: number, frame: IPlayedModel.IFrame) => readonly number[],
): IExportPlay {
  const probes: number[] = exportProbes(played.times);
  const nodes: number[][][] = [];
  const vertices: number[] = [];
  for (const seconds of probes) {
    const frame: IPlayedModel.IFrame = played.read(seconds);
    nodes.push(
      playedNodes(played, frame).map((world: THREE.Matrix4): number[] =>
        world.toArray(),
      ),
    );
    for (const value of skin(seconds, frame)) vertices.push(value);
  }
  return {
    name,
    bound: BOUND,
    probes,
    times: played.times,
    tracks: played.tracks,
    nodes,
    radii: [...playedRadii(played).values()],
    vertices,
    async deliver(format: "glb" | "gltf"): ReturnType<IExportPlay["deliver"]> {
      const { files, report } = await deliverExport(AutoMovieRenderExport.performance({
        ...played.performance, format, recipient, request: { surfaceTolerance: BOUND },
      }));
      return { files, pointers: findExportedFrames(report, played) };
    },
  };
}

/** Half a millimetre, below what a film at any distance of its camera shows. */
const BOUND: number = 0.0005;
