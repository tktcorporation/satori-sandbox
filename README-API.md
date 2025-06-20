# Mermaid to Figma SVG Converter API

This library converts Mermaid diagrams to Figma-compatible SVG format, solving common compatibility issues with text rendering, markers, and foreign objects.

## Installation

```bash
npm install mermaid-to-figma-svg
```

## Quick Start

```typescript
import { convertMermaidToFigmaSvg } from 'mermaid-to-figma-svg'

const mermaidCode = `
graph LR
  A[Start] -->|Process| B[Middle]
  B -->|Complete| C[End]
`

const result = await convertMermaidToFigmaSvg(mermaidCode)

if (result.success) {
  console.log(result.svg) // Figma-compatible SVG
  console.log(result.metadata) // Processing metadata
} else {
  console.error(result.error)
}
```

## Basic Usage

### Simple Conversion (Legacy API)

For backward compatibility, you can use the simple API that throws on error:

```typescript
import { convertMermaidToFigmaCompatibleSvg } from 'mermaid-to-figma-svg'

try {
  const svg = await convertMermaidToFigmaCompatibleSvg(mermaidCode)
  // Use the SVG string
} catch (error) {
  console.error('Conversion failed:', error)
}
```

### With Options

```typescript
import { convertMermaidToFigmaSvg } from 'mermaid-to-figma-svg'

const result = await convertMermaidToFigmaSvg(mermaidCode, {
  // Text options
  enableTextWrapping: true,
  defaultNodeFontSize: 14,
  defaultEdgeFontSize: 12,
  nodeTextMaxWidthRatio: 0.8,
  edgeTextMaxWidth: 100,
  
  // SVG cleanup options
  fixNullFills: true,
  removeMarkers: true,
  removeForeignObjects: true,
  
  // Debug options
  debug: false,
  preserveOriginalIds: false,
})
```

## Advanced Usage

### Using the Converter Class

For more control, use the converter class directly:

```typescript
import { MermaidToFigmaConverter } from 'mermaid-to-figma-svg'

// Create a converter instance with default options
const converter = new MermaidToFigmaConverter({
  enableTextWrapping: true,
  defaultNodeFontSize: 16,
})

// Convert multiple diagrams with the same options
const result1 = await converter.convert(mermaidCode1)
const result2 = await converter.convert(mermaidCode2)

// Or override options for a specific conversion
const result3 = await converter.convertWithOptions(mermaidCode3, {
  defaultNodeFontSize: 18,
})
```

### Custom Logger

```typescript
import { MermaidToFigmaConverter, Logger } from 'mermaid-to-figma-svg'

const customLogger: Logger = {
  debug: (msg, data) => console.debug(`[DEBUG] ${msg}`, data),
  info: (msg, data) => console.info(`[INFO] ${msg}`, data),
  warn: (msg, data) => console.warn(`[WARN] ${msg}`, data),
  error: (msg, data) => console.error(`[ERROR] ${msg}`, data),
}

const converter = new MermaidToFigmaConverter(
  { debug: true },
  customLogger
)
```

## Options Reference

### ConversionOptions

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `enableTextWrapping` | boolean | true | Enable automatic text wrapping for long labels |
| `defaultNodeFontSize` | number | 14 | Default font size for node labels |
| `defaultEdgeFontSize` | number | 12 | Default font size for edge labels |
| `nodeTextMaxWidthRatio` | number | 0.8 | Maximum text width as ratio of node width |
| `edgeTextMaxWidth` | number | 100 | Maximum width for edge label text |
| `fixNullFills` | boolean | true | Replace null/none fills with white |
| `removeMarkers` | boolean | true | Remove arrow markers (not supported in Figma) |
| `removeForeignObjects` | boolean | true | Remove foreignObject elements |
| `debug` | boolean | false | Enable debug logging |
| `preserveOriginalIds` | boolean | false | Keep original element IDs |

## Result Types

### Success Result

```typescript
interface SuccessResult {
  success: true
  svg: string
  metadata?: {
    originalDimensions: { width: number; height: number }
    processedTextCount: number
    processedNodeCount: number
    processingTimeMs: number
  }
}
```

### Error Result

```typescript
interface ErrorResult {
  success: false
  error: {
    type: 'INVALID_MERMAID_CODE' | 'SVG_GENERATION_FAILED' | 
          'SVG_PARSING_FAILED' | 'TEXT_EXTRACTION_FAILED' | 
          'UNKNOWN_ERROR'
    message: string
    details?: unknown
  }
}
```

## Utility Functions

For advanced use cases, the library exports utility functions:

```typescript
import {
  wrapText,
  cleanTextContent,
  estimateTextWidth,
  parseTransformString,
} from 'mermaid-to-figma-svg'

// Wrap text to fit within a maximum width
const lines = wrapText('Long text that needs wrapping', 100, 14)

// Clean HTML tags and normalize whitespace
const clean = cleanTextContent('<span>Hello   World</span>')

// Estimate text width
const width = estimateTextWidth('Hello World', 14)

// Parse SVG transform attribute
const transform = parseTransformString('translate(10, 20) scale(2)')
```

## Examples

### Flowchart with Custom Styling

```typescript
const flowchart = `
graph TD
  A[Start Process] -->|Initialize| B{Check Status}
  B -->|Success| C[Continue]
  B -->|Failure| D[Retry]
  D --> B
  C --> E[Complete]
`

const result = await convertMermaidToFigmaSvg(flowchart, {
  defaultNodeFontSize: 16,
  enableTextWrapping: true,
  nodeTextMaxWidthRatio: 0.7,
})
```

### Sequence Diagram

```typescript
const sequence = `
sequenceDiagram
  participant User
  participant API
  participant Database
  
  User->>API: Request Data
  API->>Database: Query
  Database-->>API: Results
  API-->>User: Response
`

const result = await convertMermaidToFigmaSvg(sequence, {
  defaultNodeFontSize: 12,
  defaultEdgeFontSize: 11,
})
```

## Troubleshooting

### Common Issues

1. **Text appears cut off**: Increase `nodeTextMaxWidthRatio` or `edgeTextMaxWidth`
2. **Black rectangles in output**: The `fixNullFills` option should handle this automatically
3. **Missing arrows**: Figma doesn't support SVG markers, so arrows are removed

### Debug Mode

Enable debug mode to see detailed processing information:

```typescript
const result = await convertMermaidToFigmaSvg(mermaidCode, {
  debug: true,
})
```

## License

MIT