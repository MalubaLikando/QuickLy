(() => {
  const ROOT_ID = "quick-dictionary-hover-root";

  if (window.__quickDictionaryHoverCleanup) {
    window.__quickDictionaryHoverCleanup();
    return;
  }

  const state = {
    timerId: null,
    lastWord: "",
    cache: new Map()
  };

  const root = document.createElement("div");
  root.id = ROOT_ID;
  root.style.position = "fixed";
  root.style.zIndex = "2147483647";
  root.style.maxWidth = "320px";
  root.style.background = "#fffdf8";
  root.style.color = "#1f2937";
  root.style.border = "1px solid #d9c7a7";
  root.style.borderRadius = "20px";
  root.style.padding = "10px 12px";
  root.style.font = "13px/1.35 'Trebuchet MS', 'Gill Sans', sans-serif";
  root.style.boxShadow = "0 10px 20px rgba(95, 72, 41, 0.18)";
  root.style.pointerEvents = "none";
  root.style.display = "none";
  root.style.overflow = "visible";
  root.style.lineHeight = "1.35";
  root.style.wordBreak = "break-word";
  document.documentElement.appendChild(root);

  const content = document.createElement("div");
  root.appendChild(content);

  const trailNearWord = document.createElement("div");
  trailNearWord.style.position = "fixed";
  trailNearWord.style.width = "7px";
  trailNearWord.style.height = "7px";
  trailNearWord.style.borderRadius = "999px";
  trailNearWord.style.background = "#fffdf8";
  trailNearWord.style.border = "1px solid #d9c7a7";
  trailNearWord.style.boxShadow = "0 2px 5px rgba(95, 72, 41, 0.15)";
  trailNearWord.style.display = "none";
  trailNearWord.style.zIndex = "2147483647";
  trailNearWord.style.pointerEvents = "none";
  document.documentElement.appendChild(trailNearWord);

  const trailMiddle = document.createElement("div");
  trailMiddle.style.position = "fixed";
  trailMiddle.style.width = "11px";
  trailMiddle.style.height = "11px";
  trailMiddle.style.borderRadius = "999px";
  trailMiddle.style.background = "#fffdf8";
  trailMiddle.style.border = "1px solid #d9c7a7";
  trailMiddle.style.boxShadow = "0 3px 7px rgba(95, 72, 41, 0.17)";
  trailMiddle.style.display = "none";
  trailMiddle.style.zIndex = "2147483647";
  trailMiddle.style.pointerEvents = "none";
  document.documentElement.appendChild(trailMiddle);

  const badge = document.createElement("div");
  badge.style.position = "fixed";
  badge.style.zIndex = "2147483647";
  badge.style.top = "16px";
  badge.style.right = "16px";
  badge.style.background = "#0b5fff";
  badge.style.color = "#ffffff";
  badge.style.padding = "7px 10px";
  badge.style.borderRadius = "8px";
  badge.style.font = "600 12px 'Segoe UI', sans-serif";
  badge.style.boxShadow = "0 6px 14px rgba(11, 95, 255, 0.35)";
  badge.textContent = "Dictionary hover: ON";
  document.documentElement.appendChild(badge);

  const hideBadgeTimer = setTimeout(() => {
    badge.remove();
  }, 1600);

  function getWordAtPoint(x, y) {
    let range;

    if (document.caretRangeFromPoint) {
      range = document.caretRangeFromPoint(x, y);
    } else if (document.caretPositionFromPoint) {
      const pos = document.caretPositionFromPoint(x, y);
      if (pos) {
        range = document.createRange();
        range.setStart(pos.offsetNode, pos.offset);
      }
    }

    if (!range || !range.startContainer || range.startContainer.nodeType !== Node.TEXT_NODE) {
      return "";
    }

    const text = range.startContainer.textContent || "";
    const index = range.startOffset;
    if (!text || index > text.length) {
      return "";
    }

    const isWordChar = (char) => /[A-Za-z'-]/.test(char);

    let start = index;
    while (start > 0 && isWordChar(text[start - 1])) {
      start -= 1;
    }

    let end = index;
    while (end < text.length && isWordChar(text[end])) {
      end += 1;
    }

    const word = text.slice(start, end).trim();
    if (!/^[A-Za-z][A-Za-z'-]*$/.test(word)) {
      return "";
    }

    return word.toLowerCase();
  }

  async function lookupWord(word) {
    if (state.cache.has(word)) {
      return state.cache.get(word);
    }

    const request = fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Word not found");
        }
        return response.json();
      })
      .then((entries) => {
        const first = entries?.[0];
        const meaning = first?.meanings?.[0];
        const definition = meaning?.definitions?.[0]?.definition;
        const part = meaning?.partOfSpeech || "";
        if (!definition) {
          throw new Error("No definition found");
        }

        return {
          word: first.word || word,
          part,
          definition
        };
      });

    state.cache.set(word, request);
    return request;
  }

  function showTooltip(x, y, html) {
    content.innerHTML = html;
    root.style.display = "block";

    const margin = 12;
    const maxX = window.innerWidth - root.offsetWidth - margin;
    const maxY = window.innerHeight - root.offsetHeight - margin;

    const left = Math.min(Math.max(x + 16, margin), Math.max(maxX, margin));
    const top = Math.min(Math.max(y - 24, margin), Math.max(maxY, margin));

    root.style.left = `${left}px`;
    root.style.top = `${top}px`;

    placeTrailBubble(trailNearWord, x + 2, y + 2);
    placeTrailBubble(trailMiddle, x + 10, y - 4);
  }

  function hideTooltip() {
    root.style.display = "none";
    trailNearWord.style.display = "none";
    trailMiddle.style.display = "none";
  }

  function placeTrailBubble(element, x, y) {
    element.style.display = "block";
    element.style.left = `${Math.round(x - element.offsetWidth / 2)}px`;
    element.style.top = `${Math.round(y - element.offsetHeight / 2)}px`;
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function handleMove(event) {
    clearTimeout(state.timerId);

    state.timerId = setTimeout(async () => {
      const word = getWordAtPoint(event.clientX, event.clientY);

      if (!word) {
        state.lastWord = "";
        hideTooltip();
        return;
      }

      if (word === state.lastWord && root.style.display === "block") {
        return;
      }

      state.lastWord = word;
      showTooltip(event.clientX, event.clientY, `<div>Looking up <strong>${escapeHtml(word)}</strong>...</div>`);

      try {
        const result = await lookupWord(word);
        showTooltip(
          event.clientX,
          event.clientY,
          `<div style="font-weight:700; margin-bottom:4px;">${escapeHtml(result.word)}</div>
           <div style="color:#7c5e3d; margin-bottom:4px; text-transform:capitalize;">${escapeHtml(result.part)}</div>
           <div>${escapeHtml(result.definition)}</div>`
        );
      } catch {
        showTooltip(event.clientX, event.clientY, `<div>No definition found for <strong>${escapeHtml(word)}</strong>.</div>`);
      }
    }, 450);
  }

  function cleanup() {
    clearTimeout(state.timerId);
    clearTimeout(hideBadgeTimer);
    document.removeEventListener("mousemove", handleMove, true);
    root.remove();
    trailNearWord.remove();
    trailMiddle.remove();
    badge.remove();
    delete window.__quickDictionaryHoverCleanup;
  }

  document.addEventListener("mousemove", handleMove, true);
  window.__quickDictionaryHoverCleanup = cleanup;
})();
