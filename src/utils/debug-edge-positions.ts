/**
 * Debug utility to check actual edge label positions in the original SVG
 */
export function debugEdgeLabelPositions(svg: SVGElement): void {
  console.log('=== DEBUG: Edge Label Positions ===')
  
  const edgeLabels = svg.querySelectorAll('g.edgeLabel')
  console.log(`Found ${edgeLabels.length} edge labels`)
  
  edgeLabels.forEach((edgeLabel, index) => {
    console.log(`\n--- Edge Label ${index + 1} ---`)
    
    // Get transform
    const transform = edgeLabel.getAttribute('transform')
    console.log('Transform attribute:', transform)
    
    // Parse transform
    if (transform) {
      const translateMatch = transform.match(/translate\(([^,]+),([^)]+)\)/)
      if (translateMatch) {
        console.log('Parsed position:', {
          x: parseFloat(translateMatch[1]),
          y: parseFloat(translateMatch[2])
        })
      }
    }
    
    // Check for nested g.label
    const labelGroup = edgeLabel.querySelector('g.label')
    if (labelGroup) {
      const labelTransform = labelGroup.getAttribute('transform')
      console.log('Nested g.label transform:', labelTransform)
    }
    
    // Check foreignObject
    const fo = edgeLabel.querySelector('foreignObject')
    if (fo) {
      console.log('ForeignObject attributes:', {
        x: fo.getAttribute('x'),
        y: fo.getAttribute('y'),
        width: fo.getAttribute('width'),
        height: fo.getAttribute('height')
      })
      
      const span = fo.querySelector('.edgeLabel')
      if (span) {
        console.log('Text content:', span.textContent?.trim())
      }
    }
    
    // Check actual DOM position
    if (edgeLabel instanceof HTMLElement || edgeLabel instanceof SVGElement) {
      const rect = edgeLabel.getBoundingClientRect()
      console.log('Bounding rect:', {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height
      })
    }
  })
}