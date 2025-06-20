import {
  type ConversionOptions,
  type Logger,
  type TextElementInfo,
  silentLogger,
} from '../types/svg.types'
import {
  safeExtractPosition,
  safeExtractDimensions,
  getAccumulatedPosition,
  queryAll,
} from '../utils/svg-utilities'
import { 
  calculateEdgeLabelPosition,
} from '../utils/svg-position-utilities'
import { TextProcessor } from './text-processor'

/**
 * Process Mermaid-specific SVG elements
 */
export class MermaidElementProcessor {
  private textProcessor: TextProcessor
  private processedElements = new Set<Element>()
  
  constructor(
    private options: ConversionOptions,
    private logger: Logger = silentLogger
  ) {
    this.textProcessor = new TextProcessor(options, logger)
  }

  /**
   * Process all text elements in a Mermaid SVG
   */
  processAllTextElements(svg: SVGElement): TextElementInfo[] {
    const results: TextElementInfo[] = []
    
    // Phase 1: Process node labels
    this.logger.info('Processing node labels...')
    const nodeResults = this.processNodeLabels(svg)
    results.push(...nodeResults)
    
    // Phase 2: Process edge labels
    this.logger.info('Processing edge labels...')
    const edgeResults = this.processEdgeLabels(svg)
    results.push(...edgeResults)
    
    // Phase 3: Process orphaned text elements
    this.logger.info('Processing orphaned text elements...')
    const orphanResults = this.processOrphanedText(svg)
    results.push(...orphanResults)
    
    return results
  }

  /**
   * Process node label groups
   */
  private processNodeLabels(svg: SVGElement): TextElementInfo[] {
    const results: TextElementInfo[] = []
    const nodeGroups = queryAll(svg, 'g.node, g[class*="node"]')
    
    for (const nodeGroup of nodeGroups) {
      const textInfo = this.extractNodeText(nodeGroup)
      if (textInfo) {
        results.push(textInfo)
        this.markProcessed(nodeGroup)
      }
    }
    
    return results
  }

  /**
   * Extract text from a node group
   */
  private extractNodeText(nodeGroup: Element): TextElementInfo | null {
    // Priority 1: Look for foreignObject with nodeLabel
    const foreignObjects = queryAll(nodeGroup, 'foreignObject')
    for (const fo of foreignObjects) {
      if (this.isProcessed(fo)) continue
      
      const span = fo.querySelector('.nodeLabel')
      if (!span?.textContent) continue
      
      const position = this.calculateNodeTextPosition(fo)
      const textInfo = this.textProcessor.extractFromForeignObject(fo, position, false)
      
      if (textInfo) {
        // Calculate max width based on node dimensions
        const rect = nodeGroup.querySelector('rect')
        if (rect) {
          const dims = safeExtractDimensions(rect)
          textInfo.maxWidth = dims.width * this.options.nodeTextMaxWidthRatio
        }
        
        this.markProcessed(fo)
        return textInfo
      }
    }
    
    // Priority 2: Look for text elements
    const textElements = queryAll(nodeGroup, 'text:not(.processed)')
    for (const textEl of textElements) {
      if (this.isProcessed(textEl)) continue
      
      const position = getAccumulatedPosition(textEl, undefined, this.logger)
      const textInfo = this.textProcessor.extractFromTextElement(textEl, position, false)
      
      if (textInfo) {
        this.markProcessed(textEl)
        return textInfo
      }
    }
    
    return null
  }

  /**
   * Calculate text position for a node
   */
  private calculateNodeTextPosition(fo: Element): { x: number; y: number } {
    const accumulatedPos = getAccumulatedPosition(fo, undefined, this.logger)
    const elementPos = safeExtractPosition(fo)
    const dims = safeExtractDimensions(fo)
    
    return {
      x: accumulatedPos.x + elementPos.x + dims.width / 2,
      y: accumulatedPos.y + elementPos.y + dims.height / 2,
    }
  }

  /**
   * Process edge label groups
   */
  private processEdgeLabels(svg: SVGElement): TextElementInfo[] {
    const results: TextElementInfo[] = []
    const edgeLabelGroups = queryAll(svg, 'g.edgeLabel, g[class*="edgeLabel"]')
    
    this.logger.debug(`Processing ${edgeLabelGroups.length} edge label groups`)
    
    for (const edgeLabelGroup of edgeLabelGroups) {
      // Debug the edge label structure
      const transform = edgeLabelGroup.getAttribute('transform')
      this.logger.debug('Edge label group:', {
        transform,
        hasLabel: !!edgeLabelGroup.querySelector('g.label'),
        hasForeignObject: !!edgeLabelGroup.querySelector('foreignObject'),
        text: edgeLabelGroup.querySelector('.edgeLabel')?.textContent?.trim()
      })
      
      const textInfo = this.extractEdgeText(edgeLabelGroup)
      if (textInfo) {
        results.push(textInfo)
        this.markProcessed(edgeLabelGroup)
      }
    }
    
    return results
  }

  /**
   * Extract text from an edge label group
   */
  private extractEdgeText(edgeLabelGroup: Element): TextElementInfo | null {
    // Look for the nested g.label structure
    const labelGroup = edgeLabelGroup.querySelector('g.label')
    const searchRoot = labelGroup || edgeLabelGroup
    
    // Priority 1: Look for foreignObject with edgeLabel
    const foreignObjects = queryAll(searchRoot, 'foreignObject')
    for (const fo of foreignObjects) {
      if (this.isProcessed(fo)) continue
      
      const span = fo.querySelector('.edgeLabel')
      if (!span?.textContent) continue
      
      const position = this.calculateEdgeTextPosition(edgeLabelGroup, fo)
      const textInfo = this.textProcessor.extractFromForeignObject(fo, position, true)
      
      if (textInfo) {
        this.markProcessed(fo)
        return textInfo
      }
    }
    
    // Priority 2: Look for text elements
    const textElements = queryAll(searchRoot, 'text:not(.processed)')
    for (const textEl of textElements) {
      if (this.isProcessed(textEl)) continue
      
      const position = this.calculateEdgeTextPosition(edgeLabelGroup, textEl)
      const textInfo = this.textProcessor.extractFromTextElement(textEl, position, true)
      
      if (textInfo) {
        this.markProcessed(textEl)
        return textInfo
      }
    }
    
    return null
  }

  /**
   * Calculate text position for an edge label
   */
  private calculateEdgeTextPosition(
    edgeLabelGroup: Element,
    _textElement: Element
  ): { x: number; y: number } {
    // Use the specialized edge label position calculator
    return calculateEdgeLabelPosition(edgeLabelGroup, this.logger)
  }

  /**
   * Process orphaned text elements
   */
  private processOrphanedText(svg: SVGElement): TextElementInfo[] {
    const results: TextElementInfo[] = []
    const orphanedTexts = queryAll(svg, 'text:not(.processed)')
    
    for (const textEl of orphanedTexts) {
      if (this.isProcessed(textEl)) continue
      
      const position = getAccumulatedPosition(textEl, undefined, this.logger)
      const textInfo = this.textProcessor.extractFromTextElement(textEl, position, false)
      
      if (textInfo) {
        results.push(textInfo)
        this.markProcessed(textEl)
      }
    }
    
    return results
  }

  /**
   * Mark an element as processed
   */
  private markProcessed(element: Element): void {
    this.processedElements.add(element)
    element.classList.add('processed')
  }

  /**
   * Check if an element has been processed
   */
  private isProcessed(element: Element): boolean {
    return this.processedElements.has(element)
  }

  /**
   * Clean up SVG by removing processed elements
   */
  cleanupSvg(svg: SVGElement): void {
    if (this.options.removeForeignObjects) {
      queryAll(svg, 'foreignObject').forEach(el => el.remove())
    }
    
    if (this.options.removeMarkers) {
      queryAll(svg, 'marker, defs marker').forEach(el => el.remove())
    }
    
    // Remove processed text elements
    queryAll(svg, 'text.processed').forEach(el => el.remove())
    
    // Fix null fills
    if (this.options.fixNullFills) {
      queryAll<SVGRectElement>(svg, 'rect').forEach(rect => {
        const fill = rect.getAttribute('fill')
        if (!fill || fill === 'null' || fill === 'none') {
          rect.setAttribute('fill', '#ffffff')
        }
      })
    }
  }
}