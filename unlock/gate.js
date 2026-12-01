(() => {
  'use strict';

  const OWNER = 'damnz-dev';
  const REPOS = {
    writeups: {
      repo: 'writeups',
      title: 'HTB & Lab Writeups',
      defaultCat: 'machines',
      cats: ['machines', 'web', 'pwn', 'crypto', 'rev', 'forensics', 'misc']
    },
    'sherlocks-writeups': {
      repo: 'sherlocks-writeups',
      title: 'HTB Sherlocks · DFIR',
      defaultCat: 'cases',
      cats: ['cases']
    }
  };

  const USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
  const SLUG_RE = /^[a-z0-9-]+$/i;

  const params = new URLSearchParams(window.location.search);
  const rawRepo = (params.get('repo') || 'writeups').trim().toLowerCase();
  const cfg = Object.prototype.hasOwnProperty.call(REPOS, rawRepo) ? REPOS[rawRepo] : REPOS.writeups;

  const rawCat = (params.get('cat') || cfg.defaultCat).trim().toLowerCase();
  const safeCat = cfg.cats.includes(rawCat) ? rawCat : cfg.defaultCat;

  const rawCase = (params.get('case') || '').trim();
  const safeSlug = SLUG_RE.test(rawCase) ? rawCase : '';

  const repoUrl = `https://github.com/${OWNER}/${cfg.repo}`;
  const targetUrl = safeSlug
    ? `${repoUrl}/blob/main/${safeCat}/${encodeURIComponent(safeSlug)}.md`
    : repoUrl;

  const storageKey = `damnz_star_unlock_v1:${cfg.repo}`;

  const elRepoBadge = document.getElementById('repo-badge');
  const elTitle = document.getElementById('gate-title');
  const elSubtitle = document.getElementById('case-subtitle');
  const elStarLink = document.getElementById('star-repo-link');
  const elForm = document.getElementById('verify-form');
  const elInput = document.getElementById('gh-user');
  const elBtn = document.getElementById('verify-btn');
  const elStatus = document.getElementById('status-msg');
  const elLocked = document.getElementById('locked-panel');
  const elUnlocked = document.getElementById('unlocked-panel');
  const elUnlockedHeading = document.getElementById('unlocked-heading');
  const elUnlockedMeta = document.getElementById('unlocked-meta');
  const elOpenTarget = document.getElementById('open-target-link');
  const elResetBtn = document.getElementById('reset-btn');

  elRepoBadge.textContent = `${OWNER}/${cfg.repo}`;
  elTitle.textContent = safeSlug ? `Desbloquear: ${safeSlug}` : cfg.title;
  elSubtitle.textContent = safeSlug
    ? `Repositorio ${OWNER}/${cfg.repo} · ${safeCat}/${safeSlug}.md`
    : `Repositorio completo ${OWNER}/${cfg.repo}`;
  elStarLink.href = repoUrl;
  elOpenTarget.href = targetUrl;

  function setStatus(text, kind) {
    elStatus.textContent = text;
    elStatus.className = `status-msg ${kind || 'info'}`;
  }

  function readSaved() {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.username === 'string' && USERNAME_RE.test(parsed.username)) {
        return parsed;
      }
    } catch (_err) {
      return null;
    }
    return null;
  }

  function saveUnlocked(username) {
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ username, unlockedAt: new Date().toISOString() })
      );
    } catch (_err) {
      // Ignore storage failures (e.g. private browsing restrictions)
    }
  }

  function clearSaved() {
    try {
      window.localStorage.removeItem(storageKey);
    } catch (_err) {
      // Ignore
    }
  }

  function showUnlocked(username) {
    elLocked.hidden = true;
    elUnlocked.hidden = false;
    elUnlockedHeading.textContent = safeSlug
      ? `${safeSlug}.md listo para abrir`
      : `${cfg.repo} desbloqueado`;
    elUnlockedMeta.textContent = `Verificado vía @${username} (${OWNER}/${cfg.repo})`;
  }

  function showLocked() {
    elUnlocked.hidden = true;
    elLocked.hidden = false;
  }

  function hasNextPage(linkHeader) {
    return typeof linkHeader === 'string' && /rel="next"/i.test(linkHeader);
  }

  async function checkStarredRepo(username) {
    const targetFull = `${OWNER}/${cfg.repo}`.toLowerCase();
    const maxPages = 3;

    for (let page = 1; page <= maxPages; page += 1) {
      const apiUrl = `https://api.github.com/users/${encodeURIComponent(username)}/starred?per_page=100&page=${page}`;
      const res = await fetch(apiUrl, {
        method: 'GET',
        headers: { Accept: 'application/vnd.github+json' }
      });

      if (res.status === 404) {
        return { ok: false, reason: 'not_found' };
      }

      if (res.status === 403 && res.headers.get('X-RateLimit-Remaining') === '0') {
        const resetEpoch = Number(res.headers.get('X-RateLimit-Reset') || '0');
        return { ok: false, reason: 'rate_limit', resetEpoch };
      }

      if (!res.ok) {
        return { ok: false, reason: 'http_error', status: res.status };
      }

      const list = await res.json();
      if (Array.isArray(list)) {
        const match = list.some(
          (item) => item && typeof item.full_name === 'string' && item.full_name.toLowerCase() === targetFull
        );
        if (match) {
          return { ok: true };
        }
      }

      if (!hasNextPage(res.headers.get('Link'))) {
        break;
      }
    }

    return { ok: false, reason: 'not_starred' };
  }

  const saved = readSaved();
  if (saved) {
    showUnlocked(saved.username);
  }

  elResetBtn.addEventListener('click', () => {
    clearSaved();
    elInput.value = '';
    setStatus('', 'info');
    showLocked();
    elInput.focus();
  });

  elForm.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const username = elInput.value.trim().replace(/^@/, '');

    if (!USERNAME_RE.test(username)) {
      setStatus('Ingresa un username válido de GitHub (letras, números o guiones).', 'warn');
      elInput.focus();
      return;
    }

    elBtn.disabled = true;
    setStatus(`Verificando ★ de @${username} en ${OWNER}/${cfg.repo}...`, 'info');

    try {
      const result = await checkStarredRepo(username);
      if (result.ok) {
        saveUnlocked(username);
        setStatus('', 'ok');
        showUnlocked(username);
        return;
      }

      if (result.reason === 'not_found') {
        setStatus(`Usuario @${username} no encontrado en GitHub. Revisa que esté bien escrito.`, 'err');
      } else if (result.reason === 'rate_limit') {
        const resetTime = result.resetEpoch
          ? new Date(result.resetEpoch * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : 'unos minutos';
        setStatus(`Límite público de la API de GitHub alcanzado (60 req/h). Intenta nuevamente a las ${resetTime}.`, 'warn');
      } else if (result.reason === 'not_starred') {
        setStatus(`Aún no aparece tu ★ en ${OWNER}/${cfg.repo} para @${username}. Dale Star arriba, espera 2-3s y reintenta.`, 'warn');
      } else {
        setStatus(`Error consultando la API de GitHub (HTTP ${result.status}).`, 'err');
      }
    } catch (_netErr) {
      setStatus('No se pudo conectar con api.github.com. Verifica tu conexión o bloqueadores de red.', 'err');
    } finally {
      elBtn.disabled = false;
    }
  });
})();
