# packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.ts#AutoMovieMotionHumanTool.twoHanded

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.ts#AutoMovieMotionHumanTool.twoHanded

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.ts#AutoMovieMotionHumanTool.twoHanded #81dfa89 Read the function, declareHumanLongTool and listHumanLongToolKeys in full. -->

This Motion primitive declares chopping, swinging, side cutting, digging or raking with a long tool in both hands. It returns a clock and one `reachBoth` operand through `packages/motions/src/internal/tool-use/declareHumanLongTool.ts#declareHumanLongTool`.

That declaration repeats the stroke's keys from `packages/motions/src/internal/tool-use/listHumanLongToolKeys.ts#listHumanLongToolKeys` for each count. The trailing hand holds the shaft at each key's frame, the leading hand aims at a share of the line from grip to face, and both may lower or lean the trunk. The key places and seconds are authored constants that the list itself marks provisional until a swing, dig or rake is measured; they have no open-source measurement behind them. The compiler fits both arms and the trunk from these goals.
