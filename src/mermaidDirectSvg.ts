import { renderMermaidToSvg } from './mermaidToSvg'

export interface MermaidDirectSvgOptions {
  width?: number
  height?: number
  padding?: number
  backgroundColor?: string
}

export const convertMermaidToDirectSvg = async (
  mermaidCode: string,
  options: MermaidDirectSvgOptions = {}
): Promise<string> => {
  const {
    width = 800,
    height = 600,
    padding = 40,
    backgroundColor = '#ffffff',
  } = options

  // First, render Mermaid diagram to SVG
  const mermaidSvg = await renderMermaidToSvg(mermaidCode)

  // Parse the SVG to get dimensions and content
  const parser = new DOMParser()
  const svgDoc = parser.parseFromString(mermaidSvg, 'image/svg+xml')
  const originalSvg = svgDoc.querySelector('svg')
  
  if (!originalSvg) {
    throw new Error('Invalid SVG generated from Mermaid')
  }

  // Get original dimensions
  const viewBox = originalSvg.getAttribute('viewBox')
  let originalWidth = 600
  let originalHeight = 400
  
  if (viewBox) {
    const [, , vbWidth, vbHeight] = viewBox.split(' ').map(Number)
    originalWidth = vbWidth || originalWidth
    originalHeight = vbHeight || originalHeight
  } else {
    originalWidth = parseInt(originalSvg.getAttribute('width') || '600')
    originalHeight = parseInt(originalSvg.getAttribute('height') || '400')
  }

  // Calculate scale to fit within target dimensions with padding
  const scaleX = (width - 2 * padding) / originalWidth
  const scaleY = (height - 2 * padding) / originalHeight
  const scale = Math.min(scaleX, scaleY, 1) // Don't scale up, only down if needed

  const scaledWidth = originalWidth * scale
  const scaledHeight = originalHeight * scale

  // Center the diagram
  const offsetX = (width - scaledWidth) / 2
  const offsetY = (height - scaledHeight) / 2

  // Get all children of the original SVG (including defs, style, etc.)
  const allChildren = Array.from(originalSvg.childNodes)
    .map(node => {
      if (node.nodeType === Node.ELEMENT_NODE) {
        return (node as Element).outerHTML
      }
      return ''
    })
    .join('')

  // Create a new SVG with proper structure
  const newSvg = `<svg 
    xmlns="http://www.w3.org/2000/svg" 
    xmlns:xlink="http://www.w3.org/1999/xlink"
    width="${width}" 
    height="${height}" 
    viewBox="0 0 ${width} ${height}"
    style="background-color: ${backgroundColor};"
  >
    <defs>
      <style type="text/css">
        text { font-family: Arial, sans-serif; fill: #000000; }
        .node text { fill: #000000 !important; }
        .label { fill: #000000 !important; }
        .nodeLabel { fill: #000000 !important; }
        .edgeLabel { fill: #000000 !important; }
        .messageText { fill: #000000 !important; }
        .labelText { fill: #000000 !important; }
        .cluster-label { fill: #000000 !important; }
        tspan { fill: #000000 !important; }
      </style>
    </defs>
    <rect width="${width}" height="${height}" fill="${backgroundColor}" />
    <g transform="translate(${offsetX}, ${offsetY}) scale(${scale})">
      ${allChildren}
    </g>
  </svg>`

  return newSvg
}

// Helper function to parse style string
const parseStyleString = (styleStr: string): Record<string, string> => {
  const styles: Record<string, string> = {}
  styleStr.split(';').forEach(style => {
    const [key, value] = style.split(':').map(s => s.trim())
    if (key && value) {
      styles[key] = value
    }
  })
  return styles
}

// Helper function to apply CSS rules as inline styles
const applyInlineStyles = (svg: SVGElement, cssText: string) => {
  // Simple CSS parser for basic rules
  const rules = cssText.match(/[^{]+\{[^}]+\}/g) || []
  
  rules.forEach(rule => {
    const match = rule.match(/^([^{]+)\{([^}]+)\}$/)
    if (!match) return

    const selector = match[1].trim()
    const styles = match[2].trim()
    
    try {
      const elements = svg.querySelectorAll(selector)
      elements.forEach(element => {
        const currentStyle = element.getAttribute('style') || ''
        element.setAttribute('style', `${currentStyle}; ${styles}`)
      })
    } catch (_e) {
      // Skip invalid selectors
    }
  })
}

// Enhanced cleanup specifically for Figma and Mac Preview
export const enhancedCleanupSvgForFigma = (svgString: string): string => {
  const parser = new DOMParser()
  const doc = parser.parseFromString(svgString, 'image/svg+xml')
  const svg = doc.querySelector('svg')

  if (!svg) {
    throw new Error('Invalid SVG')
  }

  // Process and inline all styles
  const styleTags = svg.querySelectorAll('style')
  styleTags.forEach(styleTag => {
    const cssText = styleTag.textContent || ''
    // Apply styles inline before removing the style tag
    applyInlineStyles(svg, cssText)
    styleTag.remove()
  })

  // Remove all marker definitions and references (known issue with Figma)
  const markers = svg.querySelectorAll('marker')
  markers.forEach(marker => marker.remove())
  
  // Remove marker attributes from paths
  svg.querySelectorAll('[marker-end], [marker-start], [marker-mid]').forEach(element => {
    element.removeAttribute('marker-end')
    element.removeAttribute('marker-start')
    element.removeAttribute('marker-mid')
  })

  // Fix text elements for better compatibility
  const textElements = svg.querySelectorAll('text, tspan')
  textElements.forEach(text => {
    // Check parent g element for styles
    let parent = text.parentElement
    while (parent && parent.tagName !== 'svg') {
      const parentStyle = parent.getAttribute('style')
      if (parentStyle) {
        const parentStyleObj = parseStyleString(parentStyle)
        // Apply parent styles if element doesn't have them
        if (parentStyleObj.fill && !text.getAttribute('fill')) {
          text.setAttribute('fill', parentStyleObj.fill)
        }
      }
      parent = parent.parentElement
    }
    
    // Ensure text has proper fill
    if (!text.getAttribute('fill')) {
      text.setAttribute('fill', '#000000')
    }
    
    // Add font family if missing
    if (!text.getAttribute('font-family')) {
      text.setAttribute('font-family', 'Arial, sans-serif')
    }
    
    // Ensure font size is set
    if (!text.getAttribute('font-size')) {
      text.setAttribute('font-size', '14')
    }
    
    // Copy any style attributes to direct attributes
    const style = text.getAttribute('style')
    if (style) {
      const styleObj = parseStyleString(style)
      if (styleObj.fill && !text.getAttribute('fill')) {
        text.setAttribute('fill', styleObj.fill)
      }
      if (styleObj['font-family'] && !text.getAttribute('font-family')) {
        text.setAttribute('font-family', styleObj['font-family'])
      }
      if (styleObj['font-size'] && !text.getAttribute('font-size')) {
        text.setAttribute('font-size', styleObj['font-size'])
      }
      if (styleObj['font-weight']) {
        text.setAttribute('font-weight', styleObj['font-weight'])
      }
    }
    
    // Ensure text is visible
    text.removeAttribute('opacity')
    text.removeAttribute('fill-opacity')
    text.removeAttribute('stroke-opacity')
    
    // Remove any clip-path that might hide the text
    text.removeAttribute('clip-path')
    
    // Ensure fill is not "none"
    if (text.getAttribute('fill') === 'none') {
      text.setAttribute('fill', '#000000')
    }
  })
  
  // Remove all clipPath and mask elements that might hide content
  svg.querySelectorAll('clipPath, mask').forEach(element => element.remove())
  
  // Remove foreignObject elements (not supported in many contexts)
  svg.querySelectorAll('foreignObject').forEach(element => element.remove())
  
  // Force all white or transparent text to be black
  svg.querySelectorAll('text, tspan').forEach(text => {
    const fill = text.getAttribute('fill')
    if (fill === '#ffffff' || fill === 'white' || fill === 'transparent' || fill === 'rgba(255,255,255,1)') {
      text.setAttribute('fill', '#000000')
    }
    
    // Log text content for debugging
    const textContent = text.textContent?.trim()
    if (textContent) {
      console.log('Text element found:', textContent, 'Fill:', text.getAttribute('fill'))
    }
  })
  
  // Also check g elements that might contain text
  svg.querySelectorAll('g.node, g.label, g.edgeLabel').forEach(g => {
    g.querySelectorAll('text, tspan').forEach(text => {
      if (!text.getAttribute('fill') || text.getAttribute('fill') === 'none') {
        text.setAttribute('fill', '#000000')
      }
    })
  })

  // Ensure all paths have explicit fill/stroke
  svg.querySelectorAll('path, rect, circle, ellipse, polygon, polyline').forEach(element => {
    const fill = element.getAttribute('fill')
    const stroke = element.getAttribute('stroke')
    
    // If no fill or stroke is set, ensure it's explicit
    if (!fill && !stroke) {
      element.setAttribute('fill', 'none')
      element.setAttribute('stroke', '#000000')
    }
  })

  // Remove any embedded images
  svg.querySelectorAll('image').forEach(img => img.remove())

  // Serialize back to string
  const serializer = new XMLSerializer()
  return serializer.serializeToString(svg)
}