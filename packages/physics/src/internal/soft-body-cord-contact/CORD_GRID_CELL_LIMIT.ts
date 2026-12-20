import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/** Beyond this index, binary64 loses quarter-cell steps. */
export const CORD_GRID_CELL_LIMIT: number = powBinary64(2, 51);
