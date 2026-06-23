<div align="center">

# RobloxChanger

**Local Roblox customization for entertainment — client-side only.**

[![Chrome MV3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/mv3/)
[![Roblox](https://img.shields.io/badge/Roblox-www.roblox.com-00A2FF?style=for-the-badge&logo=roblox&logoColor=white)](https://www.roblox.com/)
[![Beta](https://img.shields.io/badge/status-public%20beta-orange?style=for-the-badge)](https://github.com)
[![Free](https://img.shields.io/badge/price-free-brightgreen?style=for-the-badge)](https://github.com)

[Features](#features) · [Install](#install) · [Usage](#usage) · [Project structure](#project-structure) · [Disclaimer](#disclaimer) · [Community](#community)

**English** | [Русский](README.ru.md)

</div>

---

## Overview

**RobloxChanger** is a free browser extension that lets you customize how *you* see Roblox in your browser. Fake Robux in the navbar, promo code simulation, profile badges, and a realistic fake ban screen — all changes stay on your device.

> Nothing is sent to Roblox servers. Other players are not affected.  
> Built for screenshots, pranks, and content — **not** for cheating or scamming.

---

## Features

| Module | What it does |
|--------|----------------|
| **Economy · Robux** | Set a custom Robux balance displayed in the navbar (toggle on/off) |
| **Economy · Promo Codes** | Simulate redeeming custom codes on `/redeem` (requires navbar Robux enabled) |
| **Profile · Badges** | Add Verified or Roblox+ badges on any user profile page |
| **Visuals · Fake Ban** | Full-screen ban overlay — temporary ban or account deleted, fully configurable |
| **i18n** | Popup UI in **English** and **Russian** |

### Fake Ban highlights

- Temporary ban or account deleted mode
- Violation reason, moderator note, ban/unban dates
- Navbar overrides while active (Robux `?`, white avatar, deleted username)
- Optional hide of the “reviewed activity” section

---

## Install

### From source (developer mode)

1. Clone the repository:
   ```bash
   git clone https://github.com/YOUR_USERNAME/RobloxChanger.git
   cd RobloxChanger
   ```
2. Open Chrome → `chrome://extensions`
3. Enable **Developer mode**
4. Click **Load unpacked** and select the project folder
5. Open [roblox.com](https://www.roblox.com) and click the extension icon

### Requirements

- Google Chrome or Chromium-based browser (Edge, Brave, etc.)
- Extension permissions: `storage`, `tabs`, `activeTab` — used only for settings and refreshing the active Roblox tab

---

## Usage

1. Click the **RobloxChanger** icon in the toolbar
2. Navigate categories in the sidebar:
   - **Global** — overview & changelog
   - **Economy** — Robux & promo codes
   - **Profile** — badges
   - **Visuals** — fake ban
   - **Misc** — feedback & community links
3. Change settings → most actions reload the active Roblox tab to apply changes
4. Switch language with **EN / RU** at the bottom of the sidebar

### Quick tips

- **Promo simulation** only works when **custom Robux in navbar** is enabled
- **Fake ban** blocks page content locally; some paths (e.g. appeals) may stay accessible by design
- All data is stored in `chrome.storage.sync` on your browser profile

---

## Project structure

```
RobloxChanger/
├── manifest.json          # Extension manifest (MV3)
├── content.js             # Core logic injected into roblox.com
├── popup.html             # Extension popup UI
├── popup.js               # Popup logic & settings
├── styles.css             # Popup styles
├── i18n.js                # EN/RU translations for popup
├── icons/                 # Badge & UI assets
├── _locales/              # Chrome i18n (manifest name & description)
│   ├── en/messages.json
│   └── ru/messages.json
├── README.md              # English documentation (this file)
└── README.ru.md           # Russian documentation
```

---

## Tech stack

- **Manifest V3** content script (`document_start`, top frame only)
- **chrome.storage.sync** for settings persistence
- No backend, no accounts, no telemetry

---

## Disclaimer

This extension is provided **free of charge** for **entertainment purposes only**.

- Changes are **visual and local** to your browser
- Does **not** modify your real Roblox account, balance, or ban status
- Does **not** give real Robux, badges, or unban your account
- The authors are **not affiliated** with Roblox Corporation

Use responsibly. Do not use modified screenshots to scam or mislead others.

---

## Community

| | Link |
|---|------|
| Discord | [discord.gg/p4y7b83tTR](https://discord.gg/p4y7b83tTR) |
| YouTube | [@0ofersky](https://www.youtube.com/@0ofersky) |
| Bug reports & feedback | [Google Form](https://docs.google.com/forms/d/1pqPQ-bdjRUIK8W3JolZ-E0WE_4vm1EOt34ncdi8IUO0/preview) |

Found a bug after a Roblox site update? Report it — DOM selectors may need a patch.

---

## Contributing

This is a public free project. Contributions, bug reports, and UI/DOM fixes are welcome via Issues or Discord.

1. Fork the repo
2. Create a branch (`fix/navbar-avatar`, `feat/...`)
3. Keep changes focused — match existing code style
4. Open a Pull Request with a clear description

---

<div align="center">

**v1.0 Beta** · made by [Oofersky](https://www.youtube.com/@0ofersky)

</div>
