/**
 * Debug utility to understand the complete SVG structure including transforms
 */
export function debugSvgStructure(svg: SVGElement): void {
  console.log('=== COMPLETE SVG STRUCTURE DEBUG ===')
  
  // Get SVG dimensions
  console.log('\nSVG Root:')
  console.log('  Width:', svg.getAttribute('width'))
  console.log('  Height:', svg.getAttribute('height'))
  console.log('  ViewBox:', svg.getAttribute('viewBox'))
  
  // Find the main group that contains everything
  const mainGroup = svg.querySelector('g')
  if (mainGroup) {
    console.log('\nMain Group:')
    console.log('  Transform:', mainGroup.getAttribute('transform'))
    console.log('  Class:', mainGroup.getAttribute('class'))
  }
  
  // Find all edge labels and their actual positions
  console.log('\n=== EDGE LABELS WITH FULL CONTEXT ===')
  const edgeLabels = svg.querySelectorAll('g.edgeLabel')
  
  edgeLabels.forEach((edgeLabel, index) => {
    console.log(`\nEdge Label ${index + 1}:`)
    
    // Get the complete transform chain
    let current: Element | null = edgeLabel
    const transforms: string[] = []
    while (current && current !== svg) {
      const transform = current.getAttribute('transform')
      const classes = current.getAttribute('class')
      const id = current.getAttribute('id')
      if (transform || classes || id) {
        transforms.push(`${current.tagName}${id ? '#' + id : ''}${classes ? '.' + classes : ''}: ${transform || 'no-transform'}`)
      }
      current = current.parentElement
    }
    console.log('  Transform chain (bottom to top):', transforms)
    
    // Get the edgeLabel's own transform
    const edgeLabelTransform = edgeLabel.getAttribute('transform')
    console.log('  Direct transform:', edgeLabelTransform)
    
    // Parse the transform
    if (edgeLabelTransform) {
      const match = edgeLabelTransform.match(/translate\(([^,]+),([^)]+)\)/)
      if (match) {
        console.log('  Parsed position: x =', match[1], ', y =', match[2])
      }
    }
    
    // Check for nested label group
    const labelGroup = edgeLabel.querySelector('g.label')
    if (labelGroup) {
      const labelTransform = labelGroup.getAttribute('transform')
      console.log('  Nested g.label transform:', labelTransform)
      
      // Check foreignObject inside label
      const fo = labelGroup.querySelector('foreignObject')
      if (fo) {
        console.log('  ForeignObject:', {
          x: fo.getAttribute('x'),
          y: fo.getAttribute('y'),
          width: fo.getAttribute('width'),
          height: fo.getAttribute('height')
        })
        
        const span = fo.querySelector('.edgeLabel')
        if (span) {
          console.log('  Text:', span.textContent?.trim())
        }
      }
    }
  })
  
  // Find all clusters (subgraphs)
  console.log('\n=== CLUSTERS (SUBGRAPHS) ===')
  const clusters = svg.querySelectorAll('g.cluster')
  
  clusters.forEach((cluster, index) => {
    console.log(`\nCluster ${index + 1}:`)
    console.log('  ID:', cluster.getAttribute('id'))
    console.log('  Transform:', cluster.getAttribute('transform'))
    
    const rect = cluster.querySelector('rect')
    if (rect) {
      console.log('  Rect:', {
        x: rect.getAttribute('x'),
        y: rect.getAttribute('y'),
        width: rect.getAttribute('width'),
        height: rect.getAttribute('height')
      })
    }
  })
  
  // Check if there's a global transform on the main container
  console.log('\n=== GLOBAL TRANSFORMS ===')
  const allGroups = svg.querySelectorAll('g')
  allGroups.forEach((group, index) => {
    if (index < 3) { // Only show first few to avoid clutter
      const transform = group.getAttribute('transform')
      const classes = group.getAttribute('class')
      if (transform && !classes?.includes('node') && !classes?.includes('edge')) {
        console.log(`Group ${index}: class="${classes}" transform="${transform}"`)
      }
    }
  })
}