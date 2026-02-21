# PDF Translate Web

Next.js frontend for the English → Gujarati PDF translation service.

## Features

- 📤 **Drag & drop PDF upload** with file validation (100 MB limit)
- ⚡ **Real-time progress tracking** with adaptive polling
- 📊 **Pipeline stats** — pages, chunks, elapsed time
- ⬇️ **One-click download** of translated Gujarati PDF
- 🔄 **Auto-retry** on failed translations
- 🌑 **Dark glassmorphism UI** with smooth animations

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure API URL
cp .env.local.example .env.local
# Edit NEXT_PUBLIC_AI_API_URL if needed

# 3. Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_AI_API_URL` | `http://localhost:8000` | Backend API URL |

## Project Structure

```
pdf-translate-web/
├── app/
│   ├── layout.tsx       # Root layout + fonts
│   ├── page.tsx         # Main page (upload → track → download)
│   └── globals.css      # Design system (dark theme, glass cards)
│
├── components/
│   ├── UploadZone.tsx   # Drag & drop PDF upload
│   └── JobTracker.tsx   # Live job status + progress
│
├── lib/
│   └── api.ts           # API client (upload, poll, download)
│
└── public/              # Static assets
```

## Tech Stack

- **Next.js 16** — React framework
- **TypeScript** — type-safe frontend
- **Tailwind CSS** — utility-first styling
- **Geist Font** — modern typography

## Related

Backend API: [pdf-translate-api](https://github.com/yourusername/pdf-translate-api)
