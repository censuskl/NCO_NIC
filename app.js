(() => {
  'use strict';

  const WORDS = {
    ml: {
      language: 'English',
      q20: 'തൊഴിൽ',
      q21: 'വ്യവസായം, വ്യാപാരം അല്ലെങ്കിൽ സേവനത്തിന്റെ സ്വഭാവം',
      searchOccupation: 'തൊഴിൽ പേര് തിരയുക',
      searchIndustry: 'വ്യവസായം, വ്യാപാരം അല്ലെങ്കിൽ സേവനത്തിന്റെ പേര് തിരയുക',
      more: 'കൂടുതൽ',
      noResults: 'ഫലങ്ങളൊന്നും കണ്ടെത്തിയില്ല',
      visitorTotal: 'ആകെ സന്ദർശകർ',
      visitorToday: 'കഴിഞ്ഞ 24 മണിക്കൂർ',
      visitorActive: 'സജീവം (15 മി.)',
      visitorActiveTip: 'കഴിഞ്ഞ 15 മിനിറ്റിൽ കണ്ടവർ',
      visitorOfflineTip: 'ഓൺലൈനിലല്ലെങ്കിൽ അല്ലെങ്കിൽ ബ്ലോക്ക് ചെയ്താൽ കണക്ക് ലഭ്യമാകില്ല',
      countLabel: (shown, total) => `${total} എണ്ണം`,
      countFiltered: (total) => `${total} ഫലങ്ങൾ`
    },
    en: {
      language: 'മലയാളം',
      q20: 'Occupation',
      q21: 'Nature of Industry, Trade or Service',
      searchOccupation: 'Search occupation',
      searchIndustry: 'Search industry, trade or service',
      more: 'More',
      noResults: 'No results found',
      visitorTotal: 'Total Visitors',
      visitorToday: 'Last 24 Hours',
      visitorActive: 'Active (15m)',
      visitorActiveTip: 'Unique visitors seen in the last 15 minutes',
      visitorOfflineTip: 'Stats unavailable offline or when blocked',
      countLabel: (shown, total) => `${total} codes`,
      countFiltered: (total) => `${total} match${total === 1 ? '' : 'es'}`
    }
  };

  const COUNTER_NS = 'censuskl.github.io';
  const COUNTER_ACTION = 'view';
  const COUNTER_KEY = 'nco-nic-ready-reckoner';
  const COUNTER_BASE = `https://counterapi.com/api/${encodeURIComponent(COUNTER_NS)}/${encodeURIComponent(COUNTER_ACTION)}/${encodeURIComponent(COUNTER_KEY)}`;

  const state = {
    language: 'ml',
    type: 'nco',
    nco: [],
    nic: [],
    limit: 40
  };

  const $ = id => document.getElementById(id);

  // Malayalam chillu letter normalization
  const CHILLU_EXPANSIONS = {
    '\u0D7A': '\u0D23\u0D4D', // ൺ -> ണ്
    '\u0D7B': '\u0D28\u0D4D', // ൻ -> ന്
    '\u0D7C': '\u0D30\u0D4D', // ർ -> ര്
    '\u0D7D': '\u0D32\u0D4D', // ൽ -> ല്
    '\u0D7E': '\u0D33\u0D4D', // ൾ -> ള്
    '\u0D7F': '\u0D15\u0D4D'  // ൿ -> ക്
  };

  function normalize(value) {
    return String(value ?? '')
      .normalize('NFC')
      .toLocaleLowerCase()
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .replace(/-\s*\n\s*/g, '-')
      .replace(/\s+/g, ' ')
      .replace(
        /[\u0D7A-\u0D7F]/g,
        character => CHILLU_EXPANSIONS[character] || character
      )
      .normalize('NFC')
      .trim();
  }

  const words = () => WORDS[state.language];

  async function loadDataset(type) {
    if (state[type].length) return;
    const response = await fetch(new URL(`data/${type}.json`, document.baseURI), { cache: 'default' });
    if (!response.ok) throw new Error(`Could not load the ${type.toUpperCase()} descriptions (HTTP ${response.status}).`);
    const rows = await response.json();
    state[type] = rows.map(row => ({
      ...row,
      _search: normalize([row.code, row.en, row.ml, row.fullEn, row.fullMl].join(' '))
    }));
  }

  function formatCount(value) {
    const num = Number(value);
    return Number.isFinite(num) && num >= 0 ? num.toLocaleString('en-IN') : null;
  }

  async function fetchCounter(query) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const response = await fetch(`${COUNTER_BASE}?${query}`, {
        cache: 'no-store',
        signal: controller.signal
      });
      if (!response.ok) return null;
      const payload = await response.json();
      return formatCount(payload?.value ?? payload?.count);
    } catch (_) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function loadVisitorStats() {
    const totalEl = $('visitorTotal');
    const todayEl = $('visitorToday');
    const activeEl = $('visitorActive');
    if (!totalEl || !todayEl || !activeEl) return;

    // Record this unique visit first so the 24h and 15m reads include it cleanly.
    const total = await fetchCounter('unique=true');
    if (total !== null) {
      totalEl.textContent = total;
    } else {
      $('visitorStats').title = words().visitorOfflineTip;
      return;
    }

    const [today, active] = await Promise.all([
      fetchCounter('timeline=24h&unique=true&readOnly=true'),
      fetchCounter('timeline=15m&unique=true&readOnly=true')
    ]);
    if (today !== null) todayEl.textContent = today;
    if (active !== null) activeEl.textContent = active;
  }

  function currentList() {
    return state.type === 'nco' ? state.nco : state.nic;
  }

  // Escape text first, then wrap every literal occurrence of the search term.
  // This keeps descriptions safe to render while making matches easy to spot.
  function highlightText(value) {
    const text = String(value ?? '');
    const term = $('searchInput').value.trim();
    if (!term) return escapeHtml(text);

    const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matcher = new RegExp(`(${escapedTerm})`, 'giu');
    return text
      .split(matcher)
      .map(part => part && part.toLocaleLowerCase() === term.toLocaleLowerCase()
        ? `<mark class="search-match">${escapeHtml(part)}</mark>`
        : escapeHtml(part))
      .join('');
  }

  function bilingualText(row) {
    const primary = state.language === 'ml' ? row.ml : row.en;
    const secondary = state.language === 'ml' ? row.en : row.ml;

    const fullPrimary = state.language === 'ml' ? row.fullMl : row.fullEn;
    const fullSecondary = state.language === 'ml' ? row.fullEn : row.fullMl;
    const hasFullDescription = Boolean(fullPrimary || fullSecondary);

    // Keep the initial list compact. When a search is entered, show the
    // complete description for each matching code so the matched item can
    // be identified within the full occupation/industry list.
    const showFullDescription =
      normalize($('searchInput').value).length > 0 && hasFullDescription;

    return `
      <div class="result-bilingual">
        <div class="result-primary">
          ${highlightText(primary || secondary || '')}
        </div>
        <div class="result-secondary">
          ${highlightText(secondary || primary || '')}
        </div>
        ${showFullDescription ? `
          <div class="result-full-description">
            <div class="result-full-primary">${highlightText(fullPrimary || fullSecondary || '')}</div>
            <div class="result-full-secondary">${highlightText(fullSecondary || fullPrimary || '')}</div>
          </div>
        ` : ''}
      </div>
    `;
  }

  function matches() {
    const term = normalize($('searchInput').value);
    const rows = currentList();

    if (!term) return rows;

    // Search the code, short class description and the complete bilingual
    // occupation/industry list supplied in the NIC/NCO source workbook.
    return rows.filter(row => row._search.includes(term));
  }

  function render() {
    const items = matches();
    const shown = items.slice(0, state.limit);
    const hasQuery = normalize($('searchInput').value).length > 0;
    const w = words();

    $('results').innerHTML = shown
      .map(row => `<div class="result-item">${bilingualText(row)}</div>`)
      .join('');

    $('resultCount').textContent = currentList().length
      ? (hasQuery ? w.countFiltered(items.length) : w.countLabel(shown.length, items.length))
      : '';

    $('noResults').hidden = items.length !== 0;
    $('showMore').hidden = items.length <= shown.length;
    $('showMore').textContent = w.more;
    $('clearSearch').hidden = !$('searchInput').value;
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[character]));
  }

  function updateLanguage() {
    const w = words();

    document.documentElement.lang = state.language;
    $('languageToggle').textContent = w.language;
    $('q20Label').textContent = w.q20;
    $('q21Label').textContent = w.q21;

    $('questionTitle').textContent =
      state.type === 'nco' ? w.q20 : w.q21;

    const placeholder =
      state.type === 'nco' ? w.searchOccupation : w.searchIndustry;

    $('searchInput').placeholder = placeholder;
    $('searchLabel').textContent = placeholder;
    $('noResults').textContent = w.noResults;
    $('visitorTotalLabel').textContent = w.visitorTotal;
    $('visitorTodayLabel').textContent = w.visitorToday;
    $('visitorActiveLabel').innerHTML = `<span class="live-dot" aria-hidden="true"></span>${escapeHtml(w.visitorActive)}`;
    $('visitorActiveLabel').title = w.visitorActiveTip;

    render();
  }

  async function selectType(type) {
    state.type = type;
    state.limit = 40;
    $('searchInput').value = '';

    $('tabNco').classList.toggle('active', type === 'nco');
    $('tabNic').classList.toggle('active', type === 'nic');

    $('tabNco').setAttribute('aria-pressed', String(type === 'nco'));
    $('tabNic').setAttribute('aria-pressed', String(type === 'nic'));

    updateLanguage();
    try {
      await loadDataset(type);
      render();
    } catch (error) {
      $('results').textContent = error.message;
    }
  }

  async function init() {
    try {
      await loadDataset('nco');

      $('languageToggle').addEventListener('click', () => {
        state.language = state.language === 'ml' ? 'en' : 'ml';
        updateLanguage();
      });

      $('tabNco').addEventListener('click', () => selectType('nco'));
      $('tabNic').addEventListener('click', () => selectType('nic'));

      $('searchInput').addEventListener('input', () => {
        state.limit = 40;
        render();
      });

      $('clearSearch').addEventListener('click', () => {
        $('searchInput').value = '';
        state.limit = 40;
        render();
        $('searchInput').focus();
      });

      $('showMore').addEventListener('click', () => {
        state.limit += 40;
        render();
      });

      updateLanguage();
      loadVisitorStats();

      if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
          navigator.serviceWorker.register(new URL('./sw.js', document.baseURI), { scope: new URL('./', document.baseURI).pathname }).catch(() => {});
        });
      }

    } catch (error) {
      $('results').textContent = error.message;
    }
  }

  init();
})();
