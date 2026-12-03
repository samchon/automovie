# Hints

Choose an input role the endpoint can use for the required motion or camera. A guide can influence the result without reproducing its frames.

## Hint video and channels

### Editing and reference video

To restyle the hint through a video edit, pass the hint as the edit source. Preserve the source framing, positions and timing that the request requires. Use matched frames to detect a crop, zoom or recentering.

For reference generation, send the hint in its reference role. Identify what it supplies, such as blocking and camera movement. Supply appearance separately when the hint uses coarse forms. Strengthen a required pose or framing with a [shot frame](../../image/diffusion/conditioning.md#shot-frames) when supported.

### Layout and control adapters

For a gray-layout adapter, provide a readable blockout and any required first frame. Inspect whether the take holds the camera path and placements.

Choose [control channels](../../motion/control-channels.md#channels-to-render) that represent the required cue. For example, use tracks to guide an object's screen position or a pose guide to preserve a gesture. Use weights and masks only where the endpoint supports them. A dense guide may also carry the coarse shapes.

### Geometry and material channels

Check the receiver's required geometry, material and lighting formats. The installed [material channel](../../motion/control-channels.md#channels-to-render) supplies base color. If the receiver needs other material properties, choose a path that supplies them or select another receiver.

## Still frames

Pass matched stills in the roles the endpoint provides. A first or last frame conditions its instant. State the motion and changes between those instants in the prompt.

## Character and speech animation

Use motion transfer when one character's movement is the cue. Verify the number of controlled figures and which subject the endpoint selects.

Use adopted dialogue audio when the endpoint can make the matching mouth or gesture. Add a pose or reference video only if the same mode accepts both.
