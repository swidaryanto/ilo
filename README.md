# Ilo

A time-based journal for people who think in hours, not pages.

Ilo organizes your notes by the hour of the day — so instead of scrolling through
a wall of text, you can find exactly what you were thinking at 9am, 3pm, or midnight.
Open it and start writing — no account required. Sign in with Google to sync your journal to the cloud.

## Setup

```bash
npm install
cp .env.example .env.local   # fill in Supabase + Google OAuth credentials
npm run dev
npm test
npm run lint
npm run build
```

## What it does

- **Write by the hour** — each hour of the day has its own space
- **Auto-saves on blur** — leaving an hour writes the note, nothing to click
- **Stays focused** — only the current hour is in full view; past and future hours are softened so you can concentrate on now
- **Keyboard-friendly** — navigate between hours with arrow keys without lifting your hands
- **Mood tracking** — tag each entry with an emotion (😊 🤩 😌 😴 😔 😤) to track your emotional patterns
- **Dark/Light theme** — toggle between themes for comfortable writing in any lighting
- **Multiple views** — switch between list and calendar views to browse your entries

## Features

### Journal Entry
- Hour-by-hour note taking
- Mood tagging per entry
- Auto-save with visual feedback
- Keyboard navigation (arrow keys)
- Export as TXT or JSON
- Consecutive-day streak tracking

### Notes Page
- List view with date navigation
- Calendar view with entry indicators
- Swipe-to-delete on mobile
- Mood summary per day
- Trash with restore for deleted days
