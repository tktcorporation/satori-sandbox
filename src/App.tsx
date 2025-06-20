import { useCallback, useEffect, useState } from 'react'
import satori from 'satori'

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

type TemplateKey = keyof typeof templates | 'custom'

function App() {
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateKey>('hello')
  const [svg, setSvg] = useState('')
  const [error, setError] = useState('')
  const [customText, setCustomText] = useState('Hello Satori!')
  const [bgColor, setBgColor] = useState('#f0f0f0')
  const [fontData, setFontData] = useState<ArrayBuffer | null>(null)

  // Load font on component mount
  useEffect(() => {
    fetch('/fonts/Inter-Regular.ttf')
      .then((res) => res.arrayBuffer())
      .then((buffer) => setFontData(buffer))
      .catch((err) => console.error('Failed to load font:', err))
  }, [])

  const generateSVG = useCallback(async () => {
    if (!fontData) {
      setError('Font is still loading...')
      return
    }

    try {
      setError('')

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

      const jsx = selectedTemplate === 'custom' ? customJsx : templates[selectedTemplate as Exclude<TemplateKey, 'custom'>]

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
  }, [selectedTemplate, customText, bgColor, fontData])

  useEffect(() => {
    if (fontData) {
      void generateSVG()
    }
  }, [generateSVG, fontData])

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
      </div>
      <div className="svg-preview">
        {error ? (
          <div style={{ color: 'red', padding: 20 }}>
            <h3>Error:</h3>
            <pre>{error}</pre>
          </div>
        ) : (
          <div dangerouslySetInnerHTML={{ __html: svg }} />
        )}
      </div>
    </div>
  )
}

export default App