import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { prepareFirstHumanBinding } from "./prepareFirstHumanBinding";
import { prepareHumanBoardSites } from "./prepareHumanBoardSites";
import { readHumanFrameProp } from "./readHumanFrameProp";

/** Read the board edge lower than its opposite within the authored snow tolerance. */
export function prepareReferenceBoardEdge(
  context: Pick<IAutoMovieMotionHumanActionContext, "offset" | "prop">,
  props: IAutoMovieMotionHumanFrame.IBoardEdgeProps,
): (query: IAutoMovieMotionHumanFrame.IBoardEdgeQuery) => boolean {
  const bind = prepareFirstHumanBinding(() => {
    const board: IAutoMovieMotionHumanPropReader | undefined =
      readHumanFrameProp(context, props.board);
    const other: IAutoMovieMotionHumanFrame.IBoardEdgeProps["edge"] =
      props.edge === "leftEdge" ? "rightEdge" : "leftEdge";
    return board === undefined
      ? undefined
      : prepareHumanBoardSites(board, props.edge, other);
  });
  return (query) => {
    const edges = bind()?.(context.offset + query.time);
    if (edges === undefined) return false;
    const [biting, free] = edges;
    return biting.position.y < free.position.y &&
      Math.abs(biting.position.y - query.snow) <= 0.02;
  };
}
