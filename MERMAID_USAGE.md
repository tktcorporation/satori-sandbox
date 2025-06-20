# Mermaid.js to SVG Conversion with Satori

This project provides a system to convert Mermaid.js diagrams to SVG using Satori, ensuring compatibility with tools like Figma.

## Features

1. **Direct Mermaid SVG Generation**: Converts Mermaid syntax directly to SVG
2. **Satori Enhancement**: Optionally wraps Mermaid diagrams with Satori for better compatibility
3. **Figma-Compatible SVG**: Generates clean SVGs that can be imported into Figma
4. **Multiple Diagram Types**: Supports flowcharts, sequence diagrams, Gantt charts, pie charts, and class diagrams

## Usage

1. Select "Mermaid Diagram" from the template dropdown
2. Choose a diagram type or write your own Mermaid syntax
3. Toggle "Use Satori enhancement" for better Figma compatibility
4. Click "Download SVG" to save the generated diagram

## Example Mermaid Syntax

```mermaid
flowchart TD
    A[Start] --> B{Is it working?}
    B -->|Yes| C[Great!]
    B -->|No| D[Debug]
    D --> A
```

## Technical Details

- **mermaidToSvg.ts**: Core Mermaid to SVG conversion with cleanup for compatibility
- **mermaidSatoriConverter.tsx**: Wraps Mermaid SVG in Satori for enhanced compatibility
- **App.tsx**: UI integration with live preview and download functionality

The system ensures:
- Proper SVG namespaces
- Unique IDs to avoid conflicts
- Inline styles for better compatibility
- Clean output suitable for design tools