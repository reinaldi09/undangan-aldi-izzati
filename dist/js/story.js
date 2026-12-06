import { $, appendFormattedText } from './dom.js';

export function initStoryTimeline(config) {
  const container = $('#story-timeline');
  if (!container || !Array.isArray(config.loveStory)) return;

  container.replaceChildren();
  for (const chapter of config.loveStory) {
    const item = document.createElement('article');
    item.className = 'story-item reveal';

    const dot = document.createElement('span');
    dot.className = 'story-dot';
    dot.setAttribute('aria-hidden', 'true');

    const card = document.createElement('div');
    card.className = 'story-card';

    const header = document.createElement('div');
    header.className = 'story-head';

    const title = document.createElement('h3');
    title.textContent = chapter.title;

    const badge = document.createElement('span');
    badge.className = 'story-date';
    badge.textContent = chapter.date;

    header.append(title, badge);
    card.append(header);

    for (const para of chapter.paragraphs || []) {
      const p = document.createElement('p');
      appendFormattedText(p, para);
      card.append(p);
    }

    item.append(dot, card);
    container.append(item);
  }
}
