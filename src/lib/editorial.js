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

export function editorialGlossarySvg(category) {
  return `<svg class="editorial-term-art" viewBox="0 0 74 56" width="74" height="56" aria-hidden="true" focusable="false">${glossaryIllustrations[editorialTopic(category).slug]}</svg>`;
}

const escapeHtml = value => value.replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function plainText(html) {
  return html.replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|quot|apos|nbsp|#39|#x27);/gi,
    (entity, key) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", '#x27': "'" })[key.toLowerCase()])
    .replace(/\s+/g, ' ').trim();
}
const noteKey = value => value.trim().toLocaleLowerCase('es');
const strongText = /<strong(?:\s[^>]*)?>([\s\S]*?)<\/strong>/gi;
const inlineText = /<a\b[^>]*>[\s\S]*?<\/a>|<code\b[^>]*>[\s\S]*?<\/code>|<strong\b[^>]*>[\s\S]*?<\/strong>|<[^>]+>|[^<]+/gi;
const sentences = new Intl.Segmenter('es', { granularity: 'sentence' });

function surroundingText(block, term) {
  const text = plainText(block);
  const segments = [...sentences.segment(text)].map(({ segment }) => segment.trim());
  const index = segments.findIndex(segment => noteKey(segment).includes(noteKey(term)));
  const sentence = index < 0 ? text : noteKey(segments[index]) === noteKey(term) && segments[index + 1]
    ? segments.slice(index, index + 2).join(' ') : segments[index];
  return sentence.length > 225 ? sentence.slice(0, 222).replace(/\s+\S*$/, '') + '…' : sentence;
}

export function annotateEditorialProse(parts, glossary, notes = []) {
  const definitions = new Map(notes.map(({ term, definition }) => [noteKey(term), definition]));
  const mainTerm = glossary?.term?.trim();
  const mainKey = mainTerm ? noteKey(mainTerm) : null;
  const mainDefinition = glossary?.definition?.trim();
  if (mainKey && mainDefinition) definitions.set(mainKey, mainDefinition);
  const phrase = mainKey && mainDefinition
    ? new RegExp(`(?<![\\p{L}\\p{N}])${mainTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu')
    : null;
  let mainMarked = !phrase || parts.some(html => [...html.matchAll(strongText)]
    .some(([, label]) => phrase.test(plainText(label))));
  let helpIndex = 0;

  const annotate = (block, context) => block.replace(
    /<a\b[^>]*>[\s\S]*?<\/a>|<code\b[^>]*>[\s\S]*?<\/code>|<strong\b[^>]*>([\s\S]*?)<\/strong>/gi,
    (token, label) => {
      if (!label) return token;
      const text = plainText(label);
      if (!text) return token;
      const key = noteKey(text);
      const isGlossary = phrase?.test(text);
      const definition = definitions.get(key) || (isGlossary && mainDefinition) || context?.(text) || surroundingText(block, text);
      const id = `editorial-term-${++helpIndex}`;
      return `<button class="editorial-term" id="${id}" type="button" aria-controls="editorial-term-note" aria-expanded="false" data-editorial-note="${escapeHtml(definition)}"${isGlossary ? ' data-editorial-glossary' : ''}><strong>${label}</strong></button>`;
    },
  );

  const table = html => {
    const header = html.match(/<thead\b[^>]*>[\s\S]*?<\/thead>/i)?.[0] ?? '';
    const columns = Array.from(header.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi), match => plainText(match[1]));
    const caption = plainText(html.match(/<caption\b[^>]*>([\s\S]*?)<\/caption>/i)?.[1] ?? '');
    return html.replace(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi, row => {
      const cells = Array.from(row.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi), match => plainText(match[1]));
      const rowLabel = cells.find((cell, i) => columns[i] && /[\p{L}]/u.test(cell) && i < 2);
      let column = 0;
      return row.replace(/<t[dh]\b[^>]*>[\s\S]*?<\/t[dh]>/gi, cell => {
        const heading = columns[column++];
        return annotate(cell, label => [rowLabel !== label && rowLabel, heading && heading !== label && `${heading}: ${label}`, caption]
          .filter(Boolean).join(' · ') || label);
      });
    });
  };

  return parts.map(html => {
    if (!mainMarked) {
      html = html.replace(/<p\b[^>]*>[\s\S]*?<\/p>/gi, block => block.replace(inlineText, token => {
        if (mainMarked || token.startsWith('<')) return token;
        return token.replace(phrase, label => {
          mainMarked = true;
          return `<strong>${label}</strong>`;
        });
      }));
    }
    return html.replace(/<table\b[^>]*>[\s\S]*?<\/table>|<(p|li|figcaption|h[2-6])\b[^>]*>[\s\S]*?<\/\1>|<strong\b[^>]*>[\s\S]*?<\/strong>/gi,
      block => /^<table\b/i.test(block) ? table(block) : annotate(block));
  });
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
