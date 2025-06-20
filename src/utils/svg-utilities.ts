import {
  SvgTransform,
  SvgTransformSchema,
  SvgPosition,
  SvgPositionSchema,
  SvgDimension,
  SvgDimensionSchema,
  Logger,
} from '../types/svg.types'

// ==================== Safe Attribute Parsing ====================

/**
 * Safely parse a numeric attribute from an element
 */
export function safeGetNumericAttribute(
  element: Element,
  attribute: string,
  defaultValue = 0
): number {
  try {
    const value = element.getAttribute(attribute)
    if (!value) return defaultValue
    const parsed = parseFloat(value)
    return isNaN(parsed) ? defaultValue : parsed
  } catch {
    return defaultValue
  }
}

/**
 * Safely extract position (x, y) from an element
 */
export function safeExtractPosition(element: Element): SvgPosition {
  return SvgPositionSchema.parse({
    x: safeGetNumericAttribute(element, 'x'),
    y: safeGetNumericAttribute(element, 'y'),
  })
}

/**
 * Safely extract dimensions (width, height) from an element
 */
export function safeExtractDimensions(element: Element): SvgDimension {
  return SvgDimensionSchema.parse({
    width: safeGetNumericAttribute(element, 'width', 100),
    height: safeGetNumericAttribute(element, 'height', 50),
  })
}

// ==================== Transform Parsing ====================

/**
 * Parse transform string to extract transformations
 */
export function parseTransformString(transform: string): SvgTransform {
  const result = SvgTransformSchema.parse({})
  
  // Parse translate
  const translateMatch = transform.match(/translate\(([^,)]+)(?:,([^)]+))?\)/)
  if (translateMatch) {
    result.translateX = parseFloat(translateMatch[1]) || 0
    result.translateY = parseFloat(translateMatch[2] || '0') || 0
  }
  
  // Parse matrix (simplified - just extract translation)
  const matrixMatch = transform.match(/matrix\(([^,]+),([^,]+),([^,]+),([^,]+),([^,]+),([^)]+)\)/)
  if (matrixMatch) {
    result.translateX = parseFloat(matrixMatch[5]) || 0
    result.translateY = parseFloat(matrixMatch[6]) || 0
  }
  
  // Parse scale
  const scaleMatch = transform.match(/scale\(([^,)]+)(?:,([^)]+))?\)/)
  if (scaleMatch) {
    result.scaleX = parseFloat(scaleMatch[1]) || 1
    result.scaleY = parseFloat(scaleMatch[2] || scaleMatch[1]) || 1
  }
  
  // Parse rotate
  const rotateMatch = transform.match(/rotate\(([^)]+)\)/)
  if (rotateMatch) {
    result.rotate = parseFloat(rotateMatch[1]) || 0
  }
  
  return result
}

/**
 * Safely extract transform from an element
 */
export function safeExtractTransform(element: Element): SvgTransform {
  const transformAttr = element.getAttribute('transform')
  if (!transformAttr) {
    return SvgTransformSchema.parse({})
  }
  return parseTransformString(transformAttr)
}

// ==================== Position Calculation ====================

/**
 * Calculate accumulated position by walking up the DOM tree
 * Properly handles subgraph (cluster) transformations
 */
export function getAccumulatedPosition(
  element: Element,
  stopAt?: Element,
  logger?: Logger
): SvgPosition {
  let x = 0
  let y = 0
  let current: Element | null = element
  const transforms: string[] = []
  
  // Check if we're inside an edge label structure
  const edgeLabelGroup = element.closest('g.edgeLabel')
  if (edgeLabelGroup && stopAt && edgeLabelGroup === stopAt) {
    // For edge labels, when stopAt is the edgeLabel group,
    // we only want the element's own position
    const elementPos = safeExtractPosition(element)
    return SvgPositionSchema.parse({ x: elementPos.x, y: elementPos.y })
  }
  
  while (current && current !== stopAt && current.parentElement) {
    const transform = safeExtractTransform(current)
    x += transform.translateX
    y += transform.translateY
    
    if (logger) {
      const classes = current.getAttribute('class') || 'no-class'
      const id = current.getAttribute('id') || 'no-id'
      transforms.push(`${current.tagName}.${classes}#${id}: translate(${transform.translateX}, ${transform.translateY})`)
      logger.debug(`Accumulating transform from ${current.tagName}`, { 
        transform, 
        totalX: x, 
        totalY: y,
        class: classes,
        id: id
      })
    }
    
    current = current.parentElement
  }
  
  // Add element's own position
  const elementPos = safeExtractPosition(element)
  x += elementPos.x
  y += elementPos.y
  
  if (logger && transforms.length > 0) {
    logger.debug('Transform chain:', transforms)
  }
  
  return SvgPositionSchema.parse({ x, y })
}

// ==================== Element Queries ====================

/**
 * Find the closest ancestor matching a selector
 */
export function findClosestAncestor(element: Element, selector: string): Element | null {
  return element.closest(selector)
}

/**
 * Check if element has a specific class (handles null/undefined safely)
 */
export function hasClass(element: Element | null, className: string): boolean {
  if (!element) return false
  return element.classList.contains(className)
}

/**
 * Get all elements matching a selector within a parent
 */
export function queryAll<T extends Element = Element>(
  parent: Element,
  selector: string
): T[] {
  return Array.from(parent.querySelectorAll<T>(selector))
}

// ==================== SVG Creation Utilities ====================

const SVG_NS = 'http://www.w3.org/2000/svg'

/**
 * Create an SVG element with attributes
 */
export function createSvgElement<K extends keyof SVGElementTagNameMap>(
  tagName: K,
  attributes?: Record<string, string | number>
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tagName)
  
  if (attributes) {
    Object.entries(attributes).forEach(([key, value]) => {
      element.setAttribute(key, String(value))
    })
  }
  
  return element
}

/**
 * Create an SVG text element with proper attributes
 */
export function createTextElement(
  text: string,
  x: number,
  y: number,
  attributes?: Record<string, string | number>
): SVGTextElement {
  const textElement = createSvgElement('text', {
    x,
    y,
    'text-anchor': 'middle',
    'dominant-baseline': 'middle',
    ...attributes,
  })
  
  textElement.textContent = text
  return textElement
}

/**
 * Create a tspan element for multi-line text
 */
export function createTspanElement(
  text: string,
  attributes?: Record<string, string | number>
): SVGTSpanElement {
  const tspan = createSvgElement('tspan', attributes)
  tspan.textContent = text
  return tspan
}

// ==================== Text Utilities ====================

/**
 * Estimate text width based on character count and font size
 */
export function estimateTextWidth(text: string, fontSize: number): number {
  // Rough estimation: average character width is about 0.5-0.6 of font size
  return text.length * fontSize * 0.55
}

/**
 * Split text into lines that fit within maxWidth
 */
export function wrapText(
  text: string,
  maxWidth: number,
  fontSize: number
): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let currentLine = ''
  
  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word
    const estimatedWidth = estimateTextWidth(testLine, fontSize)
    
    if (estimatedWidth > maxWidth && currentLine) {
      lines.push(currentLine)
      currentLine = word
    } else {
      currentLine = testLine
    }
  }
  
  if (currentLine) {
    lines.push(currentLine)
  }
  
  return lines.length > 0 ? lines : [text]
}

/**
 * Clean text content by removing HTML tags and normalizing whitespace
 */
export function cleanTextContent(text: string): string {
  return text
    .replace(/<[^>]*>/g, '') // Remove HTML tags
    .replace(/\s+/g, ' ')    // Normalize whitespace
    .trim()
}