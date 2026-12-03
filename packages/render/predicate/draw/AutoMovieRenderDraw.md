# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.prepareInspectionMarks

## @evidence contracts/development/common.md#meaningful-documentation

Bind a reader for the inspection request, then sample it after placement at the drawn second. A request can need the subject's marks for colour admission even if it draws none.

## @evidence contracts/development/implementation.md#principled-implementation

The inspection admits colours against the kinds a mark reader supplies. Generic readers therefore supply their full output when a request names marks or colours. Selective readers may omit unrequested kinds already declared in the scene's lifetime inventory. The binder uses the same kind matcher as the inspection.

## @evidence contracts/development/implementation.md#efficient-algorithms

The binder avoids acquiring a reader when both mark and colour patterns are empty. A film binds its requested physical families before sampling. The Inspector retains the applied reader until it accepts another inspection. Draw placement holds its reader for one inspection call.
