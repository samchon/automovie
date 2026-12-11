# src/scene/AutoMovieRenderHumanCartoon.ts#AutoMovieRenderHumanCartoon.ActionUnit

## @evidence contracts/development/common.md#meaningful-documentation

Each admitted label has its FACS number in the declaration. The public tuple gives the same names at runtime.

## @evidence contracts/development/design.md#principled-representation

The literal union gives each supported semantic activation one name. The tuple checks every element against the union, and the public declaration checks that the union is covered by the tuple. A missing name or unsupported label fails either check.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The union names the channels this drawing consumes. Its public tuple exposes those same channels for enumeration and supplies the face builder's lookup.

# src/scene/AutoMovieRenderHumanCartoon.ts#AutoMovieRenderHumanCartoon.SUPPORTED_UNITS

## @evidence contracts/development/common.md#meaningful-documentation

The frozen tuple contains the exact names accepted by the drawing in driver evaluation order.

# src/scene/AutoMovieRenderHumanCartoon.ts#AutoMovieRenderHumanCartoon.IExpressionMouth

## @evidence contracts/development/common.md#meaningful-documentation

The type names supported lip activations, the admitted intensity interval and unsupported requests preserved in the figure's report.

## @evidence contracts/development/design.md#principled-representation

A scalar supplies the same intensity to each side or a pair sets them separately. The face builder validates the interval and duplicate channel-side assignments before constructing marks. Uninterpreted tongue and viseme requests retain only their availability in the report.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Layering familiar mouth actions uses the same channels as general FACS input. Explicit unsupported reporting lets a caller detect a request the cartoon cannot represent.

# src/scene/AutoMovieRenderHumanCartoon.ts#AutoMovieRenderHumanCartoon.IFaceDriverProps

## @evidence contracts/development/common.md#meaningful-documentation

The actor seed makes a blink track repeatable. The optional blink preset controls cadence, the target reader uses world metres at the film second and ordered cues set the expression and jaw.

## @evidence contracts/development/design.md#principled-representation

The preset names each supported cadence. Preparation expands sided channels and rejects overlapping or non-finite cue intervals and non-finite jaw positions. The gaze reader may report that no target exists at a sample.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The inputs cover actor identity, blink context, a sampled target and cue values. Target placement and animation remain with their owner. The driver projects the result using the head pose supplied by its caller.

# src/scene/AutoMovieRenderHumanCartoon.ts#AutoMovieRenderHumanCartoon.FaceDriver

## @evidence contracts/development/common.md#meaningful-documentation

Each call takes a finite film second and the actual world head transform at that second. Samples may arrive in any order.

## @evidence contracts/development/design.md#principled-representation

The rigid transform carries the translation and orientation that convert the target from world space. The driver rejects a non-finite sample time before cue or blink evaluation.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The driver returns the existing head and expression ports through `IFaceSample`, so capture, preview and direct figure placement share the same sampled values.

# src/scene/AutoMovieRenderHumanCartoon.ts#AutoMovieRenderHumanCartoon.prepareDriver

## @evidence contracts/development/common.md#meaningful-documentation

The preparation inputs identify the actor seed, film clock, sampled world target and finite non-overlapping cues. Preparation rejects infinite or indeterminate intervals and jaw values. The track rejects non-finite sample seconds and reads the caller's actual head transform at each accepted time.

## @evidence contracts/development/implementation.md#principled-implementation

Cues interpolate between admitted sided intensities with smoothstep over their authored intervals. The seeded blink selects one onset per task-dependent mean interval using the Bentivoglio rates documented at the implementation. Closing uses 80 ms and reopening 160 ms. Gaze applies the inverse head rotation before converting yaw and pitch to the documented signed limits.

## @evidence contracts/development/implementation.md#efficient-algorithms

The driver admits and expands cue channels during preparation. A read finds its cue by binary search and samples a bounded number of supported action channels. Blink onset depends on the interval index and seed, so seeking retains no previous frame or timer.

# src/scene/AutoMovieRenderHumanCartoon.ts#AutoMovieRenderHumanCartoon.buildFace

## @evidence contracts/development/common.md#meaningful-documentation

The entry names the attachment frame and units, surface query, FACS labels, owned geometry and unsupported report. The caller supplies a valid head with positive bounds and unique action assignments per side.

## @evidence contracts/development/implementation.md#principled-implementation

Each mark is projected onto the actual head front in local coordinates. Brow and lip strokes close their endpoint rings and the open mouth has paired front and back faces plus its boundary wall. The figure registers those marks and excludes fitted contacts to the head and one another.

## @evidence contracts/development/implementation.md#efficient-algorithms

Building a face creates one bounded set of mark geometries using the fixed tessellation. The returned disposer owns those geometries and the three shared materials. The integrated figure calls the builder only when a shape input changes.
