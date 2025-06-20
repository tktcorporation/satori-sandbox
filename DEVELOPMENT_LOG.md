# 開発ログ - Mermaid to Figma SVG Converter

## 問題の発見から解決までの道のり

### 初期の課題
ユーザーから「MermaidをSatoriでSVGに変換し、Figmaでインポートできるようにしたい」という要望を受けました。

### 試行錯誤の記録

#### 1. 初期アプローチ: Satoriでラップ
最初は、MermaidのSVGをSatoriで包み込む方法を試しました：

```typescript
// MermaidのSVGをdata URLとして埋め込み
const svgDataUrl = `data:image/svg+xml;base64,${btoa(mermaidSvg)}`
<img src={svgDataUrl} />
```

**結果**: Figmaで中身が消える、Macプレビューで黒塗りになる

#### 2. 問題の特定
デバッグツールを作成して調査した結果：
- Mermaidが生成する背景rectの`fill`属性がnull
- `foreignObject`要素がFigmaでサポートされない
- HTMLラベル（`foreignObject`内）がテキスト表示の問題を引き起こす

#### 3. 解決策の進化

**Phase 1: Mermaid設定の最適化**
```typescript
htmlLabels: false  // SVGテキストを強制
themeVariables: {
  primaryTextColor: '#000000',  // 全テキストを黒に
}
```

**Phase 2: 複数の変換戦略**
- Simple: CSS `!important`での強制修正
- Enhanced: foreignObjectの変換とスケーリング
- Figma: 要素ごとの完全な再構築

### 技術的な発見

1. **SVGの互換性問題は想像以上に複雑**
   - 各ツールがSVG仕様の異なる部分をサポート
   - "標準"に従っても動作しないことが多い

2. **Mermaidのソースコード調査の重要性**
   - サブモジュールとして追加し、内部動作を理解
   - HTMLラベルとSVGラベルの切り替えメカニズムを発見

3. **段階的アプローチの有効性**
   - 一つの完璧な解決策より、複数の選択肢を提供
   - ユーザーが用途に応じて選べる柔軟性

### コードの進化

初期（単純なラップ）:
```typescript
const content = <img src={svgDataUrl} />
```

中期（スタイル修正）:
```typescript
text { fill: #000000 !important; }
```

最終（要素再構築）:
```typescript
function processElement(source: Element, target: Element) {
  // 各要素を解析し、新しいSVGとして再構築
}
```

### パフォーマンスと品質のトレードオフ

- **Rawモード**: 最速だが互換性なし
- **Simpleモード**: 高速だが部分的な修正
- **Enhancedモード**: バランスの取れた処理
- **Figmaモード**: 最も遅いが最も確実

### 今後の改善案

1. **WebAssembly版Mermaid**
   - より細かい制御が可能に
   - パフォーマンスの向上

2. **SVGOptimizer統合**
   - ファイルサイズの削減
   - 不要な要素の自動除去

3. **プリセット機能**
   - ツール別の最適化設定
   - ユーザー定義のカスタムルール

### 振り返り

このプロジェクトで最も重要だったのは、**問題を可視化すること**でした。デバッグツールを作成し、SVGの内部構造を詳細に調査することで、黒塗りやテキスト非表示の真の原因を特定できました。

また、**完璧を求めすぎない**ことも重要でした。すべてのケースで動作する単一の解決策を探すのではなく、複数のアプローチを提供することで、実用的なツールを作ることができました。

---

最終更新: 2024年