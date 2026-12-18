/**
 * Renders Strapi 5 "blocks" rich text to HTML. The output goes inside the template's
 * `.w-richtext` containers, whose CSS styles the plain h2/h3/p/ul/ol markup.
 */

interface TextNode {
  type: 'text';
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  code?: boolean;
}
interface LinkNode {
  type: 'link';
  url: string;
  children: InlineNode[];
}
interface ListItemNode {
  type: 'list-item';
  children: InlineNode[];
}
type InlineNode = TextNode | LinkNode | ListItemNode;
interface Block {
  type: string;
  level?: number;
  format?: 'ordered' | 'unordered';
  language?: string;
  image?: { url: string; alternativeText?: string | null; width?: number; height?: number };
  children?: (InlineNode | Block)[];
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function text(node: TextNode): string {
  let html = escape(node.text).replace(/\n/g, '<br>');
  if (node.code) html = `<code>${html}</code>`;
  if (node.bold) html = `<strong>${html}</strong>`;
  if (node.italic) html = `<em>${html}</em>`;
  if (node.underline) html = `<u>${html}</u>`;
  if (node.strikethrough) html = `<s>${html}</s>`;
  return html;
}

function inline(nodes: (InlineNode | Block)[] = []): string {
  return nodes
    .map((n) => {
      if (n.type === 'text') return text(n as TextNode);
      if (n.type === 'link') {
        const l = n as LinkNode;
        const external = /^https?:\/\//.test(l.url);
        return `<a href="${escape(l.url)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${inline(l.children)}</a>`;
      }
      if (n.type === 'list-item') return `<li>${inline((n as ListItemNode).children)}</li>`;
      return renderBlock(n as Block);
    })
    .join('');
}

function renderBlock(block: Block): string {
  switch (block.type) {
    case 'heading': {
      const level = Math.min(Math.max(block.level ?? 2, 1), 6);
      return `<h${level}>${inline(block.children)}</h${level}>`;
    }
    case 'paragraph':
      return `<p>${inline(block.children)}</p>`;
    case 'list': {
      const tag = block.format === 'ordered' ? 'ol' : 'ul';
      return `<${tag}>${inline(block.children)}</${tag}>`;
    }
    case 'quote':
      return `<blockquote>${inline(block.children)}</blockquote>`;
    case 'code':
      return `<pre><code>${escape((block.children ?? []).map((c) => (c as TextNode).text ?? '').join(''))}</code></pre>`;
    case 'image': {
      if (!block.image) return '';
      const { url, alternativeText, width, height } = block.image;
      const size = width && height ? ` width="${width}" height="${height}"` : '';
      return `<figure><div><img src="${escape(url)}" alt="${escape(alternativeText ?? '')}" loading="lazy"${size}></div></figure>`;
    }
    default:
      return inline(block.children);
  }
}

export function renderBlocks(blocks: unknown[] | null | undefined): string {
  return (blocks ?? []).map((b) => renderBlock(b as Block)).join('');
}
