import { describe, it, expect, beforeEach } from 'vitest'
import { EdgeLabelLayoutAdjuster } from '../edge-label-layout-adjuster'
import { TextElementInfo } from '../../types/svg.types'

describe('EdgeLabelLayoutAdjuster', () => {
  let adjuster: EdgeLabelLayoutAdjuster

  beforeEach(() => {
    adjuster = new EdgeLabelLayoutAdjuster()
  })

  describe('adjustEdgeLabelPositions', () => {
    it('should not adjust edge labels with different X coordinates', () => {
      const textInfoList: TextElementInfo[] = [
        {
          content: 'Label 1',
          position: { x: 100, y: 50 },
          fontSize: 12,
          fontFamily: 'Arial',
          isEdgeLabel: true,
          isNodeLabel: false,
        },
        {
          content: 'Label 2',
          position: { x: 200, y: 100 },
          fontSize: 12,
          fontFamily: 'Arial',
          isEdgeLabel: true,
          isNodeLabel: false,
        },
      ]

      const result = adjuster.adjustEdgeLabelPositions(textInfoList)
      
      // Should remain unchanged
      expect(result).toHaveLength(2)
      expect(result[0].position.x).toBe(100)
      expect(result[1].position.x).toBe(200)
    })

    it('should adjust edge labels with same X coordinate', () => {
      const textInfoList: TextElementInfo[] = [
        {
          content: 'Edge 1',
          position: { x: 133, y: 50 },
          fontSize: 12,
          fontFamily: 'Arial',
          isEdgeLabel: true,
          isNodeLabel: false,
        },
        {
          content: 'Edge 2',
          position: { x: 133, y: 80 },
          fontSize: 12,
          fontFamily: 'Arial',
          isEdgeLabel: true,
          isNodeLabel: false,
        },
        {
          content: 'Edge 3',
          position: { x: 133, y: 100 },
          fontSize: 12,
          fontFamily: 'Arial',
          isEdgeLabel: true,
          isNodeLabel: false,
        },
      ]

      const result = adjuster.adjustEdgeLabelPositions(textInfoList)
      
      // Should be staggered horizontally
      expect(result).toHaveLength(3)
      
      // Edge labels should be sorted by position in result
      const edgeLabels = result.filter(t => t.isEdgeLabel)
      expect(edgeLabels[0].content).toBe('Edge 1')
      expect(edgeLabels[1].content).toBe('Edge 2')
      expect(edgeLabels[2].content).toBe('Edge 3')
      
      // X positions should be staggered
      expect(edgeLabels[0].position.x).toBe(93) // 133 - 40
      expect(edgeLabels[1].position.x).toBe(173) // 133 + 40
      expect(edgeLabels[2].position.x).toBe(53) // 133 - 80
    })

    it('should preserve node labels unchanged', () => {
      const textInfoList: TextElementInfo[] = [
        {
          content: 'Node A',
          position: { x: 50, y: 50 },
          fontSize: 14,
          fontFamily: 'Arial',
          isEdgeLabel: false,
          isNodeLabel: true,
        },
        {
          content: 'Edge 1',
          position: { x: 133, y: 75 },
          fontSize: 12,
          fontFamily: 'Arial',
          isEdgeLabel: true,
          isNodeLabel: false,
        },
        {
          content: 'Edge 2',
          position: { x: 133, y: 90 },
          fontSize: 12,
          fontFamily: 'Arial',
          isEdgeLabel: true,
          isNodeLabel: false,
        },
      ]

      const result = adjuster.adjustEdgeLabelPositions(textInfoList)
      
      // Node label should remain unchanged
      const nodeLabel = result.find(t => t.isNodeLabel)
      expect(nodeLabel?.position.x).toBe(50)
      expect(nodeLabel?.position.y).toBe(50)
      
      // Edge labels should be adjusted
      const edgeLabels = result.filter(t => t.isEdgeLabel)
      expect(edgeLabels[0].position.x).not.toBe(133)
      expect(edgeLabels[1].position.x).not.toBe(133)
    })

    it('should handle edge labels within threshold as same group', () => {
      const textInfoList: TextElementInfo[] = [
        {
          content: 'Edge 1',
          position: { x: 130, y: 50 },
          fontSize: 12,
          fontFamily: 'Arial',
          isEdgeLabel: true,
          isNodeLabel: false,
        },
        {
          content: 'Edge 2',
          position: { x: 133, y: 80 },
          fontSize: 12,
          fontFamily: 'Arial',
          isEdgeLabel: true,
          isNodeLabel: false,
        },
        {
          content: 'Edge 3',
          position: { x: 135, y: 110 },
          fontSize: 12,
          fontFamily: 'Arial',
          isEdgeLabel: true,
          isNodeLabel: false,
        },
      ]

      const result = adjuster.adjustEdgeLabelPositions(textInfoList)
      
      // All should be treated as one group and staggered
      const edgeLabels = result.filter(t => t.isEdgeLabel)
      const xPositions = edgeLabels.map(e => e.position.x)
      
      // Should have different X positions
      expect(new Set(xPositions).size).toBe(3)
    })

    it('should handle TD layout with subgraph edge labels correctly', () => {
      // Simulate a typical TD layout with subgraphs where edge labels bunch up
      const textInfoList: TextElementInfo[] = [
        // Subgraph 1 internal edges - closely spaced
        {
          content: '内部リンク1',
          position: { x: 133.0390625, y: 100 },
          fontSize: 12,
          fontFamily: 'Arial',
          isEdgeLabel: true,
          isNodeLabel: false,
        },
        {
          content: '内部リンク2',
          position: { x: 133.0390625, y: 120 },
          fontSize: 12,
          fontFamily: 'Arial',
          isEdgeLabel: true,
          isNodeLabel: false,
        },
        // Subgraph 2 internal edge
        {
          content: '内部リンク3',
          position: { x: 133.0390625, y: 140 },
          fontSize: 12,
          fontFamily: 'Arial',
          isEdgeLabel: true,
          isNodeLabel: false,
        },
        // Cross-subgraph edges
        {
          content: 'クロスリンク',
          position: { x: 133.0390625, y: 160 },
          fontSize: 12,
          fontFamily: 'Arial',
          isEdgeLabel: true,
          isNodeLabel: false,
        },
        {
          content: '外部への接続',
          position: { x: 133.0390625, y: 180 },
          fontSize: 12,
          fontFamily: 'Arial',
          isEdgeLabel: true,
          isNodeLabel: false,
        },
      ]

      const result = adjuster.adjustEdgeLabelPositions(textInfoList)
      
      // All edge labels should have different X positions
      const edgeLabels = result.filter(t => t.isEdgeLabel)
      const xPositions = edgeLabels.map(e => e.position.x)
      
      expect(new Set(xPositions).size).toBe(5)
      
      // Y positions should remain unchanged
      expect(edgeLabels[0].position.y).toBe(100)
      expect(edgeLabels[1].position.y).toBe(120)
      expect(edgeLabels[2].position.y).toBe(140)
      expect(edgeLabels[3].position.y).toBe(160)
      expect(edgeLabels[4].position.y).toBe(180)
      
      // Check staggering pattern
      expect(edgeLabels[0].position.x).toBeLessThan(133.0390625) // Even index, left
      expect(edgeLabels[1].position.x).toBeGreaterThan(133.0390625) // Odd index, right
      expect(edgeLabels[2].position.x).toBeLessThan(133.0390625) // Even index, left
    })
  })

  describe('detectTDLayout', () => {
    it('should detect TD layout from vertical paths', () => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      
      // Create vertical edge paths (typical for TD layout)
      const path1 = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      path1.setAttribute('d', 'M100,50 L100,150') // Vertical line
      path1.setAttribute('class', 'edge')
      
      const path2 = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      path2.setAttribute('d', 'M200,50 L200,250') // Another vertical line
      path2.setAttribute('class', 'edge')
      
      svg.appendChild(path1)
      svg.appendChild(path2)
      
      expect(EdgeLabelLayoutAdjuster.detectTDLayout(svg)).toBe(true)
    })

    it('should detect LR layout from horizontal paths', () => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      
      // Create horizontal edge paths (typical for LR layout)
      const path1 = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      path1.setAttribute('d', 'M50,100 L250,100') // Horizontal line
      path1.setAttribute('class', 'edge')
      
      const path2 = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      path2.setAttribute('d', 'M50,200 L350,200') // Another horizontal line
      path2.setAttribute('class', 'edge')
      
      svg.appendChild(path1)
      svg.appendChild(path2)
      
      expect(EdgeLabelLayoutAdjuster.detectTDLayout(svg)).toBe(false)
    })

    it('should handle complex paths with curves', () => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      
      // Create a curved path that's mostly vertical
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      path.setAttribute('d', 'M100,50 C100,100 100,150 100,200') // Curved vertical
      path.setAttribute('class', 'edge')
      
      svg.appendChild(path)
      
      expect(EdgeLabelLayoutAdjuster.detectTDLayout(svg)).toBe(true)
    })
  })
})