# ANICRAZE showroom asset strategy

## Current review build

All ten homepage products are faithful photo cutouts on WebGL image planes, not reconstructed merchandise models. The selected objects are Kakashi, Naruto, Nezuko, Luffy, Goku, Rengoku, Tanjiro, Zoro, Sanji, and Itachi. See `asset-audit.md` for the original-file mapping and selection rationale.

`components/Showroom.tsx` owns scroll progress, text, accessibility, and capability fallback. `three/HeroScene.tsx` owns the spatial representation. Product identity and image URLs live in the separate website catalogue. Replacing the plane representation does not require changing homepage sections, navigation, shop data, or enquiry flows. A future model adapter should accept `{ kind: 'gltf', source, fallbackImage, bounds, orientation }`; retain the current image adapter for unsupported devices. No GLB/GLTF/USDZ files were supplied and model loading is not claimed as complete.

## Model priorities and budgets

Tanjiro's water effect, Zoro's swords, and the dynamic Kakashi/Naruto poses would benefit most from approved GLB models. Request models of the actual supplied products; do not generate approximate copyrighted figures or imply a licensing status.

- Desktop target: 15–40k triangles per hero object; 80k hard ceiling only for a demonstrable silhouette improvement. Render at most three full-detail objects simultaneously.
- Mobile target: 5–12k triangles per object; use a single main object with image fallback for others.
- Textures: 1024 px normally, one 2048 px atlas only where close-up detail justifies it. Mobile 512–1024 px. Prefer KTX2/Basis for model textures after validating browser support; Draco/Meshopt where geometry savings justify decoder cost.
- One approved material set, minimal transparent layers, baked lighting where appropriate, no expensive full-screen postprocessing.
- Name assets `character-pose-v01.glb`, `character-pose-fallback-960.webp`, and `character-pose-fallback-480.webp`. Store source provenance and approval separately.

## Current loading and mobile strategy

Only the first hero image, logo, and local font are critical. The homepage scene is a dynamic import; secondary routes do not initialize it. Adjacent objects load as the visitor approaches them. The final composition loads the remaining ten small image textures, not the full original catalogue. Desktop DPR is capped at 1.6, mobile at 1.25. Mobile textures use the 480 px derivative and the final composition shows only three objects at once.

The canvas uses demand rendering. Scroll/pointer changes invalidate frames while transforms settle; an intersection observer pauses updates outside the showroom. Plane geometry/materials are disposed by React Three Fiber, and each owned image texture is explicitly disposed on unmount. There are no particle fields or postprocessing passes.

## Fallback and reduced motion

The DOM hero is present before WebGL is ready. It remains when WebGL is unavailable, a context is lost, the visitor requests reduced motion, or data saver is enabled. `?webgl=off` deliberately exercises the fallback. Reduced motion removes the long fly-through and presents a static hero; all ten objects remain accessible on the collection route. Ordinary fallback mode keeps scroll-driven photo changes without requiring WebGL.

## Image processing

Original JPEGs were never overwritten. Local Apple Vision foreground masks produced transparent derivatives; no image service received the photos. A restricted manual matte removes the tabletop around Tanjiro's base and a separate accessory below Zoro. The original support stands, costumes, colours, and poses are retained. Fine edges and the complex Tanjiro mask should receive a final human retouch review before public launch. Derivatives have 480/960 px variants and contain no embedded source metadata.
