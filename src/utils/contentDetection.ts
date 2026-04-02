import { ClipboardItem } from '../types';

export function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  const diffWeeks = Math.floor(diffDays / 7);
  const diffMonths = Math.floor(diffDays / 30);

  if (diffSecs < 10) return 'just now';
  if (diffSecs < 60) return `${diffSecs}s ago`;
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffWeeks < 4) return `${diffWeeks}w ago`;
  if (diffMonths < 12) return `${diffMonths}mo ago`;
  return `${Math.floor(diffMonths / 12)}y ago`;
}

export function truncateContent(content: string, maxLength: number = 120): string {
  const cleaned = content.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLength) return cleaned;
  return cleaned.slice(0, maxLength).trim() + '…';
}

export function truncateLines(content: string, maxLines: number = 3): string {
  const lines = content.split('\n');
  if (lines.length <= maxLines) return content;
  return lines.slice(0, maxLines).join('\n') + '\n…';
}

export function getTypeIcon(type: ClipboardItem['content_type']): string {
  switch (type) {
    case 'code': return '⟨/⟩';
    case 'url': return '⊕';
    case 'json': return '{ }';
    case 'image': return '⊞';
    case 'text':
    default: return '≡';
  }
}

export function getTypeLabel(type: ClipboardItem['content_type']): string {
  switch (type) {
    case 'code': return 'code';
    case 'url': return 'url';
    case 'json': return 'json';
    case 'image': return 'image';
    case 'text':
    default: return 'text';
  }
}

export function getTypeBadgeClass(type: ClipboardItem['content_type']): string {
  switch (type) {
    case 'code': return 'badge-code';
    case 'url': return 'badge-url';
    case 'json': return 'badge-json';
    case 'image': return 'badge-image';
    case 'text':
    default: return 'badge-text';
  }
}

export function highlightMatches(text: string, query: string): React.ReactNode[] | string {
  if (!query.trim()) return text;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);
  return parts;
}

export function detectContentType(content: string): ClipboardItem['content_type'] {
  const trimmed = content.trim();

  // Check URL
  try {
    const url = new URL(trimmed);
    if (url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'ftp:') {
      return 'url';
    }
  } catch (_) {
    // not a URL
  }

  // Check JSON
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) ||
      (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    try {
      JSON.parse(trimmed);
      return 'json';
    } catch (_) {
      // not valid JSON
    }
  }

  // Check code patterns
  const codePatterns = [
    /^(import|export|const|let|var|function|class|interface|type)\s/m,
    /^(def|class|import|from|if __name__)\s/m,
    /^(public|private|protected|static|void|int|string|bool)\s/m,
    /^(fn|use|impl|struct|enum|trait|let mut)\s/m,
    /#include\s*[<"]/,
    /^\s*(\/\/|\/\*|#|<!--)/m,
    /\{[\s\S]*\}/,
    /=>/,
    /async\s+function|await\s+/,
  ];

  if (codePatterns.some(p => p.test(trimmed))) {
    return 'code';
  }

  return 'text';
}

export function formatNumber(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return n.toString();
}

// Re-export React for use in the module
import React from 'react';

export function renderHighlighted(text: string, query: string): React.ReactNode {
  if (!query.trim()) return React.createElement('span', null, text);
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);

  return React.createElement(
    'span',
    null,
    ...parts.map((part, i) =>
      regex.test(part)
        ? React.createElement('mark', { key: i, className: 'search-highlight' }, part)
        : part
    )
  );
}
