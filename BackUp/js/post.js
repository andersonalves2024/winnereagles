document.addEventListener("DOMContentLoaded", () => {
  // Base robusta (igual workout)
  const base = new URL(".", window.location.href);
  const BLOG_URL = new URL("./assets/blog/blog.json", base).toString();

  // Elementos do post.html
  const titleEl = document.getElementById("post-title");
  const subtitleEl = document.getElementById("post-subtitle");
  const dateEl = document.getElementById("post-date");
  const contentEl = document.getElementById("post-content");

  // Pega ID na URL (ex: post.html?id=2025-12-27)
  const id = new URLSearchParams(window.location.search).get("id");

  if (!id) {
    renderError("ID não informado. Volte ao Blog e clique em um post.");
    return;
  }

  fetch(BLOG_URL, { cache: "no-store" })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      const posts = Array.isArray(data.posts) ? data.posts : [];

      if (posts.length === 0) {
        renderError("blog.json carregou, mas não há posts dentro de 'posts'.");
        return;
      }

      // Procura por ID (vamos usar como padrão: id = date)
      const post = posts.find((p) => String(p.id) === String(id)) ||
                   posts.find((p) => String(p.date) === String(id));

      if (!post) {
        renderError(`Não encontrei o post com id: "${id}".`);
        return;
      }

      // Preenche cabeçalho
      if (titleEl) titleEl.textContent = post.title || "Post";
      if (subtitleEl) subtitleEl.textContent = post.subtitle || "";
      if (dateEl) dateEl.textContent = post.date ? formatDate(post.date) : "";

      document.title = `${post.title || "Post"} | Winner Eagles`;

      // Renderiza blocos
      if (!contentEl) return;

      const html = renderBlocks(post.blocks || []);
      contentEl.innerHTML = html || `<p class="muted">Sem conteúdo.</p>`;
    })
    .catch((err) => {
      console.error("Erro ao carregar blog.json:", err);
      renderError("Não consegui carregar o artigo. Verifique o caminho e se o JSON está válido.");
    });

  // =========================
  // RENDER DE BLOCOS
  // =========================
  function renderBlocks(blocks) {
    if (!Array.isArray(blocks) || blocks.length === 0) return "";

    return blocks
      .map((b) => {
        if (!b || !b.type) return "";

        switch (b.type) {
          case "h1":
            return `<h1>${esc(b.text || "")}</h1>`;

          case "h2":
            return `<h2 style="margin-top:18px;">${esc(b.text || "")}</h2>`;

          case "h3":
            return `<h3 style="margin-top:16px;">${esc(b.text || "")}</h3>`;

          case "p":
            return `<p>${esc(b.text || "").replaceAll("\n", "<br>")}</p>`;

          case "hr":
            return `<hr style="border:0;border-top:1px solid rgba(255,255,255,.08);margin:18px 0;">`;

          case "quote": {
            const by = b.by
              ? `<div class="muted" style="margin-top:8px;font-size:13px;">— ${esc(b.by)}</div>`
              : "";
            return `
              <blockquote class="card" style="margin:16px 0; background: rgba(255,255,255,.04); border-color: rgba(247,196,15,.22);">
                <p style="margin:0; font-weight:900; color: rgba(255,255,255,.92);">${esc(b.text || "")}</p>
                ${by}
              </blockquote>
            `;
          }

          case "ul":
            return `<ul>${(b.items || []).map((it) => `<li>${esc(it)}</li>`).join("")}</ul>`;

          case "ol":
            return `<ol>${(b.items || []).map((it) => `<li>${esc(it)}</li>`).join("")}</ol>`;

          case "callout":
            return `
              <div class="card highlight" style="margin-top:18px;">
                <p style="margin:0; font-size:18px; font-weight:900; text-align:center;">${esc(b.text || "")}</p>
              </div>
            `;

          default:
            return "";
        }
      })
      .join("\n");
  }

  // =========================
  // ERROS
  // =========================
  function renderError(msg) {
    if (titleEl) titleEl.textContent = "Artigo não carregou";
    if (subtitleEl) subtitleEl.textContent = msg;
    if (dateEl) dateEl.textContent = "";

    if (contentEl) {
      contentEl.innerHTML = `
        <div class="card" style="padding:16px;">
          <p style="margin:0;">
            <strong>Erro:</strong> ${esc(msg)}
            <br><br>
            <a class="btn btn-secondary" href="blog.html">Voltar ao Blog</a>
          </p>
        </div>
      `;
    }
  }

  // =========================
  // HELPERS
  // =========================
  function formatDate(iso) {
    const [y, m, d] = String(iso || "").split("-");
    if (!y || !m || !d) return iso;
    return `${d}/${m}/${y}`;
  }

  function esc(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }
});
