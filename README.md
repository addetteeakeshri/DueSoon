# DueSoon

DueSoon is a lightweight academic planner for keeping assignments, exams, projects and reading deadlines in one calm workspace.

## Features
- Dashboard with open tasks, upcoming deadlines, completed work and progress
- Add, edit, complete and reopen tasks
- Search by task title, subject or notes
- Filter by status, priority and task type
- Monthly calendar with deadline markers and a selected-day task list
- Local browser storage — no account or server required
- Export and import a JSON backup
- Responsive layout for desktop and mobile

## Run locally
No build tools or dependencies are required. Open `index.html` in a browser, or serve the folder with a local static server:

```bash
python -m http.server 8000
```

Then visit http://localhost:8000.

## Deploy with GitHub Pages
1. Open **Settings → Pages** in this repository.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select **main** and **/(root)**, then save.
4. Wait for the Pages deployment to finish. The site URL will be shown in the Pages settings.

The included static files are ready to publish from the repository root.

## Data and privacy
Tasks are stored in this browser using `localStorage`. They do not automatically sync between devices or browsers. Use **Export backup** to save a JSON copy and **Import backup** to restore or merge tasks. Clearing browser storage removes locally saved tasks.

## Project structure
- `index.html` — page structure and dialog
- `styles.css` — responsive visual design
- `app.js` — task state, filtering, calendar, persistence and backups

## Testing
The application uses plain HTML, CSS and JavaScript and has no package installation step. Check JavaScript syntax with `node --check app.js`, then test task creation, editing, completion, filtering, calendar navigation, and backup import/export in a browser.

## License
MIT. See [LICENSE](LICENSE).
