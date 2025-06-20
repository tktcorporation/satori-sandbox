import mermaid from 'mermaid'

export interface MermaidConfig {
  theme?: 'default' | 'dark' | 'forest' | 'neutral'
  themeVariables?: Record<string, string>
  startOnLoad?: boolean
  flowchart?: {
    htmlLabels?: boolean
    curve?: string
  }
}

export const initializeMermaid = (config?: MermaidConfig) => {
  mermaid.initialize({
    theme: config?.theme || 'base',
    themeVariables: config?.themeVariables || {
      // Base theme colors
      primaryTextColor: '#000000',
      primaryColor: '#ECECFF',
      primaryBorderColor: '#000000',
      lineColor: '#000000',
      textColor: '#000000',
      mainBkg: '#ECECFF',
      secondBkg: '#ffffde',
      tertiaryColor: '#fff',
      fontSize: '16px',
      fontFamily: 'Arial, sans-serif',
      
      // Node specific colors
      nodeTextColor: '#000000',
      defaultLinkColor: '#000000',
      titleColor: '#000000',
      labelTextColor: '#000000',
      
      // Background colors
      edgeLabelBackground: '#ffffff',
      clusterBkg: '#ffffde',
      clusterBorder: '#000000',
      personBorder: '#000000',
      personBkg: '#ECECFF',
      
      // Additional text colors for different diagram types
      actorTextColor: '#000000',
      actorLineColor: '#000000',
      signalTextColor: '#000000',
      labelBoxBkgColor: '#ECECFF',
      labelBoxBorderColor: '#000000',
      loopTextColor: '#000000',
      noteBorderColor: '#000000',
      noteTextColor: '#000000',
      activationBorderColor: '#000000',
      sequenceNumberColor: '#000000',
    },
    startOnLoad: config?.startOnLoad ?? false,
    // Disable HTML labels for diagram types that support it
    flowchart: {
      htmlLabels: false,
      curve: (config?.flowchart?.curve || 'basis') as any,
      useMaxWidth: false,
    },
    sequence: {
      useMaxWidth: false,
    },
    gantt: {
      useMaxWidth: false,
    },
    journey: {
      useMaxWidth: false,
    },
    class: {
      htmlLabels: false,
      useMaxWidth: false,
    },
    state: {
      useMaxWidth: false,
    },
    er: {
      useMaxWidth: false,
    },
    pie: {
      useMaxWidth: false,
    },
    securityLevel: 'loose',
    fontFamily: 'Arial, sans-serif',
  })
}

export const renderMermaidToSvg = async (
  mermaidSyntax: string,
  elementId: string = 'mermaid-output'
): Promise<string> => {
  try {
    const { svg } = await mermaid.render(elementId, mermaidSyntax)
    return cleanupSvgForFigma(svg)
  } catch (error) {
    console.error('Error rendering Mermaid diagram:', error)
    throw error
  }
}

export const cleanupSvgForFigma = (svgString: string): string => {
  // Parse the SVG string
  const parser = new DOMParser()
  const doc = parser.parseFromString(svgString, 'image/svg+xml')
  const svg = doc.querySelector('svg')

  if (!svg) {
    throw new Error('Invalid SVG')
  }

  // Ensure proper namespace
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  svg.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink')

  // Remove any script tags for security
  const scripts = svg.querySelectorAll('script')
  scripts.forEach(script => script.remove())

  // Ensure width and height are set
  if (!svg.getAttribute('width') || !svg.getAttribute('height')) {
    const viewBox = svg.getAttribute('viewBox')
    if (viewBox) {
      const [, , width, height] = viewBox.split(' ').map(Number)
      svg.setAttribute('width', width.toString())
      svg.setAttribute('height', height.toString())
    }
  }

  // Convert style tags to inline styles for better compatibility
  const styleTags = svg.querySelectorAll('style')
  styleTags.forEach(styleTag => {
    const cssText = styleTag.textContent || ''
    applyInlineStyles(svg, cssText)
    styleTag.remove()
  })

  // Clean up IDs to avoid conflicts
  const elementsWithId = svg.querySelectorAll('[id]')
  const idMap = new Map<string, string>()
  elementsWithId.forEach((element, index) => {
    const oldId = element.getAttribute('id') || ''
    const newId = `mermaid-${Date.now()}-${index}`
    idMap.set(oldId, newId)
    element.setAttribute('id', newId)
  })

  // Update references
  svg.querySelectorAll('[href]').forEach(element => {
    const href = element.getAttribute('href')
    if (href?.startsWith('#')) {
      const oldId = href.substring(1)
      const newId = idMap.get(oldId)
      if (newId) {
        element.setAttribute('href', `#${newId}`)
      }
    }
  })

  svg.querySelectorAll('[xlink\\:href]').forEach(element => {
    const href = element.getAttribute('xlink:href')
    if (href?.startsWith('#')) {
      const oldId = href.substring(1)
      const newId = idMap.get(oldId)
      if (newId) {
        element.setAttribute('xlink:href', `#${newId}`)
      }
    }
  })

  // Serialize back to string
  const serializer = new XMLSerializer()
  return serializer.serializeToString(svg)
}

function applyInlineStyles(svg: SVGElement, cssText: string) {
  // Simple CSS parser for basic rules
  const rules = cssText.match(/[^{]+\{[^}]+\}/g) || []
  
  rules.forEach(rule => {
    const match = rule.match(/^([^{]+)\{([^}]+)\}$/)
    if (!match) return

    const selector = match[1].trim()
    const styles = match[2].trim()
    
    try {
      const elements = svg.querySelectorAll(selector)
      elements.forEach(element => {
        const currentStyle = element.getAttribute('style') || ''
        element.setAttribute('style', `${currentStyle}; ${styles}`)
      })
    } catch (_e) {
      // Skip invalid selectors
    }
  })
}

// Common Mermaid diagram examples
export const mermaidExamples = {
  flowchart: `flowchart TD
    A[Start] --> B{Is it working?}
    B -->|Yes| C[Great!]
    B -->|No| D[Debug]
    D --> A
    E[Proto1] -->|ライン上のテキスト| F[LaprasApi1]`,
  
  sequence: `sequenceDiagram
    participant Alice
    participant Bob
    Alice->>Bob: Hello Bob!
    Bob->>Alice: Hi Alice!`,
  
  gantt: `gantt
    title Project Timeline
    dateFormat YYYY-MM-DD
    section Phase 1
    Task 1 :done, a1, 2024-01-01, 30d
    Task 2 :active, a2, after a1, 20d
    section Phase 2
    Task 3 : a3, after a2, 15d`,
  
  pie: `pie title Pets adopted
    "Dogs" : 386
    "Cats" : 85
    "Rabbits" : 15`,
  
  classDiagram: `classDiagram
    class Animal {
      +name: string
      +age: int
      +makeSound()
    }
    class Dog {
      +breed: string
      +wagTail()
    }
    Animal <|-- Dog`,
}