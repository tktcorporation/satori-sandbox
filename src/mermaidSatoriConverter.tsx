import satori from 'satori'
import { renderMermaidToSvg } from './mermaidToSvg'

export interface MermaidSatoriOptions {
  width?: number
  height?: number
  padding?: number
  backgroundColor?: string
  fontData?: ArrayBuffer
}

export const convertMermaidToSatoriSvg = async (
  mermaidCode: string,
  options: MermaidSatoriOptions = {}
): Promise<string> => {
  const {
    width = 800,
    height = 600,
    padding = 20,
    backgroundColor = '#ffffff',
    fontData,
  } = options

  // First, render Mermaid diagram to SVG
  const mermaidSvg = await renderMermaidToSvg(mermaidCode)

  // Parse the SVG to get dimensions
  const parser = new DOMParser()
  const svgDoc = parser.parseFromString(mermaidSvg, 'image/svg+xml')
  const svgElement = svgDoc.querySelector('svg')
  
  if (!svgElement) {
    throw new Error('Invalid SVG generated from Mermaid')
  }

  // Get original dimensions
  const originalWidth = parseInt(svgElement.getAttribute('width') || '600')
  const originalHeight = parseInt(svgElement.getAttribute('height') || '400')

  // Calculate scale to fit within target dimensions with padding
  const scaleX = (width - 2 * padding) / originalWidth
  const scaleY = (height - 2 * padding) / originalHeight
  const scale = Math.min(scaleX, scaleY, 1) // Don't scale up, only down if needed

  const scaledWidth = originalWidth * scale
  const scaledHeight = originalHeight * scale

  // Center the diagram
  // const offsetX = (width - scaledWidth) / 2
  // const offsetY = (height - scaledHeight) / 2

  // Convert SVG to data URL for embedding
  const svgDataUrl = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(mermaidSvg)))}`
  
  // Create JSX wrapper for Satori
  const content = (
    <div
      style={{
        width: width,
        height: height,
        backgroundColor: backgroundColor,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <img
        src={svgDataUrl}
        width={scaledWidth}
        height={scaledHeight}
        alt="Mermaid Diagram"
        style={{
          objectFit: 'contain',
        }}
      />
    </div>
  )

  // Generate final SVG with Satori
  const fonts = fontData
    ? [
        {
          name: 'Inter',
          data: fontData,
          weight: 400 as const,
          style: 'normal' as const,
        },
      ]
    : []

  const finalSvg = await satori(content, {
    width,
    height,
    fonts,
  })

  return finalSvg
}

// Export options for download
export const downloadSvg = (svgString: string, filename: string = 'diagram.svg') => {
  const blob = new Blob([svgString], { type: 'image/svg+xml' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

// Convert SVG to PNG using canvas
export const svgToPng = async (svgString: string): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')

    if (!ctx) {
      reject(new Error('Could not get canvas context'))
      return
    }

    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height
      ctx.drawImage(img, 0, 0)
      
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob)
        } else {
          reject(new Error('Could not convert to PNG'))
        }
      }, 'image/png')
    }

    img.onerror = () => reject(new Error('Could not load SVG'))
    
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(svgBlob)
    img.src = url
  })
}