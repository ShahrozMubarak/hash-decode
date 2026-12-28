# HashDecode website
Next.js public software studio; preserve existing authentication and deployment configuration.
Visual patch: founder image compatibility (lib/public-team.ts, components/studio/AboutTeamGrid.tsx), finite responsive motion (MotionLanding.tsx, LandingRhythm.module.css, ResponsiveStage.tsx, PortalChapter.tsx, PortfolioLink.tsx, Shell.jsx, lib/performance-tier.ts).
Status: verified visual patch based on 92c598a. Fourteen focused Mac tests passed; prior isolated build/typecheck and 29 tests passed on this exact patch. No backend changes.
Latest: removed visible Grim Reaper from hero and portal; retained BUILD, portal/code motion, brand intro on its own timer, and Manta. Archived Reaper source/assets remain untouched.
Targeted mascot-removal checks: 12/12 passed on Mac Node 22 and cloud Node 24 (public companion, mobile motion, portal playback).
Next: review and approve production release; verify Home/About portraits, mascot-free landing and motion after deployment.
