// Debug utility to understand Mermaid SVG structure

export const debugMermaidSvg = (svgString: string): void => {
  const parser = new DOMParser()
  const doc = parser.parseFromString(svgString, 'image/svg+xml')
  const svg = doc.querySelector('svg')
  
  if (!svg) {
    console.error('No SVG found')
    return
  }

  console.log('=== MERMAID SVG STRUCTURE DEBUG ===')
  
  // Check SVG attributes
  console.log('SVG Attributes:')
  console.log('- Width:', svg.getAttribute('width'))
  console.log('- Height:', svg.getAttribute('height'))
  console.log('- ViewBox:', svg.getAttribute('viewBox'))
  console.log('- Style:', svg.getAttribute('style'))
  
  // Check background elements
  console.log('\nBackground Elements:')
  svg.querySelectorAll('rect').forEach((rect, i) => {
    console.log(`Rect ${i}:`, {
      fill: rect.getAttribute('fill'),
      width: rect.getAttribute('width'),
      height: rect.getAttribute('height'),
      class: rect.getAttribute('class'),
      style: rect.getAttribute('style')
    })
  })
  
  // Check style tags
  console.log('\nStyle Tags:')
  svg.querySelectorAll('style').forEach((style, i) => {
    console.log(`Style ${i}:`, style.textContent?.substring(0, 200) + '...')
  })
  
  // Check defs
  console.log('\nDefs Content:')
  const defs = svg.querySelector('defs')
  if (defs) {
    console.log('- Markers:', defs.querySelectorAll('marker').length)
    console.log('- Patterns:', defs.querySelectorAll('pattern').length)
    console.log('- Gradients:', defs.querySelectorAll('linearGradient, radialGradient').length)
  }
  
  // Check nodes
  console.log('\nNodes:')
  svg.querySelectorAll('.node').forEach((node, i) => {
    const rect = node.querySelector('rect')
    const text = node.querySelector('text')
    console.log(`Node ${i}:`, {
      rect: rect ? {
        fill: rect.getAttribute('fill'),
        stroke: rect.getAttribute('stroke'),
        style: rect.getAttribute('style')
      } : 'No rect',
      text: text ? {
        content: text.textContent,
        fill: text.getAttribute('fill'),
        style: text.getAttribute('style')
      } : 'No text'
    })
  })
  
  // Check edge labels
  console.log('\nEdge Labels:')
  svg.querySelectorAll('.edgeLabel').forEach((edgeLabel, i) => {
    console.log(`Edge Label ${i}:`)
    console.log('- Classes:', edgeLabel.getAttribute('class'))
    console.log('- Transform:', edgeLabel.getAttribute('transform'))
    
    const label = edgeLabel.querySelector('.label')
    if (label) {
      console.log('- Label transform:', label.getAttribute('transform'))
      
      const foreignObject = label.querySelector('foreignObject')
      if (foreignObject) {
        console.log('- ForeignObject:', {
          x: foreignObject.getAttribute('x'),
          y: foreignObject.getAttribute('y'),
          width: foreignObject.getAttribute('width'),
          height: foreignObject.getAttribute('height'),
          transform: foreignObject.getAttribute('transform')
        })
        
        const span = foreignObject.querySelector('span')
        if (span) {
          console.log('- Span content:', span.textContent)
          console.log('- Span class:', span.getAttribute('class'))
        }
      }
      
      const text = label.querySelector('text')
      if (text) {
        console.log('- Text element:', {
          x: text.getAttribute('x'),
          y: text.getAttribute('y'),
          content: text.textContent,
          transform: text.getAttribute('transform')
        })
      }
    }
  })
  
  // Check computed styles
  console.log('\nFirst Text Element Computed Style (if available):')
  const firstText = svg.querySelector('text')
  if (firstText && window.getComputedStyle) {
    const computed = window.getComputedStyle(firstText)
    console.log('- fill:', computed.fill)
    console.log('- color:', computed.color)
    console.log('- opacity:', computed.opacity)
  }
}