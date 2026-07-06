const DATA_URL = "data/showcase.json";

const homeSearchInput = document.getElementById("homeSearchInput");
const appsSearchInput = document.getElementById("appsSearchInput");
const mapsSearchInput = document.getElementById("mapsSearchInput");
const researchSearchInput = document.getElementById("researchSearchInput");

const pages = document.querySelectorAll(".page");
const navButtons = document.querySelectorAll(".nav-btn");

const statsContainer = document.getElementById("stats");
const homeResults = document.getElementById("homeResults");
const appsContent = document.getElementById("appsContent");
const mapsContent = document.getElementById("mapsContent");
const researchContent = document.getElementById("researchContent");

let data = {
  applicationsGames: [],
  maps: [],
  scopusResearches: []
};

const renderedPages = new Set(["home"]);

async function loadData() {
  try {
    const response = await fetch(DATA_URL);

    if (!response.ok) {
      throw new Error("Could not load showcase.json");
    }

    data = await response.json();

    sortAllDataByDate();
    renderAll();
  } catch (error) {
    homeResults.innerHTML = errorMessage("Failed to load data/showcase.json.");
    console.error(error);
  }
}

function sortAllDataByDate() {
  sortGroupedOutputsByDate(data.applicationsGames);
  sortGroupedOutputsByDate(data.maps);

  data.scopusResearches = [...(data.scopusResearches || [])].sort((a, b) => {
    return getDateValue(b.date || b.year) - getDateValue(a.date || a.year);
  });
}

function sortGroupedOutputsByDate(groups) {
  (groups || []).forEach(group => {
    group.projects = [...(group.projects || [])].sort((a, b) => {
      return getDateValue(b.date) - getDateValue(a.date);
    });
  });
}

function renderAll() {
  renderStats();
  renderHomeResults("");
}

function renderStats() {
  const appCount = countGroupedProjects(data.applicationsGames);
  const mapCount = countGroupedProjects(data.maps);
  const researchCount = (data.scopusResearches || []).length;

  statsContainer.innerHTML = `
    <div class="stat-card">
      <strong>${appCount}</strong>
      <span>Applications & Games</span>
    </div>

    <div class="stat-card">
      <strong>${mapCount}</strong>
      <span>Maps</span>
    </div>

    <div class="stat-card">
      <strong>${researchCount}</strong>
      <span>Scopus-indexed Researches</span>
    </div>
  `;
}

function renderApps(groups, searchTerm) {
  appsContent.innerHTML = renderGroupedOutputs(groups, "apps", searchTerm);
}

function renderMaps(groups, searchTerm) {
  mapsContent.innerHTML = renderGroupedOutputs(groups, "maps", searchTerm);
}

function renderGroupedOutputs(groups, type, searchTerm) {
  if (!groups || groups.length === 0) {
    return emptyMessage("No entries available yet.");
  }

  const term = searchTerm.trim().toLowerCase();

  const renderedGroups = groups.map(group => {
    const projects = [...(group.projects || [])]
      .filter(project => {
        if (!term) return true;

        const text = buildSearchText([
          type,
          group.course,
          group.title,
          group.description,
          project.title,
          project.description,
          project.date,
          project.type,
          ...(project.members || []),
          ...(project.tags || [])
        ]);

        return text.includes(term);
      })
      .sort((a, b) => getDateValue(b.date) - getDateValue(a.date));

    if (projects.length === 0) return "";

    return `
      <div class="course-section">
        <div class="course-header">
          <h2>${escapeHTML(group.course)} — ${escapeHTML(group.title)}</h2>
          <p>${escapeHTML(group.description || "")}</p>
          <div class="section-count">${projects.length} item(s), latest first</div>
        </div>

        <div class="grid">
          ${projects.map(project => renderOutputCard(project, group, type)).join("")}
        </div>
      </div>
    `;
  }).join("");

  return renderedGroups || emptyMessage("No matching entries found.");
}

function renderOutputCard(project, group, type) {
  const members = project.members?.length
    ? `<div class="meta">Members: ${project.members.map(escapeHTML).join(", ")}</div>`
    : "";

  const date = project.date
    ? `<div class="meta">Date: ${formatDisplayDate(project.date)}</div>`
    : "";

  return `
    <article class="card">
      ${renderMedia(project)}

      <div class="card-content">
        <h3>${escapeHTML(project.title)}</h3>
        <div class="meta">${escapeHTML(group.course)} · ${escapeHTML(project.type || type)}</div>
        ${date}
        ${members}

        <p>${escapeHTML(project.description || "")}</p>

        ${renderTags(project.tags || [])}

        <div class="links">
          ${renderOptionalLink(project.demo, "Demo")}
          ${renderOptionalLink(project.repository, "Repository")}
        </div>
      </div>
    </article>
  `;
}

function renderResearches(researches, searchTerm) {
  const term = searchTerm.trim().toLowerCase();

  const sorted = [...(researches || [])]
    .filter(research => {
      if (!term) return true;

      const text = buildSearchText([
        "researches",
        "scopus",
        research.title,
        research.journal,
        research.year,
        research.date,
        research.description,
        ...(research.authors || []),
        ...(research.tags || [])
      ]);

      return text.includes(term);
    })
    .sort((a, b) => {
      return getDateValue(b.date || b.year) - getDateValue(a.date || a.year);
    });

  if (sorted.length === 0) {
    researchContent.innerHTML = emptyMessage("No matching researches found.");
    return;
  }

  researchContent.innerHTML = `
    <div class="course-header">
      <h2>Research Publications</h2>
      <p>Listed from latest to oldest.</p>
      <div class="section-count">${sorted.length} item(s)</div>
    </div>

    <div class="research-list">
      ${sorted.map(renderResearchCard).join("")}
    </div>
  `;
}

function renderResearchCard(research) {
  const authors = research.authors?.length
    ? `<div class="meta">Authors: ${research.authors.map(escapeHTML).join(", ")}</div>`
    : "";

  const published = research.date || research.year
    ? `<div class="meta">Published: ${escapeHTML(research.date || research.year)}</div>`
    : "";

  return `
    <article class="card">
      <div class="card-content">
        <h3>${escapeHTML(research.title)}</h3>
        <div class="meta">${escapeHTML(research.journal || "Journal")}</div>
        ${published}
        ${authors}

        <p>${escapeHTML(research.description || "")}</p>

        ${renderTags(research.tags || [])}

        <div class="links">
          ${renderOptionalLink(research.doi, "DOI")}
          ${renderOptionalLink(research.scopusLink, "Scopus")}
        </div>
      </div>
    </article>
  `;
}

function renderHomeResults(searchTerm) {
  const term = searchTerm.trim().toLowerCase();

  if (!term) {
    homeResults.innerHTML = "";
    return;
  }

  const results = [];

  (data.applicationsGames || []).forEach(group => {
    (group.projects || []).forEach(project => {
      const text = buildSearchText([
        "apps",
        "applications",
        "games",
        group.course,
        group.title,
        group.description,
        project.title,
        project.description,
        project.date,
        project.type,
        ...(project.members || []),
        ...(project.tags || [])
      ]);

      if (text.includes(term)) {
        results.push({
          date: project.date,
          html: renderOutputCard(project, group, "apps")
        });
      }
    });
  });

  (data.maps || []).forEach(group => {
    (group.projects || []).forEach(project => {
      const text = buildSearchText([
        "maps",
        group.course,
        group.title,
        group.description,
        project.title,
        project.description,
        project.date,
        project.type,
        ...(project.members || []),
        ...(project.tags || [])
      ]);

      if (text.includes(term)) {
        results.push({
          date: project.date,
          html: renderOutputCard(project, group, "maps")
        });
      }
    });
  });

  (data.scopusResearches || []).forEach(research => {
    const text = buildSearchText([
      "researches",
      "scopus",
      research.title,
      research.journal,
      research.year,
      research.date,
      research.description,
      ...(research.authors || []),
      ...(research.tags || [])
    ]);

    if (text.includes(term)) {
      results.push({
        date: research.date || research.year,
        html: renderResearchCard(research)
      });
    }
  });

  results.sort((a, b) => getDateValue(b.date) - getDateValue(a.date));

  homeResults.innerHTML = `
    <div class="course-section">
      <div class="course-header">
        <h2>Search Results</h2>
        <p>Results are listed from latest to oldest.</p>
        <div class="section-count">${results.length} result(s)</div>
      </div>

      ${
        results.length
          ? `<div class="grid">${results.map(result => result.html).join("")}</div>`
          : emptyMessage("No matching entries found.")
      }
    </div>
  `;
}

function renderMedia(item) {
  if (!item.media) return "";

  if (item.mediaType === "video") {
    const poster = item.poster ? `poster="${escapeAttribute(item.poster)}"` : "";

    return `
      <video controls preload="metadata" ${poster}>
        <source src="${escapeAttribute(item.media)}" type="video/mp4">
        Your browser does not support the video tag.
      </video>
    `;
  }

  const thumbnail = item.thumbnail || item.media;

  return `
    <img
      class="media-clickable"
      src="${escapeAttribute(thumbnail)}"
      alt="${escapeAttribute(item.title)}"
      data-full="${escapeAttribute(item.media)}"
      loading="lazy"
      decoding="async"
    >
  `;
}

function renderTags(tags) {
  if (!tags.length) return "";

  return `
    <div class="tags">
      ${tags.map(tag => `<span class="tag">${escapeHTML(tag)}</span>`).join("")}
    </div>
  `;
}

function renderOptionalLink(url, label) {
  if (!url || url === "#") return "";

  return `<a href="${escapeAttribute(url)}" target="_blank" rel="noopener">${escapeHTML(label)}</a>`;
}

function switchPage(pageId) {
  pages.forEach(page => {
    page.classList.toggle("active", page.id === pageId);
  });

  navButtons.forEach(button => {
    button.classList.toggle("active", button.dataset.page === pageId);
  });

  renderPageIfNeeded(pageId);
}

function renderPageIfNeeded(pageId) {
  if (renderedPages.has(pageId)) return;

  if (pageId === "apps") {
    renderApps(data.applicationsGames || [], appsSearchInput.value);
  }

  if (pageId === "maps") {
    renderMaps(data.maps || [], mapsSearchInput.value);
  }

  if (pageId === "researches") {
    renderResearches(data.scopusResearches || [], researchSearchInput.value);
  }

  renderedPages.add(pageId);
}

function getDateValue(value) {
  if (!value) return 0;

  if (/^\d{4}$/.test(String(value))) {
    return new Date(`${value}-01-01`).getTime();
  }

  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

function formatDisplayDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });
}

function countGroupedProjects(groups) {
  return (groups || []).reduce((total, group) => {
    return total + ((group.projects || []).length);
  }, 0);
}

function buildSearchText(values) {
  return values
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function emptyMessage(message) {
  return `<div class="empty">${escapeHTML(message)}</div>`;
}

function errorMessage(message) {
  return `<div class="empty" style="color:#fca5a5;">${escapeHTML(message)}</div>`;
}

function escapeHTML(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttribute(value) {
  return escapeHTML(value);
}

navButtons.forEach(button => {
  button.addEventListener("click", () => {
    switchPage(button.dataset.page);
  });
});

homeSearchInput.addEventListener("input", event => {
  renderHomeResults(event.target.value);
});

appsSearchInput.addEventListener("input", event => {
  renderApps(data.applicationsGames || [], event.target.value);
});

mapsSearchInput.addEventListener("input", event => {
  renderMaps(data.maps || [], event.target.value);
});

researchSearchInput.addEventListener("input", event => {
  renderResearches(data.scopusResearches || [], event.target.value);
});

document.addEventListener("click", event => {
  const image = event.target.closest(".media-clickable");

  if (!image) return;

  const modal = document.getElementById("imageModal");
  const modalImage = document.getElementById("modalImage");

  modalImage.src = image.dataset.full;
  modalImage.alt = image.alt;
  modal.classList.add("active");
});

document.getElementById("modalClose").addEventListener("click", () => {
  closeImageModal();
});

document.getElementById("imageModal").addEventListener("click", event => {
  if (event.target.id === "imageModal") {
    closeImageModal();
  }
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeImageModal();
  }
});

function closeImageModal() {
  const modal = document.getElementById("imageModal");
  const modalImage = document.getElementById("modalImage");

  modal.classList.remove("active");
  modalImage.src = "";
}

loadData();
