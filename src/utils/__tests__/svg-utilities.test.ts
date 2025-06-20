import { describe, it, expect } from 'vitest'
import {
  safeExtractPosition,
  safeExtractDimensions,
  safeExtractTransform,
  getAccumulatedPosition,
  parseTransformString,
} from '../svg-utilities'

describe('SVG Utilities', () => {
  describe('safeExtractPosition', () => {
    it('should extract x and y from element attributes', () => {
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
      rect.setAttribute('x', '10')
      rect.setAttribute('y', '20')
      
      const position = safeExtractPosition(rect)
      expect(position).toEqual({ x: 10, y: 20 })
    })

    it('should return zeros for missing attributes', () => {
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
      
      const position = safeExtractPosition(rect)
      expect(position).toEqual({ x: 0, y: 0 })
    })

    it('should handle invalid numeric values', () => {
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
      rect.setAttribute('x', 'invalid')
      rect.setAttribute('y', 'NaN')
      
      const position = safeExtractPosition(rect)
      expect(position).toEqual({ x: 0, y: 0 })
    })
  })

  describe('safeExtractDimensions', () => {
    it('should extract width and height from element attributes', () => {
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
      rect.setAttribute('width', '100')
      rect.setAttribute('height', '50')
      
      const dimensions = safeExtractDimensions(rect)
      expect(dimensions).toEqual({ width: 100, height: 50 })
    })

    it('should return defaults for missing attributes', () => {
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
      
      const dimensions = safeExtractDimensions(rect)
      expect(dimensions).toEqual({ width: 100, height: 50 })
    })
  })

  describe('parseTransformString', () => {
    it('should parse translate transform', () => {
      const result = parseTransformString('translate(10, 20)')
      expect(result).toEqual({
        translateX: 10,
        translateY: 20,
        scaleX: 1,
        scaleY: 1,
        rotate: 0,
      })
    })

    it('should parse matrix transform', () => {
      const result = parseTransformString('matrix(1, 0, 0, 1, 30, 40)')
      expect(result).toEqual({
        translateX: 30,
        translateY: 40,
        scaleX: 1,
        scaleY: 1,
        rotate: 0,
      })
    })

    it('should handle single value translate', () => {
      const result = parseTransformString('translate(15)')
      expect(result).toEqual({
        translateX: 15,
        translateY: 0,
        scaleX: 1,
        scaleY: 1,
        rotate: 0,
      })
    })

    it('should return defaults for invalid transform', () => {
      const result = parseTransformString('invalid')
      expect(result).toEqual({
        translateX: 0,
        translateY: 0,
        scaleX: 1,
        scaleY: 1,
        rotate: 0,
      })
    })
  })

  describe('getAccumulatedPosition', () => {
    it('should accumulate transforms up the DOM tree', () => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      
      const g1 = document.createElementNS('http://www.w3.org/2000/svg', 'g')
      g1.setAttribute('transform', 'translate(10, 20)')
      
      const g2 = document.createElementNS('http://www.w3.org/2000/svg', 'g')
      g2.setAttribute('transform', 'translate(5, 10)')
      
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
      rect.setAttribute('x', '3')
      rect.setAttribute('y', '7')
      
      svg.appendChild(g1)
      g1.appendChild(g2)
      g2.appendChild(rect)
      
      const position = getAccumulatedPosition(rect)
      expect(position).toEqual({ x: 18, y: 37 }) // 10+5+3, 20+10+7
    })

    it('should stop accumulation at specified element', () => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      
      const g1 = document.createElementNS('http://www.w3.org/2000/svg', 'g')
      g1.setAttribute('transform', 'translate(10, 20)')
      
      const g2 = document.createElementNS('http://www.w3.org/2000/svg', 'g')
      g2.setAttribute('transform', 'translate(5, 10)')
      
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
      rect.setAttribute('x', '3')
      rect.setAttribute('y', '7')
      
      svg.appendChild(g1)
      g1.appendChild(g2)
      g2.appendChild(rect)
      
      const position = getAccumulatedPosition(rect, g1)
      expect(position).toEqual({ x: 8, y: 17 }) // 5+3, 10+7 (stopped at g1)
    })

    it('should handle edge labels with g.label centering transform', () => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      
      const edgeLabel = document.createElementNS('http://www.w3.org/2000/svg', 'g')
      edgeLabel.setAttribute('class', 'edgeLabel')
      edgeLabel.setAttribute('transform', 'translate(100, 200)')
      
      const label = document.createElementNS('http://www.w3.org/2000/svg', 'g')
      label.setAttribute('class', 'label')
      label.setAttribute('transform', 'translate(-50, -25)') // Centering transform
      
      const fo = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject')
      fo.setAttribute('x', '0')
      fo.setAttribute('y', '0')
      
      svg.appendChild(edgeLabel)
      edgeLabel.appendChild(label)
      label.appendChild(fo)
      
      // Should stop at edgeLabel for edge labels
      const position = getAccumulatedPosition(fo, edgeLabel)
      expect(position).toEqual({ x: 0, y: 0 })
    })
  })
})