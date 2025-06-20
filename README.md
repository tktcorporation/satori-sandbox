# Mermaid to Figma SVG Converter

Mermaid.js記法で書かれた図表を、FigmaやMacプレビューで確実に表示できるSVGに変換するWebアプリケーション。

## 🎯 プロジェクトの目的

Mermaid.jsは優れた図表作成ツールですが、生成されるSVGには以下の互換性問題があります：

- **Figma**: `foreignObject`要素、`marker`要素、埋め込み画像をサポートしない
- **Macプレビュー**: 複雑なSVG構造で黒塗りになる
- **その他のツール**: CSS解釈の違いによる表示崩れ

本プロジェクトは、これらの問題を解決し、どこでも確実に表示できるSVGを生成します。

## 🏗️ アーキテクチャ

### コア技術スタック
- **Vite + React + TypeScript**: 高速な開発環境
- **Mermaid.js**: 図表生成エンジン
- **Satori**: SVG生成・変換（オプション）

### ファイル構成
```
src/
├── App.tsx                    # メインUI、モード選択、プレビュー
├── mermaidToSvg.ts           # Mermaid初期設定と基本変換
├── mermaidToFigmaSvg.ts      # Figmaモード - 最も堅牢な変換
├── mermaidDirectSvg.ts       # Enhancedモード - 高度な処理
├── simpleMermaidFix.ts       # Simpleモード - CSS修正
├── mermaidSatoriConverter.tsx # Satori統合（実験的）
└── debugMermaid.ts           # SVG構造デバッグツール
```

## 🔧 変換モード

### 1. Figmaモード（推奨）
最も確実にFigmaとMacで動作する変換方式。

**特徴:**
- SVGを要素ごとに解析し、新しいSVGとして再構築
- 問題のある要素（`foreignObject`、`marker`など）を完全に除去
- すべての属性を明示的に設定

**実装詳細:**
```typescript
// 要素の再構築例
function createText(element: Element): SVGTextElement {
  const text = document.createElementNS('http://www.w3.org/2000/svg', 'text')
  text.setAttribute('fill', '#000000')  // 強制的に黒
  text.setAttribute('font-family', 'Arial, sans-serif')
  // ...
}
```

### 2. Enhancedモード
包括的なクリーンアップと変換を行う高度な処理。

**特徴:**
- `foreignObject`をSVGテキストに変換
- スタイルをインライン属性に変換
- スケーリングと中央配置

### 3. Simpleモード
CSSによる強制的な修正。シンプルだが効果的。

**特徴:**
- CSS `!important`で強制的にスタイル適用
- 背景を白、テキストを黒に統一

### 4. Rawモード
デバッグ用。Mermaidの生のSVG出力を確認。

## 🛠️ 技術的な対策

### Mermaid.js設定の最適化
```typescript
mermaid.initialize({
  theme: 'base',
  themeVariables: {
    primaryTextColor: '#000000',
    // 40以上のテキスト色プロパティを黒に設定
  },
  flowchart: {
    htmlLabels: false,  // SVGテキストを使用
  },
  // 他のダイアグラムタイプも同様に設定
})
```

### 問題の根本原因と解決策

1. **黒塗り問題**
   - 原因: 背景rectの`fill`属性がnull
   - 解決: 明示的に`fill="#ffffff"`を設定

2. **テキスト非表示問題**
   - 原因: `foreignObject`内のHTMLテキスト
   - 解決: SVGの`text`要素に変換

3. **Figma互換性問題**
   - 原因: 複雑なSVG機能（marker、clipPath等）
   - 解決: シンプルな要素のみで再構築

## 🚀 使い方

1. **Mermaid記法を入力**
   ```mermaid
   flowchart TD
     A[Start] --> B{Is it working?}
     B -->|Yes| C[Great!]
     B -->|No| D[Debug]
   ```

2. **変換モードを選択**
   - Figma（推奨）: 最大互換性
   - Enhanced: 高度な処理
   - Simple: 基本的な修正
   - Raw: デバッグ用

3. **SVGをダウンロード**
   - Figmaに直接インポート可能
   - Macプレビューで正しく表示
   - その他のツールでも互換性あり

## 📊 サポートされるダイアグラム

- ✅ フローチャート
- ✅ シーケンス図
- ✅ ガントチャート
- ✅ 円グラフ
- ✅ クラス図

## 🔍 デバッグ機能

ブラウザコンソールで詳細なSVG構造を確認：
```
=== MERMAID SVG STRUCTURE DEBUG ===
SVG Attributes: width, height, viewBox
Background Elements: rect fills and styles
Text Elements: content and fill colors
```

## 🎨 設計原則

1. **互換性優先**: 美しさより確実な表示を重視
2. **段階的アプローチ**: 複数の変換戦略を提供
3. **透明性**: デバッグ情報で処理内容を可視化
4. **シンプルさ**: 最小限の要素で最大の互換性

## 🔮 今後の展望

- [ ] PNG/PDF エクスポート
- [ ] カスタムテーマ対応
- [ ] バッチ処理機能
- [ ] CLIツール化
- [ ] 追加のダイアグラムタイプ

## 📝 開発メモ

### なぜこのアプローチか？

当初はSatoriを使ってMermaid SVGを包み込む方法を試みましたが、以下の問題に直面：
- SVG内の`<img>`タグがFigmaでサポートされない
- データURLエンコーディングの複雑さ
- 二重のSVG構造による互換性問題

最終的に、**要素ごとの再構築**という最も確実な方法を採用。これにより：
- 完全な制御が可能
- 問題要素を確実に除去
- シンプルで理解しやすい出力

### 学んだこと

1. **SVGの「標準」は幻想**: ツールごとに解釈が異なる
2. **少ないほど良い**: 最小限の要素で最大の互換性
3. **明示的が正義**: デフォルト値に頼らない
4. **デバッグツールは必須**: 問題の可視化が解決への近道

---

Built with ❤️ for better diagram portability