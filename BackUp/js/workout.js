document.addEventListener("DOMContentLoaded", () => {
  // Descobre a "pasta" da página atual e monta o caminho absoluto do JSON
  const base = new URL(".", window.location.href);
  const WORKOUT_URL = new URL("./assets/workout/workouts.json", base).toString();

  // UI
  const searchEl = document.querySelector(".workout-controls .search");
  const filterEl = document.querySelector(".workout-controls .select");
  const todayBtn = document.querySelector(".workout-controls .btn.btn-primary");

  // Header do treino
  const headerTag = document.querySelector(".workout-tag");
  const headerDate = document.querySelector(".workout-date");
  const topicEl = document.querySelector(".workout-topic");
  const listEl = document.querySelector(".drill-list");
  const archiveEl = document.querySelector(".archive-list");

  if (!listEl) {
    console.warn("workout.js: não encontrei .drill-list no HTML");
    return;
  }

  let allWorkouts = [];
  let currentWorkout = null;

  console.log("[workout.js] WORKOUT_URL =", WORKOUT_URL);

  fetch(WORKOUT_URL, { cache: "no-store" })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      allWorkouts = Array.isArray(data.workouts) ? data.workouts : [];

      if (allWorkouts.length === 0) {
        throw new Error("workouts.json carregou, mas data.workouts está vazio.");
      }

      // treino de hoje ou último
      currentWorkout = pickTodayOrLast(allWorkouts);
      renderWorkout(currentWorkout);

      // lista arquivos
      renderArchive(allWorkouts, "all");

      bindUI();
    })
    .catch((err) => {
      console.error("Erro ao carregar workouts.json:", err);
      listEl.innerHTML = `
        <div class="card" style="padding:16px;">
          <p style="margin:0;">
            <strong>Não consegui carregar o treino.</strong><br>
            Verifique:
            <br>1) Se o arquivo existe: <code>${WORKOUT_URL}</code>
            <br>2) Se o JSON está válido
            <br>3) Se você está abrindo via servidor (não file://)
          </p>
        </div>
      `;
    });

  function bindUI() {
    // Botão: carrega treino de HOJE e faz scroll
    if (todayBtn) {
      todayBtn.addEventListener("click", () => {
        if (!allWorkouts || allWorkouts.length === 0) return;

        if (searchEl) searchEl.value = "";
        if (filterEl) filterEl.value = "all";

        currentWorkout = pickTodayOrLast(allWorkouts);
        if (currentWorkout) {
          renderWorkout(currentWorkout);
          renderArchive(allWorkouts, "all");

          document.querySelector(".workout-today")?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }
      });
    }

    // Busca (filtra ITENS do treino atual)
    if (searchEl) {
      searchEl.addEventListener("input", () => applyFilters());
    }

    // Filtro por tipo (pega treino mais recente daquele tipo)
    if (filterEl) {
      filterEl.addEventListener("change", () => {
        const type = filterEl.value;

        if (type === "all") {
          currentWorkout = pickTodayOrLast(allWorkouts);
        } else {
          const list = allWorkouts.filter((w) => w.type === type);
          currentWorkout = pickTodayOrLast(list) || currentWorkout;
        }

        if (searchEl) searchEl.value = "";
        if (currentWorkout) renderWorkout(currentWorkout);

        renderArchive(allWorkouts, type);
      });
    }
  }

  function applyFilters() {
    if (!currentWorkout) return;

    const q = (searchEl?.value || "").trim().toLowerCase();
    if (!q) {
      renderWorkout(currentWorkout);
      return;
    }

    const filtered = {
      ...currentWorkout,
      items: (currentWorkout.items || []).filter((it) => {
        // busca em texto limpo (sem tags)
        const enClean = stripInlineTags(it.en || "");
        const ptClean = stripInlineTags(it.pt || "");
        const hay = `${enClean} ${ptClean} ${it.focus_en || ""} ${it.focus_pt || ""}`.toLowerCase();
        return hay.includes(q);
      }),
    };

    renderWorkout(filtered);
  }

  function renderWorkout(workout) {
    if (!workout) return;

    // Tag + classe de cor por classe gramatical (type no JSON)
    if (headerTag) {
      const meta = labelTypeAndClass(workout.type);
      headerTag.textContent = meta.label;
      headerTag.className = `workout-tag ${meta.cls || ""}`;
    }

    if (headerDate) headerDate.textContent = formatDate(workout.date);
    if (topicEl) topicEl.textContent = workout.topic;

    listEl.innerHTML = "";

    (workout.items || []).forEach((item) => {
      const article = document.createElement("article");
      article.className = "drill-item";

      const en = document.createElement("p");
      en.className = "en";

      const pt = document.createElement("p");
      pt.className = "pt";

      // ===== NOVO: se tiver tags [TAG:...] usa parser =====
      const hasTagsEN = hasInlineTags(item.en);
      const hasTagsPT = hasInlineTags(item.pt);

      if (hasTagsEN) {
        en.innerHTML = `<strong>${renderTaggedHTML(item.en)}</strong>`;
      } else {
        // fallback antigo: focus_en
        en.innerHTML = `<strong>${highlightFallback(item.en, item.focus_en, workout.type)}</strong>`;
      }

      if (hasTagsPT) {
        pt.innerHTML = renderTaggedHTML(item.pt);
      } else {
        pt.innerHTML = highlightFallback(item.pt, item.focus_pt, workout.type);
      }

      const audio = document.createElement("audio");
      audio.className = "drill-audio";
      audio.controls = true;
      audio.preload = "metadata";

      const src = document.createElement("source");
      src.src = new URL(`./assets/workout/audio/${item.audio}`, base).toString();
      src.type = "audio/mpeg";

      audio.appendChild(src);

      article.appendChild(en);
      article.appendChild(pt);
      article.appendChild(audio);

      listEl.appendChild(article);
    });
  }

  function renderArchive(workouts, typeFilter = "all") {
    if (!archiveEl) return;

    const list = typeFilter === "all" ? workouts : workouts.filter((w) => w.type === typeFilter);
    const sorted = [...list].sort((a, b) => (a.date < b.date ? 1 : -1));

    archiveEl.innerHTML = "";

    sorted.forEach((w) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "archive-item";

      if (currentWorkout && w.date === currentWorkout.date) {
        btn.classList.add("active");
      }

      const meta = labelTypeAndClass(w.type);

      btn.innerHTML = `
        <div class="archive-top">
          <span class="archive-tag ${meta.cls || ""}">${meta.label}</span>
          <span class="archive-date">${formatDate(w.date)}</span>
        </div>
        <p class="archive-topic">${escapeHTML(w.topic)}</p>
      `;

      btn.addEventListener("click", () => {
        currentWorkout = w;
        if (searchEl) searchEl.value = "";
        renderWorkout(w);
        renderArchive(allWorkouts, typeFilter);

        document.querySelector(".workout-today")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });

      archiveEl.appendChild(btn);
    });
  }

  // ======================================================
  //  TAG SYSTEM (parser)
  //  Ex.: [SUBJ:I] [BE:am] [COLLOC:[V:go] [PREP:to]]
  // ======================================================

  function hasInlineTags(text) {
    return /\[[A-Z_]+:/.test(String(text || ""));
  }

  function stripInlineTags(text) {
    // remove apenas a casca [TAG: ... ] preservando conteúdo interno
    // Ex: [SUBJ:I] -> I
    // Ex: [COLLOC:[V:go] [PREP:to]] -> go to
    return String(text || "")
      .replace(/\[([A-Z_]+):/g, "") // tira "[TAG:"
      .replace(/\]/g, "");         // tira "]"
  }

  function renderTaggedHTML(input) {
    const s = String(input || "");
    const parsed = parseNodes(s, 0, false);
    return nodesToHTML(parsed.nodes);
  }

  // Parser recursivo (suporta nesting)
  // Nó = { type: 'text', value } | { type: 'tag', tag, children[] }
  function parseNodes(str, startIndex = 0, stopAtBracket = false) {
    const nodes = [];
    let i = startIndex;
    let buf = "";

    const flushText = () => {
      if (buf) {
        nodes.push({ type: "text", value: buf });
        buf = "";
      }
    };

    while (i < str.length) {
      const ch = str[i];

      if (stopAtBracket && ch === "]") {
        flushText();
        return { nodes, index: i }; // não consome o ']'
      }

      if (ch === "[") {
        const tagInfo = readTagHeader(str, i);
        if (!tagInfo) {
          buf += ch;
          i++;
          continue;
        }

        flushText();

        const inner = parseNodes(str, tagInfo.afterColon, true);
        const end = inner.index;

        if (end == null || str[end] !== "]") {
          // não fechou: trata como texto
          buf += str.slice(i, i + 1);
          i++;
          continue;
        }

        nodes.push({
          type: "tag",
          tag: tagInfo.tag,
          children: inner.nodes,
        });

        i = end + 1;
        continue;
      }

      buf += ch;
      i++;
    }

    flushText();
    return { nodes, index: i };
  }

  // Lê algo do tipo: [TAG:
  // Retorna { tag, afterColon } ou null
  function readTagHeader(str, i) {
    if (str[i] !== "[") return null;

    let j = i + 1;
    let tag = "";

    while (j < str.length) {
      const c = str[j];
      if (c === ":") break;
      if (!/[A-Z_]/.test(c)) return null;
      tag += c;
      j++;
    }

    if (!tag) return null;
    if (str[j] !== ":") return null;

    return { tag, afterColon: j + 1 };
  }

  function nodesToHTML(nodes) {
    return nodes
      .map((n) => {
        if (n.type === "text") return escapeHTML(n.value);

        const tag = n.tag;
        const inner = nodesToHTML(n.children);

        // Unidades lexicais (moldura), mantendo cores internas
        if (tag === "COLLOC") return `<span class="unit unit-colloc">${inner}</span>`;
        if (tag === "CHUNK")  return `<span class="unit unit-chunk">${inner}</span>`;
        if (tag === "EXPR")   return `<span class="unit unit-expr">${inner}</span>`;

        // Destaques por função (texto colorido)
        const cls = tagToHighlightClass(tag);
        if (!cls) return inner;

        return `<span class="hl ${cls}">${inner}</span>`;
      })
      .join("");
  }

 function tagToHighlightClass(tag) {
  switch (tag) {
    case "PREP": return "hl-prep";
    case "CONJ": return "hl-conj";
    case "SUBJ": return "hl-subj";
    case "OBJ":  return "hl-obj";

    case "V":    return "hl-verb";
    case "BE":   return "hl-be";
    case "WILL": return "hl-will";
    case "AUX":  return "hl-aux";
    case "INF":  return "hl-inf";

    case "N":    return "hl-noun";
    case "ADJ":  return "hl-adj";
    case "ADV":  return "hl-adv";
    case "ART":  return "hl-art";

    default: return "";
  }
}



  // ======================================================
  //  Fallback antigo (focus_en/focus_pt)
  // ======================================================

  function highlightFallback(text, focus, workoutType) {
    if (!focus) return escapeHTML(text);

    const safeText = escapeHTML(text);
    const safeFocus = escapeRegExp(focus);
    const regex = new RegExp(safeFocus, "i");

    const cls = focusClassFromType(workoutType);
    return safeText.replace(regex, (m) => `<span class="hl ${cls}">${m}</span>`);
  }

  function focusClassFromType(type) {
  switch (type) {
    case "preposition":  return "hl-preposition";
    case "conjunction":  return "hl-conjunction";
    case "pronoun":      return "hl-pronoun-subject";
    case "verb":         return "hl-verb-main";
    case "verb_be":      return "hl-verb-be";
    case "object":       return "hl-pronoun-object";
    case "noun":         return "hl-noun";
    case "adjective":    return "hl-adjective";
    case "expression":   return "hl-expression";
    case "collocation":  return "hl-collocation"; // ✅ só classe CSS
    default:             return "hl-preposition";
  }
}


  function escapeRegExp(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function escapeHTML(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

 // Classes gramaticais (type no JSON) → label + classe do badge
function labelTypeAndClass(type) {
  switch (type) {
    case "collocation":
      return { label: "COLLOCATION – Regência Verbal fixa", cls: "tag-collocation" };

    case "expression":
      return { label: "EXPRESSION – Expressão", cls: "tag-expression" };
    case "noun":
      return { label: "NOUN – Substantivo", cls: "tag-noun" };

    case "verb":
      return { label: "VERB – Verbo", cls: "tag-verb" };

    case "verb_be":
      return { label: "VERB BE – Verbo to be", cls: "tag-verb-be" };

    case "adjective":
      return { label: "ADJECTIVE – Adjetivo", cls: "tag-adjective" };

    case "pronoun":
      return { label: "PRONOUN – Pronome", cls: "tag-pronoun" };

    case "preposition":
      return { label: "PREPOSITION – Preposição", cls: "tag-preposition" };

    case "conjunction":
      return { label: "CONJUNCTION – Conjunção", cls: "tag-conjunction" };

    case "expression":
      return { label: "EXPRESSION – Expressão", cls: "tag-expression" };

    default:
      return { label: "TREINO", cls: "" };
  }
}


  function formatDate(iso) {
    const [y, m, d] = String(iso).split("-");
    if (!y || !m || !d) return iso;
    return `${d}/${m}/${y}`;
  }

  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function pickTodayOrLast(list) {
    if (!list || list.length === 0) return null;
    const todayISO = getTodayISO();
    return list.find((w) => w.date === todayISO) || list[list.length - 1];
  }
});
