import {
  SvgPosition,
  SvgPositionSchema,
  Logger,
} from '../types/svg.types'
import {
  safeExtractTransform,
  safeExtractPosition,
} from './svg-utilities'

/**
 * Calculate accumulated position from parent elements only
 * Does NOT include the element's own position or transform
 */
export function getParentAccumulatedPosition(
  element: Element,
  stopAt?: Element,
  logger?: Logger
): SvgPosition {
  let x = 0
  let y = 0
  let current: Element | null = element.parentElement // Start from parent
  const transforms: string[] = []
  
  while (current && current !== stopAt && current.parentElement) {
    const transform = safeExtractTransform(current)
    x += transform.translateX
    y += transform.translateY
    
    if (logger) {
      const classes = current.getAttribute('class') || 'no-class'
      const id = current.getAttribute('id') || 'no-id'
      transforms.push(`${current.tagName}.${classes}#${id}: translate(${transform.translateX}, ${transform.translateY})`)
      logger.debug(`Parent transform from ${current.tagName}`, { 
        transform, 
        totalX: x, 
        totalY: y,
        class: classes,
        id: id
      })
    }
    
    current = current.parentElement
  }
  
  if (logger && transforms.length > 0) {
    logger.debug('Parent transform chain:', transforms)
  }
  
  return SvgPositionSchema.parse({ x, y })
}

/**
 * Calculate position for edge labels, handling subgraph (cluster) scenarios
 * Note: In Mermaid, edge labels are always at the top level, not nested in subgraphs
 */
export function calculateEdgeLabelPosition(
  edgeLabelGroup: Element,
  logger?: Logger
): SvgPosition {
  // Edge labels in Mermaid are always positioned at the top level
  // Their transform already includes the absolute position
  const transform = safeExtractTransform(edgeLabelGroup)
  
  if (logger) {
    logger.debug('Edge label position (always top-level in Mermaid)', {
      transform: transform,
      text: edgeLabelGroup.querySelector('.edgeLabel')?.textContent?.trim()
    })
  }
  
  return {
    x: transform.translateX,
    y: transform.translateY,
  }
}

/**
 * Calculate position for node text, handling subgraph scenarios
 */
export function calculateNodeTextPosition(
  nodeElement: Element,
  textElement: Element,
  logger?: Logger
): SvgPosition {
  // For nodes, we need the full accumulated position including the element itself
  const basePos = getParentAccumulatedPosition(nodeElement, undefined, logger)
  const nodeTransform = safeExtractTransform(nodeElement)
  const textPos = safeExtractPosition(textElement)
  const textDims = {
    width: parseFloat(textElement.getAttribute('width') || '100'),
    height: parseFloat(textElement.getAttribute('height') || '50'),
  }
  
  const finalX = basePos.x + nodeTransform.translateX + textPos.x + textDims.width / 2
  const finalY = basePos.y + nodeTransform.translateY + textPos.y + textDims.height / 2
  
  if (logger) {
    logger.debug('Node text position calculation', {
      basePos,
      nodeTransform,
      textPos,
      textDims,
      final: { x: finalX, y: finalY }
    })
  }
  
  return { x: finalX, y: finalY }
}