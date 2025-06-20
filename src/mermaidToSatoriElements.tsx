// Convert Mermaid SVG elements to Satori JSX elements for better control
import React from 'react'
import satori from 'satori'
import { renderMermaidToSvg } from './mermaidToSvg'
import { convertMermaidToFigmaCompatibleSvg } from './mermaidToFigmaSvg'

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

// Enhanced version that preserves more SVG features
export async function convertMermaidWithSvgFallback(
  mermaidCode: string,
  _fontData?: ArrayBuffer
): Promise<string> {
  // IMPORTANT: This is currently a placeholder that uses the Figma-compatible SVG
  // 
  // A true Satori hybrid approach faces several challenges:
  // 1. Satori cannot render SVG paths (needed for edges/arrows)
  // 2. Satori doesn't support dangerouslySetInnerHTML (can't embed SVG)
  // 3. Rendering shapes as divs loses important SVG features
  // 
  // The Figma mode already provides good text positioning, so we'll use it
  // until a better hybrid approach can be developed.
  
  console.log('Hybrid (Satori) mode: Currently using Figma SVG as placeholder')
  
  const figmaSvg = await convertMermaidToFigmaCompatibleSvg(mermaidCode)
  
  // Add a comment to the SVG to indicate it's using Figma mode
  const parser = new DOMParser()
  const doc = parser.parseFromString(figmaSvg, 'image/svg+xml')
  const svg = doc.querySelector('svg')
  
  if (svg) {
    const comment = doc.createComment(' Generated with Hybrid (Satori) mode - Currently using Figma compatibility mode ')
    svg.insertBefore(comment, svg.firstChild)
    const serializer = new XMLSerializer()
    return serializer.serializeToString(svg)
  }
  
  return figmaSvg
}