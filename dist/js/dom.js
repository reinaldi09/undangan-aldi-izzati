export const $ = selector => document.querySelector(selector);
export const all = selector => [...document.querySelectorAll(selector)];

export function setText(selector, value) {
  all(selector).forEach(el => {
    el.textContent = value ?? '';
  });
}

export function sanitizeShortText(value, maxLength = 80) {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function safeHttpsUrl(rawUrl) {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(String(rawUrl), window.location.href);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '';
  } catch {
    return '';
  }
}

export function appendFormattedText(parent, text) {
  for (const part of String(text ?? '').split(/(\*[^*]+\*)/g)) {
    if (!part) continue;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      const em = document.createElement('em');
      em.textContent = part.slice(1, -1);
      parent.append(em);
    } else {
      parent.append(document.createTextNode(part));
    }
  }
}
