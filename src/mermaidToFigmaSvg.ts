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
  
  // Use position-aware duplicate tracking to allow same text in different locations
  const processedTexts = new Map<string, {x: number, y: number, count: number}>()
  
  console.log('=== FIGMA CONVERSION START ===')
  
  // First, process all visual elements (shapes, paths, etc.) but skip text elements
  console.log('=== PROCESSING VISUAL ELEMENTS ===')
  processElement(svg, newSvg, processedTexts)
  
  // Then, process all node groups to extract and add text on top
  console.log('=== PROCESSING NODE GROUPS ===')
  const nodeGroups = svg.querySelectorAll('g.node, g[class*="node"], g[id*="node"]')
  console.log(`Found ${nodeGroups.length} node groups`)
  nodeGroups.forEach((nodeGroup, index) => {
    console.log(`--- Processing node group ${index + 1}/${nodeGroups.length} ---`)
    createTextFromNodeGroup(nodeGroup as Element, newSvg, processedTexts)
  })
  
  // Finally, process edge labels separately to avoid duplication
  console.log('=== PROCESSING EDGE LABELS ===')
  const edgeGroups = svg.querySelectorAll('g.edgeLabel, g[class*="edgeLabel"], g[id*="edgeLabel"]')
  console.log(`Found ${edgeGroups.length} edge label groups`)
  edgeGroups.forEach((edgeGroup, index) => {
    console.log(`--- Processing edge group ${index + 1}/${edgeGroups.length} ---`)
    createTextFromEdgeGroup(edgeGroup as Element, newSvg, processedTexts)
  })
  
  console.log('=== FIGMA CONVERSION COMPLETE ===')
  console.log(`Final text summary:`, Array.from(processedTexts.entries()).map(([text, data]) => 
    `"${text}" at (${data.x}, ${data.y}) count: ${data.count}`
  ))
  
  // Serialize
  const serializer = new XMLSerializer()
  return serializer.serializeToString(newSvg)
}

function processElement(source: Element, target: Element, processedTexts: Map<string, {x: number, y: number, count: number}>) {
  // Skip certain elements
  const skipTags = ['defs', 'style', 'script', 'marker']
  
  source.childNodes.forEach(node => {
    if (node.nodeType !== Node.ELEMENT_NODE) return
    
    const element = node as Element
    const tagName = element.tagName.toLowerCase()
    
    // Handle foreignObject specially - extract text content
    if (tagName === 'foreignObject') {
      console.log('Processing foreignObject:', element)
      
      // Skip foreignObjects that are inside edge label groups (they'll be handled separately)
      let parentElement = element.parentElement
      while (parentElement) {
        const parentClass = parentElement.getAttribute('class') || ''
        const parentId = parentElement.getAttribute('id') || ''
        if (parentClass.includes('edgeLabel') || parentId.includes('edgeLabel')) {
          console.log('Skipping foreignObject in edge label group')
          return
        }
        parentElement = parentElement.parentElement
        if (parentElement?.tagName === 'svg') break
      }
      
      const allText = element.textContent?.trim()
      if (allText) {
        console.log('Found text in foreignObject:', allText)
        
        // Use foreignObject position
        const x = parseFloat(element.getAttribute('x') || '0')
        const y = parseFloat(element.getAttribute('y') || '0')
        const width = parseFloat(element.getAttribute('width') || '100')
        const height = parseFloat(element.getAttribute('height') || '50')
        
        // Center the text in the foreignObject area
        const centerX = x + width / 2
        const centerY = y + height / 2
        
        if (!isTextDuplicate(allText, centerX, centerY, processedTexts)) {
          const text = document.createElementNS('http://www.w3.org/2000/svg', 'text')
          text.setAttribute('x', centerX.toString())
          text.setAttribute('y', centerY.toString())
          text.setAttribute('text-anchor', 'middle')
          text.setAttribute('dominant-baseline', 'middle')
          text.setAttribute('fill', '#000000')
          text.setAttribute('font-family', 'Arial, sans-serif')
          text.setAttribute('font-size', '14')
          text.textContent = allText
          
          target.appendChild(text)
          addProcessedText(allText, centerX, centerY, processedTexts)
          console.log(`✅ Created text from foreignObject: "${allText}" at (${centerX}, ${centerY})`)
        }
      }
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
              processElement(child as Element, target, processedTexts)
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
        processElement(element, g, processedTexts)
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
        const text = createText(element, processedTexts)
        if (text) target.appendChild(text)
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
        processElement(element, target, processedTexts)
    }
  })
}

// Helper function to normalize text content for duplicate detection (less aggressive)
function normalizeTextContent(text: string): string {
  return text
    .replace(/<br\s*\/?>/gi, ' ') // Replace <br> with space
    .replace(/<[^>]+>/g, ' ') // Remove other HTML tags
    .replace(/\s+/g, ' ') // Normalize whitespace only
    .trim()
    // Keep original case and special characters for better distinction
}

// Helper function to check if text should be considered a duplicate
function isTextDuplicate(content: string, x: number, y: number, processedTexts: Map<string, {x: number, y: number, count: number}>): boolean {
  const normalized = normalizeTextContent(content)
  if (!processedTexts.has(normalized)) {
    return false
  }
  
  const existing = processedTexts.get(normalized)!
  const distance = Math.sqrt(Math.pow(x - existing.x, 2) + Math.pow(y - existing.y, 2))
  const MIN_DISTANCE = 30 // Minimum distance to consider as different positions
  
  // If too close to existing position, consider it a duplicate
  if (distance < MIN_DISTANCE) {
    console.log(`  🔄 Duplicate detected: "${content}" too close (${distance.toFixed(1)}px) to existing at (${existing.x}, ${existing.y})`)
    return true
  }
  
  console.log(`  ✅ Same text at different position: "${content}" distance: ${distance.toFixed(1)}px`)
  return false
}

// Helper function to add text to processed tracking
function addProcessedText(content: string, x: number, y: number, processedTexts: Map<string, {x: number, y: number, count: number}>): void {
  const normalized = normalizeTextContent(content)
  
  if (processedTexts.has(normalized)) {
    const existing = processedTexts.get(normalized)!
    existing.count++
    console.log(`  📊 Updated count for "${content}": ${existing.count}`)
  } else {
    processedTexts.set(normalized, { x, y, count: 1 })
    console.log(`  📝 Added new text: "${content}" at (${x}, ${y})`)
  }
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

// Helper function to get node center position from rect
function getNodeCenterFromRect(nodeGroup: Element): { x: number, y: number, width: number, height: number } | null {
  const rect = nodeGroup.querySelector('rect.basic, rect.label-container, rect')
  if (!rect) return null
  
  const rectX = parseFloat(rect.getAttribute('x') || '0')
  const rectY = parseFloat(rect.getAttribute('y') || '0')
  const rectWidth = parseFloat(rect.getAttribute('width') || '100')
  const rectHeight = parseFloat(rect.getAttribute('height') || '50')
  
  // Get transform from rect's parents (but not the rect's own x/y since we handle that separately)
  let x = 0, y = 0
  let currentElement: Element | null = rect.parentElement
  while (currentElement && currentElement.tagName !== 'svg') {
    const transform = currentElement.getAttribute('transform')
    if (transform) {
      const translateMatch = transform.match(/translate\(([^,\)]+),?\s*([^,\)]+)?\)/)
      if (translateMatch) {
        x += parseFloat(translateMatch[1] || '0')
        y += parseFloat(translateMatch[2] || '0')
      }
    }
    currentElement = currentElement.parentElement
  }
  
  // Calculate center: parent transforms + rect position + rect center offset
  return {
    x: x + rectX + rectWidth / 2,
    y: y + rectY + rectHeight / 2,
    width: rectWidth,
    height: rectHeight
  }
}

// Helper function to create text elements from node groups
function createTextFromNodeGroup(nodeGroup: Element, target: Element, processedTexts: Map<string, {x: number, y: number, count: number}>) {
  console.log('Processing node group:', nodeGroup.getAttribute('id') || nodeGroup.getAttribute('class'))
  
  const validTexts: Array<{content: string, x: number, y: number, fontSize?: string}> = []
  
  // Strategy 1: Use existing text elements with their exact positions
  const textElements = nodeGroup.querySelectorAll('text')
  textElements.forEach(textEl => {
    const content = textEl.textContent?.trim()
    if (content) {
      const pos = extractPosition(textEl)
      
      if (!isTextDuplicate(content, pos.x, pos.y, processedTexts)) {
        // Get font size from original element
        const fontSize = textEl.getAttribute('font-size') || 
                       textEl.style.fontSize || 
                       '14'
        
        validTexts.push({ 
          content, 
          x: pos.x, 
          y: pos.y, 
          fontSize: fontSize.replace('px', '')
        })
        addProcessedText(content, pos.x, pos.y, processedTexts)
        console.log(`Strategy 1 - Text element: "${content}" at (${pos.x}, ${pos.y}) size: ${fontSize}`)
      }
    }
  })
  
  // Strategy 2: If no text elements found, extract text and center it in the node's rect
  if (validTexts.length === 0) {
    const nodeCenter = getNodeCenterFromRect(nodeGroup)
    if (nodeCenter) {
      // Get text content from foreignObject or general text content
      let textContent = ''
      
      // First try foreignObject
      const foreignObject = nodeGroup.querySelector('foreignObject')
      if (foreignObject) {
        textContent = foreignObject.textContent?.trim() || ''
      }
      
      // If no foreignObject, try direct text content but filter out common noise
      if (!textContent) {
        textContent = nodeGroup.textContent?.trim() || ''
        // Remove common SVG noise like coordinates, transforms etc
        textContent = textContent.replace(/[\d\.\-,\s]+$/, '').trim()
      }
      
      if (textContent && !isTextDuplicate(textContent, nodeCenter.x, nodeCenter.y, processedTexts)) {
        validTexts.push({
          content: textContent,
          x: nodeCenter.x,
          y: nodeCenter.y,
          fontSize: '14'
        })
        addProcessedText(textContent, nodeCenter.x, nodeCenter.y, processedTexts)
        console.log(`Strategy 2 - Centered text: "${textContent}" at (${nodeCenter.x}, ${nodeCenter.y})`)
      }
    }
  }
  
  // Create text elements with automatic text wrapping
  validTexts.forEach(({content, x, y, fontSize}) => {
    // Try to get shape width for better text wrapping
    const nodeCenter = getNodeCenterFromRect(nodeGroup)
    const maxWidth = nodeCenter ? Math.max(80, nodeCenter.width * 0.8) : 120 // Use 80% of shape width
    
    const text = createWrappedText(content, x, y, fontSize || '14', maxWidth)
    target.appendChild(text)
    console.log(`✅ Created text: "${content}" at (${x.toFixed(1)}, ${y.toFixed(1)}) size: ${fontSize || '14'} maxWidth: ${maxWidth}`)
  })
}

// Helper function to create text elements from edge label groups
function createTextFromEdgeGroup(edgeGroup: Element, target: Element, processedTexts: Map<string, {x: number, y: number, count: number}>) {
  console.log('Processing edge group:', edgeGroup.getAttribute('id') || edgeGroup.getAttribute('class'))
  
  const validTexts: Array<{content: string, x: number, y: number, fontSize?: string}> = []
  
  // Strategy 1: Extract from foreignObject (Mermaid's preferred method for HTML labels)
  const foreignObjects = edgeGroup.querySelectorAll('foreignObject')
  foreignObjects.forEach(fo => {
    const content = fo.textContent?.trim()
    if (content) {
      const pos = extractPosition(fo)
      
      // For edge labels, use the center of the foreignObject
      const width = parseFloat(fo.getAttribute('width') || '100')
      const height = parseFloat(fo.getAttribute('height') || '20')
      const centerX = pos.x + width / 2
      const centerY = pos.y + height / 2
      
      if (!isTextDuplicate(content, centerX, centerY, processedTexts)) {
        validTexts.push({
          content,
          x: centerX,
          y: centerY,
          fontSize: '12' // Edge labels are typically smaller
        })
        addProcessedText(content, centerX, centerY, processedTexts)
        console.log(`Edge Strategy 1 - ForeignObject: "${content}" at (${centerX}, ${centerY})`)
      }
    }
  })
  
  // Strategy 2: Extract from existing text elements (fallback)
  if (validTexts.length === 0) {
    const textElements = edgeGroup.querySelectorAll('text')
    textElements.forEach(textEl => {
      const content = textEl.textContent?.trim()
      if (content) {
        const pos = extractPosition(textEl)
        
        if (!isTextDuplicate(content, pos.x, pos.y, processedTexts)) {
          const fontSize = textEl.getAttribute('font-size') || 
                          textEl.style.fontSize || 
                          '12'
          
          validTexts.push({
            content,
            x: pos.x,
            y: pos.y,
            fontSize: fontSize.replace('px', '')
          })
          addProcessedText(content, pos.x, pos.y, processedTexts)
          console.log(`Edge Strategy 2 - Text element: "${content}" at (${pos.x}, ${pos.y})`)
        }
      }
    })
  }
  
  // Strategy 3: If no specific elements found, extract from group's general content
  if (validTexts.length === 0) {
    const content = edgeGroup.textContent?.trim()
    if (content) {
      // Try to find any rect or positioned element for positioning
      const positionedElement = edgeGroup.querySelector('foreignObject, text, rect') || edgeGroup
      const pos = extractPosition(positionedElement)
      
      if (!isTextDuplicate(content, pos.x, pos.y, processedTexts)) {
        validTexts.push({
          content,
          x: pos.x,
          y: pos.y,
          fontSize: '12'
        })
        addProcessedText(content, pos.x, pos.y, processedTexts)
        console.log(`Edge Strategy 3 - General content: "${content}" at (${pos.x}, ${pos.y})`)
      }
    }
  }
  
  // Create text elements (smaller max width for edge labels)
  validTexts.forEach(({content, x, y, fontSize}) => {
    const maxWidth = 100 // Smaller width for edge labels
    const text = createWrappedText(content, x, y, fontSize || '12', maxWidth)
    target.appendChild(text)
    console.log(`✅ Created edge text: "${content}" at (${x.toFixed(1)}, ${y.toFixed(1)}) size: ${fontSize || '12'}`)
  })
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

function createText(element: Element, processedTexts: Map<string, {x: number, y: number, count: number}>): SVGTextElement | null {
  console.log('Processing text element:', element, 'Content:', element.textContent, 'Children:', element.children.length)
  
  const text = document.createElementNS('http://www.w3.org/2000/svg', 'text')
  
  // Get position with fallbacks
  let x = element.getAttribute('x') || '0'
  let y = element.getAttribute('y') || '0'
  
  // If x/y are missing, try to get from parent group or calculate from bbox
  if (x === '0' && y === '0') {
    let parent = element.parentElement
    while (parent && parent.tagName !== 'svg') {
      const transform = parent.getAttribute('transform')
      if (transform) {
        const translateMatch = transform.match(/translate\(([^,\)]+),?\s*([^,\)]+)?\)/)
        if (translateMatch) {
          x = translateMatch[1] || '0'
          y = translateMatch[2] || '0'
          break
        }
      }
      parent = parent.parentElement
    }
  }
  
  text.setAttribute('x', x)
  text.setAttribute('y', y)
  
  // Copy other attributes
  copyAttributes(element, text, ['transform', 'text-anchor', 'dominant-baseline'])
  
  // Force black fill and visible styling
  text.setAttribute('fill', '#000000')
  text.setAttribute('font-family', 'Arial, sans-serif')
  text.setAttribute('font-size', element.getAttribute('font-size') || '14')
  text.setAttribute('opacity', '1')
  
  // Extract text content more aggressively
  let textContent = ''
  let hasChildren = false
  
  // Process all children recursively
  const processNode = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const content = node.textContent?.trim()
      if (content) {
        textContent += content
      }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const elem = node as Element
      if (elem.tagName === 'tspan') {
        const tspan = document.createElementNS('http://www.w3.org/2000/svg', 'tspan')
        copyAttributes(elem, tspan, ['x', 'y', 'dx', 'dy'])
        tspan.setAttribute('fill', '#000000')
        
        // Process tspan content recursively
        elem.childNodes.forEach(processNode)
        const tspanText = elem.textContent?.trim() || ''
        if (tspanText) {
          tspan.textContent = tspanText
          text.appendChild(tspan)
          textContent += tspanText
          hasChildren = true
        }
      } else {
        // Process other elements recursively
        elem.childNodes.forEach(processNode)
      }
    }
  }
  
  element.childNodes.forEach(processNode)
  
  // If no content from children, try direct textContent
  if (!textContent && element.textContent) {
    textContent = element.textContent.trim()
  }
  
  // Set text content if we found any
  if (textContent) {
    const posX = parseFloat(x)
    const posY = parseFloat(y)
    
    // Check for duplicates using position-aware logic
    if (isTextDuplicate(textContent, posX, posY, processedTexts)) {
      console.log(`❌ Skipped duplicate text element: "${textContent}"`)
      return null
    }
    
    // Only set textContent if we don't have tspan children
    if (!hasChildren) {
      text.textContent = textContent
    }
    
    addProcessedText(textContent, posX, posY, processedTexts)
    console.log(`✅ Created text element: "${textContent}" at (${x}, ${y})`)
    return text
  }
  
  console.log('❌ Skipped text element - no content found:', element)
  return null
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