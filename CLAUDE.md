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
- `mermaidDirectSvg.ts` - Enhanced mode with foreignObject conversion and scaling
- `simpleMermaidFix.ts` - CSS-based fixes with !important rules
- `debugMermaid.ts` - SVG structure analysis utilities

### Processing Modes

1. **Figma Mode**: Rebuilds SVG from scratch, removes incompatible elements (`foreignObject`, `marker`)
2. **Enhanced Mode**: Converts problematic elements, applies scaling and cleanup
3. **Simple Mode**: CSS-based text visibility fixes
4. **Raw Mode**: Debugging - shows original Mermaid output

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

**Position-Aware Duplicate Detection**:
- **Problem**: Over-aggressive deduplication causing text to disappear or appear inconsistently
- **Solution**: Position-based duplicate tracking using `Map<string, {x, y, count}>` instead of simple `Set<string>`
- **Key Features**:
  - Same text allowed if positioned > 30px apart (configurable `MIN_DISTANCE`)
  - Tracks text position and occurrence count for debugging
  - Separate deduplication logic: `isTextDuplicate()` and `addProcessedText()` functions
  - Less aggressive text normalization (preserves case and special characters)
- **Benefits**: Resolves erratic display behavior while maintaining genuine duplicate prevention

**Text Deduplication Strategy**:
- Use `Set<string>` to track processed text content
- Process node groups first, then other elements
- Prevents duplicate text rendering that occurs with naive extraction

**Critical Function Signature Fix**:
- `processElement(source, target, processedTexts)` - Must pass processedTexts to all recursive calls
- Forgetting this parameter causes text extraction to break

**SVG Rendering Order Issue**:
- **Problem**: Text renders behind shapes when shapes are processed after text
- **Solution**: Process visual elements (rect, path, circle) first, then text elements last
- **Implementation**: `processElement()` first, then `createTextFromNodeGroup()` ensures text appears on top

### Dependencies Note

- **Mermaid 11.7.0**: Large dependency (multiple MB), uses dynamic imports
- **Satori 0.10.0**: JSX-to-SVG conversion (used in experimental modes)
- All core functionality works without network dependencies