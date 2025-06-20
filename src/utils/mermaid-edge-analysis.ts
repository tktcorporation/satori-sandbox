import { Logger } from '../types/svg.types'

/**
 * Analyze which nodes an edge connects based on edge path and node positions
 */
export function analyzeEdgeConnections(
  svg: SVGElement,
  logger?: Logger
): Map<Element, { fromNode: Element | null; toNode: Element | null }> {
  const edgeConnections = new Map<Element, { fromNode: Element | null; toNode: Element | null }>()
  
  // Get all nodes with their positions
  const nodes = svg.querySelectorAll('g.node')
  const nodePositions = new Map<Element, { x: number; y: number; id: string }>()
  
  nodes.forEach(node => {
    const transform = node.getAttribute('transform')
    if (transform) {
      const match = transform.match(/translate\(([^,]+),([^)]+)\)/)
      if (match) {
        nodePositions.set(node, {
          x: parseFloat(match[1]),
          y: parseFloat(match[2]),
          id: node.getAttribute('id') || 'unknown'
        })
      }
    }
  })
  
  // Get all edges
  const edges = svg.querySelectorAll('g.edge-pattern, g[class*="edge"]')
  
  edges.forEach(edge => {
    const path = edge.querySelector('path')
    if (!path) return
    
    const d = path.getAttribute('d')
    if (!d) return
    
    // Extract start and end points from path
    // M = moveto (start), L = lineto, C = curveto
    const startMatch = d.match(/M\s*([\d.-]+),\s*([\d.-]+)/)
    const endMatch = d.match(/[LC]\s*([\d.-]+),\s*([\d.-]+)\s*$/)
    
    if (startMatch && endMatch) {
      const startX = parseFloat(startMatch[1])
      const startY = parseFloat(startMatch[2])
      const endX = parseFloat(endMatch[1])
      const endY = parseFloat(endMatch[2])
      
      // Find closest nodes to start and end points
      let fromNode: Element | null = null
      let toNode: Element | null = null
      let minStartDist = Infinity
      let minEndDist = Infinity
      
      nodePositions.forEach((pos, node) => {
        const startDist = Math.sqrt(Math.pow(pos.x - startX, 2) + Math.pow(pos.y - startY, 2))
        const endDist = Math.sqrt(Math.pow(pos.x - endX, 2) + Math.pow(pos.y - endY, 2))
        
        if (startDist < minStartDist) {
          minStartDist = startDist
          fromNode = node
        }
        
        if (endDist < minEndDist) {
          minEndDist = endDist
          toNode = node
        }
      })
      
      edgeConnections.set(edge, { fromNode, toNode })
      
      if (logger && fromNode && toNode) {
        logger.debug('Edge connection analysis', {
          edgeId: edge.getAttribute('id'),
          fromNodeId: fromNode.getAttribute('id'),
          toNodeId: toNode.getAttribute('id'),
          startPoint: { x: startX, y: startY },
          endPoint: { x: endX, y: endY }
        })
      }
    }
  })
  
  return edgeConnections
}

/**
 * Determine if an edge connects nodes within a subgraph
 */
export function isEdgeInSubgraph(
  fromNode: Element | null,
  toNode: Element | null
): { inSubgraph: boolean; subgraphId: string | null } {
  if (!fromNode || !toNode) {
    return { inSubgraph: false, subgraphId: null }
  }
  
  const fromCluster = fromNode.closest('[class*="cluster"]')
  const toCluster = toNode.closest('[class*="cluster"]')
  
  // Both nodes must be in the same cluster
  if (fromCluster && toCluster && fromCluster === toCluster) {
    return {
      inSubgraph: true,
      subgraphId: fromCluster.getAttribute('id')
    }
  }
  
  return { inSubgraph: false, subgraphId: null }
}

/**
 * Calculate edge label position considering subgraph offsets
 */
export function calculateSubgraphAwareEdgeLabelPosition(
  edgeLabel: Element,
  svg: SVGElement,
  logger?: Logger
): { x: number; y: number } {
  // Get base position from edge label transform
  const transform = edgeLabel.getAttribute('transform')
  let baseX = 0, baseY = 0
  
  if (transform) {
    const match = transform.match(/translate\(([^,]+),([^)]+)\)/)
    if (match) {
      baseX = parseFloat(match[1])
      baseY = parseFloat(match[2])
    }
  }
  
  // Try to find which edge this label belongs to
  // Edge labels are usually right after their corresponding edge in DOM order
  const allElements = Array.from(svg.querySelectorAll('g'))
  const labelIndex = allElements.indexOf(edgeLabel as Element)
  
  // Look for the edge pattern just before this label
  let correspondingEdge: Element | null = null
  for (let i = labelIndex - 1; i >= 0; i--) {
    const elem = allElements[i]
    if (elem.classList.contains('edge-pattern') || elem.getAttribute('class')?.includes('edge')) {
      correspondingEdge = elem
      break
    }
  }
  
  if (correspondingEdge) {
    // Analyze edge connections
    const connections = analyzeEdgeConnections(svg, logger)
    const edgeInfo = connections.get(correspondingEdge)
    
    if (edgeInfo) {
      const subgraphInfo = isEdgeInSubgraph(edgeInfo.fromNode, edgeInfo.toNode)
      
      if (subgraphInfo.inSubgraph && subgraphInfo.subgraphId) {
        // Edge is within a subgraph - need to add subgraph offset
        const subgraph = svg.querySelector(`#${subgraphInfo.subgraphId}`)
        if (subgraph) {
          // Get subgraph position
          const rect = subgraph.querySelector('rect')
          if (rect) {
            const offsetX = parseFloat(rect.getAttribute('x') || '0')
            const offsetY = parseFloat(rect.getAttribute('y') || '0')
            
            if (logger) {
              logger.debug('Adjusting edge label for subgraph', {
                edgeLabelText: edgeLabel.querySelector('.edgeLabel')?.textContent?.trim(),
                subgraphId: subgraphInfo.subgraphId,
                subgraphOffset: { x: offsetX, y: offsetY },
                basePosition: { x: baseX, y: baseY },
                adjustedPosition: { x: baseX + offsetX, y: baseY + offsetY }
              })
            }
            
            return { x: baseX + offsetX, y: baseY + offsetY }
          }
        }
      }
    }
  }
  
  // Not in subgraph or couldn't determine - return base position
  return { x: baseX, y: baseY }
}