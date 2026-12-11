# src/scene/AutoMovieRenderFluidSurface.ts#AutoMovieRenderFluidSurface.buildFluidSurfaceObject

## @evidence contracts/development/common.md#meaningful-documentation

The operation projects the engine surface into Three geometry. Its docs identify the owned upload buffers, flow attribute, bounding behavior and dry visibility.

## @evidence contracts/development/implementation.md#principled-implementation

Each upload copies the sampled positions, normals, UVs, flow and triangle indices into corresponding Three buffer slots. The sample's wet bounds set the box and the sphere around its diagonal. A null bound clears the box, resets the sphere and hides the surface.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each update is linear in vertex attributes and indices. Compatible buffer storage, the box and the sphere survive successive samples. Framing and culling use the wet bounds already calculated by the engine. Disposal releases the geometry and the default material when the surface owns one.
