# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

**Core Development**:
- `npm run dev` - Start development server (auto-opens browser, hot reload enabled)
- `npm run build` - Production build
- `npm run preview` - Preview production build

**Code Quality**:
- `npm run lint` - Run Biome linter
- `npm run format` - Format code with Biome
- `npm run check` - Combined lint and format check
- `npm run typecheck` - TypeScript type checking

**Note**: This project uses Biome (not ESLint/Prettier) for all code quality tools.

## Architecture Overview

This is a **Mermaid to Figma SVG Converter** that solves SVG compatibility issues between Mermaid.js output and design tools (Figma, Mac Preview). The app provides 4 different conversion strategies in a single interface.

### Core Conversion Pipeline

```
Mermaid Code → Mermaid.js → Raw SVG → Processing Mode → Compatible SVG
```

**Key Modules**:
- `mermaidToSvg.ts` - Mermaid initialization with optimized settings (theme, htmlLabels: false)
- `mermaidToFigmaSvg.ts` - **Recommended mode**: Complete SVG reconstruction element-by-element
- `mermaidToSatoriElements.tsx` - Placeholder for Satori-based text positioning (currently uses Figma mode)
- `debugMermaid.ts` - SVG structure analysis utilities

### Processing Modes

1. **Figma Mode (推奨)**: Rebuilds SVG from scratch, removes incompatible elements (`foreignObject`, `marker`)
2. **Hybrid (Satori) Mode**: Currently a placeholder - uses Figma mode internally
3. **Raw Mode (Debug)**: Debugging - shows original Mermaid output

### Critical Compatibility Issues Addressed

**Figma Limitations**:
- No `foreignObject` support (Mermaid's HTML labels)
- No `marker` elements (arrows)
- No embedded images/data URLs

**Mac Preview Issues**:
- Background `rect` elements with `fill: null` cause black-fill rendering
- Complex CSS dependencies not properly resolved

### Configuration Details

**Mermaid Initialization** (`mermaidToSvg.ts`):
- `htmlLabels: false` - Forces SVG text instead of HTML in foreignObject
- `theme: 'base'` with 40+ text color variables set to `#000000`
- All diagram types configured for maximum compatibility

**TypeScript Setup**:
- ES2020 target, strict mode enabled
- React JSX with bundler module resolution
- Separate config for Vite files (`tsconfig.node.json`)

**Build Tools**:
- Vite 5 with React plugin
- Biome for linting (2-space indent, 100 char width, strict rules)
- No test framework currently configured

### State Management

App state is managed in `App.tsx` with local useState:
- `selectedTemplate` - Current template type
- `mermaidCode` - User input Mermaid syntax
- `mermaidMode` - Selected processing mode
- `svg` - Generated SVG string for preview

### Debugging Approach

Use browser console logs from `debugMermaid.ts` to analyze SVG structure:
- Background element analysis
- Text element fill attributes
- ForeignObject detection
- SVG dimension information

The codebase includes comprehensive logging for troubleshooting SVG compatibility issues.

**Mermaid Source Code Investigation**:
- The project includes Mermaid.js as a git submodule in `mermaid-source/`
- For deep debugging of SVG generation issues, examine Mermaid's source code:
  - `/packages/mermaid/src/rendering-util/createText.ts` - Text creation logic
  - `/packages/mermaid/src/themes/` - Theme definitions and text colors
  - `/packages/mermaid/src/diagrams/*/styles.ts` - Diagram-specific styling
  - `/packages/mermaid/src/diagrams/*/svgDraw.js` - SVG drawing implementations
- Understanding Mermaid's internal structure is crucial for solving complex compatibility issues
- The submodule helps identify why certain elements (like text in shapes) may not render correctly

## Figma SVG Compatibility Findings

**IMPORTANT**: When working on Figma-compatible SVG generation, record any critical discoveries here for future reference.

### Text Rendering Issues and Solutions

**Issue Pattern**: Text in Mermaid shapes often disappears or renders incorrectly in Figma
- **Root Cause**: `foreignObject` elements used by Mermaid are not supported by Figma
- **Solution**: Extract text content and convert to native SVG `<text>` elements with proper positioning

**Position Calculation Method**:
```typescript
// Enhanced position calculation with matrix support and detailed logging
function extractPosition(element: Element): { x: number, y: number } {
  // 1. Check element's x/y attributes first
  // 2. Walk up DOM tree to accumulate transform translations
  // 3. Parse both translate() and matrix() transforms
  // 4. Stop at SVG root to avoid over-calculation
  // 5. Include detailed console logging for debugging
}
```

**Dual Strategy Text Positioning**:
- **Strategy 1**: Use existing text elements with their exact positions and original font sizes
- **Strategy 2**: If no text elements found, center text in the node's rect boundaries
- **Benefits**: Handles both traditional SVG text and foreignObject-based text consistently

**Critical Position Calculation Fix**:
- **Issue**: Text appearing at shape's top-left corner instead of center
- **Root Cause**: Element's x/y attributes were overriding parent transforms instead of adding to them
- **Solution**: Accumulate parent transforms first, then ADD element's own x/y coordinates
- **Implementation**: Process transforms in correct order: parent transforms → element position → center offset

**Automatic Text Wrapping Feature**:
- **Problem**: Long text overflows shape boundaries in Figma
- **Solution**: Automatic text wrapping using `<tspan>` elements for multi-line text
- **Features**:
  - Dynamic width calculation based on shape size (80% of rect width)
  - Smart word wrapping with fallback to character breaking for long words
  - HTML tag cleaning (`<br>`, other tags) and whitespace normalization
  - Vertical centering of multi-line text blocks
  - Font-size aware character width estimation
- **Implementation**: `createWrappedText()` function with configurable max width

**Edge Label Duplication Fix**:
- **Problem**: Edge labels (e.g., `-->|ライン上のテキスト|`) appearing twice in Figma output
- **Root Cause**: Mermaid generates both `foreignObject` and `text` elements for edge labels, both being processed
- **Solution**: Dedicated edge label processing with improved deduplication
- **Key Features**:
  - Separate `createTextFromEdgeGroup()` function for edge label handling
  - Skip `foreignObject` elements inside edge label groups during general processing
  - Normalized text content comparison using `normalizeTextContent()` function
  - Three-strategy approach: foreignObject → text elements → general content
  - Smaller font size (12px) and width (100px) for edge labels
- **Text Normalization**: Removes HTML tags, normalizes whitespace for accurate duplicate detection

**Structured Text Processing Based on Mermaid's Architecture**:
- **Problem**: Position-based duplicate detection was unreliable and error-prone
- **Solution**: Structured processing based on Mermaid's source code analysis and class hierarchy
- **Key Insights from Mermaid Source**:
  - `createText()` function uses `htmlLabels` config to choose between foreignObject (HTML) vs SVG text
  - Node labels: `span.nodeLabel` inside foreignObject or text elements in `g.node` groups
  - Edge labels: `span.edgeLabel` inside foreignObject within `g.edgeLabel > g.label` hierarchy
  - **Critical**: `g.label` has `transform: translate(-width/2, -height/2)` for centering (line 70 in edges.js)
  - Class-based identification prevents guesswork about element relationships
- **Implementation**:
  - `processTextElementsStructured()`: Main orchestrator with 3-phase processing
  - Phase 1: Process all `g.node` groups, priority to foreignObject→text fallback
  - Phase 2: Process all `g.edgeLabel` groups with nested `g.label` structure awareness  
  - Phase 3: Handle orphaned text elements not belonging to specific groups
  - `createTextFromForeignObject()`: Extracts text from HTML labels with proper positioning
  - `createTextFromSvgText()`: Processes existing SVG text elements
- **Edge Label Position Fix**:
  - **Issue**: Edge labels appearing at top-left instead of center
  - **Root Cause**: Not accounting for Mermaid's centering transform on `g.label`
  - **Solution**: For edge labels, use `g.edgeLabel` transform + foreignObject position directly
  - **Key**: Don't accumulate transforms through `g.label` as it has a centering offset
- **Benefits**:
  - Eliminates duplicate text issues by understanding Mermaid's generation logic
  - Stable, predictable processing based on DOM structure rather than spatial relationships
  - Respects Mermaid's design patterns for different text types (node vs edge labels)
  - Each group processes exactly one text element, preventing multiplicity
  - Accurate positioning for both node and edge labels

**Legacy Approaches (Replaced)**:
- ❌ Position-based duplicate detection (unreliable, distance calculations error-prone)
- ❌ Manual text extraction from foreignObject elements (missed Mermaid's structure)
- ❌ Complex nested processing with Set<string> tracking (caused inconsistent behavior)
- ❌ Spatial proximity algorithms for duplicate detection (position-dependent and fragile)

**Type-Safe Implementation with Zod**:
- **Problem**: Unsafe DOM manipulation with assumptions about element structure and attributes
- **Solution**: Runtime validation using Zod schemas for all SVG attributes and DOM structures
- **Key Schemas**:
  - `OptionalNumericAttributeSchema`: Safe parsing of numeric attributes with fallback to 0
  - `SvgPositionSchema`: Validates x/y coordinates
  - `SvgDimensionSchema`: Validates width/height with sensible defaults
  - `TransformSchema`: Parses both translate() and matrix() transforms safely
  - `TextContentSchema`: Ensures non-empty text content
- **Safe Helper Functions**:
  - `safeGetNumericAttribute()`: Returns number with default value on parse failure
  - `safeExtractPosition()`: Always returns valid {x, y} coordinates
  - `safeExtractDimensions()`: Always returns valid {width, height} with defaults
  - `safeExtractTransform()`: Safely parses transform attributes
- **Benefits**:
  - No more unchecked `getAttribute()` calls that could return null
  - No more `parseFloat()` that could return NaN
  - Graceful handling of missing or malformed attributes
  - Clear error messages when validation fails
  - Type-safe data flow throughout the conversion process

**Edge Label TD Layout Fix**:
- **Problem**: In TD (top-down) layouts, Mermaid's dagre assigns the same X coordinate to multiple edge labels
- **Root Cause**: Dagre positions edge labels at the midpoint of vertical edges, resulting in same X value
- **Solution**: Automatic edge label adjustment using `EdgeLabelLayoutAdjuster`
- **Features**:
  - Detects TD layout by analyzing edge paths (vertical vs horizontal)
  - Groups edge labels with similar X coordinates (within 5px threshold)
  - Applies staggered horizontal positioning to prevent overlaps
  - Even indices shift left, odd indices shift right from center
  - Configurable via `autoAdjustEdgeLabels` option (default: true)
- **Implementation**: Processes after text extraction, before rendering final SVG
- **Subgraph Support**: Fixed to handle edge labels inside subgraphs - adjusts ALL edge labels that share the same X coordinate, not just those close together vertically

**Current Implementation Status**:
- ✅ Fully structured processing based on Mermaid's DOM hierarchy
- ✅ Class-based element identification (`nodeLabel`, `edgeLabel`, `g.node`, `g.edgeLabel`)
- ✅ Predictable, single-text-per-group processing
- ✅ Automatic text wrapping with shape-size awareness
- ✅ Robust handling of both HTML labels (foreignObject) and SVG labels (text elements)
- ✅ Proper Z-order: shapes first, then text on top
- ✅ Type-safe attribute parsing and validation with Zod
- ✅ Graceful error handling for malformed SVG structures
- ✅ Alternative Satori-based text positioning for improved accuracy
- ✅ Automatic edge label adjustment for TD layouts to prevent overlapping

**Satori Integration for Text Positioning (Placeholder)**:
- **Problem**: Edge labels still appearing slightly above correct position despite structural fixes
- **Current Status**: Hybrid mode currently returns the Figma-compatible SVG as a placeholder
- **Implementation**: `mermaidToSatoriElements.tsx` with `convertMermaidWithSvgFallback` function
- **Why Placeholder**: 
  - Satori cannot render SVG paths (needed for edges/arrows)
  - Cannot use `dangerouslySetInnerHTML` to embed background SVG
  - Rendering shapes as divs loses important SVG features
- **Potential Future Approach**:
  1. Generate Figma-compatible SVG for shapes and edges
  2. Extract and remove all text elements
  3. Use Satori to render text with perfect positioning
  4. Manually combine SVG shapes with Satori text overlay
  5. Would require post-processing to merge two separate SVGs
- **Satori Constraints Discovered**:
  - Cannot use `dangerouslySetInnerHTML` - must render elements directly
  - Requires explicit `display: 'flex'` on ALL containers (even with absolutely positioned children)
  - Cannot use React.Fragment - must render elements directly
  - All styles must be inline objects, no className support
  - Very strict about display property - any div with children must have `display: 'flex'`
  - No direct SVG path support - can only render basic shapes as divs

### Dependencies Note

- **Mermaid 11.7.0**: Large dependency (multiple MB), uses dynamic imports
- **Satori 0.10.0**: JSX-to-SVG conversion (used in experimental modes)
- All core functionality works without network dependencies