// Legacy compatibility wrapper
// This file maintains backward compatibility with the existing codebase
// All the actual implementation has been moved to the new modular structure

export { convertMermaidToFigmaCompatibleSvg } from './converters/mermaid-to-figma-converter'

// Re-export the main converter for advanced usage
export { MermaidToFigmaConverter } from './converters/mermaid-to-figma-converter'

// Re-export types for consumers who might need them
export type {
  ConversionOptions,
  ConversionResult,
  TextElementInfo,
} from './types/svg.types'