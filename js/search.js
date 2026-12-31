// A local search script with the help of
// [hexo-generator-search](https://github.com/PaicHyperionDev/hexo-generator-search)
// Copyright (C) 2015
// Joseph Pan <http://github.com/wzpan>
// Shuhao Mao <http://github.com/maoshuhao>
// This library is free software; you can redistribute it and/or modify
// it under the terms of the GNU Lesser General Public License as
// published by the Free Software Foundation; either version 2.1 of the
// License, or (at your option) any later version.
//
// This library is distributed in the hope that it will be useful, but
// WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the GNU
// Lesser General Public License for more details.
//
// You should have received a copy of the GNU Lesser General Public
// License along with this library; if not, write to the Free Software
// Foundation, Inc., 51 Franklin Street, Fifth Floor, Boston, MA
// 02110-1301 USA
//
// Modified by:
// Pieter Robberechts <http://github.com/probberechts>

/*exported searchFunc*/
function searchFunc(path, inputId, resultId) {
  const input = document.getElementById(inputId);
  const result = document.getElementById(resultId);
  const empty = document.querySelector('.search-no-result');
  input.form.addEventListener('submit', event => event.preventDefault());
  let index;

  function render() {
    const terms = [...new Set(input.value.toLowerCase().trim().split(/\s+/).filter(Boolean))];
    result.replaceChildren();
    empty.style.display = 'none';
    if (!terms.length || !index) return;

    const matches = [];
    for (const post of index) {
      const title = post.title.toLowerCase();
      const meta = [...(post.tags || []), ...(post.categories || [])].join(' ').toLowerCase();
      const body = post.content.toLowerCase();
      let score = 0;
      let pos = body.length;
      for (const term of terms) {
        const at = body.indexOf(term);
        if (at >= 0) pos = Math.min(pos, at);
        score += title.includes(term) ? 5 : meta.includes(term) ? 3 : at >= 0 ? 1 : 0;
      }
      if (score) matches.push({ post, score, start: pos === body.length ? 0 : Math.max(0, pos - 24) });
    }
    if (!matches.length) {
      empty.style.display = 'block';
      return;
    }
    const list = document.createElement('ul');
    list.className = 'search-result-list';
    const escaped = terms.map(t => t.replace(/[.*+?^$()|[\]\\]/g, '\\$&'));
    const pattern = new RegExp('(' + escaped.join('|') + ')', 'gi');
    function highlight(node, text) {
      text.split(pattern).forEach((part, i) => {
        if (i % 2 === 0) return node.append(part);
        const mark = document.createElement('em');
        mark.className = 'search-keyword';
        mark.textContent = part;
        node.append(mark);
      });
    }
    for (const {post, start} of matches.sort((a, b) => b.score - a.score)) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.className = 'search-result-title';
      link.href = post.url;
      highlight(link, post.title);
      const excerpt = document.createElement('p');
      excerpt.className = 'search-result';
      highlight(excerpt, post.content.slice(start, start + 120));
      item.append(link, excerpt);
      list.append(item);
    }
    result.append(list);
  }

  async function load() {
    try {
      const response = await fetch(path);
      if (!response.ok) throw new Error(response.status);
      index = await response.json();
      render();
    } catch {
      result.textContent = '搜索索引加载失败，请重新聚焦搜索框重试。';
      input.addEventListener('focus', load, {once: true});
    }
  }
  input.addEventListener('input', render);
  render();
  if (document.activeElement === input) load();
  else input.addEventListener('focus', load, {once: true});
}
