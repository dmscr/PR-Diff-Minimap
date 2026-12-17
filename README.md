<div align="center">

<img width="128" height="128" alt="PR-Diff Minimap icon" src="./icon.png" />

# 🗺️ PR-Diff Minimap

**A lightweight, zero-dependency browser extension that adds a VS Code-style colored scrollbar minimap to long GitHub Pull Request pages so you can visually jump directly to massive blocks of red (deletions) or green (additions) without endless scrolling.**

![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue)
![License](https://img.shields.io/badge/License-MIT-green)
![Size](https://img.shields.io/badge/Size-Tiny-lightgrey)

[Features](#-features) • [Installation](#-installation) • [How It Works](#-how-it-works) • [Known Limitations](#-known-limitations) • [Roadmap](#-roadmap) • [License](#-license)

</div>

---

## 📖 Overview

Reviewing large Pull Requests on GitHub often means endlessly scrolling to find where the actual logic changed among dozens of lockfile updates or minor tweaks. **PR-Diff Minimap** injects a sleek, non-intrusive visual map along the right edge of your browser window, highlighting additions and deletions proportionally so you can navigate massive diffs in a single click.

---

## ✨ Features

- **Visual Diff Density:** Renders real-time green (`+`, right half) and red (`-`, left half) blocks along the right edge of your viewport, proportional to the size and position of code changes.
- **One-Click Navigation:** Click the minimap to smoothly jump to that point in the PR (clicks near a block snap to it), or drag to scrub through the page.
- **Live Viewport Indicator:** A translucent slider tracks your current scroll position relative to the entire Pull Request.
- **Both GitHub Diff Views:** Supports the current **Files changed** experience (`/pull/<id>/changes`) and the classic one (`/pull/<id>/files`).
- **SPA-Aware:** Automatically detects GitHub's client-side page transitions and recalculates when files expand, collapse, or lazy-load.
- **Zero Dependencies & Privacy-First:** Built purely with Vanilla JavaScript, CSS, and Manifest V3. No build steps, no analytics, and zero external network requests.

---

## 🚀 Installation

### Option 1: Load Unpacked (Developer Mode)
This extension requires no build tools or bundlers, so you can load it directly into any Chromium-based browser (Chrome, Brave, Edge, Arc):

1. **Get the files:** clone your copy of the repository, or extract `PR-Diff-Minimap.zip`.
2. Open your browser and go to `chrome://extensions`.
3. Toggle **Developer mode** ON in the top-right corner.
4. Click **Load unpacked** and select the `PR-Diff-Minimap` directory (the one containing `manifest.json`).
5. Open (or refresh) any GitHub Pull Request and click the **Files changed** tab.

### Option 2: Release Archive
1. Download the latest `.zip` from the Releases page.
2. Extract the archive and follow steps 2–5 above.

---

## ⚙️ How It Works

1. **DOM Scanning:** On a `/changes` or `/files` view, the content script finds added and deleted rows and measures their vertical bounding boxes:
   - Current view: `tr.diff-line-row` rows containing `.addition` / `.deletion` or `[data-diff-type]` cells.
   - Classic view: `.blob-code-addition` and `.blob-code-deletion` cells inside `.js-file` containers.
2. **Overlay Rendering:** Injects a fixed-position track (`14px` wide) along the right viewport edge and paints color-coded markers on a `<canvas>`, scaled to the page's `scrollHeight`.
3. **Reactive Updates:** A debounced `MutationObserver` and a `ResizeObserver` keep coordinates synced when GitHub lazy-loads large diffs, when files are toggled, or when you navigate without a full page load.

---

## 📁 Project Structure

```text
PR-Diff-Minimap/
├── src/
│   ├── content.js      # DOM scanner, minimap renderer, and scroll sync
│   └── styles.css      # Minimalist overlay & hover state styling
├── .gitignore
├── LICENSE
├── manifest.json       # Manifest V3 configuration & GitHub content script match
├── README.md
└── icon.png
```

---

## ⚠️ Known Limitations

- Only diff lines that GitHub has rendered can be mapped. Files behind **Load diff**, or rows GitHub unloads on very large PRs, won't have markers until they are on the page.
- The scanner depends on GitHub's markup. If GitHub changes its class names, the selectors at the top of `src/content.js` will need updating.

---

## 🛠️ Roadmap

- [ ] **Hover Tooltip:** Display the filename and `+X / -Y` line count when hovering over a block on the minimap.
- [ ] **Keyboard Shortcuts:** Jump to the next/previous major diff block (`Alt + J` / `Alt + K`).
- [ ] **Theme Auto-Sync:** Dynamically match GitHub's Light, Dark, and High-Contrast color tokens.
- [ ] **Firefox Add-on:** Add cross-browser compatibility for Firefox (`browser_specific_settings`).

---

## 🔒 Privacy Policy

**PR-Diff Minimap** runs 100% locally in your browser. Its content script loads on `https://github.com/*` (needed to detect in-app navigation) and only scans the page on Pull Request diff views. It does not collect, store, or transmit any code, browsing history, or user data.

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](./LICENSE) for more information.
