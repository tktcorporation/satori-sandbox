# SVG互換性ガイド - MacプレビューとFigmaで動作するSVGの作り方

## 🎯 概要

このドキュメントは、Mermaidやその他のツールで生成されたSVGを、MacプレビューやFigmaで確実に表示させるための技術的知見をまとめたものです。

## ❌ 避けるべきSVG要素・機能

### 1. `<foreignObject>` 要素
**問題**: Figmaでは完全に無視される、Macプレビューでは予期しない表示になる
```xml
<!-- 悪い例 -->
<foreignObject x="10" y="10" width="100" height="50">
  <div xmlns="http://www.w3.org/1999/xhtml">テキスト</div>
</foreignObject>

<!-- 良い例 -->
<text x="60" y="35" text-anchor="middle" fill="#000000">テキスト</text>
```

### 2. `<marker>` 要素（矢印など）
**問題**: Figmaでは表示されない、配置がずれる
```xml
<!-- 悪い例 -->
<defs>
  <marker id="arrow" markerWidth="10" markerHeight="10">
    <path d="M 0 0 L 10 5 L 0 10 z" />
  </marker>
</defs>
<path d="M 10 10 L 100 10" marker-end="url(#arrow)" />

<!-- 良い例: 矢印を直接パスに含める -->
<path d="M 10 10 L 90 10 L 85 5 M 90 10 L 85 15" stroke="#000" />
```

### 3. CSSの`fill`属性がnullまたは未定義
**問題**: Macプレビューで黒塗りになる
```xml
<!-- 悪い例 -->
<rect class="background" style="stroke: none" />

<!-- 良い例 -->
<rect class="background" fill="#ffffff" stroke="none" />
```

### 4. `<clipPath>` と `<mask>`
**問題**: 複雑なクリッピングやマスクは正しく解釈されない
```xml
<!-- 避けるべき -->
<clipPath id="clip">
  <circle cx="50" cy="50" r="40" />
</clipPath>
<rect clip-path="url(#clip)" />

<!-- 代替案: 必要な形状を直接描画 -->
<circle cx="50" cy="50" r="40" fill="#000" />
```

## ✅ 推奨されるSVG構造

### 1. 明示的な背景設定
```xml
<svg width="800" height="600" xmlns="http://www.w3.org/2000/svg">
  <!-- 最初の要素として背景を明示的に設定 -->
  <rect x="0" y="0" width="800" height="600" fill="#ffffff" />
  <!-- その他のコンテンツ -->
</svg>
```

### 2. テキストの確実な表示
```xml
<!-- 推奨されるテキスト要素 -->
<text x="100" y="50" 
      fill="#000000"           <!-- 明示的な色指定 -->
      font-family="Arial, sans-serif"  <!-- フォールバック付きフォント -->
      font-size="14"           <!-- 明示的なサイズ -->
      text-anchor="middle">     <!-- アンカーポイント -->
  表示したいテキスト
</text>
```

### 3. 図形の適切な属性設定
```xml
<!-- ノードやボックス -->
<rect x="10" y="10" 
      width="100" height="50"
      fill="#f9f9f9"           <!-- 明示的な塗りつぶし -->
      stroke="#333333"         <!-- 明示的な線色 -->
      stroke-width="1"         <!-- 明示的な線幅 -->
      rx="5" ry="5" />         <!-- 角丸（オプション） -->
```

## 🔧 変換時のベストプラクティス

### 1. スタイルの処理
```javascript
// CSSスタイルを属性に変換
function convertStyleToAttributes(element) {
  const style = element.getAttribute('style');
  if (style) {
    // fill: #fff; → fill="#fff"
    const fillMatch = style.match(/fill:\s*([^;]+)/);
    if (fillMatch) {
      element.setAttribute('fill', fillMatch[1]);
    }
  }
}
```

### 2. 階層構造の単純化
```javascript
// 不要なグループ要素を削除
function simplifyStructure(svg) {
  // 単一の子要素しか持たないgroupは削除
  svg.querySelectorAll('g').forEach(g => {
    if (g.children.length === 1) {
      g.replaceWith(g.children[0]);
    }
  });
}
```

### 3. ID属性の処理
```javascript
// IDの重複を避ける
function makeIdsUnique(svg) {
  const timestamp = Date.now();
  svg.querySelectorAll('[id]').forEach((elem, index) => {
    const oldId = elem.getAttribute('id');
    const newId = `${oldId}-${timestamp}-${index}`;
    elem.setAttribute('id', newId);
    
    // 参照も更新
    svg.querySelectorAll(`[href="#${oldId}"]`).forEach(ref => {
      ref.setAttribute('href', `#${newId}`);
    });
  });
}
```

## 📊 Mermaid特有の対策

### 1. 初期化設定
```javascript
mermaid.initialize({
  theme: 'base',              // シンプルなテーマ
  flowchart: {
    htmlLabels: false,        // foreignObjectを避ける
    curve: 'linear',          // シンプルな線
  },
  themeVariables: {
    primaryTextColor: '#000000',
    primaryColor: '#ffffff',
    primaryBorderColor: '#333333',
    // すべてのテキスト色を明示的に設定
  }
});
```

### 2. 生成後の処理
```javascript
async function processMermaidSvg(mermaidCode) {
  // 1. Mermaidで生成
  const svg = await mermaid.render('id', mermaidCode);
  
  // 2. DOMとして解析
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  
  // 3. 問題要素を修正
  fixBackgroundRects(doc);
  convertForeignObjects(doc);
  removeProblematicElements(doc);
  ensureTextVisibility(doc);
  
  // 4. 文字列に戻す
  return new XMLSerializer().serializeToString(doc);
}
```

## 🎨 色とスタイルのガイドライン

### 推奨される色設定
- **背景**: `#ffffff` (純白)
- **テキスト**: `#000000` (純黒)
- **ノード背景**: `#f9f9f9` (薄いグレー)
- **線**: `#333333` (濃いグレー)
- **線幅**: `1px` または `1`

### フォント設定
```xml
<!-- 推奨 -->
font-family="Arial, sans-serif"
font-size="14"
font-weight="normal"

<!-- 避ける -->
font-family="MyCustomFont"  <!-- カスタムフォントは埋め込まれない -->
font-size="1em"            <!-- 相対単位は解釈が異なる -->
```

## 🔍 デバッグチェックリスト

SVGが正しく表示されない場合のチェック項目：

1. [ ] すべての要素に明示的な`fill`属性があるか？
2. [ ] 背景のrectが最初の要素として存在するか？
3. [ ] `foreignObject`要素が含まれていないか？
4. [ ] `marker`要素を使用していないか？
5. [ ] テキストのfill属性が`#000000`など可視色か？
6. [ ] 不要な`clip-path`や`mask`がないか？
7. [ ] スタイル属性が適切に設定されているか？

## 💡 実装例

### 完全な互換性を持つSVG生成関数
```javascript
function createCompatibleSvg(width, height, content) {
  return `
<svg width="${width}" height="${height}" 
     xmlns="http://www.w3.org/2000/svg"
     viewBox="0 0 ${width} ${height}">
  <!-- 明示的な白背景 -->
  <rect x="0" y="0" width="${width}" height="${height}" fill="#ffffff" />
  
  <!-- コンテンツ -->
  ${content}
</svg>`;
}
```

## 📝 まとめ

MacプレビューとFigmaで確実に動作するSVGを作るための鉄則：

1. **明示的に指定する**: デフォルト値に頼らない
2. **シンプルに保つ**: 複雑な機能は使わない
3. **標準的な要素のみ使用**: 特殊な要素は避ける
4. **テストする**: 実際のツールで確認する

これらの原則に従うことで、どこでも確実に表示されるSVGを生成できます。