import {
  type TextElementInfo,
  type ConversionOptions,
  type Logger,
  silentLogger,
} from '../types/svg.types'
import {
  createTextElement,
  createTspanElement,
  wrapText,
  cleanTextContent,
} from '../utils/svg-utilities'

/**
 * Process text elements and create SVG text with wrapping support
 */
export class TextProcessor {
  constructor(
    private options: ConversionOptions,
    private logger: Logger = silentLogger
  ) {}

  /**
   * Create a wrapped text element
   */
  createWrappedText(info: TextElementInfo): SVGTextElement {
    const { content, position, fontSize, fontFamily, maxWidth } = info
    const cleanedContent = cleanTextContent(content)
    
    // Create base text element
    const textElement = createTextElement('', position.x, position.y, {
      'font-size': fontSize,
      'font-family': fontFamily,
      fill: '#000000',
    })
    
    // Handle text wrapping if enabled and maxWidth is provided
    if (this.options.enableTextWrapping && maxWidth) {
      const lines = wrapText(cleanedContent, maxWidth, fontSize)
      
      if (lines.length === 1) {
        // Single line - just set the content
        textElement.textContent = lines[0]
      } else {
        // Multiple lines - use tspan elements
        const lineHeight = fontSize * 1.2
        const totalHeight = lines.length * lineHeight
        const startY = -totalHeight / 2 + lineHeight / 2
        
        lines.forEach((line, index) => {
          const tspan = createTspanElement(line, {
            x: position.x,
            dy: index === 0 ? startY : lineHeight,
          })
          textElement.appendChild(tspan)
        })
      }
    } else {
      // No wrapping - just set the content
      textElement.textContent = cleanedContent
    }
    
    this.logger.debug('Created text element', {
      content: cleanedContent,
      position,
      fontSize,
      wrapped: this.options.enableTextWrapping && maxWidth,
    })
    
    return textElement
  }

  /**
   * Extract text info from a foreignObject element
   */
  extractFromForeignObject(
    fo: Element,
    position: { x: number; y: number },
    isEdgeLabel: boolean
  ): TextElementInfo | null {
    try {
      // Look for label spans
      const selector = isEdgeLabel ? '.edgeLabel' : '.nodeLabel'
      const span = fo.querySelector(selector)
      
      if (!span?.textContent) {
        this.logger.debug(`No ${selector} found in foreignObject`)
        return null
      }
      
      const content = cleanTextContent(span.textContent)
      if (!content) {
        this.logger.debug('Empty text content after cleaning')
        return null
      }
      
      // Determine font size and max width
      const fontSize = isEdgeLabel 
        ? this.options.defaultEdgeFontSize 
        : this.options.defaultNodeFontSize
      
      const maxWidth = isEdgeLabel
        ? this.options.edgeTextMaxWidth
        : undefined // Node width will be calculated elsewhere
      
      return {
        content,
        position,
        fontSize,
        fontFamily: 'Arial, sans-serif',
        isEdgeLabel,
        isNodeLabel: !isEdgeLabel,
        maxWidth,
      }
    } catch (error) {
      this.logger.error('Failed to extract from foreignObject', error)
      return null
    }
  }

  /**
   * Extract text info from an SVG text element
   */
  extractFromTextElement(
    textEl: Element,
    position: { x: number; y: number },
    isEdgeLabel: boolean
  ): TextElementInfo | null {
    try {
      const content = cleanTextContent(textEl.textContent || '')
      if (!content) {
        this.logger.debug('Empty text content in text element')
        return null
      }
      
      // Get font size from element or use default
      const fontSizeAttr = textEl.getAttribute('font-size')
      const fontSize = fontSizeAttr 
        ? parseFloat(fontSizeAttr) 
        : (isEdgeLabel 
            ? this.options.defaultEdgeFontSize 
            : this.options.defaultNodeFontSize)
      
      const maxWidth = isEdgeLabel
        ? this.options.edgeTextMaxWidth
        : undefined
      
      return {
        content,
        position,
        fontSize,
        fontFamily: textEl.getAttribute('font-family') || 'Arial, sans-serif',
        isEdgeLabel,
        isNodeLabel: !isEdgeLabel,
        maxWidth,
      }
    } catch (error) {
      this.logger.error('Failed to extract from text element', error)
      return null
    }
  }
}