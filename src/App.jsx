import React, { useState, useEffect } from 'react'
import satori from 'satori'

const defaultCode = `<div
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
    Edit the code on the left to see changes in real-time!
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
</div>`

function App() {
  const [code, setCode] = useState(defaultCode)
  const [svg, setSvg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    generateSVG()
  }, [code])

  const generateSVG = async () => {
    try {
      setError('')
      
      // Create a function that returns the JSX
      const jsx = new Function('React', `return ${code}`)(React)
      
      // Generate SVG with Satori
      const generatedSvg = await satori(
        jsx,
        {
          width: 600,
          height: 400,
          fonts: [],
        }
      )
      
      setSvg(generatedSvg)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="container">
      <h1>Satori SVG Sandbox</h1>
      <div className="code-editor">
        <div className="editor-pane">
          <h3 style={{ color: '#d4d4d4', marginTop: 0 }}>JSX Code</h3>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
          />
        </div>
        <div className="preview-pane">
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
    </div>
  )
}

export default App