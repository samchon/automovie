# src/picture/AutoMovieRenderRasterSheet.ts#AutoMovieRenderRasterSheet.wrap

## @evidence contracts/development/common.md#meaningful-documentation

The method states the cell-size limit, word-boundary behavior and treatment of the camera-option separators that the font draws as spaces.

## @evidence contracts/development/implementation.md#principled-implementation

The maximum line length follows the same scaled glyph advance and padding as the drawing. The wrapper keeps words together when they fit and splits a word only when the word itself exceeds the limit. Camera option names can wrap at the delimiters shown as blank glyphs.

## @evidence contracts/development/implementation.md#efficient-algorithms

The renderer delegates wrapping to one function shared by layout and stamping. It scans each caption's tokens in order. The result retains only the lines used by the caption strip.
