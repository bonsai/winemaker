# Debug Plan: Bio-Alchemy Simulator

This plan outlines critical areas to monitor and test following the implementation of complex fermentation reactions and 2x2 element mechanics.

## 1. Fermentation Reaction Logic (4 Yeast + 1 Glucose)
- **Detection Mesh**: Verify that the adjacency check correctly scans all 12 neighboring points around the 2x2 Glucose block.
- **Consumption Integrity**:
    - Ensure exactly 4 yeast elements are consumed.
    - Confirm transformation of Yeast $\rightarrow$ O₂ maintains board parity.
    - Prevent "Double Reaction" bugs using `reactedThisTick`.
- **Space Availability**: Check what happens if a yeast element is in a position where O₂ (which floats) cannot be created.

## 2. Multi-Cell (2x2) Stability
- **IsAnchor Mapping**:
    - Verify that every 2x2 block has exactly one `isAnchor: true` cell (top-left).
    - Check if `findAnchor` accurately recovers the anchor from any of the 4 cells.
- **Fragmentation Prevention**: 
    - Test if swapping a 1x1 element with a piece of a 2x2 block is blocked or handled safely. 
    - *Current implementation limits swaps to 1x1 vs 1x1.*
- **Overwrite Safety**: Ensure `createMultiCell` doesn't leave "dangling" cells of a previous element when overwriting.

## 3. Physics & Spawning
- **Static vs Dynamic**: 
    - Verify that 2x2 elements (Glucose, Alcohol) remain correctly stationary.
    - Check if floating O₂ correctly navigates around static 2x2 blocks.
- **Spawn Collision**: Ensure the top-row spawning logic doesn't attempt to place elements inside a 2x2 block that might be temporarily occupying the top row.

## 4. Win Condition Verification
- **State Lag**: Check if the win screen triggers immediately upon the last reaction or if there's a 1-tick delay.
- **Metric Accuracy**: Verify `HUD` counts match the internal board state precisely.

## 5. UI/UX Polishing
- **Animation Sync**: Ensure `animate-pulse` on Pests doesn't cause performance drops during high-reaction density.
- **Selection Visuals**: Verify the "ring" selection correctly highlights the entire 2x2 block when an anchor is selected.
