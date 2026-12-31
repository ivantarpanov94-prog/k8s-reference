# Personal Knowledge Hub

A modular static reference library for technical knowledge and learning notes.

## Structure

- `index.html` - application shell and navigation
- `assets/css/` - shared styles
- `assets/js/` - application logic
- `content/index.json` - knowledge library registry
- `content/devops/` - DevOps knowledge modules
- Personal Markdown notes created with Quick Add are stored locally in browser storage
- Repository-backed Markdown notes can be added under `content/notes/` and registered in `content/index.json`
- Global search indexes titles, tags, categories, and full note content with highlighted result snippets
- The Git reference includes local repository setup, GitLab SSH workflow, clone/pull/fetch/rebase, branches, conflicts, and rollback
- UiPath Automation includes 11 reference modules: getting started, Studio interface, variables, logic, Excel/CSV, UI/browser, Outlook, Word/files, debugging, best practices and Orchestrator

## Run locally

Serve the project with a local static server, for example:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## GitHub Pages

The repository includes a GitHub Actions workflow that deploys the static site to GitHub Pages after every push to `main`.

GitHub Pages URL:

`https://ivantarpanov94-prog.github.io/k8s-reference/`

## Build the knowledge registry

Add `.md` or `.html` files under `content/`, then regenerate `content/index.json`:

```powershell
.\scripts\build-index.ps1
```

Verify that the registry is current in automation:

```powershell
.\scripts\build-index.ps1 -Check
```