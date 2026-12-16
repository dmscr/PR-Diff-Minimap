# PR-Diff-Minimap
• Adds a VS Code-style colored scrollbar minimap to long GitHub Pull Request pages so you can visually jump directly to massive blocks of red (deletions) or green (additions) without endless scrolling.


<div align="center">

# 🗺️ PR-Diff Minimap

**A lightweight, zero-dependency browser extension that adds a VS Code-style colored scrollbar minimap to GitHub Pull Request diff pages.**

![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue)
![License](https://img.shields.io/badge/License-MIT-green)
![Size](https://img.shields.io/badge/Size-Tiny-lightgrey)

[Features](#-features) • [Installation](#-installation) • [How It Works](#-how-it-works) • [Roadmap](#-roadmap) • [License](#-license)

</div>

---

## 📖 Overview

Reviewing large Pull Requests on GitHub often means endlessly scrolling to find where the actual logic changed among dozens of lockfile updates or minor tweaks. **PR-Diff Minimap** injects a sleek, non-intrusive visual map along the right edge of your browser window, highlighting additions and deletions proportionally so you can navigate massive diffs in a single click.

![PR-Diff Minimap Demo](./assets/demo.gif)

---

## ✨ Features

- **Visual Diff Density:** Renders real-time green (`+`) and red (`-`) blocks along the right edge of your viewport proportional to the size and position of code changes.
- **One-Click Navigation:** Click or drag anywhere on the minimap track to smoothly jump directly to that exact hunk in the PR.
- **Live Viewport Indicator:** A translucent slider tracks your current scroll position relative to the entire Pull Request.
- **SPA-Aware:** Automatically detects GitHub's Turbo/PJAX page transitions and dynamically recalculates when files expand, collapse, or lazy-load.
- **Zero Dependencies & Privacy-First:** Built purely with Vanilla JavaScript, CSS, and Manifest V3. No build steps, no analytics, and zero external network requests.

---

## 🚀 Installation

### Option 1: Load Unpacked (Developer Mode)
Since this extension requires no build tools or bundlers, you can load it directly into any Chromium-based browser (Chrome, Brave, Edge, Arc):

1. **Clone the repository:**
   ```bash
   git clone https://github.com
   cd PR-Diff-Minimap
   ```
2. Open your browser and go to `chrome://extensions`.
3. Toggle **Developer mode** ON in the top-right corner.
4. Click **Load unpacked** and select the `PR-Diff-Minimap` directory.
5. Navigate to any GitHub Pull Request and click the **Files changed** tab (`/pull/<id>/files`).

### Option 2: Release Archive
1. Download the latest `.zip` from the Releases page.
2. Extract the archive and follow steps 2–5 above.

---

## ⚙️ How It Works

1. **DOM Scanning:** When landing on a `/files` view, the content script queries `.js-file` containers and maps the vertical bounding boxes of `.blob-code-addition` and `.blob-code-deletion` rows.
2. **Overlay Rendering:** Injects a fixed-position `<canvas>` track (`14px` wide) along the right viewport edge and paints color-coded diff markers scaled to `document.documentElement.scrollHeight`.
3. **Reactive Updates:** Uses a debounced `MutationObserver` and `ResizeObserver` to keep coordinates synced when GitHub lazy-loads large diffs or when files are toggled.

---

## 📁 Project Structure

```text
PR-Diff-Minimap/
├── assets/
│   └── demo.gif        # Preview capture for README
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── src/
│   ├── content.js      # DOM scanner, minimap renderer, and scroll sync
│   └── styles.css      # Minimalist overlay & hover state styling
├── .gitignore
├── LICENSE
├── manifest.json       # Manifest V3 configuration & GitHub host permissions
└── README.md
```

---

## 🛠️ Roadmap

- [ ] **Hover Tooltip:** Display the filename and `+X / -Y` line count when hovering over a block on the minimap.
- [ ] **Keyboard Shortcuts:** Jump to the next/previous major diff block (`Alt + J` / `Alt + K`).
- [ ] **Theme Auto-Sync:** Dynamically match GitHub's Light, Dark, and High-Contrast color tokens.
- [ ] **Firefox Add-on:** Add cross-browser compatibility for Firefox (`browser_specific_settings`).

---

## 🤝 Contributing

Contributions are what make the open-source community great. Any contributions you make are **greatly appreciated**.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---
