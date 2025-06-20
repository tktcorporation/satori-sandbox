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

  // Get the inner content of the original SVG
  const innerContent = originalSvg.innerHTML

  // Create a new SVG with proper structure
  const newSvg = `<svg 
    xmlns="http://www.w3.org/2000/svg" 
    xmlns:xlink="http://www.w3.org/1999/xlink"
    width="${width}" 
    height="${height}" 
    viewBox="0 0 ${width} ${height}"
    style="background-color: ${backgroundColor};"
  >
    <rect width="${width}" height="${height}" fill="${backgroundColor}" />
    <g transform="translate(${offsetX}, ${offsetY}) scale(${scale})">
      ${innerContent}
    </g>
  </svg>`

  return newSvg
}

// Enhanced cleanup specifically for Figma and Mac Preview
export const enhancedCleanupSvgForFigma = (svgString: string): string => {
  const parser = new DOMParser()
  const doc = parser.parseFromString(svgString, 'image/svg+xml')
  const svg = doc.querySelector('svg')

  if (!svg) {
    throw new Error('Invalid SVG')
  }

  // Remove all marker definitions and references (known issue with Figma)
  const markers = svg.querySelectorAll('marker')
  markers.forEach(marker => marker.remove())
  
  // Remove marker attributes from paths
  svg.querySelectorAll('[marker-end], [marker-start], [marker-mid]').forEach(element => {
    element.removeAttribute('marker-end')
    element.removeAttribute('marker-start')
    element.removeAttribute('marker-mid')
  })

  // Convert all text elements to paths (better compatibility)
  // Note: This is a simplified approach - in production you'd want to use a library
  const texts = svg.querySelectorAll('text')
  texts.forEach(text => {
    // For now, we'll just ensure text has proper fill
    if (!text.getAttribute('fill')) {
      text.setAttribute('fill', '#000000')
    }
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