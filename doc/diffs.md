# Bio-Alchemy Simulator - Development Diffs

This document tracks significant changes and improvements made to the project during the development process.

## [2026-01-05] Phase 1: Foundation & UI Refinement

### Added
- **RuleOverlay (Alchemy Manual)**: A persistent, glassmorphism-style HUD element in the bottom-left that provides quick reference for chemical reactions.
- **doc/ Directory**: Organized all project documentation including specifications, debug plans, and implementation roadmaps.
- **Static Assets**: Generated `index.js` via `esbuild` to support direct browser execution without complex build chains.

### Changed
- **Grid Styling**: Lines converted from vague `gap-px` to explicit `border-solid border-[1px] border-white/10` for a sharper, more technical look.
- **Fermentation Logic**: Upgraded reaction requirement from 1-to-1 to a more strategic **4 Yeast + 1 Glucose** requirement.
- **HUD Consolidation**: Merged "Board Status" and "Element Counts" into a single, unified "Simulation Status" panel for better data density.
- **Product Output**: Fermentation now correctly releases **4 Oxygen (O₂)** molecules, adding a biological cycle to the board state.
- **Layout**: Shifted from a simple center-aligned layout to a responsive, side-by-side flex layout that supports the new `RuleOverlay`.

### Fixed
- **Vite/React Resolve Issues**: Resolved dependency resolution errors in the browser by configuring explicit import maps and pre-bundling logic.
- **2x2 Alignment**: Improved `findAnchor` and `createMultiCell` logic to ensure large molecules (Glucose/Alcohol) maintain structural integrity during physics ticks.

## [Initial State]
- Basic React/Tailwind boilerplate.
- Simple 1x1 element swapping.
- Incomplete reaction logic.
