// Ultimate Mermaid to Figma-compatible SVG converter
// This focuses on maximum compatibility over elegance

import { renderMermaidToSvg } from './mermaidToSvg'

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
  console.log(`  Processing node group with classes: ${nodeGroup.getAttribute('class')}`)
  
  // Priority 1: Look for foreignObject with nodeLabel class
  const foreignObjects = nodeGroup.querySelectorAll('foreignObject')
  let textCreated = false
  
  for (const fo of foreignObjects) {
    const span = fo.querySelector('span.nodeLabel')
    if (span) {
      const content = span.textContent?.trim()
      if (content) {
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
      }
    }
  }
  
  // Priority 2: If no foreignObject found, look for text elements
  if (!textCreated) {
    const textElements = nodeGroup.querySelectorAll('text:not(.processed)')
    for (const textEl of textElements) {
      const content = textEl.textContent?.trim()
      if (content) {
        console.log(`    Found text element: "${content}"`)
        const textElement = createTextFromSvgText(textEl as Element, content, true)
        if (textElement) {
          target.appendChild(textElement)
          textEl.classList.add('processed')
          console.log(`    ✅ Created node text from text element: "${content}"`)
          break // Only process one text element per node
        }
      }
    }
  }
}

// Process edge label groups: specifically look for the nested structure
function processEdgeLabelGroupStructured(edgeLabelGroup: Element, target: Element) {
  console.log(`  Processing edge label group with classes: ${edgeLabelGroup.getAttribute('class')}`)
  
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
    if (span) {
      const content = span.textContent?.trim()
      if (content) {
        console.log(`    Found edgeLabel in foreignObject: "${content}"`)
        const textElement = createTextFromForeignObject(fo as Element, content, '12', false)
        if (textElement) {
          target.appendChild(textElement)
          textCreated = true
          fo.classList.add('processed')
          console.log(`    ✅ Created edge text from foreignObject: "${content}"`)
          break
        }
      }
    }
  }
  
  // Priority 2: If no foreignObject found, look for text elements
  if (!textCreated) {
    const textElements = labelGroup.querySelectorAll('text:not(.processed)')
    for (const textEl of textElements) {
      const content = textEl.textContent?.trim()
      if (content) {
        console.log(`    Found text element: "${content}"`)
        const textElement = createTextFromSvgText(textEl as Element, content, false)
        if (textElement) {
          target.appendChild(textElement)
          textEl.classList.add('processed')
          console.log(`    ✅ Created edge text from text element: "${content}"`)
          break
        }
      }
    }
  }
}

// Process orphaned text elements that don't belong to specific groups
function processOrphanedTextStructured(textEl: Element, target: Element) {
  const content = textEl.textContent?.trim()
  if (!content) return
  
  console.log(`  Processing orphaned text: "${content}"`)
  const textElement = createTextFromSvgText(textEl, content, true) // Assume node text for orphans
  if (textElement) {
    target.appendChild(textElement)
    textEl.classList.add('processed')
    console.log(`    ✅ Created orphaned text: "${content}"`)
  }
}

// Helper to create text from foreignObject
function createTextFromForeignObject(fo: Element, content: string, fontSize: string, isNode: boolean): SVGTextElement | null {
  const x = parseFloat(fo.getAttribute('x') || '0')
  const y = parseFloat(fo.getAttribute('y') || '0')
  const width = parseFloat(fo.getAttribute('width') || '100')
  const height = parseFloat(fo.getAttribute('height') || '20')
  
  // Get transforms from parents
  const pos = extractPosition(fo)
  const centerX = pos.x + x + width / 2
  const centerY = pos.y + y + height / 2
  
  const maxWidth = isNode ? Math.max(80, width * 0.8) : 100
  return createWrappedText(content, centerX, centerY, fontSize, maxWidth)
}

// Helper to create text from existing SVG text element
function createTextFromSvgText(textEl: Element, content: string, isNode: boolean): SVGTextElement | null {
  const pos = extractPosition(textEl)
  const fontSize = textEl.getAttribute('font-size') || (isNode ? '14' : '12')
  const maxWidth = isNode ? 120 : 100
  
  return createWrappedText(content, pos.x, pos.y, fontSize.replace('px', ''), maxWidth)
}



// Helper function to extract accurate position from Mermaid elements
function extractPosition(element: Element): { x: number, y: number } {
  let x = 0, y = 0
  
  console.log('Extracting position for:', element.tagName, element.textContent?.trim())
  
  // Method 1: Accumulate transforms from all parent elements first
  let currentElement: Element | null = element
  while (currentElement && currentElement.tagName !== 'svg') {
    const transform = currentElement.getAttribute('transform')
    if (transform) {
      console.log('  Transform on', currentElement.tagName, ':', transform)
      
      // Parse translate
      const translateMatch = transform.match(/translate\(([^,\)]+),?\s*([^,\)]+)?\)/)
      if (translateMatch) {
        const tx = parseFloat(translateMatch[1] || '0')
        const ty = parseFloat(translateMatch[2] || '0')
        x += tx
        y += ty
        console.log('    Added translate:', tx, ty, '→ Total:', x, y)
      }
      
      // Parse matrix if present
      const matrixMatch = transform.match(/matrix\(([^)]+)\)/)
      if (matrixMatch) {
        const values = matrixMatch[1].split(/,|\s+/).map(v => parseFloat(v))
        if (values.length >= 6) {
          // matrix(a, b, c, d, e, f) where e,f are translation
          x += values[4]
          y += values[5]
          console.log('    Added matrix translate:', values[4], values[5], '→ Total:', x, y)
        }
      }
    }
    currentElement = currentElement.parentElement
  }
  
  // Method 2: Add element's own x/y attributes AFTER parent transforms
  const elementX = element.getAttribute('x')
  const elementY = element.getAttribute('y')
  if (elementX !== null && elementY !== null) {
    const elX = parseFloat(elementX)
    const elY = parseFloat(elementY)
    x += elX
    y += elY
    console.log('  Added element x/y:', elX, elY, '→ Total:', x, y)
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