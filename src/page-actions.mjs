import {basename, join} from 'node:path';
import {existsSync} from 'node:fs';
import {webURL} from './policy.mjs';

export function downloadFileName(name) {
  const raw = String(name || '').replace(/\\/g, '/');
  const base = basename(raw).replace(/[?%*:|"<>\u0000-\u001f]/g, '_').replace(/^\.+/, '').trim().slice(0, 180);
  return base || 'download';
}

export function uniqueDownloadPath(dir, name) {
  const safe = downloadFileName(name);
  const dot = safe.lastIndexOf('.');
  const stem = dot > 0 ? safe.slice(0, dot) : safe;
  const ext = dot > 0 ? safe.slice(dot) : '';
  const first = join(dir, safe);
  if (!existsSync(first)) return first;
  for (let n = 2; n < 1000; n++) {
    const next = join(dir, stem + ' (' + n + ')' + ext);
    if (!existsSync(next)) return next;
  }
  return join(dir, stem + '-' + Date.now() + ext);
}

export function translateTextURL(text) {
  const value = String(text || '').trim().slice(0, 1800);
  return value ? 'https://translate.google.com/?sl=auto&tl=ru&text=' + encodeURIComponent(value) : '';
}

export function translatePageURL(page) {
  const url = webURL(page);
  return url ? 'https://translate.google.com/translate?sl=auto&tl=ru&u=' + encodeURIComponent(url) : '';
}

export function viewSourceURL(page) {
  const url = webURL(page);
  return url ? 'view-source:' + url : '';
}

export function navigableURL(url) {
  if (webURL(url)) return true;
  return typeof url === 'string' && url.startsWith('view-source:') && !!webURL(url.slice('view-source:'.length));
}

// Chrome-like right click. Labels stay Russian, like the rest of the app.
export function pageContextItems(input) {
  const edit = input && input.editFlags || {};
  const selection = typeof input?.selectionText === 'string' ? input.selectionText.trim() : '';
  const link = webURL(input?.linkURL);
  const media = webURL(input?.srcURL);
  const page = webURL(input?.pageURL);
  const items = [];
  if (selection) {
    items.push({id: 'copy', label: 'Копировать', enabled: edit.canCopy !== false});
    items.push({id: 'translate', label: 'Перевести'});
  }
  if (edit.canCut) items.push({id: 'cut', label: 'Вырезать'});
  if (edit.canPaste) items.push({id: 'paste', label: 'Вставить'});
  if (edit.canSelectAll) items.push({id: 'select-all', label: 'Выделить всё'});
  if (link) {
    items.push({id: 'open-link', label: 'Открыть ссылку в новой вкладке'});
    items.push({id: 'copy-link', label: 'Копировать адрес ссылки'});
  }
  if (input?.mediaType === 'image' && media) {
    items.push({id: 'save-image', label: 'Сохранить изображение'});
    items.push({id: 'copy-image', label: 'Копировать адрес изображения'});
    items.push({id: 'open-image', label: 'Открыть изображение в новой вкладке'});
  } else if ((input?.mediaType === 'audio' || input?.mediaType === 'video') && media) {
    items.push({id: 'save-media', label: 'Сохранить файл'});
  }
  if (items.length) items.push({id: 'sep'});
  items.push({id: 'back', label: 'Назад', enabled: !!input?.canBack});
  items.push({id: 'forward', label: 'Вперёд', enabled: !!input?.canForward});
  items.push({id: 'reload', label: 'Перезагрузить'});
  if (page) {
    items.push({id: 'save-page', label: 'Сохранить страницу'});
    items.push({id: 'copy-page', label: 'Копировать адрес страницы'});
    items.push({id: 'translate-page', label: 'Перевести страницу'});
    items.push({id: 'view-source', label: 'Просмотреть код'});
  }
  items.push({id: 'inspect', label: 'Проверить элемент'});
  return items;
}
