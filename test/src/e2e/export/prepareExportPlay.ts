import type * as THREE from "three";

import type { modelExport } from "../../fixtures/e2e-template-sdk/internal/modelExport";
import type { IPlayedModel } from "../../internal/export/IPlayedModel";
import { deliverPlayed } from "../../internal/export/deliverPlayed";
import { exportProbes } from "../../internal/export/exportProbes";
import type { playStaged } from "../../internal/export/playStaged";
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
  played: playStaged.IPlayed,
  recipient: string,
  skin: (seconds: number, frame: IPlayedModel.IFrame) => readonly number[],
): IExportPlay {
  const clip: modelExport.IMeasuredClip = played.clip(BOUND);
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
    tracks: clip.channels!.length,
    nodes,
    radii: [...playedRadii(played.model).values()],
    vertices,
    deliver: (format: "glb" | "gltf"): ReturnType<IExportPlay["deliver"]> =>
      deliverPlayed(played, clip, format, recipient),
  };
}

/** Half a millimetre, below what a film at any distance of its camera shows. */
const BOUND: number = 0.0005;
