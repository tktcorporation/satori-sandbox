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

### Dependencies Note

- **Mermaid 11.7.0**: Large dependency (multiple MB), uses dynamic imports
- **Satori 0.10.0**: JSX-to-SVG conversion (used in experimental modes)
- All core functionality works without network dependencies