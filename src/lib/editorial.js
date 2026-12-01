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

export function annotateEditorialProse(parts, glossary, category) {
  const { term, definition } = glossary ?? {};
  if (!term || !definition) return parts;
  const escape = value => value.replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const phrase = new RegExp(`(?<![\\p{L}\\p{N}])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu');
  let annotated = false;
  return parts.map(html => html.replace(/<p\b[^>]*>[\s\S]*?<\/p>/gi, paragraph => {
    if (annotated) return paragraph;
    return paragraph.replace(/<a\b[^>]*>[\s\S]*?<\/a>|<code\b[^>]*>[\s\S]*?<\/code>|<[^>]+>|[^<]+/gi, chunk => {
      if (annotated || chunk.startsWith('<')) return chunk;
      return chunk.replace(phrase, label => {
        annotated = true;
        return `<span class="editorial-term"><button type="button" aria-describedby="editorial-term-note" aria-expanded="false">${label}</button><span id="editorial-term-note" class="editorial-term-note" role="tooltip"><img src="${editorialSilhouette(category)}" alt="" width="72" height="54" loading="lazy">${escape(definition)}</span></span>`;
      });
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
