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
    const paths = svg.querySelectorAll('g.edgePath path, path[class*="edge"], path.edge')
    let verticalCount = 0
    let horizontalCount = 0
    
    paths.forEach(path => {
      const d = path.getAttribute('d')
      if (!d) return
      
      // Parse path commands to determine edge direction
      const commands = d.match(/[MLCQSTmlcqst][^MLCQSTmlcqst]*/g) || []
      let currentX = 0
      let currentY = 0
      let firstX = 0
      let firstY = 0
      let isFirst = true
      
      for (const cmd of commands) {
        const type = cmd[0]
        const coords = cmd.slice(1).trim().match(/-?\d+\.?\d*/g) || []
        
        if (type.toUpperCase() === 'M' && coords.length >= 2) {
          // Move command
          currentX = parseFloat(coords[0]) || 0
          currentY = parseFloat(coords[1]) || 0
          if (isFirst) {
            firstX = currentX
            firstY = currentY
            isFirst = false
          }
        } else if (type.toUpperCase() === 'L' && coords.length >= 2) {
          // Line command
          const x = parseFloat(coords[0]) || 0
          const y = parseFloat(coords[1]) || 0
          
          if (type === 'L') {
            // Absolute line
            currentX = x
            currentY = y
          } else {
            // Relative line
            currentX += x
            currentY += y
          }
        } else if (type.toUpperCase() === 'C' && coords.length >= 6) {
          // Cubic bezier - use end point
          const x = parseFloat(coords[4]) || 0
          const y = parseFloat(coords[5]) || 0
          
          if (type === 'C') {
            currentX = x
            currentY = y
          } else {
            currentX += x
            currentY += y
          }
        }
      }
      
      // Calculate total movement from start to end
      const totalDx = Math.abs(currentX - firstX)
      const totalDy = Math.abs(currentY - firstY)
      
      if (totalDy > totalDx * 1.5) {
        verticalCount++
      } else if (totalDx > totalDy * 1.5) {
        horizontalCount++
      }
    })
    
    return verticalCount > horizontalCount
  }
}