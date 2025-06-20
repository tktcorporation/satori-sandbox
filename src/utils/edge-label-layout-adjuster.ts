import { TextElementInfo, Logger, silentLogger } from '../types/svg.types'

/**
 * Adjusts edge label positions to prevent overlapping in TD (top-down) layouts
 */
export class EdgeLabelLayoutAdjuster {
  constructor(private logger: Logger = silentLogger) {}

  /**
   * Adjust edge label positions to prevent overlapping
   * This is specifically for TD layouts where dagre assigns the same X coordinate
   */
  adjustEdgeLabelPositions(textInfoList: TextElementInfo[]): TextElementInfo[] {
    // Filter edge labels
    const edgeLabels = textInfoList.filter(info => info.isEdgeLabel)
    const otherTexts = textInfoList.filter(info => !info.isEdgeLabel)
    
    if (edgeLabels.length === 0) {
      return textInfoList
    }
    
    this.logger.info(`Adjusting ${edgeLabels.length} edge label positions`)
    
    // Group edge labels by similar X coordinates (within threshold)
    const xGroups = this.groupByXCoordinate(edgeLabels)
    
    // Adjust positions within each group
    const adjustedEdgeLabels: TextElementInfo[] = []
    
    for (const [baseX, group] of xGroups.entries()) {
      if (group.length === 1) {
        // No adjustment needed for single labels
        adjustedEdgeLabels.push(...group)
        continue
      }
      
      this.logger.debug(`Found ${group.length} edge labels at X=${baseX}`)
      
      // Sort by Y coordinate
      const sortedGroup = [...group].sort((a, b) => a.position.y - b.position.y)
      
      // Calculate minimum spacing needed
      const minSpacing = 30 // Minimum vertical spacing between labels
      
      // Check if labels are too close
      let needsAdjustment = false
      for (let i = 1; i < sortedGroup.length; i++) {
        const prevY = sortedGroup[i - 1].position.y
        const currY = sortedGroup[i].position.y
        if (currY - prevY < minSpacing) {
          needsAdjustment = true
          break
        }
      }
      
      if (!needsAdjustment) {
        adjustedEdgeLabels.push(...sortedGroup)
        continue
      }
      
      // Distribute labels horizontally in a staggered pattern
      const xOffset = 40 // Horizontal offset for staggering
      const centerX = baseX
      
      sortedGroup.forEach((label, index) => {
        const adjusted = { ...label }
        
        // Stagger horizontally: even indices to the left, odd to the right
        if (index % 2 === 0) {
          adjusted.position = {
            x: centerX - xOffset * Math.floor((index + 2) / 2),
            y: label.position.y
          }
        } else {
          adjusted.position = {
            x: centerX + xOffset * Math.floor((index + 1) / 2),
            y: label.position.y
          }
        }
        
        this.logger.debug(`Adjusted edge label "${adjusted.content}" from X=${label.position.x} to X=${adjusted.position.x}`)
        adjustedEdgeLabels.push(adjusted)
      })
    }
    
    // Return all texts with adjusted edge labels
    return [...otherTexts, ...adjustedEdgeLabels]
  }
  
  /**
   * Group edge labels by similar X coordinates
   */
  private groupByXCoordinate(
    edgeLabels: TextElementInfo[]
  ): Map<number, TextElementInfo[]> {
    const groups = new Map<number, TextElementInfo[]>()
    const threshold = 5 // Consider X coordinates within 5 pixels as the same
    
    for (const label of edgeLabels) {
      const x = label.position.x
      let foundGroup = false
      
      // Check if this X fits into an existing group
      for (const [groupX, groupLabels] of groups.entries()) {
        if (Math.abs(x - groupX) <= threshold) {
          groupLabels.push(label)
          foundGroup = true
          break
        }
      }
      
      // Create new group if no match found
      if (!foundGroup) {
        groups.set(x, [label])
      }
    }
    
    return groups
  }
  
  /**
   * Detect if the diagram is using TD (top-down) layout
   * by checking if most edges are vertical
   */
  static detectTDLayout(svg: SVGElement): boolean {
    const paths = svg.querySelectorAll('g.edgePath path, path[class*="edge"]')
    let verticalCount = 0
    let horizontalCount = 0
    
    paths.forEach(path => {
      const d = path.getAttribute('d')
      if (!d) return
      
      // Simple heuristic: check if path has more vertical movement than horizontal
      const commands = d.match(/[MLCQSTmlcqst][^MLCQSTmlcqst]*/g) || []
      let dx = 0
      let dy = 0
      
      for (const cmd of commands) {
        const parts = cmd.match(/-?\d+\.?\d*/g) || []
        if (parts.length >= 2) {
          dx += Math.abs(parseFloat(parts[parts.length - 2]) || 0)
          dy += Math.abs(parseFloat(parts[parts.length - 1]) || 0)
        }
      }
      
      if (dy > dx * 1.5) {
        verticalCount++
      } else if (dx > dy * 1.5) {
        horizontalCount++
      }
    })
    
    return verticalCount > horizontalCount
  }
}