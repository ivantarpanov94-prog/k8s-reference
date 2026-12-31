const contentViewport = document.getElementById("content-viewport");
const searchInput = document.getElementById("global-search");
const sidebar = document.getElementById("sidebar");
const appShell = document.querySelector(".app-shell");

let library = { categories: [], modules: [] };

function readStoredList(key) {
    try {
        return JSON.parse(localStorage.getItem(key)) || [];
    } catch {
        return [];
    }
}

function writeStoredList(key, values) {
    localStorage.setItem(key, JSON.stringify(values));
}

function escapeHtml(value) {
    const element = document.createElement("div");
    element.textContent = value;
    return element.innerHTML;
}

function setActiveNavigation(view) {
    document.querySelectorAll(".side-link").forEach((button) => {
        button.classList.toggle("active", button.dataset.view === view);
    });
}

function getCategory(categoryId) {
    return library.categories.find((category) => category.id === categoryId);
}

function moduleCard(module) {
    const favorites = readStoredList("knowledge-favorites");
    const isFavorite = favorites.includes(module.id);
    const category = getCategory(module.category);

    return `
        <article class="knowledge-card" data-module-card="${escapeHtml(module.id)}" tabindex="0">
            <button class="favorite-btn${isFavorite ? " active" : ""}" type="button"
                data-favorite="${escapeHtml(module.id)}" aria-label="${isFavorite ? "Remove from favorites" : "Add to favorites"}"
                title="${isFavorite ? "Remove from favorites" : "Add to favorites"}">★</button>
            <span class="category-badge">${escapeHtml(category?.name || "Knowledge")}</span>
            <h3>${escapeHtml(module.title)}</h3>
            <p>${escapeHtml(module.description)}</p>
            <div class="card-meta">
                <span>Reference note</span>
                <span>•</span>
                <span>${module.tags.length} topics</span>
            </div>
        </article>
    `;
}

function cardsGrid(modules) {
    if (!modules.length) {
        return `<div class="empty-state">No knowledge notes found.</div>`;
    }
    return `<div class="cards-grid">${modules.map(moduleCard).join("")}</div>`;
}

function renderDashboard() {
    const recent = readStoredList("knowledge-recent");
    const favorites = readStoredList("knowledge-favorites");
    const recentModules = recent
        .map((id) => library.modules.find((module) => module.id === id))
        .filter(Boolean)
        .slice(0, 4);

    contentViewport.innerHTML = `
        <section>
            <div class="page-header">
                <div>
                    <div class="eyebrow">Personal library</div>
                    <h1>Good to see you</h1>
                    <p>Find and review your technical knowledge.</p>
                </div>
                <button class="primary-btn" type="button" data-view-action="knowledge">Browse knowledge</button>
            </div>

            <div class="stats-grid">
                <div class="stat-card"><span>Knowledge notes</span><strong>${library.modules.length}</strong></div>
                <div class="stat-card"><span>Categories</span><strong>${library.categories.length}</strong></div>
                <div class="stat-card"><span>Favorites</span><strong>${favorites.length}</strong></div>
            </div>

            <div class="section-heading">
                <h2>Knowledge library</h2>
                <button class="text-btn" type="button" data-view-action="knowledge">View all</button>
            </div>
            ${cardsGrid(library.modules)}

            ${recentModules.length ? `
                <div class="section-heading">
                    <h2>Recently opened</h2>
                    <button class="text-btn" type="button" data-view-action="recent">View all</button>
                </div>
                ${cardsGrid(recentModules)}
            ` : ""}
        </section>
    `;
}

function renderKnowledge() {
    contentViewport.innerHTML = `
        <section>
            <div class="page-header">
                <div>
                    <div class="eyebrow">Library</div>
                    <h1>All Knowledge</h1>
                    <p>${library.modules.length} reference notes available.</p>
                </div>
            </div>
            ${cardsGrid(library.modules)}
        </section>
    `;
}

function renderCategories() {
    const cards = library.categories.map((category) => {
        const count = library.modules.filter((module) => module.category === category.id).length;
        return `
            <article class="category-card" data-category="${escapeHtml(category.id)}" tabindex="0">
                <h3>${escapeHtml(category.name)}</h3>
                <p>${escapeHtml(category.description)}</p>
                <div class="card-meta"><span>${count} ${count === 1 ? "note" : "notes"}</span></div>
            </article>
        `;
    }).join("");

    contentViewport.innerHTML = `
        <section>
            <div class="page-header">
                <div>
                    <div class="eyebrow">Organization</div>
                    <h1>Categories</h1>
                    <p>Browse your library by subject.</p>
                </div>
            </div>
            <div class="cards-grid">${cards}</div>
        </section>
    `;
}

function renderFavorites() {
    const favorites = readStoredList("knowledge-favorites");
    const modules = library.modules.filter((module) => favorites.includes(module.id));
    contentViewport.innerHTML = `
        <section>
            <div class="page-header">
                <div>
                    <div class="eyebrow">Saved</div>
                    <h1>Favorites</h1>
                    <p>Your bookmarked reference notes.</p>
                </div>
            </div>
            ${cardsGrid(modules)}
        </section>
    `;
}

function renderRecent() {
    const recent = readStoredList("knowledge-recent");
    const modules = recent
        .map((id) => library.modules.find((module) => module.id === id))
        .filter(Boolean);

    contentViewport.innerHTML = `
        <section>
            <div class="page-header">
                <div>
                    <div class="eyebrow">History</div>
                    <h1>Recent Notes</h1>
                    <p>Notes opened in this browser.</p>
                </div>
                ${modules.length ? '<button class="primary-btn" type="button" id="clear-recent">Clear history</button>' : ""}
            </div>
            ${cardsGrid(modules)}
        </section>
    `;
}

function renderSettings() {
    const theme = document.documentElement.dataset.theme || "light";
    contentViewport.innerHTML = `
        <section>
            <div class="page-header">
                <div>
                    <div class="eyebrow">Preferences</div>
                    <h1>Settings</h1>
                    <p>Customize your local knowledge experience.</p>
                </div>
            </div>
            <div class="settings-card">
                <div class="setting-row">
                    <div>
                        <strong>Appearance</strong>
                        <span>Choose light or dark interface</span>
                    </div>
                    <select class="select-btn" id="theme-select" aria-label="Theme">
                        <option value="light"${theme === "light" ? " selected" : ""}>Light</option>
                        <option value="dark"${theme === "dark" ? " selected" : ""}>Dark</option>
                    </select>
                </div>
                <div class="setting-row">
                    <div>
                        <strong>Library storage</strong>
                        <span>Favorites and recent notes are saved locally</span>
                    </div>
                    <button class="primary-btn" type="button" id="reset-library">Reset</button>
                </div>
            </div>
        </section>
    `;
}

async function loadModule(moduleId) {
    const module = library.modules.find((item) => item.id === moduleId);
    if (!module) return;

    const recent = readStoredList("knowledge-recent").filter((id) => id !== moduleId);
    recent.unshift(moduleId);
    writeStoredList("knowledge-recent", recent.slice(0, 10));

    try {
        const response = await fetch(module.path);
        if (!response.ok) {
            throw new Error(`Could not load ${module.path}`);
        }

        const htmlContent = await response.text();
        const favorites = readStoredList("knowledge-favorites");
        const isFavorite = favorites.includes(module.id);

        contentViewport.innerHTML = `
            <section class="module-view">
                <div class="module-toolbar">
                    <button class="back-btn" type="button" data-view-action="knowledge">← All Knowledge</button>
                    <button class="favorite-btn${isFavorite ? " active" : ""}" type="button"
                        data-favorite="${escapeHtml(module.id)}"
                        aria-label="${isFavorite ? "Remove from favorites" : "Add to favorites"}">
                        ★ ${isFavorite ? "Saved" : "Favorite"}
                    </button>
                </div>
                ${htmlContent}
            </section>
        `;
        enhanceCodeBlocks();
    } catch (error) {
        contentViewport.innerHTML = `
            <div class="empty-state">
                <strong>Unable to load this note</strong>
                <p>${escapeHtml(error.message)}</p>
                <button class="primary-btn" type="button" data-view-action="knowledge">Back to library</button>
            </div>
        `;
    }
}

function renderView(view) {
    setActiveNavigation(view);
    sidebar.classList.remove("open");
    searchInput.value = "";

    if (view === "dashboard") renderDashboard();
    if (view === "knowledge") renderKnowledge();
    if (view === "categories") renderCategories();
    if (view === "favorites") renderFavorites();
    if (view === "recent") renderRecent();
    if (view === "settings") renderSettings();
}

function renderSearchResults(query) {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
        renderView("knowledge");
        return;
    }

    const matches = library.modules.filter((module) => {
        const searchable = [
            module.title,
            module.description,
            getCategory(module.category)?.name,
            ...module.tags
        ].filter(Boolean).join(" ").toLowerCase();
        return searchable.includes(normalized);
    });

    contentViewport.innerHTML = `
        <section>
            <div class="page-header">
                <div>
                    <div class="eyebrow">Search</div>
                    <h1>Results for “${escapeHtml(query.trim())}”</h1>
                    <p>${matches.length} ${matches.length === 1 ? "match" : "matches"} found.</p>
                </div>
            </div>
            ${cardsGrid(matches)}
        </section>
    `;
}

function toggleFavorite(moduleId) {
    const favorites = readStoredList("knowledge-favorites");
    const next = favorites.includes(moduleId)
        ? favorites.filter((id) => id !== moduleId)
        : [...favorites, moduleId];
    writeStoredList("knowledge-favorites", next);

    if (document.querySelector(`[data-view-action].active`)) {
        const activeView = document.querySelector(".side-link.active")?.dataset.view;
        if (activeView) renderView(activeView);
    } else {
        const cardButton = document.querySelector(`[data-favorite="${moduleId}"]`);
        if (cardButton) {
            const isFavorite = next.includes(moduleId);
            cardButton.classList.toggle("active", isFavorite);
            cardButton.setAttribute("aria-label", isFavorite ? "Remove from favorites" : "Add to favorites");
        }

        if (contentViewport.querySelector(".module-view")) {
            loadModule(moduleId);
        } else {
            renderDashboard();
        }
    }
}

function enhanceCodeBlocks() {
    contentViewport.querySelectorAll("pre").forEach((pre) => {
        if (pre.parentNode.classList?.contains("code-wrapper")) return;

        const wrapper = document.createElement("div");
        wrapper.className = "code-wrapper";
        pre.parentNode.insertBefore(wrapper, pre);
        wrapper.appendChild(pre);

        const button = document.createElement("button");
        button.className = "copy-btn";
        button.innerText = "Copy";
        button.onclick = () => {
            navigator.clipboard.writeText(pre.innerText).then(() => {
                button.innerText = "Copied";
                setTimeout(() => { button.innerText = "Copy"; }, 2000);
            });
        };
        wrapper.appendChild(button);
    });
}

function scrollToSection(sectionId) {
    const element = document.getElementById(sectionId);
    if (!element) return;

    element.scrollIntoView({ behavior: "smooth", block: "center" });
    element.classList.remove("card-highlight");
    void element.offsetWidth;
    element.classList.add("card-highlight");
}

function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("knowledge-theme", theme);
    document.getElementById("theme-icon").textContent = theme === "dark" ? "☀" : "☾";
}

document.querySelectorAll(".side-link").forEach((button) => {
    button.addEventListener("click", () => renderView(button.dataset.view));
});

document.getElementById("theme-toggle").addEventListener("click", () => {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
});

document.getElementById("sidebar-collapse").addEventListener("click", () => {
    appShell.classList.toggle("sidebar-collapsed");
    localStorage.setItem("knowledge-sidebar-collapsed", appShell.classList.contains("sidebar-collapsed").toString());
});

document.getElementById("mobile-menu").addEventListener("click", () => {
    sidebar.classList.toggle("open");
});

searchInput.addEventListener("input", () => {
    renderSearchResults(searchInput.value);
});

document.addEventListener("keydown", (event) => {
    if (event.key === "/" && document.activeElement !== searchInput) {
        event.preventDefault();
        searchInput.focus();
    }
    if (event.key === "Escape" && document.activeElement === searchInput) {
        searchInput.value = "";
        renderView("dashboard");
    }
});

contentViewport.addEventListener("click", (event) => {
    const favoriteButton = event.target.closest("[data-favorite]");
    if (favoriteButton) {
        event.stopPropagation();
        toggleFavorite(favoriteButton.dataset.favorite);
        return;
    }

    const viewAction = event.target.closest("[data-view-action]");
    if (viewAction) {
        renderView(viewAction.dataset.viewAction);
        return;
    }

    const moduleCard = event.target.closest("[data-module-card]");
    if (moduleCard) {
        loadModule(moduleCard.dataset.moduleCard);
        return;
    }

    const categoryCard = event.target.closest("[data-category]");
    if (categoryCard) {
        const categoryId = categoryCard.dataset.category;
        const modules = library.modules.filter((module) => module.category === categoryId);
        contentViewport.innerHTML = `
            <section>
                <div class="page-header">
                    <div>
                        <div class="eyebrow">Category</div>
                        <h1>${escapeHtml(getCategory(categoryId)?.name || "Knowledge")}</h1>
                        <p>${modules.length} ${modules.length === 1 ? "note" : "notes"} available.</p>
                    </div>
                    <button class="primary-btn" type="button" data-view-action="categories">All categories</button>
                </div>
                ${cardsGrid(modules)}
            </section>
        `;
        return;
    }

    if (event.target.closest("#clear-recent")) {
        writeStoredList("knowledge-recent", []);
        renderRecent();
        return;
    }

    if (event.target.closest("#theme-select")) return;

    if (event.target.closest("#reset-library")) {
        localStorage.removeItem("knowledge-favorites");
        localStorage.removeItem("knowledge-recent");
        renderSettings();
    }
});

contentViewport.addEventListener("change", (event) => {
    if (event.target.id === "theme-select") {
        setTheme(event.target.value);
    }
});

contentViewport.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && event.target.matches("[data-module-card], [data-category]")) {
        event.preventDefault();
        event.target.click();
    }
});

async function initialize() {
    try {
        const response = await fetch("content/index.json");
        if (!response.ok) throw new Error("Could not load content/index.json");
        library = await response.json();
    } catch (error) {
        contentViewport.innerHTML = `
            <div class="empty-state">
                <strong>Unable to initialize the library</strong>
                <p>${escapeHtml(error.message)}</p>
            </div>
        `;
        return;
    }

    setTheme(document.documentElement.dataset.theme || "light");
    if (localStorage.getItem("knowledge-sidebar-collapsed") === "true") {
        appShell.classList.add("sidebar-collapsed");
    }
    renderDashboard();
}

initialize();
