# HashDecode website
Next.js public software studio; preserve existing authentication and deployment configuration.
Visual patch: founder image compatibility (lib/public-team.ts, components/studio/AboutTeamGrid.tsx), finite responsive motion (MotionLanding.tsx, LandingRhythm.module.css, ResponsiveStage.tsx, PortalChapter.tsx, PortfolioLink.tsx, Shell.jsx, lib/performance-tier.ts).
Status: verified visual patch based on 92c598a. Fourteen focused Mac tests passed; prior isolated build/typecheck and 29 tests passed on this exact patch. No backend changes.
Latest: removed visible Grim Reaper from hero and portal; retained BUILD, portal/code motion, brand intro on its own timer, and Manta. Archived Reaper source/assets remain untouched.
Targeted mascot-removal checks: 12/12 passed on Mac Node 22 and cloud Node 24 (public companion, mobile motion, portal playback).
Hero baseline: homepage-only pale ice header, centered original studio statement, dark contact pill and accessible menu. Claude and Gemini advice used without sharing source; old BUILD/plate/ambient and fake-query intro mounts removed; archived source retained.
Verified: 13/13 focused Node checks; actual Mac Chrome at 320/390/768/1000/1440px (no horizontal overflow, 44px controls, mobile statement top-aligned), desktop view, native menu open/Escape focus restored. Preview 127.0.0.1:4184 uses isolated fallback data only.
Headline scale correction: 46px/1.14 at 1920px, left-aligned within central 720px column; mobile layout unchanged. Chrome clear at 320/390/768/1000/1440/1920px, 10/10 focused tests.
Control refinement: desktop CTA 160×54, Menu 122×54, 18px gap, 96px right inset at 1920px; aligned to headline top. Six Chrome widths clear, 10/10 focused checks.
Magnetic Blocks: Claude Sonnet planned, Gemini Neon generated base, adapted scoped procedural 14-piece scene + fixed-step physics + fallback. Lazy Three, no assets/dependencies, low-power/reduced-motion static fallback, resize/DPR cap, settled/offscreen/hidden RAF stops, passive touch pan-y, keyboard scatter/reset.
Verified real Mac WebGL cursor displacement and keyboard, six widths 320–1920 no overflow, scroll-safe headline; 16/16 focused tests and 2 new TS modules clean. Physical-phone FPS/touch and forced context loss not tested.
Next: user visual review on 127.0.0.1:4184. Retain on visual-fixes-dec28; release only after security clearance.
