# src/scene/AutoMovieRenderInspectionCamera.ts#AutoMovieRenderInspectionCamera.createViewResolver

## @evidence contracts/development/common.md#meaningful-documentation

Bind one resolver per subject and drawing purpose. Consume its camera before the next call mutates that camera. The film view returns the supplied film camera. A record captures the resolved picture's own projection and transforms.

## @evidence contracts/development/implementation.md#principled-implementation

The factory uses the same view resolution operations as `resolveView`. Each derived camera's position, orientation and projection update for the current placement and dimensions. Separate shown and temporary resolvers prevent a sample from overwriting the camera reserved for the final image.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each resolver allocates at most one camera per projection type. Three.js can reuse its scene's transmission target across draws with each camera identity. View and picture inputs are resolved for every call. The host owns the resolver, and the renderer owns and releases the scene's transmission resources.
