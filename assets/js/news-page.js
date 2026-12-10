import { MILESTONES } from './scoring.js';
import { LADDER_SHARE, LAB_TRACKS, LAB_MIN_TESTERS } from './lab-engine.js';
import { esc, coverHtml, articlePath, newsTime, byNewest, noticesHtml } from './news-shared.js';
import { initI18n, t, tr, locale } from './i18n.js';
import { sourceUrl, fetchSourceJson } from './source-site.js';

const $ = (selector) => document.querySelector(selector);

const safeHttp = (u) => (/^https:\/\//.test(u || '') ? u : '#');
const safeLink = (u) => (/^#[\w-]+$/.test(u || '') ? `../${u}` : safeHttp(u));
const articleUrl = (n) => {
  const path = articlePath(n);
  return path ? sourceUrl(path) : null;
};
const catLabel = (cat) => tr(`cat.${cat}`, cat);
const SEP = '<span class="vsep" aria-hidden="true"></span>';

const fmtDay = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' });
// A post's day and time in the reader's own time zone, or the day alone for older posts.
const fmtWhen = (n) => {
  const at = newsTime(n);
  return at ? new Date(at).toLocaleString(locale(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : fmtDay(n.date);
};
const whenTag = (n) => `<time datetime="${esc(newsTime(n) || n.date)}">${esc(fmtWhen(n))}</time>`;

function storyMedia(n) {
  const img = n.image && /^https:\/\//.test(n.image.url || '')
    ? `<img src="${esc(n.image.url)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-cover="${esc(n.category)}">`
    : coverHtml(n.category);
  return `<div class="story-media">${img}<span class="story-cat">${esc(catLabel(n.category))}</span></div>`;
}

function renderNews(news) {
  // Newest first, by publish time (or day, for older posts); ties keep their order in the data.
  const items = [...news].sort(byNewest);
  const visibleCount = 5;

  // Real links to each article's own page (built at deploy) so search engines can follow them;
  // a plain click opens the article in the reader instead.
  const card = (n, small) => `
    <a class="story ${small ? 'is-small' : ''}" href="${esc(articleUrl(n) || '#news')}" data-story="${esc(n.id)}">
      ${storyMedia(n)}
      <div class="story-body">
        ${whenTag(n)}
        <h3>${esc(n.title)}</h3>
        <p>${esc(n.dek)}</p>
        ${!small && n.image?.credit ? `<span class="story-credit">${esc(t('news.image'))} ${esc(n.image.credit)}</span>` : ''}
      </div>
    </a>`;
  const list = $('#news-list');
  list.innerHTML = items.slice(0, visibleCount).map((n, i) => card(n, i > 0)).join('') || `<p class="empty">${esc(t('news.noStories'))}</p>`;
  const more = $('#news-more');
  more.hidden = items.length <= visibleCount;
  if (!more.hidden) {
    more.addEventListener('click', () => {
      list.insertAdjacentHTML('beforeend', items.slice(visibleCount).map((n) => card(n, true)).join(''));
      more.remove();
    }, { once: true });
  }

  const dlg = $('#reader');
  list.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-story]');
    if (!btn) return;
    if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return; // new tab/window: let the link work
    const n = items.find((x) => x.id === btn.dataset.story);
    if (!n) return;
    ev.preventDefault();
    const page = articleUrl(n);
    $('#reader-body').innerHTML = `
      ${storyMedia(n)}
      <div class="reader-inner">
        <p class="meta">${esc(catLabel(n.category))}${SEP}${whenTag(n)}</p>
        <h2 id="reader-title">${esc(n.title)}</h2>
        <p class="dek">${esc(n.dek)}</p>
        <div class="article">${(n.body || []).map((p, i) => `<p>${esc(p)}</p>${i === 0 ? noticesHtml(n) : ''}`).join('')}</div>
        <div class="sources">
          <h4>${esc(t(n.by === 'announcement' ? 'news.links' : 'news.sources'))}</h4>
          <ul>${(n.sources || []).map((s) => `<li><a href="${esc(safeLink(s.url))}" ${s.url?.startsWith('#') ? '' : 'target="_blank" rel="noopener"'}>${esc(s.outlet)}: ${esc(s.title)}</a></li>`).join('')}</ul>
          <p class="fine">${n.image?.credit ? `${esc(t('news.image'))} <a href="${esc(safeHttp(n.image.link || n.image.url))}" target="_blank" rel="noopener">${esc(n.image.credit)}</a>. ` : ''}${esc(n.by === 'claude' ? t('news.byClaude') : n.by === 'report' ? t('news.byReport') : n.by === 'announcement' ? t('news.byAnnouncement') : t('news.byPortWatch'))}${page ? ` <a href="${esc(page)}">${esc(t('news.link'))}</a>` : ''}</p>
        </div>
      </div>`;
    dlg.showModal();
    dlg.scrollTop = 0;
  });
  $('#reader-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (ev) => { if (ev.target === dlg) dlg.close(); });
}

function renderChanges(changes) {
  const list = $('#changes-list');
  const items = [...changes].reverse().slice(0, 12);
  if (!items.length) { $('#changes').hidden = true; return; }
  const cls = { up: 'ck-up', down: 'ck-down', flag: 'ck-flag', new: 'ck-new', removed: 'ck-down', claim: 'ck-flag' };
  list.innerHTML = items.map((c) => `<li><span class="ck ${cls[c.kind] || ''}"></span><time>${esc(new Date(`${c.date}T12:00:00Z`).toLocaleDateString(locale(), { day: 'numeric', month: 'short' }))}</time><span>${esc(c.text)}</span></li>`).join('');
}

function renderScoring() {
  const steps = MILESTONES.slice(1, -1);
  const points = [LADDER_SHARE, ...LAB_TRACKS.map(({ weight }) => Math.round((100 - LADDER_SHARE) * weight))];
  const titles = [t('scoring.milestones'), ...LAB_TRACKS.map(({ key }) => t(`labTrack.${key}`))];
  const labels = titles.map((title, i) => `${title} ${points[i]}%`).join(' · ');
  $('#scoring-card').innerHTML = `
    <p class="kicker">${esc(t('scoring.scale'))}</p>
    <div class="big-score">100<span class="pct">%</span></div>
    <div class="scoring-meter" role="img" aria-label="${esc(labels)}">${points.map((n) => `<span style="flex:${n}">${n}%</span>`).join('')}</div>
    <ol class="scoring-steps">${steps.map(({ key, at, label, desc }) => `<li title="${esc(tr(`ms.${key}.desc`, desc))}"><b>${Math.round(at * LADDER_SHARE / 50)}%</b><span>${esc(tr(`ms.${key}.label`, label))}</span></li>`).join('')}</ol>
    <div class="scoring-parts">${LAB_TRACKS.map(({ key }, i) => `<div><b>${esc(titles[i + 1])} <span>${points[i + 1]}%</span></b><p>${esc(t(`labTrack.${key}.desc`))}</p></div>`).join('')}</div>
    <p class="scoring-note">${esc(t('scoring.rule', { n: LAB_MIN_TESTERS, p: LADDER_SHARE }))}</p>
    <p class="scoring-note">${esc(t('lab.ruleRes'))} · ${esc(t('lab.ruleFg'))}</p>`;
}

function renderHeadlines(headlines) {
  const items = headlines;
  const visibleCount = 10;
  const itemHtml = (h) => `<li>
    <a href="${esc(safeHttp(h.link))}" target="_blank" rel="noopener noreferrer">${esc(h.title)}</a>
    <span>${esc(h.outlet)}${SEP}${esc(new Date(h.date).toLocaleDateString(locale(), { day: 'numeric', month: 'short' }))}</span>
  </li>`;
  const list = $('#headlines-list');
  list.innerHTML = items.slice(0, visibleCount).map(itemHtml).join('') || `<li>${esc(t('news.noStories'))}</li>`;
  const more = $('#headlines-more');
  more.hidden = items.length <= visibleCount;
  if (!more.hidden) {
    more.addEventListener('click', () => {
      list.insertAdjacentHTML('beforeend', items.slice(visibleCount).map(itemHtml).join(''));
      more.remove();
    }, { once: true });
  }
}

document.addEventListener('error', ({ target: img }) => {
  if (img instanceof HTMLImageElement && img.dataset.cover != null) {
    img.insertAdjacentHTML('afterend', coverHtml(img.dataset.cover));
    img.remove();
  }
}, true);

async function main() {
  const [data] = await Promise.all([
    fetchSourceJson(`/data/tracker.json?ts=${Math.floor(Date.now() / 6e4)}`),
    initI18n(),
  ]);
  renderScoring();
  $('#nav-updated').textContent = new Date(data.updated).toLocaleString(locale());
  $('#scout-status').textContent = data.scout?.lastSummary || '';
  renderNews(data.news || []);
  renderHeadlines(data.headlines || []);
  renderChanges(data.changes || []);
}

main().catch((err) => {
  $('#news-list').textContent = t('error.load', { msg: err.message });
});
