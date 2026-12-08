import { initI18n } from './i18n.js';

const markdown = globalThis.markdownit({ html: false });
const guides = ['cmd', 'powershell', 'walkthrough'];
const tabs = document.querySelectorAll('.resource-tabs a');
const guide = document.querySelector('#guide');
const source = document.querySelector('#guide-source');
const pending = new Map();
let selected;

function readMarkdown(name) {
  if (!pending.has(name)) {
    const request = fetch(`${name}.md`, { cache: 'no-cache' }).then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.text();
    }).catch((error) => {
      pending.delete(name);
      throw error;
    });
    pending.set(name, request);
  }
  return pending.get(name);
}

function showMarkdown(container, text) {
  container.innerHTML = markdown.render(text);
  for (const code of container.querySelectorAll('pre > code')) {
    const button = document.createElement('button');
    button.className = 'copy-command';
    button.type = 'button';
    button.textContent = '复制';
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent.trimEnd());
        button.textContent = '已复制';
      } catch {
        button.textContent = '请手动复制';
      }
    });
    code.parentElement.before(button);
  }
}

function loadError(container, name) {
  container.textContent = '暂时无法加载。';
  const link = document.createElement('a');
  link.href = `${name}.md`;
  link.textContent = '查看 Markdown';
  container.append(' ', link);
}

async function loadDownloads(id) {
  const container = document.getElementById(id);
  try {
    showMarkdown(container, await readMarkdown(id));
  } catch {
    loadError(container, id);
  }
}

async function selectGuide() {
  const hash = location.hash.slice(1);
  const name = guides.includes(hash) ? hash : 'cmd';
  if (name === selected) return;
  selected = name;
  for (const tab of tabs) {
    if (tab.hash === `#${name}`) tab.setAttribute('aria-current', 'true');
    else tab.removeAttribute('aria-current');
  }
  source.href = `${name}.md`;
  guide.hidden = false;
  guide.textContent = '正在加载…';
  try {
    const text = await readMarkdown(name);
    if (name !== selected) return;
    guide.hidden = !text.trim();
    showMarkdown(guide, text);
  } catch {
    if (name === selected) loadError(guide, name);
  }
}

initI18n();
loadDownloads('game-files');
loadDownloads('downloads');
selectGuide();
window.addEventListener('hashchange', selectGuide);
