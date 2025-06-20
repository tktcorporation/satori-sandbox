export function debugEdgeLabelPositions(mermaidSvg: string): void {
  console.log('=== EDGE LABEL POSITION DEBUG ===')
  
  const parser = new DOMParser()
  const doc = parser.parseFromString(mermaidSvg, 'image/svg+xml')
  const svg = doc.querySelector('svg')
  if (!svg) return
  
  // Find all edge label groups
  const edgeLabels = svg.querySelectorAll('g.edgeLabel')
  console.log(`Found ${edgeLabels.length} edge labels`)
  
  edgeLabels.forEach((edgeLabel, index) => {
    console.log(`\n--- Edge Label ${index + 1} ---`)
    
    // Get the edge label's own transform
    const edgeLabelTransform = edgeLabel.getAttribute('transform')
    console.log('Edge label transform:', edgeLabelTransform)
    
    // Check if inside a subgraph
    const cluster = edgeLabel.closest('g.cluster')
    if (cluster) {
      console.log('Inside cluster:', cluster.getAttribute('id'))
      const clusterTransform = cluster.getAttribute('transform')
      console.log('Cluster transform:', clusterTransform)
    }
    
    // Find the nested g.label
    const labelGroup = edgeLabel.querySelector('g.label')
    if (labelGroup) {
      const labelTransform = labelGroup.getAttribute('transform')
      console.log('Label group transform:', labelTransform)
      
      // Find foreignObject
      const fo = labelGroup.querySelector('foreignObject')
      if (fo) {
        console.log('ForeignObject:', {
          x: fo.getAttribute('x'),
          y: fo.getAttribute('y'),
          width: fo.getAttribute('width'),
          height: fo.getAttribute('height')
        })
        
        // Get text content
        const text = fo.querySelector('.edgeLabel')?.textContent?.trim()
        console.log('Text content:', text)
      }
    }
    
    // Calculate final position
    let x = 0, y = 0
    
    // Parse edge label transform
    if (edgeLabelTransform) {
      const match = edgeLabelTransform.match(/translate\(([^,]+),([^)]+)\)/)
      if (match) {
        x = parseFloat(match[1]) || 0
        y = parseFloat(match[2]) || 0
      }
    }
    
    console.log('Calculated position:', { x, y })
    
    // Check the actual path this label belongs to
    const allGroups = Array.from(svg.querySelectorAll('g'))
    const edgeLabelIndex = allGroups.indexOf(edgeLabel as Element)
    
    // Look for the edge path before this label
    for (let i = edgeLabelIndex - 1; i >= 0; i--) {
      const group = allGroups[i]
      if (group.classList.contains('edgePath')) {
        const path = group.querySelector('path')
        if (path) {
          const d = path.getAttribute('d')
          console.log('Associated edge path:', d?.substring(0, 50) + '...')
          
          // Check if this edge is inside a cluster
          const edgeCluster = group.closest('g.cluster')
          if (edgeCluster) {
            console.log('Edge is inside cluster:', edgeCluster.getAttribute('id'))
          }
          break
        }
      }
    }
  })
  
  // Also analyze cluster structure
  console.log('\n=== CLUSTER STRUCTURE ===')
  const clusters = svg.querySelectorAll('g.cluster')
  clusters.forEach((cluster, index) => {
    console.log(`\nCluster ${index + 1}:`)
    console.log('ID:', cluster.getAttribute('id'))
    console.log('Transform:', cluster.getAttribute('transform'))
    
    // Count nodes and edges inside
    const nodes = cluster.querySelectorAll('g.node').length
    const edges = cluster.querySelectorAll('g.edgePath').length
    const labels = cluster.querySelectorAll('g.edgeLabel').length
    
    console.log(`Contains: ${nodes} nodes, ${edges} edges, ${labels} edge labels`)
  })
}