import type * as THREE from "three";

import type { IAutoMovieRenderAllocations } from "../../renderBudgetPreflight/IAutoMovieRenderAllocations";
import type { IAutoMovieRenderCost } from "../../renderBudgetPreflight/IAutoMovieRenderCost";
import type { IAutoMovieRenderMeasurePictureProps } from "../../renderBudgetPreflight/IAutoMovieRenderMeasurePictureProps";
import { REPEAT_BATCHES } from "../repeat-batching/REPEAT_BATCHES";
import type { IRenderMeter } from "./IRenderMeter";
import { nameDrawnObject } from "./nameDrawnObject";
import { nameGraphicsTextures } from "./nameGraphicsTextures";

/** The renderer's counters by the name of the cost. */
const SUBMITTED = [
  ["drawCalls", "calls"],
  ["triangles", "triangles"],
  ["lines", "lines"],
  ["points", "points"],
] as const;

/**
 * Open a meter on a renderer. Every pass between its start and its stop
 * counts, and the renderer's counters around each drawn object divide the sum
 * among the objects.
 */
export function openRenderMeter(
  props: Omit<IAutoMovieRenderMeasurePictureProps<unknown>, "draw">,
): IRenderMeter {
  const { renderer, scene, allocations } = props;
  const { info } = renderer;
  const sums: number[] = SUBMITTED.map((): number => 0);
  const shares: Map<THREE.Object3D | string, number[]> = new Map();
  let seconds: number = 0;
  let running: { submit: THREE.WebGLRenderer["renderBufferDirect"]; autoReset: boolean; since: number } | null = null;

  function read(): number[] {
    return SUBMITTED.map(([, counter]): number => info.render[counter]);
  }
  return {
    start: (): void => {
      if (running !== null) return;
      const submit: THREE.WebGLRenderer["renderBufferDirect"] = renderer.renderBufferDirect;
      running = { submit, autoReset: info.autoReset, since: performance.now() };
      info.autoReset = false;
      info.reset();
      renderer.renderBufferDirect = (...args): void => {
        const before: number[] = read();
        submit.apply(renderer, args);
        const object: THREE.Object3D = args[4];
        // A borrowed batch loses its name as soon as this pass returns.
        const owner = REPEAT_BATCHES.has(object) ? object.name || object.type : object;
        let share: number[] | undefined = shares.get(owner);
        if (share === undefined) {
          share = SUBMITTED.map((): number => 0);
          shares.set(owner, share);
        }
        for (const [at, after] of read().entries())
          share[at]! += after - before[at]!;
      };
    },
    stop: (): void => {
      if (running === null) return;
      seconds += (performance.now() - running.since) / 1000;
      for (const [at, counted] of read().entries()) sums[at]! += counted;
      renderer.renderBufferDirect = running.submit;
      info.autoReset = running.autoReset;
      running = null;
    },
    costs: (
      explains: (name: string, value: number | null) => boolean = (): boolean => true,
    ): IAutoMovieRenderCost[] => {
      const held: readonly IAutoMovieRenderAllocations.IAllocation[] | undefined =
        allocations?.list();
      return [
        ...SUBMITTED.map(
          ([name], at): IAutoMovieRenderCost => ({
            name,
            unit: "count",
            value: sums[at]!,
            ...(explains(name, sums[at]!)
              ? {
                  owners: [...shares]
                    .filter(([, share]): boolean => share[at]! > 0)
                    .map(([object, share]): IAutoMovieRenderCost.IOwner => ({
                      name: typeof object === "string" ? object : nameDrawnObject(scene, object),
                      value: share[at]!,
                    })),
                }
              : {}),
          }),
        ),
        { name: "drawTime", unit: "seconds", value: seconds },
        // The GPU answers later than the picture; who asked it writes this one.
        { name: "gpuTime", unit: "seconds", value: null },
        {
          name: "textures",
          unit: "count",
          value: held?.filter(({ type }): boolean => type === "texture").length ?? null,
        },
        hold(
          "textureBytes",
          held?.filter(({ type }): boolean => type !== "buffer"),
          (value: number | null): ReadonlyMap<object, string> | null =>
            explains("textureBytes", value)
              ? nameGraphicsTextures(renderer.properties, scene)
              : null,
        ),
        hold("geometryBytes", held?.filter(({ type }): boolean => type === "buffer"), () => null),
      ];
    },
  };
}

/** Sum the bytes of some objects; one of unknown size leaves no sum. */
function hold(
  name: string,
  held: readonly IAutoMovieRenderAllocations.IAllocation[] | undefined,
  nameThem: (value: number | null) => ReadonlyMap<object, string> | null,
): IAutoMovieRenderCost {
  let value: number | null = held === undefined ? null : 0;
  for (const { bytes } of held ?? [])
    value = bytes === null || value === null ? null : value + bytes;
  const names: ReadonlyMap<object, string> | null =
    held === undefined ? null : nameThem(value);
  return {
    name,
    unit: "bytes",
    value,
    ...(held === undefined || names === null
      ? {}
      : {
          owners: held.map((
            { handle, bytes, text },
          ): IAutoMovieRenderCost.IOwner => ({
            name: `${names.get(handle) ?? "not attributed"} (${text})`,
            value: bytes,
          })),
        }),
  };
}
