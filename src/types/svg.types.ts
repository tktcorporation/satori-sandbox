import { z } from 'zod'

// ==================== Base SVG Types ====================

// SVG Transform type
export const SvgTransformSchema = z.object({
  translateX: z.number().default(0),
  translateY: z.number().default(0),
  scaleX: z.number().default(1),
  scaleY: z.number().default(1),
  rotate: z.number().default(0),
})
export type SvgTransform = z.infer<typeof SvgTransformSchema>

// SVG Position type
export const SvgPositionSchema = z.object({
  x: z.number().default(0),
  y: z.number().default(0),
})
export type SvgPosition = z.infer<typeof SvgPositionSchema>

// SVG Dimensions type
export const SvgDimensionSchema = z.object({
  width: z.number().min(0).default(100),
  height: z.number().min(0).default(50),
})
export type SvgDimension = z.infer<typeof SvgDimensionSchema>

// SVG Rectangle bounds
export const SvgBoundsSchema = SvgPositionSchema.merge(SvgDimensionSchema)
export type SvgBounds = z.infer<typeof SvgBoundsSchema>

// ==================== Mermaid-specific Types ====================

// Text content type
export const TextContentSchema = z.string().trim().min(1)
export type TextContent = z.infer<typeof TextContentSchema>

// Node types in Mermaid diagrams
export const MermaidNodeTypeSchema = z.enum([
  'rect',
  'circle',
  'ellipse',
  'diamond',
  'hexagon',
  'parallelogram',
  'stadium',
  'cylinder',
  'cloud',
  'default',
])
export type MermaidNodeType = z.infer<typeof MermaidNodeTypeSchema>

// Text element info
export const TextElementInfoSchema = z.object({
  content: TextContentSchema,
  position: SvgPositionSchema,
  fontSize: z.number().positive().default(14),
  fontFamily: z.string().default('Arial, sans-serif'),
  isEdgeLabel: z.boolean().default(false),
  isNodeLabel: z.boolean().default(false),
  maxWidth: z.number().positive().optional(),
})
export type TextElementInfo = z.infer<typeof TextElementInfoSchema>

// Mermaid element group
export const MermaidElementGroupSchema = z.object({
  element: z.instanceof(Element),
  id: z.string().nullable(),
  class: z.string().nullable(),
  transform: SvgTransformSchema.optional(),
})
export type MermaidElementGroup = z.infer<typeof MermaidElementGroupSchema>

// ==================== Processing Options ====================

export const ConversionOptionsSchema = z.object({
  // Text processing options
  enableTextWrapping: z.boolean().default(true),
  defaultNodeFontSize: z.number().positive().default(14),
  defaultEdgeFontSize: z.number().positive().default(12),
  nodeTextMaxWidthRatio: z.number().min(0).max(1).default(0.8),
  edgeTextMaxWidth: z.number().positive().default(100),
  
  // SVG processing options
  fixNullFills: z.boolean().default(true),
  removeMarkers: z.boolean().default(true),
  removeForeignObjects: z.boolean().default(true),
  
  // Layout adjustment options
  autoAdjustEdgeLabels: z.boolean().default(true),
  
  // Debug options
  debug: z.boolean().default(false),
  preserveOriginalIds: z.boolean().default(false),
})
export type ConversionOptions = z.infer<typeof ConversionOptionsSchema>

// ==================== Result Types ====================

// Success result
export const SuccessResultSchema = z.object({
  success: z.literal(true),
  svg: z.string(),
  metadata: z.object({
    originalDimensions: SvgDimensionSchema,
    processedTextCount: z.number(),
    processedNodeCount: z.number(),
    processingTimeMs: z.number(),
  }).optional(),
})
export type SuccessResult = z.infer<typeof SuccessResultSchema>

// Error types
export const ErrorTypeSchema = z.enum([
  'INVALID_MERMAID_CODE',
  'SVG_GENERATION_FAILED', 
  'SVG_PARSING_FAILED',
  'TEXT_EXTRACTION_FAILED',
  'UNKNOWN_ERROR',
])
export type ErrorType = z.infer<typeof ErrorTypeSchema>

// Error result
export const ErrorResultSchema = z.object({
  success: z.literal(false),
  error: z.object({
    type: ErrorTypeSchema,
    message: z.string(),
    details: z.unknown().optional(),
  }),
})
export type ErrorResult = z.infer<typeof ErrorResultSchema>

// Combined result type
export const ConversionResultSchema = z.discriminatedUnion('success', [
  SuccessResultSchema,
  ErrorResultSchema,
])
export type ConversionResult = z.infer<typeof ConversionResultSchema>

// ==================== Utility Types ====================

// Logger interface
export interface Logger {
  debug: (message: string, data?: unknown) => void
  info: (message: string, data?: unknown) => void
  warn: (message: string, data?: unknown) => void
  error: (message: string, data?: unknown) => void
}

// Default logger (console)
export const defaultLogger: Logger = {
  debug: (msg, data) => console.log(msg, data),
  info: (msg, data) => console.log(msg, data),
  warn: (msg, data) => console.warn(msg, data),
  error: (msg, data) => console.error(msg, data),
}

// Silent logger (no output)
export const silentLogger: Logger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
}