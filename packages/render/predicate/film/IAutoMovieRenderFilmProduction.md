# src/film/IAutoMovieRenderFilmProduction.ts#IAutoMovieRenderFilmProduction

## @evidence contracts/development/common.md#meaningful-documentation

The contract names the scene, the camera, the timing and optional inspection sources of one mounted film. Its performance reader supplies both preparation findings and complete verdicts when the host requests them.

## @evidence contracts/development/design.md#principled-representation

The mounted production owns placement and exposes its settled scene to readers on the shown shot and film clocks. It supplies the source of the human performance separately from the film's exact placement, so a drawable pose and a finding about it can coexist.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The film owns the performance instance and the render adapter owns its frame selection. A host that only previews uses the lightweight preparation reader. Capture and delivery use the full verdicts and the placed inspection packet, including collision and camera checks.
