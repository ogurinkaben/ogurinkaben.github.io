const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
const root = document.documentElement;

function getSavedTheme() {
  try {
    return localStorage.getItem("theme");
  } catch {
    return null;
  }
}

function applyTheme(theme) {
  root.dataset.theme = theme;
  const button = document.getElementById("theme-toggle");
  if (button) {
    const next = theme === "dark" ? "light" : "dark";
    button.setAttribute("aria-label", `Switch to ${next} theme`);
  }
}

// Apply the preference before the stylesheet paints, including on the 404 page.
const savedTheme = getSavedTheme();
let followSystem = savedTheme !== "light" && savedTheme !== "dark";
const getSystemTheme = () => (systemTheme.matches ? "dark" : "light");
applyTheme(followSystem ? getSystemTheme() : savedTheme);

systemTheme.addEventListener("change", () => {
  if (followSystem) applyTheme(getSystemTheme());
});

function toggleTheme() {
  followSystem = false;
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  try {
    localStorage.setItem("theme", next);
  } catch {
    // The selection still works for this page when storage is disabled.
  }
}

function articleLink(post) {
  const link = document.createElement("a");
  link.className = "blog-card";
  link.href = post.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.setAttribute("aria-describedby", "new-tab");

  if (post.cover_image) {
    const image = document.createElement("img");
    image.className = "blog-image";
    image.alt = "";
    image.loading = "lazy";
    image.src = post.cover_image;
    image.addEventListener("error", () => image.remove());
    link.append(image);
  }

  const content = document.createElement("span");
  content.textContent = post.title;
  const meta = document.createElement("span");
  meta.className = "blog-meta";
  const date = new Date(post.published_at).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  meta.textContent = `${date} · ${post.reading_time_minutes} min read`;
  content.append(meta);
  link.append(content);
  return link;
}

async function fetchDevToPosts(container) {
  container.textContent = "Loading posts…";
  try {
    const response = await fetch(
      "https://dev.to/api/articles?username=ogurinkaben&per_page=5",
    );
    if (!response.ok) throw new Error(response.statusText);
    const posts = await response.json();
    if (!Array.isArray(posts) || !posts.length) {
      container.textContent = "No posts found.";
      return;
    }
    // The feed sits above Contact. Keep an early jump there in view.
    const contact = document.querySelector("#contact:target");
    const viewingContact =
      contact && contact.getBoundingClientRect().top < window.innerHeight;
    container.replaceChildren(...posts.map(articleLink));
    if (viewingContact) contact.scrollIntoView({ behavior: "instant" });
  } catch {
    container.textContent = "Unable to load posts right now.";
  }
}

function trackNavigation() {
  const nav = document.querySelector(".header nav");
  if (!nav) return;

  const items = Array.from(nav.querySelectorAll("a"), (link) => ({
    link,
    target: document.getElementById(link.hash.slice(1)),
  })).filter((item) => item.target);
  if (!items.length) return;

  let current;
  function update() {
    const threshold = Math.max(nav.offsetHeight + 16, window.innerHeight / 4);
    const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 1;
    let active = items[0];
    if (window.scrollY > 0) {
      for (const item of items) {
        if (atEnd || item.target.getBoundingClientRect().top <= threshold) {
          active = item;
        }
      }
    }
    if (active === current) return;
    current?.link.removeAttribute("aria-current");
    active.link.setAttribute("aria-current", "location");
    current = active;
  }

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  new ResizeObserver(update).observe(document.body);
  update();
}

document.addEventListener("DOMContentLoaded", () => {
  trackNavigation();
  const button = document.getElementById("theme-toggle");
  if (button) {
    applyTheme(root.dataset.theme);
    button.addEventListener("click", toggleTheme);
    button.hidden = false;
  }

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  const posts = document.getElementById("blog-posts");
  if (posts) fetchDevToPosts(posts);
});
