# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Mistakes Don't Happen Twice

When the owner flags something they don't want repeated, fix it everywhere, then add a rule to `tests/lessons.test.mjs` so `npm test` catches it next time. Run `npm test` before finishing any change. Current rules: no em dashes (or spaced en dashes), and no AI-sounding buzzwords (see the list in the test).

## Project Overview

This is a personal portfolio website for Mark Rood (roodmp.github.io) deployed via GitHub Pages. It's a static website showcasing:
- Resume/CV (index.html)
- About / Workspace page (about.html): Linear-inspired project browser with board/list views, search, filters, and detail panel
- Resources page (resources.html)
- PowerShell utilities showcase (powershell.html)
- PSWindowsUpdate tool page (pswindowsupdate.html)
- Seat Planner app (seat-planner.html): drag-and-drop table/seat assignment tool
- Should I Use AI? decision tool (should-i-use-ai.html): interactive flowchart
- Brick Breaker game (games/brick-breaker.html): canvas-based breakout clone
- Solitaire game (games/solitaire.html): classic Klondike solitaire
- Klotski sliding puzzle (games/klotski.html): block sliding puzzle game with 10 solver-verified puzzles, par/star ratings and a BFS-powered Hint button
- JezzBall (games/jezzball.html): wall-building ball-trapping game (swipe to pick wall direction on touch)
- Gravity Run (games/gravity-run.html): Run 3–inspired 3D endless runner through a hexagonal space tunnel, built with Three.js (the site's first 3D game / first JS library dependency)
- Agent Workflow Visualizer (agent-workflow-visualizer.html): interactive agent pipeline diagram
- Design System v2 preview (design-system-v2.html): living style guide for the site's design tokens
- Fuseline (games/fuseline.html): minimalist roguelite tower defense. One tower type; upgrades (`MODS`) stack and apply to every tower. Abilities fill `KINDS` slots; `passive` ones are free. Two halves at level `FUSE_AT` merge into one (`FUSIONS`), which opens a slot and returns the abilities to the pool for a different fusion (the same fusion is never made twice). Every upgrade must belong to at least 2 fusions (tested). Each fusion adds a visible behavior (ghosts, storm cloud, black hole; see `wild()`), and any two fused upgrades can fuse again (`overfuse`, id built from `pre` + `suf`), which unlocks a champion (`CHAMPS`, `champions()`): a unit that roams the board, picked from the families of the two halves, each once a run (`g.champ`). The owner wants a fusion to unlock something new, not two upgrades stuck together, so every fusion has its own icon and family in `FORMS`, never a pair of icons, and its levels raise what it unlocked (`lift()`, `LIFTED`). Knockbacks and freezes are capped per enemy so a wave always ends. Enemies in a crowd split into two lanes and nudge apart (`spread()`, positions set by `place()`); menders are spaced out in `waveList`. There are five enemies, each a flat basic shape with one job (`critter()`): `mite` triangle (crowd), `walker` circle (husk, standard), `brute` square (slab, tough), `mender` green plus (healer), `boss` octagon. Only slabs, healers and bosses wear health bars. The owner wants these clean and concise, matching the upgrade icons: no faces, limbs or shading, and no near-duplicate types. Upgrade drafts are uniformly random over everything the player can take (`rollCards()`; the owner flagged hidden weighting, so never favor some cards), and the draft shows the gold balance beside Reroll. Upgrades, passives and relics must look different wherever they are listed: cards or squared tags in their own color, gray pills, gold tags (red if cursed). On desktop, passives and relics stay folded to one row each until clicked. Every upgrade is capped at level 10 (`TOP`, fused copies count), with lower caps in `CAPS` for those that run out sooner (keep it in step with the limits in `retune()`); once all is maxed, drafts offer the `hone` relic; every 5th level, and topping one out, adds `PERK` damage to all towers. The owner wants a power fantasy: big crowds, big payoffs. Packs of `mite` fill waves from 4 on, Overdrive is an ordinary upgrade (`drive`) that kills charge and that goes off by itself (`overdrive()`, `feed()`; the owner does not want anything to time or press mid-wave, or bonuses bolted on outside the upgrades), and each fusion clears the board (`boom()`) and lifts damage (`FUSE_DMG`, `OVER_DMG`). Sizes are stats too: `range` (Reach), `size` (Caliber, bullets), `wide` (Wide, blasts and clouds). Relics change the rules (`RELICS`); cursed ones must tempt, so each has a big `up` and a `down` shown separately, and every boss offers at least one. Effects are shown in real numbers: `NOW` gives the live value of each upgrade, owned cards show this level and the next (`nextStep()`), and the menu lists everything (`figures()`); add new upgrades to `NOW`, kills give XP for drafts, waves are endless, and gold only buys towers and rerolls (no paid damage). The run is saved to localStorage (`fuselineRun`) between waves by `keep()` and restored by `load()`; add any new run state to `KEEP`, and bump `SAVED` if its shape changes (that drops old saves). The owner flagged spawn trapping, so the entrance is protected: enemies hurry along it in `g.coming`, out of reach of every attack, and join `g.foes` at the gate (`m.gate`, a share of the path set by `ENTRANCE`, largest on the long Easy and Normal paths). Never let an attack, champion or knockback act before the gate (tested). Difficulty picks the map (`MAPS` by `level`): longer paths are easier (Easy 37 to 41 squares, Normal 29 to 34, Hard 20 to 24). Each map also comes mirrored, may cross itself (drawn as a bridge), and is saved by `id`, so set `level: 'retired'` instead of deleting or renaming one
- Easter egg game - Red Panda Flappy (games/red-panda-flappy.html)

## Architecture & Structure

**Static Site Architecture:**
- Pure HTML/CSS/JavaScript with no build system or framework dependencies
- Uses Tailwind CSS via CDN for styling
- Feather Icons for iconography

**File Tree:**
```
roodmp.github.io/
├── index.html                  # Resume/CV (default page)
├── about.html                  # Workspace/project browser
├── resources.html              # Resources & links
├── powershell.html             # PowerShell utilities
├── pswindowsupdate.html        # PSWindowsUpdate tool
├── seat-planner.html           # Drag-and-drop seat planner
├── should-i-use-ai.html        # AI decision flowchart
├── agent-workflow-visualizer.html # Agent workflow diagram
├── design-system-v2.html       # Design system preview
├── games/
│   ├── brick-breaker.html      # Brick Breaker game
│   ├── solitaire.html          # Klondike solitaire game
│   ├── red-panda-flappy.html   # Easter egg Flappy Bird clone
│   ├── klotski.html            # Klotski sliding puzzle
│   ├── jezzball.html           # JezzBall wall-building game
│   ├── gravity-run.html        # Gravity Run: Three.js 3D endless runner
│   ├── fuseline.html           # Fuseline: roguelite tower defense
│   ├── bridge-defender.html    # Redirect to fuseline.html (old name)
│   ├── game-kit.js             # Shared game helpers: Web Audio sfx + mute, haptics, viewport/fold detection
│   └── game-kit.css            # Shared canvas-game layout: dvh, safe areas, short-landscape compact mode
├── gravity-run.md              # Gravity Run PRD/dev handoff doc
├── main.js                     # Shared JS: nav, mobile menu, easter egg
├── design-system.css           # CSS custom properties (design tokens)
├── styles.css                  # Additional shared styles
├── assets/
│   └── css/tailwind.css        # Tailwind overrides
├── klotski.md                  # Klotski game PRD/dev handoff doc
├── _config.yml                 # Jekyll/GitHub Pages config
├── AGENTS.md                   # Cross-agent quick reference
└── .github/
    └── workflows/pages.yml     # GitHub Actions deployment
```

**Key Files:**
- `design.md` - Centralized design system documentation (tokens, components, page patterns, conformance rules), read before styling any page
- `index.html` - Resume/CV page (default page per _config.yml)
- `about.html` - About/Workspace page (project browser with board/list views), set as index_page in Jekyll config
- `main.js` - Core JavaScript for navigation, mobile menu, and easter egg functionality
- `design-system.css` - CSS custom properties (colors, typography, spacing) used by design-system-v2.html and newer pages
- `klotski.md` - PRD/dev handoff document for the Klotski sliding puzzle game
- `_config.yml` - Jekyll/GitHub Pages configuration
- `.github/workflows/pages.yml` - GitHub Actions deployment workflow

**Theme:**
- Dark-only design using Tailwind's `class="dark"` on the `<html>` element
- No theme toggle or light mode switching

**Mobile Menu System:**
- Slide-in mobile menu triggered by `.mobile-menu-btn` hamburger button
- Closed via `.mobile-menu-close` button, Escape key, or clicking a nav link
- Uses `.open` class toggle with CSS transitions
- Logic lives in `main.js` (DOMContentLoaded handler)

**Easter Egg System:**
- Konami code and "PANDA" key sequence detection in main.js
- Triggers confetti animation and opens Red Panda Flappy game
- Game is a complete Flappy Bird clone with red panda character

**Navigation:**
- Fixed header with responsive navigation
- Table of contents on resume page with smooth scrolling
- Current page highlighting in navigation

## Development Commands

**Local Development:**
```bash
# Start development server (recommended)
npm run dev

# Alternative commands
npm run serve          # Same as dev
npm run preview        # Uses npx serve instead of Python

# Manual commands (if npm unavailable)
python3 -m http.server 3000
npx serve . -p 3000
```

**Deployment:**
- Automatically deployed to GitHub Pages via Actions on push to main branch
- No build process required - static files served directly
- Live site: https://roodmp.github.io

**Preview Notes:**
- VS Code Live Preview may not load Tailwind CSS properly due to CDN restrictions
- Always use a proper HTTP server for accurate preview
- Local server shows exact deployed appearance

**Dependencies:**
- No npm dependencies: all functionality uses CDN resources (Tailwind, Feather Icons)
- All current functionality uses CDN resources (Tailwind, Feather Icons)

## Code Conventions

**HTML Structure:**
- Semantic HTML5 with proper accessibility attributes
- Responsive design with mobile-first approach
- Uses Tailwind utility classes for styling

**JavaScript:**
- ES6+ features used throughout
- Event-driven architecture for UI interactions
- Modular functions for mobile menu and easter egg features

**CSS:**
- Tailwind utility-first approach
- Custom CSS properties for theme variables
- `design-system.css` defines the canonical design tokens (colors, typography, spacing); reference it when adding new pages that need consistent branding
- Responsive breakpoints and smooth transitions

**Content Management:**
- Direct HTML editing for content updates
- No CMS or content management system
- Manual deployment via git push to main branch

**About Page Project List:**
- The `about.html` page contains a `projects` array in its `<script>` block that drives the board/list views
- When adding a new standalone page or tool to the site, also add a corresponding entry to this `projects` array so it appears in the "Things I Built" workspace
- Each entry needs: `id` (next MR-022 number), `name`, `status`, `type`, `tags`, `description`, `link` (if navigable), and `image` (if available)

**Projects Array Schema:**
```javascript
{
  id: 'MR-022',            // String: sequential ID, next available: MR-022
  name: 'Project Name',    // String: display name
  status: 'shipped',       // 'shipped' | 'in-progress' | 'backlog'
  type: 'tool',            // 'tool' | 'game' | 'app' | 'design' | 'bot' | 'extension'
  tags: ['tag1', 'tag2'],  // String[]: freeform tags for filtering
  description: '...',      // String: short description shown in cards/list
  link: 'page.html',       // String | undefined: relative URL if the project has a page
  image: 'assets/img.png'  // String | undefined: thumbnail path
}
```

## Navigation Maintenance

**Current Architecture:**
- Navigation HTML is duplicated across pages (index.html, about.html, resources.html, powershell.html)
- This maintains simplicity and fast loading for the static site
- Each page contains ~50 lines of identical navigation code

**Navigation Update Checklist:**
When updating navigation items, logos, or mobile menu:
1. Update `index.html` navigation section
2. Update `about.html` navigation section
3. Update `resources.html` navigation section
4. Update `powershell.html` navigation section (has its own nav style)
5. Verify mobile menu opens/closes correctly on all pages
6. Verify responsive behavior across pages

**Current Nav Links (3 items):**
- About (about.html): workspace/project browser
- Resumé (index.html)
- Resources (resources.html)

**Future Componentization Consideration:**
Consider moving to a component-based navigation when:
- Site grows to 10+ pages
- Navigation updates become frequent
- Adding a build system for other reasons
- Team collaboration requires stricter consistency

**Navigation Sections to Keep in Sync:**
- Header navigation (`<header>` with logo and nav links)
- Mobile menu markup (`.mobile-menu` panel with `.mobile-menu-btn` and `.mobile-menu-close`)
- Mobile responsiveness classes
- ARIA accessibility attributes

## How to Add a New Page

1. **Create the HTML file** at the repo root (or in a subdirectory like `games/`). Use an existing page as boilerplate, copy the `<head>` section, Tailwind CDN link, and dark-mode `<html class="dark">` attribute.
2. **Choose the header pattern:**
   - Main pages use the floating header with nav links (see `index.html`).
   - Standalone tools/games use a compact back-arrow header (see `brick-breaker.html`).
3. **Update navigation on the 4 main pages** if adding the page to the top nav bar (see Navigation Update Checklist above). Most tool/game pages do NOT go in the top nav.
4. **Add an entry to the `projects` array** in `about.html` so it appears in the workspace browser. Use the next sequential `MR-###` ID and follow the schema above.
5. **Push to `main`**: GitHub Actions auto-deploys to roodmp.github.io.
## Games: Screen Sizes & Foldables

All games must work on both iPhone Duo displays as well as ordinary phones and desktops. Test at the CSS viewports Safari 27.1 really gives a page (published by WebKit, browser controls showing). They are smaller than the screen sizes in device tables:
- Outer screen: 382x580 portrait, 594x368 landscape
- Inner screen: 669x867 portrait, 951x585 landscape (how it opens), 951x669 when Safari floats its controls over the bottom right corner
- Inner screen, two windows side by side: 385x571

Fuseline is tested at these sizes. The other games were built to earlier estimates and still need a check.

Rules the games follow:
- Size boards from BOTH available width and height (never width breakpoints alone); canvases back-buffer at devicePixelRatio for sharpness.
- Canvas games pick the field shape from the screen: portrait screens get a portrait field (Brick Breaker grows taller, JezzBall swaps to 24x32, Gravity Run widens its FOV) instead of a letterboxed landscape strip.
- Fuseline keeps one logical 8x9 board and draws it the same way up on every screen. Never rotate the map on a fold or rotation; the owner flagged that. The dock sits under the board (tall) or beside it (wide).
- Use `GameKit.onViewportChange` (games/game-kit.js) for re-layout; it reports `major` for fold/unfold/rotation, which auto-pauses action games.
- Short landscape (`orientation: landscape and max-height: 540px`) hides the floating header and bottom tab bar; a `.game-back` link replaces them.
- The owner's Duo shows pages under Safari's floating button strip (right 84px: the outer screen reports 466px wide instead of 382px), most likely through a page-widening add-on such as DuoWide. Those add `padding-right` or `translate` to rows of buttons and panels that reach under the strip, which looks like content snapping left or a stray strip of background. Keep button rows compact and centered so they end before the strip, and avoid needless `overflow: auto` panels. Fuseline has a media query for this size (455 to 480px wide, portrait) that keeps menus, the detail card and the dock out of the strip; add to it when adding UI, and check at 466x678 that nothing tappable passes x=382.
- Pages use `viewport-fit=cover`, so pad with `env(safe-area-inset-*)`.
- Sound goes through `GameKit.sfx` (synthesized, no audio files); `M` or the speaker button mutes, persisted in localStorage.
