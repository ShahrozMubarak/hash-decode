# HashDecode website
Next.js public software studio; preserve existing authentication and deployment configuration.
Visual patch: founder image compatibility (lib/public-team.ts, components/studio/AboutTeamGrid.tsx), finite responsive motion (MotionLanding.tsx, LandingRhythm.module.css, ResponsiveStage.tsx, PortalChapter.tsx, PortfolioLink.tsx, Shell.jsx, lib/performance-tier.ts).
Status: verified visual patch based on 92c598a. Fourteen focused Mac tests passed; prior isolated build/typecheck and 29 tests passed on this exact patch. No backend changes.
Latest: removed visible Grim Reaper from hero and portal; retained BUILD, portal/code motion, brand intro on its own timer, and Manta. Archived Reaper source/assets remain untouched.
Targeted mascot-removal checks: 12/12 passed on Mac Node 22 and cloud Node 24 (public companion, mobile motion, portal playback).
Latest hero: homepage-only pale ice header, centered original studio statement, dark contact pill and accessible menu; opening below is entirely empty. Claude and Gemini advice used without sharing source; old BUILD/plate/ambient and fake-query intro mounts removed; archived source retained.
Verified: 13/13 focused Node checks; actual Mac Chrome at 320/390/768/1000/1440px (no horizontal overflow, 44px controls, mobile statement top-aligned), desktop view, native menu open/Escape focus restored. Preview 127.0.0.1:4184 uses isolated fallback data only.
Headline scale correction: 46px/1.14 at 1920px, left-aligned within central 720px column; mobile layout unchanged. Chrome clear at 320/390/768/1000/1440/1920px, 10/10 focused tests.
Control refinement: desktop CTA 160×54, Menu 122×54, 18px gap, 96px right inset at 1920px; aligned to headline top. Six Chrome widths clear, 10/10 focused checks.
Next: retain on visual-fixes-dec28; release only after security clearance.
