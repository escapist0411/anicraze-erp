# First milestone architecture

- `src/main.tsx`: route shell, short page entry transitions, navigation/dialog, session intro, footer.
- `src/pages/Home.tsx`: homepage editorial sections. `PreviewPages.tsx`: secondary review routes, search/filter/detail, public locations, and enquiry preparation.
- `src/components/Showroom.tsx`: GSAP ScrollTrigger maps native scrolling to ten product moments and a final spatial composition. No wheel interception or scroll hijacking. Skip and next controls remain available.
- `src/three/HeroScene.tsx`: dynamically imported React Three Fiber scene, separate from DOM content. Image planes use controlled depth/rotation/scale, demand frames, capped DPR, progressive adjacent loading, and explicit texture cleanup. Product representation is the future image/model adapter seam.
- `src/data/products.json`: website-specific, public metadata only. There are no ERP IDs, API clients, wholesale prices, credentials, stock counts, or internal location codes.
- `src/data/locations.ts`: six permanent public shop names/contexts and the documented public enquiry number. Event entries with no fixed address are not permanent shop listings. Google directions links are searches, not invented verified pins.
- `src/hooks`: reduced-motion preference and route metadata. The app uses semantic DOM text even when a canvas is visible. Native dialogs provide focus containment and Escape behaviour.
- `public/products`: transparent responsive WebP derivatives; original JPEGs remain in the supplied external folder.
- `docs`: inventory, model strategy, performance budget, verification, and limits.

## Design tokens

Graphite `#101011`, warm paper `#f0eee7`, muted stone, and a controlled brand red `#e13c40`. Product colours supply the rest of the palette. One self-hosted Geist variable family, large tightly set display type, restrained borders, and generous section spacing. Store visuals are abstract architectural graphics, not fictional store photographs.

## Scope of this review

Homepage and first visual direction only. The full catalogue, verified social profiles, real shop photography, launch privacy wording, enquiry server, final cutout retouch, metadata prerender, real-device GPU/FPS audit, and public deployment remain later work. No checkout, payment collection, stock promise, opening schedule, or API integration is simulated.
