import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanFrame, IAutoMovieMotionHumanPropReader, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import { prepareFirstHumanBinding } from "../../authoring/internal/prepareFirstHumanBinding";
import { readHumanFrameProp } from "./readHumanFrameProp";
import { prepareHumanBoardSites } from "./prepareHumanBoardSites";

/** Bind the board's sole sites once before reading their displayed frames. */
export function prepareReferenceBoardBindings(
  context: Pick<IAutoMovieMotionHumanActionContext, "offset" | "prop"> & {
    entry: { feet: Record<"left" | "right", { ankle: IAutoMovieVector3 }> };
  },
  props: Pick<IAutoMovieMotionHumanFrame.IBindingProps, "board">,
): (t: number) => IAutoMovieMotionHumanFrame.IBindingResult {
  const offset: number = context.offset;
  const bind = prepareFirstHumanBinding(() => {
    const board: IAutoMovieMotionHumanPropReader | undefined =
      readHumanFrameProp(context, props.board);
    if (board === undefined)
      return (): IAutoMovieMotionHumanFrame.IBindingResult => ({
        success: false,
        kind: "participant",
        axis: "board",
        value: props.board,
        feasible: null,
        reason: `the performance has no board named ${props.board}`,
        fix: "name the board the performer rides",
      });
    const read = prepareHumanBoardSites(board, "frontBinding", "rearBinding");
    if (read === undefined)
      return (): IAutoMovieMotionHumanFrame.IBindingResult => ({
        success: false,
        kind: "affordance",
        axis: "board",
        value: props.board,
        feasible: null,
        reason: `${props.board} needs frontBinding and rearBinding sites`,
        fix: "use a board with both binding sites",
      });
    const entry = read(offset);
    const feet: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      context.entry.feet.left.ankle,
      context.entry.feet.right.ankle,
    );
    const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      entry[0].position,
      entry[1].position,
    );
    const leftFront: boolean = feet.x * span.x + feet.z * span.z >= 0;
    return (t: number): IAutoMovieMotionHumanFrame.IBindingResult => {
      const [front, rear] = t === 0 ? entry : read(offset + t);
      const left: IAutoMovieRigidTransform = leftFront ? front : rear;
      const right: IAutoMovieRigidTransform = leftFront ? rear : front;
      return {
        success: true,
        left: { position: { ...left.position }, rotation: { ...left.rotation } },
        right: { position: { ...right.position }, rotation: { ...right.rotation } },
        bite: undefined,
      };
    };
  });
  return (t: number): IAutoMovieMotionHumanFrame.IBindingResult => bind()(t);
}
