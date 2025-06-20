import { renderMermaidToSvg } from '../mermaidToSvg'

/**
 * Debug function to analyze subgraph structure
 */
export async function analyzeSubgraphStructure() {
  const mermaidWithSubgraph = `graph TD
    A[Outside] -->|Link 1| B[Also Outside]
    
    subgraph sub1 [Subgraph One]
      C[Inside Sub1] -->|Sub Link 1| D[Also Inside Sub1]
      D -->|Sub Link 2| E[Still Inside Sub1]
    end
    
    subgraph sub2 [Subgraph Two]
      F[Inside Sub2] -->|Sub Link 3| G[Also Inside Sub2]
    end
    
    B -->|Cross Link| C
    E -->|Exit Link| F
    G -->|Final Link| H[Outside Again]`
  
  console.log('=== ANALYZING SUBGRAPH STRUCTURE ===')
  console.log('Mermaid code:', mermaidWithSubgraph)
  
  try {
    const svg = await renderMermaidToSvg(mermaidWithSubgraph, 'subgraph-debug')
    
    // Parse the SVG
    const parser = new DOMParser()
    const doc = parser.parseFromString(svg, 'image/svg+xml')
    const svgEl = doc.querySelector('svg')
    
    if (!svgEl) {
      console.error('No SVG found')
      return
    }
    
    // Analyze overall structure
    console.log('\n=== SVG STRUCTURE ===')
    console.log('SVG dimensions:', svgEl.getAttribute('width'), 'x', svgEl.getAttribute('height'))
    console.log('ViewBox:', svgEl.getAttribute('viewBox'))
    
    // Find subgraph groups
    console.log('\n=== SUBGRAPH GROUPS ===')
    const subgraphGroups = svgEl.querySelectorAll('[class*="cluster"]')
    console.log(`Found ${subgraphGroups.length} subgraph groups`)
    
    subgraphGroups.forEach((subgraph, index) => {
      console.log(`\nSubgraph ${index + 1}:`)
      console.log('  ID:', subgraph.getAttribute('id'))
      console.log('  Class:', subgraph.getAttribute('class'))
      console.log('  Transform:', subgraph.getAttribute('transform'))
      
      // Check parent hierarchy
      let parent = subgraph.parentElement
      let depth = 0
      while (parent && parent !== svgEl as Element) {
        depth++
        console.log(`  Parent ${depth}:`, parent.tagName, parent.getAttribute('class'), parent.getAttribute('transform'))
        parent = parent.parentElement
      }
    })
    
    // Find edges
    console.log('\n=== EDGES (PATHS) ===')
    const edges = svgEl.querySelectorAll('g.edge-pattern')
    console.log(`Found ${edges.length} edges`)
    
    edges.forEach((edge, index) => {
      console.log(`\nEdge ${index + 1}:`)
      const edgeId = edge.getAttribute('id')
      console.log('  ID:', edgeId)
      
      // Check which nodes it connects
      const pathEl = edge.querySelector('path')
      if (pathEl) {
        const pathClass = pathEl.getAttribute('class')
        console.log('  Path class:', pathClass)
        
        // Look for arrowhead marker
        const markerEnd = pathEl.getAttribute('marker-end')
        console.log('  Marker-end:', markerEnd)
      }
      
      // Check if the edge is between nodes in a subgraph
      // This is tricky because edges are not nested in subgraphs
      console.log('  Edge position in DOM:', edge.parentElement?.getAttribute('class'))
    })
    
    // Analyze edge labels
    console.log('\n=== EDGE LABELS ===')
    const edgeLabels = svgEl.querySelectorAll('g.edgeLabel')
    console.log(`Found ${edgeLabels.length} edge labels total`)
    
    edgeLabels.forEach((edgeLabel, index) => {
      console.log(`\nEdge Label ${index + 1}:`)
      console.log('  ID:', edgeLabel.getAttribute('id'))
      console.log('  Transform:', edgeLabel.getAttribute('transform'))
      
      // Get text content
      const fo = edgeLabel.querySelector('foreignObject')
      if (fo) {
        const span = fo.querySelector('.edgeLabel')
        if (span) {
          console.log('  Text:', span.textContent?.trim())
        }
        console.log('  ForeignObject position:', fo.getAttribute('x'), fo.getAttribute('y'))
      }
      
      // Check parent hierarchy to understand structure
      let parent = edgeLabel.parentElement
      let depth = 0
      const hierarchy: string[] = []
      while (parent && depth < 5) {
        const desc = `${parent.tagName}.${parent.getAttribute('class') || 'no-class'}`
        hierarchy.push(desc)
        parent = parent.parentElement
        depth++
      }
      console.log('  Parent hierarchy:', hierarchy.join(' > '))
      
      // Check if inside subgraph
      const insideCluster = edgeLabel.closest('[class*="cluster"]')
      if (insideCluster) {
        console.log('  Inside subgraph:', insideCluster.getAttribute('id'))
        
        // Calculate accumulated transforms
        let current = edgeLabel as Element | null
        let transforms: string[] = []
        while (current && current !== svgEl) {
          const transform = current.getAttribute('transform')
          if (transform) {
            transforms.push(`${current.tagName}.${current.getAttribute('class')}: ${transform}`)
          }
          current = current.parentElement
        }
        console.log('  Transform chain:', transforms)
      } else {
        console.log('  Outside subgraph')
        
        // Check which edge this label belongs to
        // In Mermaid, edge labels are siblings to edges, not children
        const allGs = Array.from(svgEl.querySelectorAll('g'))
        const edgeLabelIndex = allGs.indexOf(edgeLabel as Element)
        console.log('  Position in all g elements:', edgeLabelIndex)
      }
    })
    
    // Analyze nodes for comparison
    console.log('\n=== NODES IN SUBGRAPHS ===')
    const nodes = svgEl.querySelectorAll('g.node')
    nodes.forEach((node, index) => {
      const insideCluster = node.closest('[class*="cluster"]')
      if (insideCluster) {
        console.log(`\nNode ${index + 1} in subgraph:`)
        console.log('  Node ID:', node.getAttribute('id'))
        console.log('  Subgraph:', insideCluster.getAttribute('id'))
        console.log('  Node transform:', node.getAttribute('transform'))
      }
    })
    
    // Output full subgraph SVG for inspection
    console.log('\n=== FULL SUBGRAPH SVG ===')
    subgraphGroups.forEach((group, index) => {
      console.log(`\nSubgraph ${index + 1} SVG:`)
      console.log(new XMLSerializer().serializeToString(group))
    })
    
    return {
      svg,
      subgraphCount: subgraphGroups.length,
      edgeLabelCount: edgeLabels.length,
      structure: {
        subgraphs: Array.from(subgraphGroups).map(g => ({
          id: g.getAttribute('id'),
          class: g.getAttribute('class'),
          transform: g.getAttribute('transform'),
        })),
        edgeLabels: Array.from(edgeLabels).map(el => ({
          id: el.getAttribute('id'),
          transform: el.getAttribute('transform'),
          text: el.querySelector('.edgeLabel')?.textContent?.trim(),
          insideSubgraph: !!el.closest('[class*="cluster"]'),
        })),
      },
    }
  } catch (error) {
    console.error('Error analyzing subgraph:', error)
    return null
  }
}

/**
 * Get accumulated transform for an element, considering subgraph boundaries
 */
export function getAccumulatedTransformWithSubgraph(
  element: Element,
  stopAt?: Element
): { x: number; y: number; transforms: string[] } {
  let x = 0
  let y = 0
  const transforms: string[] = []
  let current: Element | null = element
  
  while (current && current !== stopAt && current.parentElement) {
    const transform = current.getAttribute('transform')
    if (transform) {
      transforms.push(`${current.tagName}.${current.getAttribute('class') || 'no-class'}: ${transform}`)
      
      // Parse translate
      const translateMatch = transform.match(/translate\(([^,]+),([^)]+)\)/)
      if (translateMatch) {
        x += parseFloat(translateMatch[1]) || 0
        y += parseFloat(translateMatch[2]) || 0
      }
      
      // Parse matrix
      const matrixMatch = transform.match(/matrix\(([^,]+),([^,]+),([^,]+),([^,]+),([^,]+),([^)]+)\)/)
      if (matrixMatch) {
        x += parseFloat(matrixMatch[5]) || 0
        y += parseFloat(matrixMatch[6]) || 0
      }
    }
    
    current = current.parentElement
  }
  
  return { x, y, transforms }
}