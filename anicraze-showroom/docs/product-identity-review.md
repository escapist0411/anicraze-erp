# Complete supplied-photo identity and presentation review

Reviewed the complete 64-source inventory against the numbered four-sheet photographic contact set, with individual full-resolution checks of the ambiguous/near-duplicate sources 3, 34, 36, 38 and 44. The original JPEGs remain unchanged. This is a visual website asset review, not a match to ERP product IDs, a stock feed or a statement of included package contents.

The machine-readable source-by-source decisions are in `scripts/catalogue-annotations.json`. Every index 1–64 has a name, supported franchise/category, identity confidence, issues, normalized crop suggestion, presentation preference, mild enhancement recommendation and grouping decision.

## Coverage

| Measure | Result |
| --- | ---: |
| Supplied photographs reviewed | 64 |
| Usable supplied photographs | 64 |
| Rejected/unusable photographs | 0 |
| Exact repeated files represented by an earlier source | 9 |
| Unique catalogue image/product presentations retained | 55 |
| Confidently identifiable unique presentations | 52 |
| Generic labels requiring client identity confirmation | 3 |
| Action Figures | 47 |
| Figure Sets / shared scenes / photographed collections | 8 |
| Initial cutout recommendations | 15 |
| Conservative photograph recommendations | 40 |
| Unique sources flagged for manual retouch/reshoot consideration | 32 |

“55 presentations” means the distinct supplied image compositions after exact-file deduplication; it does not certify 55 independently orderable SKUs. No unpictured character variants or individual listings have been manufactured from group photographs. Product availability, sizes, prices and package quantities are not inferred from supplier text in the image.

## Exact duplication and gallery decisions

SHA-256 equality supports these groups only:

| Primary source | Exact repeats |
| --- | --- |
| 10 | 45, 59 |
| 13 | 60 |
| 19 | 63 |
| 23 | 37 |
| 24 | 62 |
| 25 | 61 |
| 26 | 47 |
| 27 | 40 |

The repeated files should remain recorded in the source manifest, with `duplicateOf` pointing to the primary, but should not become extra catalogue cards or redundant gallery slides.

No nonidentical photos were confidently established as alternate photographs of one exact retail item. Distinct poses, sculpts, clothing colourways, bases and compositions remain separate. In particular:

- Luffy 2 / 6 / 7 / 8 are distinct poses or colourways; 2 is cross-legged, not the red-shirt sitting sculpt at 7.
- Goku 4 / 5 / 9 / 31 are separate supplied sculpts/forms. Vegeta 3 is not a Goku/Gogeta gallery view.
- Nezuko 1 / 15, Akaza 14 / 16, Zenitsu 17 / 25, Itachi 29 / 64, Tanjiro 20 / 30 and Sanji 42 / 46 stay separate.
- Messi 19 / 22 and Ronaldo 21 / 24 use different kits; they are not duplicate photographs.
- Sources 34 and 38 are visibly different merchandise: 34 has green hair, white trousers and hooked sickles; 38 has long dark hair, black trousers, a different face, purple blade effects and a different base inscription. The previous “alternate Gyutaro view” description must not be retained.
- Source 55 is a composite showing multiple views/poses of two paired figures. It is not four new products. Source 49 is a mixed Marvel six-figure group, not a Spider-Man-only collection. Source 43 is one shared-base Luffy/Shanks scene.

The data layer may support gallery arrays for future verified multiple views, but this review supplies no speculative gallery grouping.

## Identity corrections and unresolved names

| Source | Safe public label | Finding |
| --- | --- | --- |
| 3 | Vegeta · blue-haired energy pose | Full-resolution view shows Vegeta’s hairline, battle-damaged blue outfit and white boots. Printed “VAGETTA” is a misspelling; no invented fusion name is needed. |
| 34 | Gyutaro · green-haired sickle figure | Distinctive green hair, markings and paired hooked weapons support identification. Different from 38. |
| 36 | Striped demon warrior · raised hand | Printed “MUZAN” conflicts with the striped Akaza-like sculpt. Keep the usable image under a generic Demon Slayer label; client confirmation required. |
| 38 | Long-haired demon swordsman · purple blades | Printed “DAKI” conflicts with the depicted masculine long-haired multi-marked swordsman. Keep generic Demon Slayer label pending confirmation. Do not reuse the earlier Gyutaro alternate-view assertion. |
| 44 | Cloaked dual-blade figure | “SOLO LEVELLING” is printed in the source; exact character is not supplied. Franchise may be used, but no authoritative character name is inferred. |

All three uncertain identities remain visible in the catalogue. An uncertainty label should not silently discard an otherwise usable product photograph.

## Source-specific image treatment

The JSON parameters are starting recommendations for website derivatives, not permission to alter originals. Every record was considered individually. Suggested brightness factors range from 1.00 to 1.07, contrast from 1.00 to 1.03, saturation from 0.99 to 1.01 and sharpening sigma from 0.20 to 0.40. Most sources require no white-balance shift. Only source 29 receives a very small cooling suggestion; the beige backgrounds at 10 and 13 are intentional source backgrounds and should not trigger a blanket white-balance correction.

Use high-quality downsampling, preserve source sharpness limitations and cap enlargement at source/object resolution. Sources 25/61 are only 568 × 466 pixels. Mild sharpening cannot create missing facial detail. A cleaner reshoot is preferable to aggressive sharpening for these sources. Source 12 has very small figures within an 800 × 800 collage; the whole photograph is usable, but individual crops should not be promoted as high-resolution standalone merchandise.

The normalized `cropSuggestion` values are `[left, top, right, bottom]`. They describe conservative framing guides and must be checked against the actual image before output. Keep margin around swords, hats, fingers, hair, ears, translucent effects and display bases. Source labels may remain when safely removing them would also remove merchandise; inaccurate text embedded in a source photo must not override the generic data label.

Prefer retained photographs for transparent stands/effects (3, 4, 26), complex chained/extended weapons (32–35, 48), groups/shared scenes (12, 28, 43, 49, 50, 52, 55, 58), packaging (25, 41), and posters with alternate heads/hands (51, 53). A single foreground-instance mask can silently lose a collection member or accessory. Do not use such an extraction merely to make all cards look alike.

## Approved homepage cutout review

Keep the existing ten hero choices and visual direction: 10, 13, 1, 2, 5, 18, 30, 39, 42, 64. The full catalogue remains independent of that curation.

The prior ten-cutout contact sheet reveals specific extraction concerns:

- 30: white tabletop fragments survive in the initial mask. The existing restricted base matte addresses the table; recheck that it never erases the sculpted display base or water arc.
- 39: the alternate head is a real detached accessory in the source. The decorative homepage may use its existing main-object treatment, but the catalogue photograph/detail must preserve the accessory and not imply it was background contamination.
- 18: the prior cutout omits the black display base visible in the source. Preserve a complete photographed product for catalogue/detail; any new cutout should keep the base if reliable.
- 5: the clear stand/base is absent from the old mask. Do not describe that as complete merchandise-preserving isolation. Retain the photograph where the clear support is relevant.
- 1, 10, 13: hair, fingertips and blue/translucent effects need edge inspection against both dark and pale backdrops. Avoid white halos and dark outline sharpening.
- 2: mildly lift the dark seated figure; keep straw-hat/arm contours without inventing edge detail.
- 42, 64: preserve narrow flames/crows and dark-clothing shadow detail rather than crushing blacks.

The 32 manual-retouch recommendations reflect the source limitations and delicate contours, not 32 rejected images. Actual derivative/mask inspection may choose a safe original-photo presentation instead. Background-isolation success and final manual-retouch flags should be recorded from the generated derivative, not assumed from a preferred presentation field.

## Boundaries

No original photographs, ERP files, product records, credentials, Git state, deployment or production service were modified during this review. There are no supported Keychains, Cars or Accessories photographs in this supplied set; those filters should not be fabricated. The only supported catalogue category choices are Action Figures and Figure Sets.
