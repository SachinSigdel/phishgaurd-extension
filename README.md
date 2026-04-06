# 🛡️ PhishGuard — AI Phishing Email Detector for Gmail

An AI-powered Chrome extension that automatically scans emails in Gmail and detects phishing attempts in real time using 3 layers of detection.

**🔗 Install from Chrome Web Store:** [PhishGuard](https://chromewebstore.google.com/detail/ghdncdodgicnchbjfhjcfofjlpbmhcbe)
**🌐 Web App:** [sac-red-phishguard.hf.space](https://sac-red-phishguard.hf.space)
**📄 Privacy Policy:** [sac-red-phishguard.hf.space/privacy](https://sac-red-phishguard.hf.space/privacy)

---

## How It Works

```
Open email in Gmail
      ↓
PhishGuard scans it automatically
      ↓
Banner appears with risk level
      ↓
Click icon → full analysis + AI chat
```

---

## Features

- **Auto-scan** — automatically analyzes every email you open in Gmail
- **3-layer detection** — Rule engine + ML classifier + Llama 3 AI reasoning
- **Risk banner** — shows verdict instantly in the top right corner of Gmail
- **AI chat** — ask the AI anything about the email directly in the popup
- **Enable/disable toggle** — turn scanning on or off from the popup
- **No data stored** — email content is analyzed in real time and never logged

---

## Detection Layers

| Layer | Description |
|---|---|
| 🔍 Rule Engine | Flags urgency language, suspicious URLs, spoofed senders |
| 🧠 ML Classifier | Random Forest trained on 34,000 real emails (99% accuracy) |
| 🤖 Llama 3 AI | Explains why an email is suspicious in plain English |

---

## Tech Stack

| Component | Technology |
|---|---|
| Extension | Manifest V3, Vanilla JS |
| Backend API | Python, Flask |
| ML Model | scikit-learn (Random Forest + TF-IDF) |
| LLM | Llama 3.3-70B via Groq API |
| Hosting | Hugging Face Spaces |

---

## Project Structure

```
phishguard-extension/
├── manifest.json       ← Extension config
├── content.js          ← Runs inside Gmail, scans emails
├── popup.html          ← Toolbar popup UI
├── popup.js            ← Popup logic + AI chat
├── background.js       ← Service worker
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## Permissions

| Permission | Why |
|---|---|
| `storage` | Saves last analysis result locally for the popup |
| `mail.google.com` | Reads email content for phishing analysis |
| `sac-red-phishguard.hf.space` | Calls the PhishGuard API for AI detection |

---

## Related Repositories

- **Web App + API:** [github.com/sachinsigdel/phishing-detector](https://github.com/sachinsigdel/phishing-detector)

---

## Privacy

PhishGuard does not store, log, or share the content of any email you analyze. Email text is processed in real time and immediately discarded after analysis.

Read the full privacy policy: [sac-red-phishguard.hf.space/privacy](https://sac-red-phishguard.hf.space/privacy)

---

## License

Copyright (c) 2026 Sachin Sigdel. All rights reserved.

This project and its source code may not be copied, modified, distributed, or used in any form without explicit written permission from the author.