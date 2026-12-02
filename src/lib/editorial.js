export const EDITORIAL_ROOT = '/el-juego-en-datos/';
export const EDITORIAL_PAGE_SIZE = 6;
export const EDITORIAL_LIMIT = 24;
export const EDITORIAL_MIN_WORDS = 1000;
export const EDITORIAL_TOPICS = [
  { slug: 'dinero-y-futbol', name: 'Dinero y fútbol', description: 'Ingresos, premios y reglas que explican cómo se financia el fútbol.' },
  { slug: 'mercado-y-fichajes', name: 'Mercado y fichajes', description: 'Traspasos, salarios y los pagos que conectan a clubes, futbolistas y agentes.' },
  { slug: 'el-juego-y-sus-numeros', name: 'El juego y sus números', description: 'Guías para leer estadísticas, probabilidades y resultados con ejemplos reproducibles.' },
];
export const isEditorialSlug = value => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
export const editorialPath = slug => `${EDITORIAL_ROOT}${slug}/`;
export const pagePath = page => page === 1 ? EDITORIAL_ROOT : `${EDITORIAL_ROOT}pagina/${page}/`;
export const topicPath = (topic, page = 1) => `${EDITORIAL_ROOT}tema/${topic.slug}/${page === 1 ? '' : `pagina/${page}/`}`;
export const editorialTopic = name => EDITORIAL_TOPICS.find(topic => topic.name === name) ?? EDITORIAL_TOPICS[0];
export const editorialSilhouette = name => `/img/editorial/${editorialTopic(name).slug}.webp`;

export function editorialWordCount(text) {
  return (text.match(/\p{L}+(?:[’'-]\p{L}+)*/gu) ?? []).length;
}

export function editorialProseWords(html) {
  const paragraphs = Array.from(html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi), match => match[1]);
  return editorialWordCount(paragraphs.join(' ').replace(/<[^>]*>|&(?:#x?[\da-f]+|\w+);/gi, ' '));
}

const glossaryIllustrations = {
  'dinero-y-futbol': '<ellipse cx="21" cy="29" rx="12" ry="4"/><path d="M9 29v14c0 5 24 5 24 0V29M9 36c0 5 24 5 24 0M37 27l8-8 6 3 10-12m-9 0h9v9" pathLength="1"/>',
  'mercado-y-fichajes': '<path d="M22 8h20l8 8v27H22zM42 8v9h8M29 23h12m-12 6h14"/><path d="M4 34h13m-5-5 5 5-5 5m43-21h13m-5-5 5 5-5 5" pathLength="1"/>',
  'el-juego-y-sus-numeros': '<path d="M38 12h25v29H38m6-29v29m7-29v29m6-29v29M38 22h25M38 32h25"/><path d="M11 39Q24 12 56 17m-7-5 7 5-8 4" pathLength="1"/><circle cx="10" cy="40" r="4"/>',
};

export function annotateEditorialProse(parts, glossary, category) {
  const { term, definition } = glossary ?? {};
  if (!term || !definition) return parts;
  const escape = value => value.replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const phrase = new RegExp(`(?<![\\p{L}\\p{N}])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu');
  const illustration = `<svg class="editorial-term-art" viewBox="0 0 74 56" width="74" height="56" aria-hidden="true" focusable="false">${glossaryIllustrations[editorialTopic(category).slug]}</svg>`;
  let annotated = false;
  return parts.map(html => html.replace(/<p\b[^>]*>[\s\S]*?<\/p>/gi, paragraph => {
    if (annotated) return paragraph;
    return paragraph.replace(/<a\b[^>]*>[\s\S]*?<\/a>|<code\b[^>]*>[\s\S]*?<\/code>|<strong>([^<]+)<\/strong>|<[^>]+>|[^<]+/gi, (chunk, emphasized) => {
      if (annotated || (!emphasized && chunk.startsWith('<'))) return chunk;
      const text = emphasized ?? chunk;
      const match = text.match(phrase);
      if (!match) return chunk;
      annotated = true;
      const preserveEmphasis = value => emphasized && value ? `<strong>${value}</strong>` : value;
      const before = preserveEmphasis(text.slice(0, match.index));
      const after = preserveEmphasis(text.slice(match.index + match[0].length));
      return `${before}<span class="editorial-term"><button type="button" aria-describedby="editorial-term-note" aria-expanded="false"><strong>${match[0]}</strong></button><span id="editorial-term-note" class="editorial-term-note" role="tooltip">${illustration}${escape(definition)}</span></span>${after}`;
    });
  }));
}

export function safeEditorialLink(value) {
  if (typeof value !== 'string' || !URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === 'https:' && !url.username && !url.password;
}

export function relatedEditorials(articles, current) {
  const candidates = articles.filter(entry => entry.slug !== current.slug);
  return candidates.sort((a, b) => Number(b.category === current.category) - Number(a.category === current.category)).slice(0, 3);
}
