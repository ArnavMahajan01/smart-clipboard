# ClipMind

A fast, privacy-first smart clipboard manager built for developers and power users. ClipMind goes beyond simple clipboard history — it understands what you copy, organizes it intelligently, and gets out of your way.

Built with [Tauri](https://tauri.app) (Rust backend + React frontend) for native performance across Windows, macOS, and Linux.

---

## What ClipMind Does

ClipMind runs quietly in your system tray, capturing everything you copy. It automatically detects the type of content — code, JSON, URLs, or plain text — and processes it accordingly. Frequently reused items float to the top. You can group clips into named sessions for different tasks. One global shortcut opens the window, a few keystrokes find and paste what you need.

**Everything works offline. No account required. No telemetry. No network calls.**

---

## How It's Different

| Feature | Ditto / CopyQ / etc. | ClipMind |
|---|---|---|
| Content-aware formatting | No | Auto-detects code, JSON, URLs, plain text |
| JSON pretty-print + validation | No | Automatic |
| URL tracking param removal | No | Strips `utm_*`, `fbclid`, `gclid`, etc. |
| Frequency-based ranking | No | Items you reuse rise to the top |
| Session-based workflows | No | Group clips into task-oriented collections |
| Language detection | No | Detects 10+ languages (Rust, Python, JS, Go, etc.) |
| Developer-first UX | Generic | Monospace code previews, keyboard-driven |
| Privacy | Varies | Fully local, no network, no telemetry |

---

## Features

### Free Version (Local Only)

- **Clipboard History** — Automatically stores all copied text, code, URLs, and JSON. Configurable history cap (default: 500).
- **Smart Content Detection** — Identifies content type on copy and auto-processes:
  - **Code** — Language detection, preserved indentation
  - **JSON** — Pretty-prints and validates
  - **URLs** — Strips tracking parameters (`utm_source`, `fbclid`, `gclid`, etc.), shows domain
  - **Plain Text** — Normalizes whitespace
- **Frequency-Based Learning** — Tracks reuse count. Score formula: `recency × 0.4 + ln(frequency) × 0.6`. No ML — simple and fast.
- **Sessions / Collections** — Group clipboard items into named sessions ("Debugging Today", "Job Applications", "Research Notes") with custom colors.
- **Quick Paste** — Global shortcut opens the window. Arrow keys navigate, Enter pastes.
- **System Tray** — Runs silently. Left-click toggles window, right-click shows menu.
- **Pinning** — Pin important items so they always stay at the top.

### Pro Version (Planned)

- Advanced storage engine (SQLite + optional Supabase sync)
- Cross-device clipboard sync with end-to-end encryption
- Enhanced ranking (frequency + recency + app context)
- Cloud backup and restore
- One-time purchase via Gumroad (no subscription)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Tauri 2](https://tauri.app) |
| Backend | Rust |
| Frontend | React 18 + TypeScript |
| Bundler | Vite 5 |
| Database | SQLite (rusqlite, bundled) |
| Clipboard | arboard |
| Shortcuts | tauri-plugin-global-shortcut |
| Content detection | regex + serde_json + url crate |

---

## Project Structure

```
smart-clipboard/
├── src/                              # Frontend (React + TypeScript)
│   ├── App.tsx                       # Main app — custom title bar, tabs, keyboard nav
│   ├── index.css                     # Warm color palette (forest green + amber)
│   ├── types.ts                      # TypeScript interfaces
│   ├── main.tsx                      # React entry point
│   ├── hooks/
│   │   └── useClipboard.ts           # State management, Tauri invokes, event listeners
│   ├── utils/
│   │   └── contentDetection.ts       # Time formatting, type badges, content truncation
│   └── components/
│       ├── SearchBar.tsx             # Auto-focus search with result count
│       ├── ClipboardList.tsx         # Sorted list with right-click context menu
│       ├── ClipboardItem.tsx         # Item card — badges, actions, search highlighting
│       ├── SessionManager.tsx        # Session CRUD with color picker
│       └── Settings.tsx              # Settings panel + license key input
│
├── src-tauri/                        # Backend (Rust)
│   ├── src/
│   │   ├── lib.rs                    # App setup — tray, global shortcut, window management
│   │   ├── main.rs                   # Entry point
│   │   ├── db.rs                     # SQLite schema, CRUD, score calculation
│   │   ├── clipboard_monitor.rs      # Background thread polling clipboard every 500ms
│   │   ├── content_detection.rs      # Type detection, language detection, URL cleaning
│   │   └── commands.rs               # 12 Tauri commands exposed to frontend
│   ├── Cargo.toml                    # Rust dependencies
│   ├── tauri.conf.json               # Window config (460×620, no decorations)
│   └── icons/                        # App icons (PNG, ICO, ICNS)
│
├── package.json                      # Node dependencies
├── vite.config.ts                    # Vite config (port 1420)
└── tsconfig.json                     # TypeScript config (strict)
```

---

## Data Models

### ClipboardItem

| Field | Type | Description |
|---|---|---|
| `id` | `number` | Auto-incremented primary key |
| `content` | `string` | Processed/displayed content |
| `content_type` | `'text' \| 'code' \| 'url' \| 'json' \| 'image'` | Detected content type |
| `language` | `string?` | Detected programming language (e.g. `rust`, `python`, `javascript`) |
| `formatted_content` | `string?` | Pretty-printed version (JSON) |
| `raw_content` | `string` | Original unprocessed content |
| `created_at` | `string` | ISO 8601 timestamp |
| `last_used_at` | `string` | ISO 8601 timestamp of last reuse |
| `use_count` | `number` | Times this item has been reused |
| `score` | `number` | Computed ranking score |
| `is_pinned` | `boolean` | Whether the item is pinned to top |
| `session_id` | `number?` | Associated session (FK) |
| `tags` | `string[]?` | User tags (future) |
| `domain` | `string?` | Extracted domain for URLs |
| `preview` | `string?` | Truncated preview (max 80 chars) |

### Session

| Field | Type | Description |
|---|---|---|
| `id` | `number` | Auto-incremented primary key |
| `name` | `string` | Session name (e.g. "Debugging Today") |
| `description` | `string?` | Optional description |
| `created_at` | `string` | ISO 8601 timestamp |
| `item_count` | `number` | Number of items in this session |
| `color` | `string?` | Hex color for visual grouping |
| `icon` | `string?` | Icon identifier (future) |

### AppSettings

| Field | Type | Default | Description |
|---|---|---|---|
| `max_history` | `number` | `500` | Maximum clipboard items stored |
| `global_shortcut` | `string` | `Ctrl+Shift+V` | Shortcut to toggle the window |
| `launch_at_startup` | `boolean` | `false` | Start with OS |
| `show_in_tray` | `boolean` | `true` | Show system tray icon |
| `auto_format_code` | `boolean` | `true` | Auto pretty-print JSON |
| `clean_urls` | `boolean` | `true` | Strip tracking params from URLs |
| `normalize_whitespace` | `boolean` | `true` | Collapse extra spaces in text |
| `pro_license` | `string?` | `null` | Pro license key (XXXX-XXXX-XXXX-XXXX) |
| `sync_enabled` | `boolean` | `false` | Enable cross-device sync (Pro) |

---

## Keyboard Shortcuts

| Key | Action |
|---|---|
| `Ctrl+Shift+V` | Toggle ClipMind window (global, configurable) |
| `↑` / `↓` | Navigate clipboard items |
| `Enter` | Copy selected item to clipboard |
| `Escape` | Clear search, or hide window |
| `Ctrl+P` | Pin / unpin selected item |
| `Ctrl+D` | Delete selected item |
| `Tab` | Cycle between History / Sessions / Settings tabs |

---

## Storage

All data is stored locally at `~/.clipmind/clipboard.db` (SQLite).

Database pragmas:
- `journal_mode=WAL` — concurrent reads during writes
- `synchronous=NORMAL` — balanced durability/performance
- `foreign_keys=ON` — referential integrity for sessions

---

## Content Detection

ClipMind detects content type using regex pattern matching:

| Type | Detection Rules |
|---|---|
| **URL** | Matches `https?://...` pattern |
| **JSON** | Starts with `{`/`[`, ends with `}`/`]`, parses as valid JSON |
| **Code** | Matches patterns for imports, function/class declarations, arrow functions, SQL keywords, shebangs |
| **Text** | Default fallback |

**Supported languages for detection:** Rust, Python, TypeScript, JavaScript, Go, Java, C#, C, C++, SQL, Bash, HTML, XML, CSS

**URL cleaning removes:** `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `fbclid`, `gclid`, `msclkid`, `mc_eid`, `mc_cid`, `_ga`, `_gid`, `ref`, `source`

---

## Scoring Algorithm

Items are ranked by a combined score:

```
score = (recency_weight × 0.4) + (ln(use_count + 1) × 0.6)
```

- **Recency** — More recently used items score higher
- **Frequency** — Logarithmic scaling so heavy reuse is rewarded but doesn't dominate
- **Pinned items** always appear first regardless of score

---

## Color Palette

The UI uses a warm, eye-soothing color scheme (not dark mode, not light):

| Variable | Hex | Usage |
|---|---|---|
| `--bg-base` | `#1e2a27` | Deep forest green background |
| `--bg-surface` | `#253330` | Card/panel background |
| `--bg-surface-elevated` | `#2d3d39` | Hover states, elevated elements |
| `--accent-primary` | `#5a9e8f` | Sage green — primary actions, active states |
| `--accent-secondary` | `#c4956a` | Warm amber — highlights, secondary actions |
| `--text-primary` | `#e8e0d0` | Warm cream — main text |
| `--text-secondary` | `#9aaa9f` | Muted sage — secondary text |
| `--text-muted` | `#6a7a70` | Subtle text, placeholders |
| `--badge-code` | `#4a7c6f` | Code type badge |
| `--badge-url` | `#6b8fc9` | URL type badge |
| `--badge-json` | `#c9a86b` | JSON type badge |
| `--status-error` | `#c96b6b` | Errors, delete actions |
| `--status-success` | `#6bc98a` | Success feedback |

---

## Prerequisites

- [Rust](https://rustup.rs/) (stable)
- [Node.js](https://nodejs.org/) >= 20
- System dependencies for Tauri:
  - **Linux:** `sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev`
  - **macOS:** Xcode Command Line Tools
  - **Windows:** Microsoft Visual Studio C++ Build Tools, WebView2

## Getting Started

```bash
# Install frontend dependencies
npm install

# Run in development mode
npm run tauri dev

# Build for production
npm run tauri build
```

## Build Targets

| Platform | Output |
|---|---|
| Windows | `.exe` (NSIS installer) |
| macOS | `.dmg` |
| Linux | `.deb`, `.AppImage` |

---

## License

Private — not yet published.
