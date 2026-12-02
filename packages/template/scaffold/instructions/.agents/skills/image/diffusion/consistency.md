# Consistency

Carry the subject's identity across new views, lighting and poses. Use accepted canon references as the source of identity.

## Words

In requests featuring a subject, reuse the defining wording for its current accepted state.

## References

Use applicable frozen canon images in [roles](prompting.md#input-images) the endpoint admits. Add accepted angles when the request needs them. Bind each figure to its own references where supported.

Use a related-set mode for a planned family of views where supported. Compare the same landmarks across outputs. If a face, prop or wardrobe changes between angles, fix the assigned input or restore an accepted reference.

## Adapters

Match the adapter's strength, masks and identity or style controls to their roles. Bind each subject to its own region where supported. Check component terms under [models](models.md#structure-and-identity-adapters).

## Character LoRA

Consider a LoRA when supported reference conditioning repeatedly loses a recurring character's identity. Match it to the base checkpoint and train it on frozen canon references and accepted images. Include varied poses, angles, light and shot size.

The checkpoint's training guide owns resolution, captions, trigger tokens and regularization. Compare samples for identity and variation, and stop before they merely copy the training images.

Freeze the trained weights with a record of their training images, as an accepted image is frozen.
