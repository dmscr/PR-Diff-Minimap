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
