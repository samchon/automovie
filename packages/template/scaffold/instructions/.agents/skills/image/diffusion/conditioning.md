# Conditioning

Conditioning uses a render to guide an image's pose, camera and shape, while frozen canon references supply appearance. Choose the inputs the chosen model's documentation admits.

## Routes

Use an ordinary render reference when an approximate composition serves the shot. Label it as the pose and camera reference. For a neutral pose reference, show the required hands or feet. For a shot frame, preserve the intended occlusion.

For required geometry, choose a supported structural control. Render it in the adapter's convention under [channel alignment](../../motion/control-channels.md#channel-alignment). Match the output size and use supported masks and strengths. See [dense channels](../../motion/control-channels.md#dense-channels) for coarse shapes.

When restyling the render, use the documented image-to-image control and add structural controls if the result drifts. Compare one frame at a time, changing the conflicting input or control before increasing its influence.

## Shot frames

For an endpoint that anchors to an input frame, align it to the corresponding instant in the shot. When the endpoint also takes a motion guide, keep their poses and cameras consistent.

Render the hint's first frame in the video input aspect. If the image endpoint needs another size or aspect, choose a mapping that preserves the intended composition. Verify the frame after mapping it back to the video input.

Generate the frame from the render and canon references through the matching route. [Overlay](../../visual-debugging/comparison.md#reading-the-difference) it on the render. Check silhouettes, facing, horizon and which forms hide required details. Preserve each planned reveal.

When supported, derive needed last frames or keyframes from matching hint frames for cuts, still-frame outcomes, later entrances or appearance in loose-reference requests.

## Place angles

Make a place's view at each camera angle a scene uses from the set's coarse form, rendered from that shot's camera. Restyle it against the canon plate, so every angle keeps one layout.

## Control images

For shapes a model renders poorly by default, add a neutral control render from the entity beside its canon reference. Apply it loosely under [dense channels](../../motion/control-channels.md#dense-channels).
