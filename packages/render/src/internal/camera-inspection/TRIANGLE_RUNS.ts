import type { BufferGeometry } from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { ITriangleRuns } from "./ITriangleRuns";

/** The latest boxes that camera rays were tested by, kept with their geometry. */
export const TRIANGLE_RUNS: ISymbolSlot<BufferGeometry, ITriangleRuns> =
  createSymbolSlot("automovieTriangleRuns");
