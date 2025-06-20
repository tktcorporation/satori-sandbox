// Simplified approach to fix Mermaid SVG text visibility

export const simpleMermaidTextFix = (svgString: string): string => {
  const parser = new DOMParser()
  const doc = parser.parseFromString(svgString, 'image/svg+xml')
  const svg = doc.querySelector('svg')
  
  if (!svg) {
    throw new Error('Invalid SVG')
  }

  // Fix background rects that have null fill
  const backgroundRects = svg.querySelectorAll('rect.background')
  backgroundRects.forEach((rect, index) => {
    // First background rect should be full size
    if (index === 0) {
      rect.setAttribute('width', svg.getAttribute('width') || '800')
      rect.setAttribute('height', svg.getAttribute('height') || '600')
      rect.setAttribute('fill', '#ffffff')
      rect.setAttribute('x', '0')
      rect.setAttribute('y', '0')
    } else {
      // Remove additional background rects
      rect.remove()
    }
  })
  
  // If no background rect was found, add one
  if (backgroundRects.length === 0) {
    const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
    bgRect.setAttribute('width', svg.getAttribute('width') || '800')
    bgRect.setAttribute('height', svg.getAttribute('height') || '600')
    bgRect.setAttribute('fill', '#ffffff')
    bgRect.setAttribute('x', '0')
    bgRect.setAttribute('y', '0')
    svg.insertBefore(bgRect, svg.firstChild)
  }

  // Add a base style that forces all text to be black and shapes to have light fill
  const styleElement = document.createElementNS('http://www.w3.org/2000/svg', 'style')
  styleElement.textContent = `
    /* Fix background rects */
    rect.background { 
      fill: #ffffff !important; 
    }
    
    /* Text styling */
    text, tspan { 
      fill: #000000 !important; 
      stroke: none !important;
    }
    
    /* Node backgrounds - keep existing colors */
    .node rect { 
      stroke: #333333 !important; 
      stroke-width: 1px !important;
    }
    .node polygon { 
      stroke: #333333 !important; 
      stroke-width: 1px !important;
    }
    .node circle { 
      stroke: #333333 !important; 
      stroke-width: 1px !important;
    }
    .node ellipse { 
      stroke: #333333 !important; 
      stroke-width: 1px !important;
    }
    
    /* Path styling - ensure lines are visible */
    path.edge-line {
      stroke: #333333 !important;
      stroke-width: 1px !important;
    }
    path[fill="none"] {
      fill: none !important;
    }
    
    /* Label text */
    .label { 
      color: #000000 !important;
      fill: #000000 !important;
    }
    
    /* Edge labels background */
    .edgeLabel rect {
      fill: #ffffff !important;
      stroke: none !important;
    }
    
    /* Foreign object text */
    foreignObject div {
      color: #000000 !important;
    }
  `
  
  // Insert style after background rect
  const firstChild = svg.querySelector('rect[fill="#ffffff"]') || svg.firstChild
  if (firstChild && firstChild.nextSibling) {
    svg.insertBefore(styleElement, firstChild.nextSibling)
  } else {
    svg.appendChild(styleElement)
  }
  
  // Process all text elements directly
  svg.querySelectorAll('text').forEach(text => {
    text.setAttribute('fill', '#000000')
    text.removeAttribute('stroke')
  })
  
  svg.querySelectorAll('tspan').forEach(tspan => {
    tspan.setAttribute('fill', '#000000')
    tspan.removeAttribute('stroke')
  })
  
  // Handle foreignObject content
  svg.querySelectorAll('foreignObject').forEach(fo => {
    const divs = fo.querySelectorAll('div')
    divs.forEach(div => {
      div.style.color = '#000000'
    })
  })
  
  // Serialize back to string
  const serializer = new XMLSerializer()
  return serializer.serializeToString(svg)
}