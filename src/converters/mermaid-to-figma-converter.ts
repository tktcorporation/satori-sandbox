import { renderMermaidToSvg } from '../mermaidToSvg'
import {
  type ConversionOptions,
  type ConversionResult,
  ConversionOptionsSchema,
  type Logger,
  defaultLogger,
  silentLogger,
} from '../types/svg.types'
import { MermaidElementProcessor } from './mermaid-element-processor'
import { TextProcessor } from './text-processor'
import { EdgeLabelLayoutAdjuster } from '../utils/edge-label-layout-adjuster'
import { type TextElementInfo } from '../types/svg.types'

/**
 * Main converter class for Mermaid to Figma-compatible SVG
 */
export class MermaidToFigmaConverter {
  private options: ConversionOptions
  private logger: Logger
  
  constructor(options?: Partial<ConversionOptions>, logger?: Logger) {
    // Validate and merge options with defaults
    this.options = ConversionOptionsSchema.parse(options || {})
    this.logger = logger || (this.options.debug ? defaultLogger : silentLogger)
  }

  /**
   * Convert Mermaid code to Figma-compatible SVG
   */
  async convert(mermaidCode: string): Promise<ConversionResult> {
    const startTime = performance.now()
    
    try {
      // Step 1: Validate input
      if (!mermaidCode || typeof mermaidCode !== 'string') {
        return {
          success: false,
          error: {
            type: 'INVALID_MERMAID_CODE',
            message: 'Mermaid code must be a non-empty string',
          },
        }
      }
      
      // Step 2: Generate Mermaid SVG
      this.logger.info('Generating Mermaid SVG...')
      let mermaidSvg: string
      
      try {
        mermaidSvg = await renderMermaidToSvg(
          mermaidCode,
          this.options.preserveOriginalIds ? undefined : `mermaid-${Date.now()}`
        )
      } catch (error) {
        return {
          success: false,
          error: {
            type: 'SVG_GENERATION_FAILED',
            message: 'Failed to generate SVG from Mermaid code',
            details: error,
          },
        }
      }
      
      // Step 3: Parse SVG
      this.logger.info('Parsing generated SVG...')
      const parser = new DOMParser()
      const doc = parser.parseFromString(mermaidSvg, 'image/svg+xml')
      const svg = doc.querySelector('svg')
      
      if (!svg) {
        return {
          success: false,
          error: {
            type: 'SVG_PARSING_FAILED',
            message: 'Failed to parse generated SVG',
          },
        }
      }
      
      // Get original dimensions
      const originalWidth = parseFloat(svg.getAttribute('width') || '800')
      const originalHeight = parseFloat(svg.getAttribute('height') || '600')
      
      // Step 4: Process elements
      this.logger.info('Processing SVG elements...')
      const processor = new MermaidElementProcessor(this.options, this.logger)
      
      // Extract text information
      let textInfoList: TextElementInfo[]
      try {
        textInfoList = processor.processAllTextElements(svg)
        
        // Debug: Log extracted text positions
        if (this.options.debug) {
          this.logger.info(`Extracted ${textInfoList.length} text elements`)
          textInfoList.forEach((info, index) => {
            this.logger.debug(`Text ${index + 1}:`, {
              content: info.content,
              position: info.position,
              isEdgeLabel: info.isEdgeLabel,
              isNodeLabel: info.isNodeLabel
            })
          })
        }
        
        // Detect if using TD layout and adjust edge labels if needed
        if (this.options.autoAdjustEdgeLabels) {
          const isTDLayout = EdgeLabelLayoutAdjuster.detectTDLayout(svg)
          if (isTDLayout) {
            this.logger.info('Detected TD layout, adjusting edge label positions...')
            const adjuster = new EdgeLabelLayoutAdjuster(this.logger)
            textInfoList = adjuster.adjustEdgeLabelPositions(textInfoList)
          }
        }
      } catch (error) {
        return {
          success: false,
          error: {
            type: 'TEXT_EXTRACTION_FAILED',
            message: 'Failed to extract text from SVG',
            details: error,
          },
        }
      }
      
      // Clean up the SVG
      processor.cleanupSvg(svg)
      
      // Step 5: Add processed text back
      this.logger.info('Adding processed text elements...')
      const textProcessor = new TextProcessor(this.options, this.logger)
      let processedTextCount = 0
      
      for (const textInfo of textInfoList) {
        const textElement = textProcessor.createWrappedText(textInfo)
        svg.appendChild(textElement)
        processedTextCount++
      }
      
      // Step 6: Generate final SVG string
      const resultSvg = new XMLSerializer().serializeToString(svg)
      const processingTime = performance.now() - startTime
      
      this.logger.info(`Conversion completed in ${processingTime.toFixed(2)}ms`)
      
      return {
        success: true,
        svg: resultSvg,
        metadata: {
          originalDimensions: { width: originalWidth, height: originalHeight },
          processedTextCount,
          processedNodeCount: textInfoList.filter(t => t.isNodeLabel).length,
          processingTimeMs: processingTime,
        },
      }
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'UNKNOWN_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error occurred',
          details: error,
        },
      }
    }
  }

  /**
   * Convert with custom options for this call only
   */
  async convertWithOptions(
    mermaidCode: string,
    options: Partial<ConversionOptions>
  ): Promise<ConversionResult> {
    const originalOptions = this.options
    this.options = ConversionOptionsSchema.parse({ ...this.options, ...options })
    
    try {
      return await this.convert(mermaidCode)
    } finally {
      this.options = originalOptions
    }
  }

  /**
   * Get current options
   */
  getOptions(): ConversionOptions {
    return { ...this.options }
  }

  /**
   * Update options
   */
  updateOptions(options: Partial<ConversionOptions>): void {
    this.options = ConversionOptionsSchema.parse({ ...this.options, ...options })
  }
}

// ==================== Convenience Functions ====================

/**
 * Convert Mermaid code to Figma-compatible SVG with default options
 */
export async function convertMermaidToFigmaSvg(
  mermaidCode: string,
  options?: Partial<ConversionOptions>
): Promise<ConversionResult> {
  const converter = new MermaidToFigmaConverter(options)
  return converter.convert(mermaidCode)
}

/**
 * Legacy compatibility function - returns SVG string directly
 */
export async function convertMermaidToFigmaCompatibleSvg(
  mermaidCode: string
): Promise<string> {
  const result = await convertMermaidToFigmaSvg(mermaidCode)
  
  if (result.success) {
    return result.svg
  } else {
    throw new Error(`Conversion failed: ${result.error.message}`)
  }
}