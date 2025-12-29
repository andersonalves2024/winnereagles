document.addEventListener("DOMContentLoaded", () => {
  // Base robusta (igual no workout)
  const base = new URL(".", window.location.href);
  const BLOG_URL = new URL("./assets/blog/blog.json", base).toString();

  const listEl = document.getElementById("posts-list");
  if (!listEl) {
    console.warn("blog.js: não encontrei #posts-list no HTML");
    return;
  }

  fetch(BLOG_URL, { cache: "no-store" })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      const posts = normalizePosts(data);

      if (!posts.length) {
        listEl.innerHTML = `
          <div class="card" style="padding:18px;">
            <p class="muted" style="margin:0;">Nenhum post encontrado no blog.json.</p>
          </div>
        `;
        return;
      }

      // Ordena por data desc (mais recente primeiro)
      posts.sort((a, b) => (String(a.date) < String(b.date) ? 1 : -1));

      listEl.innerHTML = posts
        .map((p, idx) => renderCard(p, idx))
        .join("");
    })
    .catch((err) => {
      console.error("Erro ao carregar blog.json:", err);
      listEl.innerHTML = `
        <div class="card" style="padding:18px;">
          <p class="muted" style="margin:0;">
            Erro ao carregar posts. Verifique o caminho:
            <br><code>${BLOG_URL}</code>
          </p>
        </div>
      `;
    });

  function normalizePosts(data) {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.posts)) return data.posts;
    return [];
  }

  function renderCard(post, idx) {
    const id = String(post.id || post.date || "").trim(); // padrão: id = date
    const title = post.title || "Post";
    const subtitle = post.subtitle || "";

    const kicker = idx === 0
      ? `Mais recente • ${formatDate(post.date)}`
      : formatDate(post.date);

    // Link no formato post.html?id=YYYY-MM-DD
    const url = new URL("./post.html", base);
    url.searchParams.set("id", id);

    return `
      <article class="card">
        <p class="card-kicker">${esc(kicker)}</p>
        <h3 style="margin: 6px 0 8px;">${esc(title)}</h3>
        ${subtitle ? `<p class="muted" style="margin:0 0 12px;">${esc(subtitle)}</p>` : `<div style="height:10px"></div>`}
        <a class="btn btn-secondary" href="${url.toString()}">Ler</a>
      </article>
    `;
  }

  function formatDate(iso) {
    const [y, m, d] = String(iso || "").split("-");
    if (!y || !m || !d) return "";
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
