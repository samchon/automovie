/** Observable draw, memory and CPU-write counters for an instanced track batch. */
export interface IInstancedPolygonTracksStats {
  /** Whether the cohort uses `"instanced"` (`THREE.InstancedMesh`) or `"batched"` (`THREE.BatchedMesh`). */
  readonly mode: "instanced" | "batched";

  /** Total actors represented by the batch. */
  readonly actors: number;

  /** Draw calls issued per frame for the entire cohort (always 1). */
  readonly drawCalls: number;

  /** Number of time-window pages prepared for the cohort's tracks. */
  readonly pageCount: number;

  /** Zero-based index of the page currently bound to the GPU texture uniform. */
  activePage: number;

  /** Average RGBA32F GPU texture bytes per actor-second across the cohort. */
  readonly bytesPerActorSecond: number;

  /** Total RGBA32F GPU texture bytes across all prepared pages. */
  readonly totalTextureBytes: number;

  /** CPU per-actor bone/part matrix writes performed during `update` (always 0). */
  cpuPartWrites: number;

  /** Page texture swaps performed during `update`. */
  pageSwaps: number;
}
