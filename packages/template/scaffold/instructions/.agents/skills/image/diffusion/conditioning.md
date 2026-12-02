# Conditioning

Conditioning uses a render to guide an image's pose, camera and shape, while frozen canon references supply appearance. Choose inputs the endpoint's documentation admits.

## Routes

<!-- @reference [ControlNet](https://huggingface.co/docs/diffusers/en/using-diffusers/controlnet) documents structural controls. [IC-Light](https://github.com/lllyasviel/IC-Light#text-conditioned-model) illustrates relighting inputs. -->

Use an ordinary render reference when an approximate composition serves the shot. Label it as the pose and camera reference. For a neutral pose reference, show the required hands or feet. For a shot frame, preserve the intended occlusion.

Use a supported structural control when an ordinary reference cannot carry required geometry. Render it in the adapter's convention under [channel alignment](../../motion/control-channels.md#channel-alignment). Match the output size and use supported masks and strengths.

When a prompt misses the required light direction, use a supported relighting input and check the cast shadows.

When restyling the render, use the documented image-to-image control and add structural controls if the result drifts. Compare one frame at a time, changing the conflicting input or control before increasing its influence.

## Shot frames

Prepare first, last or key frames when the shot calls for them and the endpoint supports their roles. Align each anchor to its corresponding instant. When the endpoint also takes a motion guide, keep their poses and cameras consistent.

Render the hint frame for that instant in the video input aspect. If the image endpoint needs another size or aspect, choose a mapping that preserves the intended composition. Verify the frame after mapping it back to the video input.

Generate the frame from the render and canon references through the matching route. [Overlay](../../visual-debugging/comparison.md#reading-the-difference) it on the render. Check silhouettes, facing, horizon and which forms hide required details. Preserve each planned reveal.

For a loose reference to a later entrance or reveal, use the hint frame at that state.

## Place angles

When a request needs a view-specific location reference, render the coarse set from the shot's camera. Restyle it against the canon plate to preserve the layout.

## Control images

If a model misses a required shape, supply a neutral render of the entity alongside its canon reference in supported roles. If the adapter exposes strength, adjust it against the required shape and retained canon appearance.
