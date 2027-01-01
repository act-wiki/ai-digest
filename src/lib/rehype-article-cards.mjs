// 在构建时组织卡片，文章继续使用普通 Markdown，关闭 JS 也能完整呈现。
const textContent = (node) => node.value ?? (node.children ?? []).map(textContent).join('');
const element = (tagName, className, children) => ({
  type: 'element',
  tagName,
  properties: { className: [className] },
  children,
});

const BOUNDARY_TAGS = new Set(['h1', 'h2', 'hr', 'blockquote', 'aside']);

const isSubstantive = (node) => !(node.type === 'text' && !node.value?.trim());

const isRichBlock = (node) => {
  if (node.type !== 'element') return false;
  if (['ul', 'ol', 'div', 'pre'].includes(node.tagName)) return true;
  if (node.tagName === 'p') {
    return (node.children ?? []).some((c) => c.type === 'element' && c.tagName === 'img');
  }
  return false;
};

function wrapSectionNodes(sectionNodes, hasH2) {
  const out = [];
  const hasH3 = sectionNodes.some((n) => n.type === 'element' && n.tagName === 'h3');

  if (!hasH3) {
    if (hasH2 && sectionNodes.some(isSubstantive)) {
      out.push(element('div', 'article-point', sectionNodes));
    } else {
      out.push(...sectionNodes);
    }
    return out;
  }

  let preNodes = [];
  let cardNodes = null;
  for (const node of sectionNodes) {
    if (node.type === 'element' && node.tagName === 'h3') {
      if (cardNodes) {
        out.push(element('div', 'article-point', cardNodes));
      } else if (preNodes.length > 0) {
        // 后续存在 h3 时，若前导节点包含列表/表格/代码块/图片则同样包成卡片，纯文字引导段保留原样
        if (preNodes.some(isRichBlock)) {
          out.push(element('div', 'article-point', preNodes));
        } else {
          out.push(...preNodes);
        }
        preNodes = [];
      }
      cardNodes = [node];
    } else if (cardNodes) {
      cardNodes.push(node);
    } else {
      preNodes.push(node);
    }
  }
  if (cardNodes) out.push(element('div', 'article-point', cardNodes));
  return out;
}

export default function rehypeArticleCards() {
  return (tree) => {
    for (const node of tree.children) {
      if (node.type !== 'element' || node.tagName !== 'blockquote') continue;
      const label = node.children.find((child) => child.tagName === 'p');
      if (!label || !/^✦ 设计自查(?:：|$)/u.test(textContent(label))) continue;
      node.tagName = 'aside';
      node.properties = { ...node.properties, className: ['design-checklist'], 'aria-label': '设计自查' };
      label.properties = { ...label.properties, className: ['design-checklist-title'] };
    }

    const result = [];
    let sectionNodes = [];
    let inH2Section = false;

    const flush = () => {
      if (sectionNodes.length > 0) {
        result.push(...wrapSectionNodes(sectionNodes, inH2Section));
        sectionNodes = [];
      }
    };

    for (const rawNode of tree.children) {
      const node =
        rawNode.type === 'element' && rawNode.tagName === 'table'
          ? element('div', 'table-wrap', [rawNode])
          : rawNode;

      if (node.type === 'element' && BOUNDARY_TAGS.has(node.tagName)) {
        flush();
        result.push(node);
        inH2Section = node.tagName === 'h2';
      } else {
        sectionNodes.push(node);
      }
    }
    flush();

    tree.children = result;
  };
}
