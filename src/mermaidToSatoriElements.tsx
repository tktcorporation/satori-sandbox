// Convert Mermaid SVG elements to Satori JSX elements for better control
import React from 'react'
import satori from 'satori'
import { renderMermaidToSvg } from './mermaidToSvg'

interface MermaidElement {
  type: 'rect' | 'path' | 'circle' | 'text' | 'group'
  props: Record<string, any>
  children?: MermaidElement[]
  content?: string
}

// Parse SVG and extract elements into a structured format
function parseSvgToElements(svgString: string): MermaidElement[] {
  const parser = new DOMParser()
  const doc = parser.parseFromString(svgString, 'image/svg+xml')
  const svg = doc.querySelector('svg')
  
  if (!svg) {
    throw new Error('Invalid SVG')
  }

  const elements: MermaidElement[] = []
  
  // Process all visual elements
  const processElement = (el: Element): MermaidElement | null => {
    const tagName = el.tagName.toLowerCase()
    
    switch (tagName) {
      case 'g': {
        const children: MermaidElement[] = []
        el.childNodes.forEach(child => {
          if (child.nodeType === Node.ELEMENT_NODE) {
            const processed = processElement(child as Element)
            if (processed) children.push(processed)
          }
        })
        
        return {
          type: 'group',
          props: {
            transform: el.getAttribute('transform') || undefined,
            className: el.getAttribute('class') || undefined,
            id: el.getAttribute('id') || undefined,
          },
          children
        }
      }
      
      case 'rect': {
        return {
          type: 'rect',
          props: {
            x: parseFloat(el.getAttribute('x') || '0'),
            y: parseFloat(el.getAttribute('y') || '0'),
            width: parseFloat(el.getAttribute('width') || '0'),
            height: parseFloat(el.getAttribute('height') || '0'),
            fill: el.getAttribute('fill') || '#ffffff',
            stroke: el.getAttribute('stroke') || 'none',
            strokeWidth: el.getAttribute('stroke-width') || '1',
            rx: el.getAttribute('rx') || undefined,
            ry: el.getAttribute('ry') || undefined,
          }
        }
      }
      
      case 'path': {
        return {
          type: 'path',
          props: {
            d: el.getAttribute('d') || '',
            fill: el.getAttribute('fill') || 'none',
            stroke: el.getAttribute('stroke') || '#333333',
            strokeWidth: el.getAttribute('stroke-width') || '1',
          }
        }
      }
      
      case 'text': {
        // Extract text content
        const content = el.textContent?.trim() || ''
        return {
          type: 'text',
          props: {
            x: parseFloat(el.getAttribute('x') || '0'),
            y: parseFloat(el.getAttribute('y') || '0'),
            fill: el.getAttribute('fill') || '#000000',
            fontSize: el.getAttribute('font-size') || '14',
            fontFamily: el.getAttribute('font-family') || 'Arial, sans-serif',
            textAnchor: el.getAttribute('text-anchor') || 'start',
            dominantBaseline: el.getAttribute('dominant-baseline') || 'auto',
          },
          content
        }
      }
      
      case 'foreignobject': {
        // Extract text from foreignObject
        const span = el.querySelector('span')
        if (span) {
          const content = span.textContent?.trim() || ''
          const isNode = span.classList.contains('nodeLabel')
          const isEdge = span.classList.contains('edgeLabel')
          
          return {
            type: 'text',
            props: {
              x: parseFloat(el.getAttribute('x') || '0'),
              y: parseFloat(el.getAttribute('y') || '0'),
              width: parseFloat(el.getAttribute('width') || '100'),
              height: parseFloat(el.getAttribute('height') || '50'),
              fontSize: isNode ? '14' : '12',
              isNode,
              isEdge,
            },
            content
          }
        }
        return null
      }
      
      default:
        return null
    }
  }
  
  // Process SVG children
  svg.childNodes.forEach(child => {
    if (child.nodeType === Node.ELEMENT_NODE) {
      const processed = processElement(child as Element)
      if (processed) elements.push(processed)
    }
  })
  
  return elements
}

// Convert elements to Satori-compatible JSX
function elementsToSatoriJsx(elements: MermaidElement[], svgWidth: number, svgHeight: number): React.ReactElement {
  const renderElement = (el: MermaidElement): React.ReactElement | null => {
    switch (el.type) {
      case 'group': {
        return (
          <div
            style={{
              position: 'absolute',
              transform: el.props.transform,
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {el.children?.map((child) => renderElement(child))}
          </div>
        )
      }
      
      case 'rect': {
        return (
          <div
            style={{
              position: 'absolute',
              left: el.props.x,
              top: el.props.y,
              width: el.props.width,
              height: el.props.height,
              backgroundColor: el.props.fill === 'none' ? 'transparent' : el.props.fill,
              border: el.props.stroke !== 'none' ? `${el.props.strokeWidth}px solid ${el.props.stroke}` : 'none',
              borderRadius: el.props.rx ? `${el.props.rx}px` : '0',
            }}
          />
        )
      }
      
      case 'text': {
        // Special handling for edge labels
        if (el.props.isEdge) {
          // Use flexbox to center edge labels properly
          return (
            <div
              style={{
                position: 'absolute',
                left: el.props.x,
                top: el.props.y,
                width: el.props.width || 'auto',
                height: el.props.height || 'auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: `${el.props.fontSize}px`,
                color: '#000000',
                fontFamily: 'Arial, sans-serif',
              }}
            >
              {el.content}
            </div>
          )
        }
        
        // Regular text elements
        return (
          <div
            style={{
              position: 'absolute',
              left: el.props.x,
              top: el.props.y,
              fontSize: `${el.props.fontSize}px`,
              color: el.props.fill || '#000000',
              fontFamily: el.props.fontFamily,
              textAlign: el.props.textAnchor === 'middle' ? 'center' : 
                        el.props.textAnchor === 'end' ? 'right' : 'left',
              transform: el.props.textAnchor === 'middle' ? 'translateX(-50%)' :
                        el.props.textAnchor === 'end' ? 'translateX(-100%)' : undefined,
            }}
          >
            {el.content}
          </div>
        )
      }
      
      case 'path': {
        // For complex paths, we might need to use SVG embed
        // This is a limitation, but paths are mainly for edges
        return null
      }
      
      default:
        return null
    }
  }
  
  return (
    <div
      style={{
        position: 'relative',
        width: svgWidth,
        height: svgHeight,
        backgroundColor: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {elements.map((el) => renderElement(el))}
    </div>
  )
}

// Main conversion function
export async function convertMermaidToSatoriElements(
  mermaidCode: string,
  fontData?: ArrayBuffer
): Promise<string> {
  // Render Mermaid to SVG
  const mermaidSvg = await renderMermaidToSvg(mermaidCode, `mermaid-${Date.now()}`)
  
  // Parse SVG to get dimensions
  const parser = new DOMParser()
  const doc = parser.parseFromString(mermaidSvg, 'image/svg+xml')
  const svg = doc.querySelector('svg')
  
  if (!svg) {
    throw new Error('Invalid SVG')
  }
  
  const width = parseFloat(svg.getAttribute('width') || '800')
  const height = parseFloat(svg.getAttribute('height') || '600')
  
  // Parse elements
  const elements = parseSvgToElements(mermaidSvg)
  
  // Convert to JSX
  const jsx = elementsToSatoriJsx(elements, width, height)
  
  // Render with Satori
  const fonts = fontData
    ? [{
        name: 'Arial',
        data: fontData,
        weight: 400 as const,
        style: 'normal' as const,
      }]
    : []
  
  return await satori(jsx, {
    width,
    height,
    fonts,
  })
}

// Enhanced version that uses Satori for text positioning
export async function convertMermaidWithSvgFallback(
  mermaidCode: string,
  fontData?: ArrayBuffer
): Promise<string> {
  // Step 1: Generate Mermaid SVG
  const mermaidSvg = await renderMermaidToSvg(mermaidCode, `mermaid-${Date.now()}`)
  
  // Step 2: Parse SVG to extract dimensions and text
  const parser = new DOMParser()
  const doc = parser.parseFromString(mermaidSvg, 'image/svg+xml')
  const svg = doc.querySelector('svg')
  
  if (!svg) {
    throw new Error('Invalid SVG')
  }
  
  const width = parseFloat(svg.getAttribute('width') || '800')
  const height = parseFloat(svg.getAttribute('height') || '600')
  
  // Step 3: Extract text elements
  const textElements: Array<{content: string, x: number, y: number, fontSize: number}> = []
  
  // Extract from nodes
  svg.querySelectorAll('g.node').forEach(node => {
    const fo = node.querySelector('foreignObject')
    if (fo) {
      const label = fo.querySelector('.nodeLabel')
      if (label?.textContent) {
        let x = 0, y = 0
        let el: Element | null = node
        while (el && el !== svg) {
          const transform = el.getAttribute('transform')
          if (transform) {
            const match = transform.match(/translate\(([^,]+),([^)]+)\)/)
            if (match) {
              x += parseFloat(match[1])
              y += parseFloat(match[2])
            }
          }
          el = el.parentElement
        }
        
        const foX = parseFloat(fo.getAttribute('x') || '0')
        const foY = parseFloat(fo.getAttribute('y') || '0')
        const foWidth = parseFloat(fo.getAttribute('width') || '100')
        const foHeight = parseFloat(fo.getAttribute('height') || '50')
        
        // Note: foreignObject's x/y are often negative offsets for centering
        // So we should just use the node's center position
        textElements.push({
          content: label.textContent.trim(),
          x: x,  // Use node center directly
          y: y,  // Use node center directly
          fontSize: 14
        })
      }
    }
  })
  
  // Extract from edge labels
  svg.querySelectorAll('g.edgeLabel').forEach(edgeLabel => {
    const fo = edgeLabel.querySelector('foreignObject')
    if (fo) {
      const label = fo.querySelector('.edgeLabel')
      if (label?.textContent) {
        const transform = edgeLabel.getAttribute('transform')
        let x = 0, y = 0
        if (transform) {
          const match = transform.match(/translate\(([^,]+),([^)]+)\)/)
          if (match) {
            x = parseFloat(match[1])
            y = parseFloat(match[2])
          }
        }
        
        // For edge labels, the position is already centered
        textElements.push({
          content: label.textContent.trim(),
          x: x,  // Use edge label center directly
          y: y,  // Use edge label center directly
          fontSize: 12
        })
      }
    }
  })
  
  // Step 4: Remove text from original SVG
  const svgClone = svg.cloneNode(true) as SVGElement
  svgClone.querySelectorAll('foreignObject, text').forEach(el => el.remove())
  const cleanSvg = new XMLSerializer().serializeToString(svgClone)
  
  // Step 5: Try using dangerouslySetInnerHTML with Satori
  const jsx = (
    <div style={{
      width,
      height,
      position: 'relative',
      display: 'flex'
    }}>
      {/* Background SVG with dangerouslySetInnerHTML */}
      <div 
        style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          display: 'flex'
        }}
        dangerouslySetInnerHTML={{ __html: cleanSvg }}
      />
      
      {/* Text overlay */}
      {textElements.map((text, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: text.x,
            top: text.y,
            transform: 'translate(-50%, -50%)',
            fontSize: text.fontSize,
            fontFamily: 'Arial, sans-serif',
            color: '#000000',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10
          }}
        >
          {text.content}
        </div>
      ))}
    </div>
  )
  
  const fonts = fontData ? [{
    name: 'Arial',
    data: fontData,
    weight: 400 as const,
    style: 'normal' as const,
  }] : []
  
  try {
    // Try to render with Satori
    return await satori(jsx, {
      width,
      height,
      fonts,
    })
  } catch (error) {
    console.error('Satori failed with dangerouslySetInnerHTML:', error)
    
    // Fall back to the manual merge approach
    const textJsx = (
      <div style={{
        width,
        height,
        position: 'relative',
        display: 'flex'
      }}>
        {textElements.map((text, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: text.x,
              top: text.y,
              transform: 'translate(-50%, -50%)',
              fontSize: text.fontSize,
              fontFamily: 'Arial, sans-serif',
              color: '#000000',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {text.content}
          </div>
        ))}
      </div>
    )
    
    const textSvg = await satori(textJsx, {
      width,
      height,
      fonts,
    })
    
    // Merge SVGs manually
    const textDoc = parser.parseFromString(textSvg, 'image/svg+xml')
    const textSvgEl = textDoc.querySelector('svg')
    
    if (textSvgEl) {
      const textContent = Array.from(textSvgEl.children)
      textContent.forEach(child => {
        svgClone.appendChild(child.cloneNode(true))
      })
    }
    
    return new XMLSerializer().serializeToString(svgClone)
  }
}