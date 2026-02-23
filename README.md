## Cursor Todo Dashboard

A modern React + TypeScript todo dashboard built with Vite.  
It supports due dates, priorities, rich filters, charts for completion stats, and a light/dark mode toggle.  
All data is stored in `localStorage` so you can use it without any backend.

### Features

- **Task management**
  - Create tasks with **title**, **description**, **due date**, and **priority** (`low`, `medium`, `high`)
  - Mark tasks as **completed** or **pending**
  - Delete tasks
  - Tasks are persisted in the browser via `localStorage`

- **Filtering**
  - Filter by **status**: All / Pending / Completed
  - Filter by **priority**: All / High / Medium / Low

- **Analytics & graphs**
  - Overall **success ratio** (percentage of completed tasks)
  - Counts of **total**, **completed**, and **pending** tasks
  - **Doughnut chart** for completion vs pending
  - **Bar chart** showing total vs completed tasks per priority

- **Theming**
  - **Dark and light mode** toggle in the header
  - Theme choice is remembered via `localStorage`

### Tech stack

- **React** + **TypeScript**
- **Vite** bundler/dev server
- **chart.js** + **react-chartjs-2** for graphs

### Getting started

Make sure you have **Node.js 18+** installed.

```bash
cd d:\Todo_cursor

# install dependencies
npm install

# start dev server
npm run dev
```

Then open the URL shown in the terminal (usually `http://localhost:5173`).

### Build for production

```bash
npm run build
```

The built assets will be in the `dist` folder.

### Where the main logic lives

- **`src/App.tsx`**: todo state, filters, charts, and theme toggle
- **`src/App.css`**: layout and component styling
- **`src/index.css`**: global styles and CSS variables for theming