# HashDecode release: repeat visits and real-device performance

**Scope:** local source and isolated static-assets proof only; no deploy or production cache purge. Actual runtime is Vinext 1.4, Vite, Cloudflare Workers static assets (not OpenNext). Source rules deliberately exclude every dynamic/private route. No new service worker, tracking cookie, or account data caching.

## Techniques (evidence and bounds)

| # | Implemented technique | Evidence |
|---|---|---|
| 1 | Immutable fingerprinted framework JS/CSS/fonts and exact current Formula One hashed script/style; browser TTL 1 year. | Actual Wrangler static proof parsed 32 valid rules; sampled framework JS and demo JS returned correct header; conditional ETag 304/zero body. Built source has hashed WOFF2. |
| 2 | Bounded 24-h public media TTL for versioned art/gallery/team/model, 1-h TTL for mutable film/poster/icon; ETag revalidation. | Actual Wrangler GET 200/ETag and matching conditional 304 on WebP and 2.64MB GLB. Changed art should get new versioned path. |
| 3 | No cache for authenticated or personal application data: existing Worker private/no-store admin/API and production HTML; anonymous homepage server-template cache excludes cookie/auth/rsc/Next-action/range/search. Explicit no-store demo HTML and synthetic JSON. | Actual Wrangler static response on samples/HTML no-store; existing Worker source audited; no auth/POST/cookie changes. |
| 4 | Responsive art, actual compact WebP and desktop alternatives via picture. Same mobile art newly reused for case hero and next card. | 12 paired sizes measured; prior actual mobile gallery; new case runtime must be checked in final gate. |
| 5 | Native lazy loading below fold, async decoding projects, services, team and next-case artwork. | Prior rendered mobile/desktop layouts and actual source attributes. |
| 6 | LCP asset priority: only first dedicated portfolio card eager/high; remaining cards lazy; case hero high/eager; homepage gallery lazy. | Exact new scoped source patch; final route/browser LCP measurement pending. No blanket preload. |
| 7 | Intrinsic image dimensions and stable aspect ratios reduce layout shifts. | Gallery 1200×800, services756×504, workspace1648×928, portraits560×700; prior actual 320–390 no overflow. No numeric CLS claim. |
| 8 | Film source withheld: poster/preload=none; economy manual playback, full only near viewport, pause offscreen/hidden. | Actual mobile no MP4 source before tap, manual 25-s playback and offscreen pause verified. |
| 9 | Interactive demos on user activation only, no eager iframe/3D asset. | Actual prior mobile iframe count zero, Chrome concept working. Formula One light model 2,640,360B vs detail4,654,468B (43.3% smaller); no second model file. |
| 10 | Browser cache reuse for verified Formula One model; negative control no-store, SHA/bytes validation retained each load. | Cache-V3 exact one-line patch, strict/build and 39/39 focused tests, 2,640,360B SHA unchanged and real 304 proof. Actual browser repeat not measured after this patch. |
| 11 | Route splitting and dynamic renderer imports: Reaper within 150px viewport, Manta client lazy module; Next/Vinext route chunks. | Actual source dynamic imports and prior hashed production chunks. |
| 12 | Ephemeral adaptive low-power policy: reduced-motion, compact/coarse, saveData, low RAM/CPU and slow network hints, no identification or storage. | 11 deterministic fixtures; actual compact economy both models worked. Physical slower network not measured. |
| 13 | Renderer efficiency: DPR1 economy/integrated, ≤1.5 otherwise; eye texture256 vs512; low-power context, adaptive frame delays and offscreen/hidden pause. | Actual 360×780 canvas pixel widths=CSS DPR1, Reaper keyboard/Manta click passed; source audited. No universal FPS claim. |
| 14 | Economy/reduced skip decorative route transitions and gallery/service speculative prefetch disabled. | Source prefetch=false, economy guard; prior actual mobile navigation/Back. |
| 15 | Self-hosted hashed WOFF2 swap and requested Latin subset via Next font, no new face. | Layout source and prior actual built _vinext_fonts WOFF2 files; per-subset transfer not separately measured. |
| 16 | Production minification/chunking, no browser source maps; edge HTTP compression capability (not duplicate encodings). | Embedded Vite build ~848kB JS / 235.22kB gzip; Next productionBrowserSourceMaps false. Production edge compression not measured. |

## Measured public asset bytes

Twelve art pairs (four portfolio, six service, workspace chapter, Formula One): desktop **703,420 bytes**, compact **204,792 bytes**, **498,628 bytes / 70.9% less** for these selected images. Not a whole-page byte, global speedup, LCP or CLS measurement.

Isolated local Wrangler ordinary GET and conditional If-None-Match, not browser memory-cache timing:

| Asset | First status/body | Conditional status/body | Policy |
|---|---:|---:|---|
| Sample framework hash chunk | 200 / 343B | 304 / 0B | immutable 1 year |
| Foolish Arc desktop | 200 / 38,068B | 304 / 0B | 24h bounded |
| Foolish Arc compact | 200 / 12,534B | 304 / 0B | 24h bounded |
| Formula One model | 200 / 2,640,360B | 304 / 0B | 24h bounded |
| Previous demo fingerprinted JS | 200 / 847,938B | 304 / 0B | immutable 1 year |
| Demo HTML and JSON | 200 | no-store | not stored by browsers |

Loopback model first GET 8.9ms and conditional 6.5ms in one isolated run; neither indicates actual internet speed. Real repeat visits vary by device, browser cache, connection and CDN. Combined release must verify actual dist/client/_headers copied, route HTML responsive/priority attributes, current fingerprinted assets, public HTTP routes and private no-store. No deployment until other release checks pass.

## References

- MDN HTTP caching: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
- Cloudflare Workers static assets headers and ETag: https://developers.cloudflare.com/workers/static-assets/headers/
- Cloudflare static assets request flow: https://developers.cloudflare.com/workers/static-assets/
- Next lazy loading: https://nextjs.org/docs/app/guides/lazy-loading
- web.dev LCP optimization: https://web.dev/articles/optimize-lcp

No private or account responses included in static proof.
