import { useCallback, useEffect, useState } from 'react'
import satori from 'satori'
import { initializeMermaid, renderMermaidToSvg, mermaidExamples } from './mermaidToSvg'
import { downloadSvg } from './mermaidSatoriConverter.tsx'
import { convertMermaidToDirectSvg, enhancedCleanupSvgForFigma } from './mermaidDirectSvg'
import { simpleMermaidTextFix } from './simpleMermaidFix'
import { debugMermaidSvg } from './debugMermaid'
import { convertMermaidToFigmaCompatibleSvg } from './mermaidToFigmaSvg'
import { convertMermaidWithSvgFallback } from './mermaidToSatoriElements'

// Sample templates
const templates = {
  hello: (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        width: '100%',
        backgroundColor: '#f0f0f0',
        padding: 40,
      }}
    >
      <h1
        style={{
          fontSize: 48,
          fontWeight: 'bold',
          marginBottom: 20,
          background: 'linear-gradient(45deg, #667eea 0%, #764ba2 100%)',
          backgroundClip: 'text',
          color: 'transparent',
        }}
      >
        Hello Satori!
      </h1>
      <p
        style={{
          fontSize: 24,
          color: '#666',
          textAlign: 'center',
          maxWidth: 600,
        }}
      >
        This is a live SVG preview generated with Satori.
        Select different templates to see various designs!
      </p>
      <div
        style={{
          display: 'flex',
          gap: 20,
          marginTop: 40,
        }}
      >
        <div
          style={{
            backgroundColor: '#667eea',
            color: 'white',
            padding: '12px 24px',
            borderRadius: 8,
            fontWeight: 'bold',
          }}
        >
          Button 1
        </div>
        <div
          style={{
            backgroundColor: '#764ba2',
            color: 'white',
            padding: '12px 24px',
            borderRadius: 8,
            fontWeight: 'bold',
          }}
        >
          Button 2
        </div>
      </div>
    </div>
  ),
  card: (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        backgroundColor: 'white',
        padding: 40,
      }}
    >
      <div
        style={{
          border: '2px solid #e5e7eb',
          borderRadius: 16,
          padding: 32,
          backgroundColor: '#f9fafb',
        }}
      >
        <h2
          style={{
            fontSize: 36,
            fontWeight: 'bold',
            marginBottom: 16,
            color: '#111827',
          }}
        >
          Card Title
        </h2>
        <p
          style={{
            fontSize: 18,
            color: '#6b7280',
            lineHeight: 1.6,
            marginBottom: 24,
          }}
        >
          This is a card component example. You can use it to display content in a structured way.
        </p>
        <div
          style={{
            display: 'flex',
            gap: 12,
          }}
        >
          <div
            style={{
              backgroundColor: '#3b82f6',
              color: 'white',
              padding: '10px 20px',
              borderRadius: 8,
              fontSize: 16,
              fontWeight: 'medium',
            }}
          >
            Primary Action
          </div>
          <div
            style={{
              border: '2px solid #3b82f6',
              color: '#3b82f6',
              padding: '10px 20px',
              borderRadius: 8,
              fontSize: 16,
              fontWeight: 'medium',
            }}
          >
            Secondary Action
          </div>
        </div>
      </div>
    </div>
  ),
  badge: (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        backgroundColor: '#1a1a1a',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 20,
        }}
      >
        <div
          style={{
            backgroundColor: '#22c55e',
            color: 'white',
            padding: '8px 24px',
            borderRadius: 999,
            fontSize: 20,
            fontWeight: 'bold',
          }}
        >
          NEW
        </div>
        <div
          style={{
            backgroundColor: '#ef4444',
            color: 'white',
            padding: '8px 24px',
            borderRadius: 999,
            fontSize: 20,
            fontWeight: 'bold',
          }}
        >
          HOT
        </div>
        <div
          style={{
            backgroundColor: '#8b5cf6',
            color: 'white',
            padding: '8px 24px',
            borderRadius: 999,
            fontSize: 20,
            fontWeight: 'bold',
          }}
        >
          FEATURED
        </div>
      </div>
    </div>
  ),
}

type TemplateKey = keyof typeof templates | 'custom' | 'mermaid'

function App() {
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateKey>('mermaid')
  const [svg, setSvg] = useState('')
  const [error, setError] = useState('')
  const [customText, setCustomText] = useState('Hello Satori!')
  const [bgColor, setBgColor] = useState('#f0f0f0')
  const [fontData, setFontData] = useState<ArrayBuffer | null>(null)
  const [mermaidCode, setMermaidCode] = useState(mermaidExamples.flowchart)
  const [mermaidExample, setMermaidExample] = useState<keyof typeof mermaidExamples>('flowchart')
  const [mermaidMode, setMermaidMode] = useState<'enhanced' | 'simple' | 'raw' | 'figma' | 'hybrid'>('figma')

  // Load font on component mount
  useEffect(() => {
    fetch('/fonts/Inter-Regular.ttf')
      .then((res) => res.arrayBuffer())
      .then((buffer) => setFontData(buffer))
      .catch((err) => console.error('Failed to load font:', err))
    
    // Initialize Mermaid with better text visibility
    initializeMermaid()
  }, [])

  const generateSVG = useCallback(async () => {
    if (!fontData && selectedTemplate !== 'mermaid') {
      setError('Font is still loading...')
      return
    }

    try {
      setError('')

      if (selectedTemplate === 'mermaid') {
        const mermaidSvg = await renderMermaidToSvg(mermaidCode, `mermaid-${Date.now()}`)
        
        // Debug the raw SVG
        console.log('=== RAW MERMAID OUTPUT ===')
        debugMermaidSvg(mermaidSvg)
        
        switch (mermaidMode) {
          case 'raw':
            // Use raw Mermaid output
            setSvg(mermaidSvg)
            break
          
          case 'simple':
            // Use simple text fix
            const simplySvg = simpleMermaidTextFix(mermaidSvg)
            console.log('=== AFTER SIMPLE FIX ===')
            debugMermaidSvg(simplySvg)
            setSvg(simplySvg)
            break
          
          case 'enhanced':
            // Generate Mermaid SVG with full enhancement
            const directSvg = await convertMermaidToDirectSvg(mermaidCode, {
              width: 800,
              height: 600,
              backgroundColor: '#ffffff',
            })
            const cleanedSvg = enhancedCleanupSvgForFigma(directSvg)
            setSvg(cleanedSvg)
            break
            
          case 'figma':
            // Ultimate Figma compatibility mode
            console.log('=== FIGMA MODE PROCESSING ===')
            const figmaSvg = await convertMermaidToFigmaCompatibleSvg(mermaidCode)
            console.log('=== FIGMA MODE RESULT ===')
            debugMermaidSvg(figmaSvg)
            setSvg(figmaSvg)
            break
            
          case 'hybrid':
            // Hybrid mode using Satori for text positioning
            console.log('=== HYBRID SATORI MODE PROCESSING ===')
            const hybridSvg = await convertMermaidWithSvgFallback(mermaidCode, fontData || undefined)
            console.log('=== HYBRID SATORI MODE RESULT ===')
            debugMermaidSvg(hybridSvg)
            setSvg(hybridSvg)
            break
        }
        return
      }

      // Create custom JSX based on settings
      const customJsx = (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            width: '100%',
            backgroundColor: bgColor,
            padding: 40,
          }}
        >
          <h1
            style={{
              fontSize: 48,
              fontWeight: 'bold',
              marginBottom: 20,
              color: '#333',
            }}
          >
            {customText}
          </h1>
        </div>
      )

      const jsx = selectedTemplate === 'custom' ? customJsx : templates[selectedTemplate as Exclude<TemplateKey, 'custom' | 'mermaid'>]

      // Generate SVG with Satori
      const generatedSvg = await satori(jsx, {
        width: 600,
        height: 400,
        fonts: [
          {
            name: 'Inter',
            data: fontData,
            weight: 400,
            style: 'normal',
          },
        ],
      })

      setSvg(generatedSvg)
    } catch (err) {
      setError((err as Error).message)
    }
  }, [selectedTemplate, customText, bgColor, fontData, mermaidCode, mermaidMode])

  useEffect(() => {
    if (fontData || selectedTemplate === 'mermaid') {
      void generateSVG()
    }
  }, [generateSVG, fontData, selectedTemplate])

  return (
    <div className="container">
      <h1>Satori SVG Sandbox</h1>
      <div className="controls" style={{ marginBottom: 20 }}>
        <div style={{ marginBottom: 10 }}>
          <label htmlFor="template" style={{ marginRight: 10 }}>
            Template:
          </label>
          <select
            id="template"
            value={selectedTemplate}
            onChange={(e) => setSelectedTemplate(e.target.value as TemplateKey)}
            style={{
              padding: '5px 10px',
              fontSize: 16,
              borderRadius: 4,
              border: '1px solid #ccc',
            }}
          >
            <option value="hello">Hello World</option>
            <option value="card">Card Component</option>
            <option value="badge">Badges</option>
            <option value="custom">Custom</option>
            <option value="mermaid">Mermaid Diagram</option>
          </select>
        </div>
        {selectedTemplate === 'custom' && (
          <>
            <div style={{ marginBottom: 10 }}>
              <label htmlFor="customText" style={{ marginRight: 10 }}>
                Text:
              </label>
              <input
                id="customText"
                type="text"
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                style={{
                  padding: '5px 10px',
                  fontSize: 16,
                  borderRadius: 4,
                  border: '1px solid #ccc',
                  width: 300,
                }}
              />
            </div>
            <div style={{ marginBottom: 10 }}>
              <label htmlFor="bgColor" style={{ marginRight: 10 }}>
                Background:
              </label>
              <input
                id="bgColor"
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                style={{
                  padding: '5px',
                  borderRadius: 4,
                  border: '1px solid #ccc',
                }}
              />
            </div>
          </>
        )}
        {selectedTemplate === 'mermaid' && (
          <>
            <div style={{ marginBottom: 10 }}>
              <label htmlFor="mermaidExample" style={{ marginRight: 10 }}>
                Example:
              </label>
              <select
                id="mermaidExample"
                value={mermaidExample}
                onChange={(e) => {
                  const newExample = e.target.value as keyof typeof mermaidExamples
                  setMermaidExample(newExample)
                  setMermaidCode(mermaidExamples[newExample])
                }}
                style={{
                  padding: '5px 10px',
                  fontSize: 16,
                  borderRadius: 4,
                  border: '1px solid #ccc',
                  marginRight: 10,
                }}
              >
                <option value="flowchart">Flowchart</option>
                <option value="sequence">Sequence Diagram</option>
                <option value="gantt">Gantt Chart</option>
                <option value="pie">Pie Chart</option>
                <option value="classDiagram">Class Diagram</option>
              </select>
            </div>
            <div style={{ marginBottom: 10 }}>
              <label htmlFor="mermaidCode" style={{ display: 'block', marginBottom: 5 }}>
                Mermaid Code:
              </label>
              <textarea
                id="mermaidCode"
                value={mermaidCode}
                onChange={(e) => setMermaidCode(e.target.value)}
                style={{
                  width: '100%',
                  minHeight: 200,
                  padding: '10px',
                  fontSize: 14,
                  fontFamily: 'monospace',
                  borderRadius: 4,
                  border: '1px solid #ccc',
                  backgroundColor: '#f5f5f5',
                }}
              />
            </div>
            <div style={{ marginBottom: 10 }}>
              <label style={{ marginBottom: 5, display: 'block' }}>
                Processing Mode:
              </label>
              <div style={{ display: 'flex', gap: 20 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <input
                    type="radio"
                    name="mermaidMode"
                    value="figma"
                    checked={mermaidMode === 'figma'}
                    onChange={(e) => setMermaidMode(e.target.value as any)}
                  />
                  Figma (推奨)
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <input
                    type="radio"
                    name="mermaidMode"
                    value="hybrid"
                    checked={mermaidMode === 'hybrid'}
                    onChange={(e) => setMermaidMode(e.target.value as any)}
                  />
                  Hybrid (Satori) *
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <input
                    type="radio"
                    name="mermaidMode"
                    value="enhanced"
                    checked={mermaidMode === 'enhanced'}
                    onChange={(e) => setMermaidMode(e.target.value as any)}
                  />
                  Enhanced
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <input
                    type="radio"
                    name="mermaidMode"
                    value="simple"
                    checked={mermaidMode === 'simple'}
                    onChange={(e) => setMermaidMode(e.target.value as any)}
                  />
                  Simple
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <input
                    type="radio"
                    name="mermaidMode"
                    value="raw"
                    checked={mermaidMode === 'raw'}
                    onChange={(e) => setMermaidMode(e.target.value as any)}
                  />
                  Raw (Debug)
                </label>
              </div>
            </div>
          </>
        )}
      </div>
      <div className="svg-preview">
        {error ? (
          <div style={{ color: 'red', padding: 20 }}>
            <h3>Error:</h3>
            <pre>{error}</pre>
          </div>
        ) : (
          <>
            <div dangerouslySetInnerHTML={{ __html: svg }} />
            {svg && (
              <div style={{ marginTop: 20, textAlign: 'center' }}>
                <button
                  type="button"
                  onClick={() => downloadSvg(svg, `${selectedTemplate}-diagram.svg`)}
                  style={{
                    padding: '10px 20px',
                    fontSize: 16,
                    backgroundColor: '#4CAF50',
                    color: 'white',
                    border: 'none',
                    borderRadius: 4,
                    cursor: 'pointer',
                  }}
                >
                  Download SVG
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default App