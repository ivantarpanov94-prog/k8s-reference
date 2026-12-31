const contentViewport = document.getElementById("content-viewport");
const searchInput = document.getElementById("global-search");
const sidebar = document.getElementById("sidebar");
const appShell = document.querySelector(".app-shell");

let library = { categories: [], modules: [] };
let fullTextIndex = new Map();
let searchTimer = null;

function readCustomNotes() {
    return readStoredList("knowledge-notes");
}

function getCustomNote(moduleId) {
    return readCustomNotes().find((note) => note.id === moduleId);
}

function renderInlineMarkdown(value) {
    let html = escapeHtml(value);
    html = html.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g,
        '<img src="$2" alt="$1" loading="lazy">');
    html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
    html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
        '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    return html;
}

function renderMarkdown(markdown) {
    const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
    const output = [];
    let listType = null;
    let inCode = false;
    let codeLines = [];
    let codeLanguage = "";

    const closeList = () => {
        if (listType) {
            output.push(`</${listType}>`);
            listType = null;
        }
    };

    lines.forEach((line) => {
        const fence = line.match(/^```([\w-]*)\s*$/);
        if (fence) {
            closeList();
            if (inCode) {
                output.push(`<pre><code${codeLanguage ? ` class="language-${escapeHtml(codeLanguage)}"` : ""}>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
                codeLines = [];
                codeLanguage = "";
                inCode = false;
            } else {
                inCode = true;
                codeLanguage = fence[1];
            }
            return;
        }

        if (inCode) {
            codeLines.push(line);
            return;
        }

        if (!line.trim()) {
            closeList();
            return;
        }

        const heading = line.match(/^(#{1,3})\s+(.+)$/);
        if (heading) {
            closeList();
            const level = heading[1].length;
            output.push(`<h${level}>${renderInlineMarkdown(heading[2])}</h${level}>`);
            return;
        }

        if (/^---+$/.test(line.trim())) {
            closeList();
            output.push("<hr>");
            return;
        }

        const unordered = line.match(/^[-*]\s+(.+)$/);
        if (unordered) {
            if (listType !== "ul") {
                closeList();
                listType = "ul";
                output.push("<ul>");
            }
            output.push(`<li>${renderInlineMarkdown(unordered[1])}</li>`);
            return;
        }

        const ordered = line.match(/^(\d+)\.\s+(.+)$/);
        if (ordered) {
            if (listType !== "ol") {
                closeList();
                listType = "ol";
                output.push("<ol>");
            }
            output.push(`<li>${renderInlineMarkdown(ordered[2])}</li>`);
            return;
        }

        closeList();
        const quote = line.match(/^>\s?(.*)$/);
        if (quote) {
            output.push(`<blockquote>${renderInlineMarkdown(quote[1])}</blockquote>`);
            return;
        }
        output.push(`<p>${renderInlineMarkdown(line)}</p>`);
    });

    closeList();
    if (inCode) {
        output.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
    }
    return output.join("");
}

function stripMarkdownFrontmatter(markdown) {
    const normalized = String(markdown).replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
    if (!normalized.startsWith("---\n")) return normalized;
    const closingFence = normalized.indexOf("\n---\n", 4);
    return closingFence === -1
        ? normalized
        : normalized.slice(closingFence + 5);
}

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

function slugify(value) {
    return String(value)
        .normalize("NFKD")
        .replace(/[^\w\s-]/g, "")
        .trim()
        .toLowerCase()
        .replace(/[-\s]+/g, "-") || "knowledge-note";
}

function downloadMarkdown(note) {
    const category = getCategory(note.category)?.name || "Personal";
    const frontmatter = [
        "---",
        `title: "${String(note.title).replace(/"/g, '\\"')}"`,
        `category: "${slugify(category)}"`,
        `created: "${note.createdAt}"`,
        `updated: "${note.updatedAt}"`,
        "---",
        ""
    ].join("\n");
    const blob = new Blob([frontmatter + note.markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slugify(note.title)}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

function escapeHtml(value) {
    const element = document.createElement("div");
    element.textContent = value;
    return element.innerHTML;
}

function textToPlainText(value, contentType = "text") {
    if (contentType === "html") {
        const documentFragment = document.createElement("div");
        documentFragment.innerHTML = value;
        documentFragment.querySelectorAll("script, style").forEach((element) => element.remove());
        return (documentFragment.textContent || "")
            .replace(/\s+/g, " ")
            .trim();
    }
    return stripMarkdownFrontmatter(value)
        .replace(/!\[[^\]]*\]\(data:[^)]+\)/gi, " image ")
        .replace(/```[\w-]*|```/g, " ")
        .replace(/[#>*_`()\[\]]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function normalizeSearchText(value) {
    return String(value || "").toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, " ");
}

function findSearchSnippet(content, query) {
    const normalizedContent = content.replace(/\s+/g, " ").trim();
    if (!normalizedContent) return "";

    const terms = normalizeSearchText(query).split(/\s+/).filter(Boolean);
    const lowerContent = normalizedContent.toLowerCase();
    let matchIndex = -1;
    for (const term of terms) {
        matchIndex = lowerContent.indexOf(term);
        if (matchIndex >= 0) break;
    }
    if (matchIndex < 0) return normalizedContent.slice(0, 180);

    const start = Math.max(0, matchIndex - 70);
    const end = Math.min(normalizedContent.length, matchIndex + 180);
    let snippet = normalizedContent.slice(start, end);
    if (start > 0) snippet = `…${snippet}`;
    if (end < normalizedContent.length) snippet = `${snippet}…`;
    return highlightSearchTerms(snippet, terms);
}

function highlightSearchTerms(value, terms) {
    let output = escapeHtml(value);
    terms
        .filter((term, index, all) => term && all.indexOf(term) === index)
        .sort((left, right) => right.length - left.length)
        .forEach((term) => {
            const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            output = output.replace(new RegExp(`(${escapedTerm})`, "gi"), "<mark>$1</mark>");
        });
    return output;
}

async function buildFullTextIndex() {
    fullTextIndex = new Map();

    const customNotes = readCustomNotes();
    customNotes.forEach((note) => {
        const category = getCategory(note.category)?.name || "Personal";
        fullTextIndex.set(note.id, {
            title: note.title,
            description: note.description || "",
            category,
            tags: note.tags || [],
            content: textToPlainText(note.markdown, "markdown")
        });
    });

    await Promise.all(library.modules
        .filter((module) => module.path)
        .map(async (module) => {
            try {
                const response = await fetch(module.path);
                if (!response.ok) return;
                const rawContent = await response.text();
                const isMarkdown = module.path.toLowerCase().endsWith(".md");
                fullTextIndex.set(module.id, {
                    title: module.title,
                    description: module.description || "",
                    category: getCategory(module.category)?.name || "Knowledge",
                    tags: module.tags || [],
                    content: textToPlainText(
                        rawContent,
                        isMarkdown ? "markdown" : "html"
                    )
                });
            } catch {
                fullTextIndex.set(module.id, {
                    title: module.title,
                    description: module.description || "",
                    category: getCategory(module.category)?.name || "Knowledge",
                    tags: module.tags || [],
                    content: ""
                });
            }
        }));
}

function setActiveNavigation(view) {
    document.querySelectorAll(".side-link").forEach((button) => {
        button.classList.toggle("active", button.dataset.view === view);
    });
}

function getCategory(categoryId) {
    return library.categories.find((category) => category.id === categoryId);
}

function renderCategory(categoryId) {
    const category = getCategory(categoryId);
    const modules = library.modules.filter((module) => module.category === categoryId);

    contentViewport.innerHTML = `
        <section>
            <div class="page-header">
                <div>
                    <div class="eyebrow">Category</div>
                    <h1>${escapeHtml(category?.name || "Knowledge")}</h1>
                    <p>${modules.length} ${modules.length === 1 ? "note" : "notes"} available.</p>
                </div>
                <button class="primary-btn" type="button" data-view-action="categories">All Categories</button>
            </div>
            ${cardsGrid(modules)}
        </section>
    `;
}

function moduleCard(module) {
    const favorites = readStoredList("knowledge-favorites");
    const isFavorite = favorites.includes(module.id);
    const category = getCategory(module.category);
    const tags = module.tags || ["note"];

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
                <span>${tags.length} topics</span>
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

function moduleBackButtons(module) {
    const category = getCategory(module.category);
    return `
        <nav class="module-back-links" aria-label="Knowledge navigation">
            <button class="back-btn" type="button" data-category-action="${escapeHtml(module.category)}">← ${escapeHtml(category?.name || "Category")}</button>
            <button class="back-btn" type="button" data-view-action="categories">All Categories</button>
            <button class="back-btn" type="button" data-view-action="knowledge">All Knowledge</button>
        </nav>
    `;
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
                <div class="setting-row">
                    <div>
                        <strong>Markdown files</strong>
                        <span>Export personal notes as repository-ready Markdown</span>
                    </div>
                    <button class="primary-btn" type="button" id="export-library">Export all</button>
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

    const customNote = getCustomNote(moduleId);
    if (customNote) {
        const favorites = readStoredList("knowledge-favorites");
        const isFavorite = favorites.includes(customNote.id);
        contentViewport.innerHTML = `
            <section class="module-view">
                <div class="module-toolbar">
                    ${moduleBackButtons(customNote)}
                    <div class="module-actions">
                        <button class="favorite-btn${isFavorite ? " active" : ""}" type="button"
                            data-favorite="${escapeHtml(customNote.id)}"
                            aria-label="${isFavorite ? "Remove from favorites" : "Add to favorites"}">
                            ★ ${isFavorite ? "Saved" : "Favorite"}
                        </button>
                        <button class="secondary-btn" type="button" data-edit-note="${escapeHtml(customNote.id)}">Edit</button>
                        <button class="secondary-btn danger-btn" type="button" data-delete-note="${escapeHtml(customNote.id)}">Delete</button>
                    </div>
                </div>
                <div class="eyebrow">${escapeHtml(getCategory(customNote.category)?.name || "Personal")}</div>
                <h1>${escapeHtml(customNote.title)}</h1>
                <div class="markdown-preview markdown-document">${renderMarkdown(customNote.markdown)}</div>
            </section>
        `;
        return;
    }

    try {
        let moduleContent = "";
        if (module.path) {
            const response = await fetch(module.path);
            if (!response.ok) {
                throw new Error(`Could not load ${module.path}`);
            }
            moduleContent = await response.text();
        }

        const isMarkdown = module.path?.toLowerCase().endsWith(".md");
        const renderedContent = isMarkdown
            ? `<div class="eyebrow">${escapeHtml(getCategory(module.category)?.name || "Knowledge")}</div>
               <h1>${escapeHtml(module.title)}</h1>
               <div class="markdown-preview markdown-document">${renderMarkdown(stripMarkdownFrontmatter(moduleContent))}</div>`
            : moduleContent;
        const favorites = readStoredList("knowledge-favorites");
        const isFavorite = favorites.includes(module.id);

        contentViewport.innerHTML = `
            <section class="module-view">
                <div class="module-toolbar">
                    ${moduleBackButtons(module)}
                    <button class="favorite-btn${isFavorite ? " active" : ""}" type="button"
                        data-favorite="${escapeHtml(module.id)}"
                        aria-label="${isFavorite ? "Remove from favorites" : "Add to favorites"}">
                        ★ ${isFavorite ? "Saved" : "Favorite"}
                    </button>
                </div>
                ${renderedContent}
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
    const rawQuery = query.trim();
    if (!rawQuery) {
        renderView("knowledge");
        return;
    }

    const terms = normalizeSearchText(rawQuery).split(/\s+/).filter(Boolean);
    const matches = library.modules.map((module) => {
        const indexed = fullTextIndex.get(module.id);
        const searchable = [
            indexed?.title || module.title,
            indexed?.description || module.description,
            indexed?.category || getCategory(module.category)?.name,
            ...(indexed?.tags || module.tags || []),
            indexed?.content || ""
        ].filter(Boolean).join(" ").toLowerCase();
        const normalizedSearchable = normalizeSearchText(searchable);

        const matchedTerms = terms.filter((term) => normalizedSearchable.includes(term));
        if (!matchedTerms.length) return null;

        let score = matchedTerms.length * 10;
        const title = (indexed?.title || module.title).toLowerCase();
        const description = (indexed?.description || module.description || "").toLowerCase();
        if (title.includes(normalizeSearchText(rawQuery))) score += 30;
        terms.forEach((term) => {
            if (title.includes(term)) score += 12;
            if (description.includes(term)) score += 5;
        });

        return {
            module,
            score,
            snippet: findSearchSnippet(indexed?.content || "", rawQuery)
        };
    }).filter(Boolean).sort((left, right) => right.score - left.score);

    contentViewport.innerHTML = `
        <section>
            <div class="page-header">
                <div>
                    <div class="eyebrow">Search</div>
                    <h1>Results for “${escapeHtml(rawQuery)}”</h1>
                    <p>${matches.length} ${matches.length === 1 ? "match" : "matches"} found.</p>
                </div>
            </div>
            ${matches.length ? `
                <div class="search-results">
                    ${matches.map(({ module, snippet }) => `
                        <article class="search-result-card" data-module-card="${escapeHtml(module.id)}" tabindex="0">
                            <div class="search-result-meta">
                                <span class="category-badge">${escapeHtml(getCategory(module.category)?.name || "Knowledge")}</span>
                            </div>
                            <h3>${highlightSearchTerms(module.title, terms)}</h3>
                            ${snippet ? `<p class="search-snippet">${snippet}</p>` : ""}
                        </article>
                    `).join("")}
                </div>
            ` : `<div class="empty-state">No knowledge notes found for “${escapeHtml(rawQuery)}”.</div>`}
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
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
        renderSearchResults(searchInput.value);
    }, 120);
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
        renderCategory(categoryId);
        return;
    }

    const categoryAction = event.target.closest("[data-category-action]");
    if (categoryAction) {
        renderCategory(categoryAction.dataset.categoryAction);
        return;
    }

    if (event.target.closest("#clear-recent")) {
        writeStoredList("knowledge-recent", []);
        renderRecent();
        return;
    }

    if (event.target.closest("#theme-select")) return;

    if (event.target.closest("#export-library")) {
        const notes = readCustomNotes();
        if (!notes.length) {
            renderSettings();
            return;
        }
        notes.forEach((note, index) => {
            window.setTimeout(() => downloadMarkdown(note), index * 180);
        });
        return;
    }

    if (event.target.closest("#reset-library")) {
        localStorage.removeItem("knowledge-favorites");
        localStorage.removeItem("knowledge-recent");
        localStorage.removeItem("knowledge-notes");
        library.modules = library.modules.filter((item) => !item.custom);
        fullTextIndex = new Map();
        buildFullTextIndex();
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

function openNoteEditor(noteId = null) {
    const dialog = document.getElementById("note-dialog");
    const form = document.getElementById("note-form");
    const titleInput = document.getElementById("note-title");
    const categorySelect = document.getElementById("note-category");
    const markdownInput = document.getElementById("note-markdown");
    const preview = document.getElementById("markdown-preview");

    categorySelect.innerHTML = library.categories.map((category) =>
        `<option value="${escapeHtml(category.id)}">${escapeHtml(category.name)}</option>`
    ).join("");

    const note = noteId ? getCustomNote(noteId) : null;
    titleInput.value = note?.title || "";
    categorySelect.value = note?.category || "personal";
    markdownInput.value = note?.markdown || "";
    form.dataset.editingId = note?.id || "";
    preview.innerHTML = renderMarkdown(markdownInput.value);
    dialog.showModal();
    titleInput.focus();
}

function closeNoteEditor() {
    const dialog = document.getElementById("note-dialog");
    if (dialog.open) dialog.close();
}

document.getElementById("quick-add").addEventListener("click", () => openNoteEditor());
document.getElementById("dialog-close").addEventListener("click", closeNoteEditor);
document.getElementById("dialog-cancel").addEventListener("click", closeNoteEditor);

document.getElementById("note-markdown").addEventListener("input", (event) => {
    document.getElementById("markdown-preview").innerHTML = renderMarkdown(event.target.value);
});

function insertImageMarkdown(file) {
    if (!file || !file.type.startsWith("image/")) {
        window.alert("Please choose an image file.");
        return;
    }
    if (file.size > 1_500_000) {
        window.alert("The image is too large. Choose an image smaller than 1.5 MB.");
        return;
    }

    const reader = new FileReader();
    reader.onload = () => {
        const textarea = document.getElementById("note-markdown");
        const safeName = file.name.replace(/[\[\]()]/g, "-");
        const markdown = `![${safeName}](${reader.result})`;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        textarea.setRangeText(markdown, start, end, "end");
        textarea.dispatchEvent(new Event("input", { bubbles: true }));
        textarea.focus();
    };
    reader.readAsDataURL(file);
}

document.getElementById("add-image").addEventListener("click", () => {
    document.getElementById("note-image-file").click();
});

document.getElementById("note-image-file").addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (file) insertImageMarkdown(file);
    event.target.value = "";
});

document.getElementById("note-markdown").addEventListener("paste", (event) => {
    const imageItem = Array.from(event.clipboardData?.items || [])
        .find((item) => item.type.startsWith("image/"));
    if (!imageItem) return;

    event.preventDefault();
    const file = imageItem.getAsFile();
    if (file) insertImageMarkdown(file);
});

document.getElementById("note-form").addEventListener("submit", (event) => {
    event.preventDefault();

    const form = event.currentTarget;
    const title = document.getElementById("note-title").value.trim();
    const category = document.getElementById("note-category").value;
    const markdown = document.getElementById("note-markdown").value.trim();
    if (!title || !markdown) return;

    const notes = readCustomNotes();
    const editingId = form.dataset.editingId;
    const id = editingId || `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const existing = notes.find((note) => note.id === id);
    const note = {
        id,
        title,
        category,
        markdown,
        description: markdown.replace(/[#*`>\[\]()]/g, " ").replace(/\s+/g, " ").trim().slice(0, 160),
        tags: ["personal", "note", ...title.toLowerCase().split(/\s+/).filter((word) => word.length > 2).slice(0, 5)],
        createdAt: existing?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    const nextNotes = editingId
        ? notes.map((item) => item.id === editingId ? note : item)
        : [note, ...notes];
    try {
        writeStoredList("knowledge-notes", nextNotes);
    } catch (error) {
        window.alert("The note or image is too large for local browser storage. Use a smaller image.");
        return;
    }
    downloadMarkdown(note);

    const dialog = document.getElementById("note-dialog");
    if (dialog.open) dialog.close();
    const moduleEntry = {
        id: note.id,
        title: note.title,
        description: note.description || "Personal knowledge note",
        category: note.category,
        tags: note.tags || ["personal", "note"],
        custom: true
    };
    library.modules = [
        moduleEntry,
        ...library.modules.filter((item) => item.id !== note.id)
    ];
    buildFullTextIndex();
    renderKnowledge();
});

contentViewport.addEventListener("click", (event) => {
    const editButton = event.target.closest("[data-edit-note]");
    if (editButton) {
        openNoteEditor(editButton.dataset.editNote);
        return;
    }

    const deleteButton = event.target.closest("[data-delete-note]");
    if (deleteButton) {
        const noteId = deleteButton.dataset.deleteNote;
        const note = getCustomNote(noteId);
        if (!note) return;
        if (!window.confirm(`Delete "${note.title}"?`)) return;

        const remainingNotes = readCustomNotes().filter((item) => item.id !== noteId);
        writeStoredList("knowledge-notes", remainingNotes);

        const favorites = readStoredList("knowledge-favorites").filter((id) => id !== noteId);
        writeStoredList("knowledge-favorites", favorites);

        const recent = readStoredList("knowledge-recent").filter((id) => id !== noteId);
        writeStoredList("knowledge-recent", recent);

        library.modules = library.modules.filter((item) => item.id !== noteId);
        fullTextIndex.delete(noteId);
        renderKnowledge();
    }
});

async function initialize() {
    try {
        const response = await fetch("content/index.json");
        if (!response.ok) throw new Error("Could not load content/index.json");
        library = await response.json();
        const customModules = readCustomNotes().map((note) => ({
            id: note.id,
            title: note.title,
            description: note.description || "Personal knowledge note",
            category: note.category,
            tags: note.tags || ["personal", "note"],
            custom: true
        }));
        library.modules = [...customModules, ...library.modules];
    } catch (error) {
        contentViewport.innerHTML = `
            <div class="empty-state">
                <strong>Unable to initialize the library</strong>
                <p>${escapeHtml(error.message)}</p>
            </div>
        `;
        return;
    }

    await buildFullTextIndex();
    setTheme(document.documentElement.dataset.theme || "light");
    if (localStorage.getItem("knowledge-sidebar-collapsed") === "true") {
        appShell.classList.add("sidebar-collapsed");
    }
    renderDashboard();
}

initialize();
