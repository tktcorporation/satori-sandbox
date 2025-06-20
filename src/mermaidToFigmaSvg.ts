// Ultimate Mermaid to Figma-compatible SVG converter
// This focuses on maximum compatibility over elegance

import { z } from 'zod'
import { renderMermaidToSvg } from './mermaidToSvg'

// Define schemas for SVG element attributes
const NumericAttributeSchema = z.string().transform((val) => {
  const num = parseFloat(val)
  return isNaN(num) ? 0 : num
})

const OptionalNumericAttributeSchema = z
  .string()
  .nullable()
  .transform((val) => {
    if (!val) return 0
    const num = parseFloat(val)
    return isNaN(num) ? 0 : num
  })

const SvgPositionSchema = z.object({
  x: OptionalNumericAttributeSchema,
  y: OptionalNumericAttributeSchema,
})

const SvgDimensionSchema = z.object({
  width: OptionalNumericAttributeSchema,
  height: OptionalNumericAttributeSchema,
})

const TransformSchema = z
  .string()
  .nullable()
  .transform((val) => {
    if (!val) return { translateX: 0, translateY: 0 }
    
    const translateMatch = val.match(/translate\(([^,\)]+),?\s*([^,\)]+)?\)/)
    if (translateMatch) {
      return {
        translateX: parseFloat(translateMatch[1] || '0') || 0,
        translateY: parseFloat(translateMatch[2] || '0') || 0,
      }
    }
    
    const matrixMatch = val.match(/matrix\(([^)]+)\)/)
    if (matrixMatch) {
      const values = matrixMatch[1].split(/,|\s+/).map(v => parseFloat(v))
      if (values.length >= 6) {
        return {
          translateX: values[4] || 0,
          translateY: values[5] || 0,
        }
      }
    }
    
    return { translateX: 0, translateY: 0 }
  })

// Schema for text content validation
const TextContentSchema = z.string().transform((val) => val.trim()).refine((val) => val.length > 0)

// Schema for node group structure
const NodeGroupSchema = z.object({
  element: z.instanceof(Element),
  id: z.string().nullable(),
  class: z.string().nullable(),
})

// Schema for foreignObject span content
const ForeignObjectSpanSchema = z.object({
  element: z.instanceof(Element),
  content: TextContentSchema,
  isNodeLabel: z.boolean(),
  isEdgeLabel: z.boolean(),
})

// Safe attribute getter with validation
function safeGetNumericAttribute(element: Element, attribute: string, defaultValue: number = 0): number {
  try {
    const value = element.getAttribute(attribute)
    return OptionalNumericAttributeSchema.parse(value)
  } catch {
    console.warn(`Failed to parse ${attribute} attribute, using default: ${defaultValue}`)
    return defaultValue
  }
}

// Safe position extraction with validation
function safeExtractPosition(element: Element): { x: number; y: number } {
  try {
    const directPos = SvgPositionSchema.parse({
      x: element.getAttribute('x'),
      y: element.getAttribute('y'),
    })
    return directPos
  } catch {
    return { x: 0, y: 0 }
  }
}

// Safe dimension extraction with validation
function safeExtractDimensions(element: Element): { width: number; height: number } {
  try {
    const dims = SvgDimensionSchema.parse({
      width: element.getAttribute('width'),
      height: element.getAttribute('height'),
    })
    return dims
  } catch {
    console.warn('Failed to extract dimensions, using defaults')
    return { width: 100, height: 50 }
  }
}

// Safe transform extraction with validation
function safeExtractTransform(element: Element): { translateX: number; translateY: number } {
  try {
    const transform = element.getAttribute('transform')
    return TransformSchema.parse(transform)
  } catch {
    return { translateX: 0, translateY: 0 }
  }
}

export const convertMermaidToFigmaCompatibleSvg = async (
  mermaidCode: string
): Promise<string> => {
  // First render with Mermaid
  const mermaidSvg = await renderMermaidToSvg(mermaidCode, `mermaid-${Date.now()}`)
  
  // Parse the SVG
  const parser = new DOMParser()
  const doc = parser.parseFromString(mermaidSvg, 'image/svg+xml')
  const svg = doc.querySelector('svg')
  
  if (!svg) {
    throw new Error('Invalid SVG')
  }

  // Get dimensions
  const width = parseFloat(svg.getAttribute('width') || '800')
  const height = parseFloat(svg.getAttribute('height') || '600')
  
  // Create a completely new SVG from scratch
  const newSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  newSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  newSvg.setAttribute('width', width.toString())
  newSvg.setAttribute('height', height.toString())
  newSvg.setAttribute('viewBox', `0 0 ${width} ${height}`)
  
  // Add white background
  const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
  bgRect.setAttribute('x', '0')
  bgRect.setAttribute('y', '0')
  bgRect.setAttribute('width', width.toString())
  bgRect.setAttribute('height', height.toString())
  bgRect.setAttribute('fill', '#ffffff')
  newSvg.appendChild(bgRect)
  
  console.log('=== FIGMA CONVERSION START ===')
  
  // First, process all visual elements (shapes, paths, etc.) but NO text processing here
  console.log('=== PROCESSING VISUAL ELEMENTS ===')
  processElement(svg, newSvg)
  
  // Then, use structured approach based on Mermaid's class hierarchy
  console.log('=== PROCESSING TEXT WITH STRUCTURED APPROACH ===')
  processTextElementsStructured(svg, newSvg)
  
  console.log('=== FIGMA CONVERSION COMPLETE ===')
  
  // Serialize
  const serializer = new XMLSerializer()
  return serializer.serializeToString(newSvg)
}

function processElement(source: Element, target: Element) {
  // Skip certain elements
  const skipTags = ['defs', 'style', 'script', 'marker']
  
  source.childNodes.forEach(node => {
    if (node.nodeType !== Node.ELEMENT_NODE) return
    
    const element = node as Element
    const tagName = element.tagName.toLowerCase()
    
    // Skip ALL text-related elements here - they'll be handled by structured processing
    if (tagName === 'foreignObject' || tagName === 'text') {
      console.log(`Skipping ${tagName} element - will be handled by structured processing`)
      return
    }
    
    if (skipTags.includes(tagName)) {
      // For defs, process children but don't copy the defs element itself
      if (tagName === 'defs') {
        element.childNodes.forEach(child => {
          if (child.nodeType === Node.ELEMENT_NODE) {
            const childTag = (child as Element).tagName.toLowerCase()
            // Skip markers and other problematic defs content
            if (!['marker', 'pattern'].includes(childTag)) {
              processElement(child as Element, target)
            }
          }
        })
      }
      return
    }
    
    // Handle different element types
    switch (tagName) {
      case 'g':
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g')
        copyAttributes(element, g, ['transform', 'id', 'class'])
        target.appendChild(g)
        processElement(element, g)
        break
        
      case 'rect':
        const rect = createRect(element)
        if (rect) target.appendChild(rect)
        break
        
      case 'path':
        const path = createPath(element)
        if (path) target.appendChild(path)
        break
        
      case 'text':
        // Skip text elements - handled by structured processing
        break
        
      case 'circle':
        const circle = createCircle(element)
        if (circle) target.appendChild(circle)
        break
        
      case 'ellipse':
        const ellipse = createEllipse(element)
        if (ellipse) target.appendChild(ellipse)
        break
        
      case 'polygon':
        const polygon = createPolygon(element)
        if (polygon) target.appendChild(polygon)
        break
        
      case 'line':
        const line = createLine(element)
        if (line) target.appendChild(line)
        break
        
      default:
        // Recursively process unknown elements
        processElement(element, target)
    }
  })
}

// Structured text processing based on Mermaid's class hierarchy
function processTextElementsStructured(svg: Element, newSvg: Element) {
  console.log('Starting structured text processing...')
  
  // Strategy 1: Process node labels (from g.node groups)
  console.log('=== Processing Node Labels ===')
  const nodeGroups = svg.querySelectorAll('g.node, g[class*="node"]')
  console.log(`Found ${nodeGroups.length} node groups`)
  
  nodeGroups.forEach((nodeGroup, index) => {
    console.log(`Processing node group ${index + 1}: ${nodeGroup.getAttribute('id') || nodeGroup.getAttribute('class')}`)
    processNodeGroupStructured(nodeGroup as Element, newSvg)
  })
  
  // Strategy 2: Process edge labels (from g.edgeLabel groups)  
  console.log('=== Processing Edge Labels ===')
  const edgeLabelGroups = svg.querySelectorAll('g.edgeLabel, g[class*="edgeLabel"]')
  console.log(`Found ${edgeLabelGroups.length} edge label groups`)
  
  edgeLabelGroups.forEach((edgeLabelGroup, index) => {
    console.log(`Processing edge label group ${index + 1}: ${edgeLabelGroup.getAttribute('id') || edgeLabelGroup.getAttribute('class')}`)
    processEdgeLabelGroupStructured(edgeLabelGroup as Element, newSvg)
  })
  
  // Strategy 3: Process any remaining orphaned text elements
  console.log('=== Processing Remaining Text Elements ===')
  const orphanedTexts = svg.querySelectorAll('text:not(.processed)')
  console.log(`Found ${orphanedTexts.length} orphaned text elements`)
  
  orphanedTexts.forEach((textEl, index) => {
    console.log(`Processing orphaned text ${index + 1}`)
    processOrphanedTextStructured(textEl as Element, newSvg)
  })
  
  console.log('Structured text processing complete!')
}

// Process node groups: look for foreignObject first, fallback to text elements
function processNodeGroupStructured(nodeGroup: Element, target: Element) {
  try {
    const nodeInfo = NodeGroupSchema.parse({
      element: nodeGroup,
      id: nodeGroup.getAttribute('id'),
      class: nodeGroup.getAttribute('class'),
    })
    
    console.log(`  Processing node group with classes: ${nodeInfo.class || 'none'}`)
    
    // Priority 1: Look for foreignObject with nodeLabel class
    const foreignObjects = nodeGroup.querySelectorAll('foreignObject')
    let textCreated = false
    
    for (const fo of foreignObjects) {
      const span = fo.querySelector('span.nodeLabel')
      if (!span) continue
      
      try {
        const content = TextContentSchema.parse(span.textContent || '')
        console.log(`    Found nodeLabel in foreignObject: "${content}"`)
        
        const textElement = createTextFromForeignObject(fo as Element, content, '14', true)
        if (textElement) {
          target.appendChild(textElement)
          textCreated = true
          // Mark original as processed to avoid duplication
          fo.classList.add('processed')
          console.log(`    ✅ Created node text from foreignObject: "${content}"`)
          break // Only process one foreignObject per node
        }
      } catch (error) {
        console.log(`    ⚠️ Skipping invalid foreignObject content`)
      }
    }
    
    // Priority 2: If no foreignObject found, look for text elements
    if (!textCreated) {
      const textElements = nodeGroup.querySelectorAll('text:not(.processed)')
      for (const textEl of textElements) {
        try {
          const content = TextContentSchema.parse(textEl.textContent || '')
          console.log(`    Found text element: "${content}"`)
          
          const textElement = createTextFromSvgText(textEl as Element, content, true)
          if (textElement) {
            target.appendChild(textElement)
            textEl.classList.add('processed')
            console.log(`    ✅ Created node text from text element: "${content}"`)
            break // Only process one text element per node
          }
        } catch (error) {
          console.log(`    ⚠️ Skipping invalid text element content`)
        }
      }
    }
  } catch (error) {
    console.warn('Failed to process node group:', error)
  }
}

// Process edge label groups: specifically look for the nested structure
function processEdgeLabelGroupStructured(edgeLabelGroup: Element, target: Element) {
  try {
    const edgeInfo = NodeGroupSchema.parse({
      element: edgeLabelGroup,
      id: edgeLabelGroup.getAttribute('id'),
      class: edgeLabelGroup.getAttribute('class'),
    })
    
    console.log(`  Processing edge label group with classes: ${edgeInfo.class || 'none'}`)
    
    // Look for the nested g.label structure
    const labelGroup = edgeLabelGroup.querySelector('g.label')
    if (!labelGroup) {
      console.log(`    No g.label found in edge label group`)
      return
    }
    
    // Priority 1: Look for foreignObject with edgeLabel class
    const foreignObjects = labelGroup.querySelectorAll('foreignObject')
    let textCreated = false
    
    for (const fo of foreignObjects) {
      const span = fo.querySelector('span.edgeLabel')
      if (!span) continue
      
      try {
        const content = TextContentSchema.parse(span.textContent || '')
        console.log(`    Found edgeLabel in foreignObject: "${content}"`)
        
        const textElement = createTextFromForeignObject(fo as Element, content, '12', false)
        if (textElement) {
          target.appendChild(textElement)
          textCreated = true
          fo.classList.add('processed')
          console.log(`    ✅ Created edge text from foreignObject: "${content}"`)
          break
        }
      } catch (error) {
        console.log(`    ⚠️ Skipping invalid edgeLabel content`)
      }
    }
    
    // Priority 2: If no foreignObject found, look for text elements
    if (!textCreated) {
      const textElements = labelGroup.querySelectorAll('text:not(.processed)')
      for (const textEl of textElements) {
        try {
          const content = TextContentSchema.parse(textEl.textContent || '')
          console.log(`    Found text element: "${content}"`)
          
          const textElement = createTextFromSvgText(textEl as Element, content, false)
          if (textElement) {
            target.appendChild(textElement)
            textEl.classList.add('processed')
            console.log(`    ✅ Created edge text from text element: "${content}"`)
            break
          }
        } catch (error) {
          console.log(`    ⚠️ Skipping invalid text element content`)
        }
      }
    }
  } catch (error) {
    console.warn('Failed to process edge label group:', error)
  }
}

// Process orphaned text elements that don't belong to specific groups
function processOrphanedTextStructured(textEl: Element, target: Element) {
  try {
    const content = TextContentSchema.parse(textEl.textContent || '')
    console.log(`  Processing orphaned text: "${content}"`)
    
    const textElement = createTextFromSvgText(textEl, content, true) // Assume node text for orphans
    if (textElement) {
      target.appendChild(textElement)
      textEl.classList.add('processed')
      console.log(`    ✅ Created orphaned text: "${content}"`)
    }
  } catch (error) {
    console.log(`  ⚠️ Skipping invalid orphaned text`)
  }
}

// Helper to create text from foreignObject with validation
function createTextFromForeignObject(fo: Element, content: string, fontSize: string, isNode: boolean): SVGTextElement | null {
  try {
    const pos = safeExtractPosition(fo)
    const dims = safeExtractDimensions(fo)
    
    let centerX: number
    let centerY: number
    
    if (!isNode) {
      // Edge labels have a specific structure:
      // g.edgeLabel (positioned by layout engine) > g.label (transform: translate(-width/2, -height/2)) > foreignObject
      
      // Get the g.edgeLabel position (this is where the label should be centered)
      const labelGroup = fo.closest('g.label') as Element | null
      const edgeLabelGroup = labelGroup?.closest('g.edgeLabel') as Element | null
      
      if (edgeLabelGroup && labelGroup) {
        // Get the edgeLabel group's transform (this is the final position)
        const edgeLabelTransform = safeExtractTransform(edgeLabelGroup)
        
        // The foreignObject position is relative to g.label, which has a centering transform
        // So we just need the edgeLabel position + foreignObject center
        centerX = edgeLabelTransform.translateX + pos.x + dims.width / 2
        centerY = edgeLabelTransform.translateY + pos.y + dims.height / 2
        
        console.log(`    Edge label calculation:`)
        console.log(`      - edgeLabel transform: (${edgeLabelTransform.translateX}, ${edgeLabelTransform.translateY})`)
        console.log(`      - foreignObject pos: (${pos.x}, ${pos.y})`)
        console.log(`      - foreignObject dims: (${dims.width}, ${dims.height})`)
        console.log(`      - Final center: (${centerX}, ${centerY})`)
      } else {
        // Fallback to accumulated position
        const accumulatedPos = extractPosition(fo)
        centerX = accumulatedPos.x + pos.x + dims.width / 2
        centerY = accumulatedPos.y + pos.y + dims.height / 2
        console.log(`    Edge label fallback position: (${centerX}, ${centerY})`)
      }
    } else {
      // For nodes, use the standard accumulated position
      const accumulatedPos = extractPosition(fo)
      centerX = accumulatedPos.x + pos.x + dims.width / 2
      centerY = accumulatedPos.y + pos.y + dims.height / 2
    }
    
    const maxWidth = isNode ? Math.max(80, dims.width * 0.8) : 100
    return createWrappedText(content, centerX, centerY, fontSize, maxWidth)
  } catch (error) {
    console.warn('Failed to create text from foreignObject:', error)
    return null
  }
}

// Helper to create text from existing SVG text element with validation
function createTextFromSvgText(textEl: Element, content: string, isNode: boolean): SVGTextElement | null {
  try {
    let x: number
    let y: number
    
    if (!isNode) {
      // For edge labels, check if we're in the standard edge label structure
      const labelGroup = textEl.closest('g.label') as Element | null
      const edgeLabelGroup = labelGroup?.closest('g.edgeLabel') as Element | null
      
      if (edgeLabelGroup) {
        // Get the edgeLabel group's transform (this is the final position)
        const edgeLabelTransform = safeExtractTransform(edgeLabelGroup)
        const textPos = safeExtractPosition(textEl)
        
        // The text position is relative to g.label, which has a centering transform
        // So we just need the edgeLabel position + text position
        x = edgeLabelTransform.translateX + textPos.x
        y = edgeLabelTransform.translateY + textPos.y
        
        console.log(`    Edge text label calculation:`)
        console.log(`      - edgeLabel transform: (${edgeLabelTransform.translateX}, ${edgeLabelTransform.translateY})`)
        console.log(`      - text pos: (${textPos.x}, ${textPos.y})`)
        console.log(`      - Final position: (${x}, ${y})`)
      } else {
        // Fallback to accumulated position
        const pos = extractPosition(textEl)
        x = pos.x
        y = pos.y
      }
    } else {
      // For nodes, use the standard accumulated position
      const pos = extractPosition(textEl)
      x = pos.x
      y = pos.y
    }
    
    const fontSizeAttr = textEl.getAttribute('font-size')
    const fontSize = fontSizeAttr ? fontSizeAttr.replace('px', '') : (isNode ? '14' : '12')
    const maxWidth = isNode ? 120 : 100
    
    return createWrappedText(content, x, y, fontSize, maxWidth)
  } catch (error) {
    console.warn('Failed to create text from SVG text element:', error)
    return null
  }
}



// Helper function to extract accurate position from Mermaid elements with validation
function extractPosition(element: Element): { x: number, y: number } {
  let x = 0, y = 0
  
  console.log('Extracting position for:', element.tagName, element.textContent?.trim())
  
  // Method 1: Accumulate transforms from all parent elements first
  let currentElement: Element | null = element
  while (currentElement && currentElement.tagName !== 'svg') {
    const transform = safeExtractTransform(currentElement)
    if (transform.translateX !== 0 || transform.translateY !== 0) {
      x += transform.translateX
      y += transform.translateY
      console.log('  Added transform:', transform.translateX, transform.translateY, '→ Total:', x, y)
    }
    currentElement = currentElement.parentElement
  }
  
  // Method 2: Add element's own x/y attributes AFTER parent transforms
  const elementPos = safeExtractPosition(element)
  if (elementPos.x !== 0 || elementPos.y !== 0) {
    x += elementPos.x
    y += elementPos.y
    console.log('  Added element position:', elementPos.x, elementPos.y, '→ Total:', x, y)
  }
  
  console.log('  Final position:', x, y)
  return { x, y }
}


// Helper function to create text with automatic wrapping
function createWrappedText(content: string, x: number, y: number, fontSize: string, maxWidth: number = 120): SVGTextElement {
  const text = document.createElementNS('http://www.w3.org/2000/svg', 'text')
  text.setAttribute('x', x.toString())
  text.setAttribute('y', y.toString())
  text.setAttribute('text-anchor', 'middle')
  text.setAttribute('dominant-baseline', 'middle')
  text.setAttribute('fill', '#000000')
  text.setAttribute('font-family', 'Arial, sans-serif')
  text.setAttribute('font-size', fontSize)
  
  // Calculate character width approximately (rough estimation)
  const fontSizeNum = parseFloat(fontSize)
  const charWidth = fontSizeNum * 0.6 // Rough approximation for Arial
  const maxCharsPerLine = Math.floor(maxWidth / charWidth)
  
  // Clean content: remove HTML tags and normalize whitespace
  const cleanContent = content
    .replace(/<br\s*\/?>/gi, ' ') // Replace <br> with space
    .replace(/<[^>]+>/g, ' ') // Remove other HTML tags
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim()
  
  // Split content into words and wrap them
  const words = cleanContent.split(/\s+/)
  const lines: string[] = []
  let currentLine = ''
  
  for (const word of words) {
    // If adding this word would exceed max chars, start new line
    if (currentLine && (currentLine + ' ' + word).length > maxCharsPerLine) {
      lines.push(currentLine)
      currentLine = word
    } else {
      currentLine = currentLine ? currentLine + ' ' + word : word
    }
  }
  
  // Add the last line
  if (currentLine) {
    lines.push(currentLine)
  }
  
  // If still only one line and it's too long, force break it
  if (lines.length === 1 && lines[0].length > maxCharsPerLine) {
    const longLine = lines[0]
    lines.length = 0 // clear array
    
    for (let i = 0; i < longLine.length; i += maxCharsPerLine) {
      lines.push(longLine.substring(i, i + maxCharsPerLine))
    }
  }
  
  // Create tspan elements for each line
  const lineHeight = fontSizeNum * 1.2 // 120% line height
  const totalHeight = lines.length * lineHeight
  const startY = y - (totalHeight / 2) + (lineHeight / 2) // Center vertically
  
  lines.forEach((line, index) => {
    const tspan = document.createElementNS('http://www.w3.org/2000/svg', 'tspan')
    tspan.setAttribute('x', x.toString())
    tspan.setAttribute('y', (startY + index * lineHeight).toString())
    tspan.textContent = line.trim()
    text.appendChild(tspan)
  })
  
  console.log(`  Wrapped "${content}" into ${lines.length} lines, max chars per line: ${maxCharsPerLine}`)
  
  return text
}

function copyAttributes(source: Element, target: Element, attributes: string[]) {
  attributes.forEach(attr => {
    const value = source.getAttribute(attr)
    if (value) {
      target.setAttribute(attr, value)
    }
  })
}

function createRect(element: Element): SVGRectElement | null {
  const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
  
  // Copy positioning attributes
  copyAttributes(element, rect, ['x', 'y', 'width', 'height', 'rx', 'ry', 'transform'])
  
  // Handle fill
  let fill = element.getAttribute('fill')
  const style = element.getAttribute('style')
  if (style && !fill) {
    const fillMatch = style.match(/fill:\s*([^;]+)/)
    if (fillMatch) fill = fillMatch[1]
  }
  
  // Default fills for different rect types
  if (!fill || fill === 'none' || fill === 'null') {
    if (element.classList.contains('background')) {
      fill = '#ffffff'
    } else if (element.parentElement?.classList.contains('node')) {
      fill = '#f9f9f9'
    } else {
      fill = '#ffffff'
    }
  }
  
  rect.setAttribute('fill', fill)
  
  // Handle stroke
  let stroke = element.getAttribute('stroke')
  if (style && !stroke) {
    const strokeMatch = style.match(/stroke:\s*([^;]+)/)
    if (strokeMatch) stroke = strokeMatch[1]
  }
  
  if (element.parentElement?.classList.contains('node') && (!stroke || stroke === 'none')) {
    stroke = '#333333'
  }
  
  if (stroke && stroke !== 'none') {
    rect.setAttribute('stroke', stroke)
    rect.setAttribute('stroke-width', element.getAttribute('stroke-width') || '1')
  }
  
  return rect
}

function createPath(element: Element): SVGPathElement | null {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  
  const d = element.getAttribute('d')
  if (!d) return null
  
  path.setAttribute('d', d)
  copyAttributes(element, path, ['transform'])
  
  // Handle fill
  let fill = element.getAttribute('fill')
  const style = element.getAttribute('style')
  if (style && !fill) {
    const fillMatch = style.match(/fill:\s*([^;]+)/)
    if (fillMatch) fill = fillMatch[1]
  }
  
  path.setAttribute('fill', fill || 'none')
  
  // Handle stroke
  let stroke = element.getAttribute('stroke')
  if (style && !stroke) {
    const strokeMatch = style.match(/stroke:\s*([^;]+)/)
    if (strokeMatch) stroke = strokeMatch[1]
  }
  
  if (!stroke || stroke === 'none') {
    stroke = '#333333'
  }
  
  path.setAttribute('stroke', stroke)
  path.setAttribute('stroke-width', element.getAttribute('stroke-width') || '1')
  
  // Remove markers
  path.removeAttribute('marker-start')
  path.removeAttribute('marker-end')
  path.removeAttribute('marker-mid')
  
  return path
}


function createCircle(element: Element): SVGCircleElement {
  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
  copyAttributes(element, circle, ['cx', 'cy', 'r', 'transform'])
  
  const fill = element.getAttribute('fill') || '#f9f9f9'
  circle.setAttribute('fill', fill)
  circle.setAttribute('stroke', element.getAttribute('stroke') || '#333333')
  circle.setAttribute('stroke-width', element.getAttribute('stroke-width') || '1')
  
  return circle
}

function createEllipse(element: Element): SVGEllipseElement {
  const ellipse = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse')
  copyAttributes(element, ellipse, ['cx', 'cy', 'rx', 'ry', 'transform'])
  
  const fill = element.getAttribute('fill') || '#f9f9f9'
  ellipse.setAttribute('fill', fill)
  ellipse.setAttribute('stroke', element.getAttribute('stroke') || '#333333')
  ellipse.setAttribute('stroke-width', element.getAttribute('stroke-width') || '1')
  
  return ellipse
}

function createPolygon(element: Element): SVGPolygonElement {
  const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon')
  copyAttributes(element, polygon, ['points', 'transform'])
  
  const fill = element.getAttribute('fill') || '#f9f9f9'
  polygon.setAttribute('fill', fill)
  polygon.setAttribute('stroke', element.getAttribute('stroke') || '#333333')
  polygon.setAttribute('stroke-width', element.getAttribute('stroke-width') || '1')
  
  return polygon
}

function createLine(element: Element): SVGLineElement {
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'line')
  copyAttributes(element, line, ['x1', 'y1', 'x2', 'y2', 'transform'])
  
  line.setAttribute('stroke', element.getAttribute('stroke') || '#333333')
  line.setAttribute('stroke-width', element.getAttribute('stroke-width') || '1')
  
  return line
}