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
  
  // Process all visual elements
  processElement(svg, newSvg)
  
  // Serialize
  const serializer = new XMLSerializer()
  return serializer.serializeToString(newSvg)
}

function processElement(source: Element, target: Element) {
  // Skip certain elements
  const skipTags = ['defs', 'style', 'script', 'foreignObject', 'marker']
  
  source.childNodes.forEach(node => {
    if (node.nodeType !== Node.ELEMENT_NODE) return
    
    const element = node as Element
    const tagName = element.tagName.toLowerCase()
    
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
        const text = createText(element)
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
        processElement(element, target)
    }
  })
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

function createText(element: Element): SVGTextElement | null {
  const text = document.createElementNS('http://www.w3.org/2000/svg', 'text')
  
  copyAttributes(element, text, ['x', 'y', 'transform', 'text-anchor', 'dominant-baseline'])
  
  // Force black fill
  text.setAttribute('fill', '#000000')
  text.setAttribute('font-family', 'Arial, sans-serif')
  text.setAttribute('font-size', element.getAttribute('font-size') || '14')
  
  // Process children (text content and tspans)
  element.childNodes.forEach(child => {
    if (child.nodeType === Node.TEXT_NODE) {
      const textNode = document.createTextNode(child.textContent || '')
      text.appendChild(textNode)
    } else if (child.nodeType === Node.ELEMENT_NODE && (child as Element).tagName === 'tspan') {
      const tspan = document.createElementNS('http://www.w3.org/2000/svg', 'tspan')
      copyAttributes(child as Element, tspan, ['x', 'y', 'dx', 'dy'])
      tspan.setAttribute('fill', '#000000')
      tspan.textContent = child.textContent || ''
      text.appendChild(tspan)
    }
  })
  
  // If no content, try textContent
  if (!text.textContent && element.textContent) {
    text.textContent = element.textContent
  }
  
  return text.textContent ? text : null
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