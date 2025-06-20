import { describe, it, expect } from 'vitest'
import { EdgeLabelLayoutAdjuster } from '../edge-label-layout-adjuster'
import type { TextElementInfo } from '../../types/svg.types'

describe('Simple Subgraph Edge Label Test', () => {
  it('should adjust edge labels that have the same X coordinate in TD layout', () => {
    // Simulate the exact issue: multiple edge labels with X=133.0390625
    const textInfoList: TextElementInfo[] = [
      // Node labels (should not be adjusted)
      {
        content: '内部ノード1',
        position: { x: 100, y: 100 },
        fontSize: 14,
        fontFamily: 'Arial',
        isEdgeLabel: false,
        isNodeLabel: true,
      },
      {
        content: '内部ノード2',
        position: { x: 200, y: 100 },
        fontSize: 14,
        fontFamily: 'Arial',
        isEdgeLabel: false,
        isNodeLabel: true,
      },
      // Edge labels with the problematic X coordinate
      {
        content: '内部リンク1',
        position: { x: 133.0390625, y: 120 },
        fontSize: 12,
        fontFamily: 'Arial',
        isEdgeLabel: true,
        isNodeLabel: false,
      },
      {
        content: '内部リンク2',
        position: { x: 133.0390625, y: 180 },
        fontSize: 12,
        fontFamily: 'Arial',
        isEdgeLabel: true,
        isNodeLabel: false,
      },
      {
        content: '内部リンク3',
        position: { x: 133.0390625, y: 240 },
        fontSize: 12,
        fontFamily: 'Arial',
        isEdgeLabel: true,
        isNodeLabel: false,
      },
    ]

    const adjuster = new EdgeLabelLayoutAdjuster()
    const adjusted = adjuster.adjustEdgeLabelPositions(textInfoList)
    
    // Extract edge labels
    const adjustedEdgeLabels = adjusted.filter(t => t.isEdgeLabel)
    
    // Check that edge labels have different X positions
    const xPositions = adjustedEdgeLabels.map(l => l.position.x)
    const uniqueX = new Set(xPositions)
    
    console.log('Original X for all edge labels:', 133.0390625)
    console.log('Adjusted X positions:', xPositions)
    
    expect(uniqueX.size).toBe(3) // All 3 should have different X
    
    // Check the staggering pattern
    expect(adjustedEdgeLabels[0].position.x).toBeLessThan(133.0390625) // First goes left
    expect(adjustedEdgeLabels[1].position.x).toBeGreaterThan(133.0390625) // Second goes right
    expect(adjustedEdgeLabels[2].position.x).toBeLessThan(133.0390625) // Third goes left
    
    // Y positions should remain unchanged
    expect(adjustedEdgeLabels[0].position.y).toBe(120)
    expect(adjustedEdgeLabels[1].position.y).toBe(180)
    expect(adjustedEdgeLabels[2].position.y).toBe(240)
    
    // Node labels should remain unchanged
    const nodeLabels = adjusted.filter(t => t.isNodeLabel)
    expect(nodeLabels[0].position).toEqual({ x: 100, y: 100 })
    expect(nodeLabels[1].position).toEqual({ x: 200, y: 100 })
  })

  it('should adjust labels even when far apart vertically if they share same X', () => {
    const textInfoList: TextElementInfo[] = [
      {
        content: 'Label 1',
        position: { x: 133, y: 100 },
        fontSize: 12,
        fontFamily: 'Arial',
        isEdgeLabel: true,
        isNodeLabel: false,
      },
      {
        content: 'Label 2',
        position: { x: 133, y: 200 }, // 100px apart
        fontSize: 12,
        fontFamily: 'Arial',
        isEdgeLabel: true,
        isNodeLabel: false,
      },
    ]

    const adjuster = new EdgeLabelLayoutAdjuster()
    const adjusted = adjuster.adjustEdgeLabelPositions(textInfoList)
    
    const edgeLabels = adjusted.filter(t => t.isEdgeLabel)
    
    // Should be adjusted because they share the same X coordinate
    expect(edgeLabels[0].position.x).not.toBe(133)
    expect(edgeLabels[1].position.x).not.toBe(133)
    expect(edgeLabels[0].position.x).not.toBe(edgeLabels[1].position.x)
  })
})