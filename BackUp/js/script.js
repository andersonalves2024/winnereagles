// Ano automático no footer
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Smooth scroll para âncoras internas
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    const el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

// Dropdown Cursos (desktop hover + mobile click)
(function coursesDropdown(){
  const root = document.querySelector("[data-dropdown]");
  if (!root) return;

  const btn = root.querySelector(".courses-btn");
  const menu = root.querySelector(".courses-menu");
  if (!btn || !menu) return;

  const isTouch = window.matchMedia("(hover: none)").matches;

  function open(){
    root.setAttribute("data-open", "true");
    btn.setAttribute("aria-expanded", "true");
  }
  function close(){
    root.removeAttribute("data-open");
    btn.setAttribute("aria-expanded", "false");
  }
  function toggle(){
    const opened = root.getAttribute("data-open") === "true";
    if (opened) close();
    else open();
  }

  // No touch/mobile: clique abre/fecha
  if (isTouch){
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      toggle();
    });

    document.addEventListener("click", (e) => {
      if (!root.contains(e.target)) close();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
  }
})();
