// Main public API for the Mermaid to Figma SVG converter

// ==================== Main Converter ====================
export {
  MermaidToFigmaConverter,
  convertMermaidToFigmaSvg,
  convertMermaidToFigmaCompatibleSvg,
} from './converters/mermaid-to-figma-converter'

// ==================== Types ====================
export type {
  // Main types
  ConversionOptions,
  ConversionResult,
  SuccessResult,
  ErrorResult,
  ErrorType,
  
  // SVG types
  SvgTransform,
  SvgPosition,
  SvgDimension,
  SvgBounds,
  
  // Text types
  TextElementInfo,
  TextContent,
  
  // Utility types
  Logger,
} from './types/svg.types'

// ==================== Utilities (for advanced users) ====================
export {
  // SVG utilities
  safeGetNumericAttribute,
  safeExtractPosition,
  safeExtractDimensions,
  safeExtractTransform,
  parseTransformString,
  getAccumulatedPosition,
  createSvgElement,
  createTextElement,
  
  // Text utilities
  wrapText,
  cleanTextContent,
  estimateTextWidth,
} from './utils/svg-utilities'

// ==================== Loggers ====================
export {
  defaultLogger,
  silentLogger,
} from './types/svg.types'

// ==================== Mermaid utilities (if needed) ====================
export {
  initializeMermaid,
  renderMermaidToSvg,
  mermaidExamples,
} from './mermaidToSvg'