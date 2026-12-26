import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";

/** The mounted film adapter registers its exact-time stock observer here. */
export const stockDrawInspectors: ISymbolSlot<
  IAutoMovieRenderDrawScene,
  NonNullable<IAutoMovieRenderDrawScene["inspectPlaced"]>
> = createSymbolSlot("automovieStockDrawInspectors");
