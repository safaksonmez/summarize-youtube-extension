# YT Transcript → ChatGPT (No API)

A minimal Chrome Extension that extracts the available YouTube transcript directly from YouTube caption data and prepares it for ChatGPT without using any API.

## Features

- Works on YouTube watch pages
- Extracts transcript text from available caption tracks
- Prefers manual captions over auto-generated captions
- Prefers English when multiple tracks are available
- Shows the transcript in the popup
- Saves a custom prompt with `chrome.storage.local`
- Copies the transcript to the clipboard
- Opens ChatGPT in a new tab and copies the final payload automatically

## Tech

- Manifest V3
- Plain JavaScript, HTML, and CSS
- No API calls to OpenAI
- No backend
- No analytics or telemetry
- No libraries or build step

## Files

- `manifest.json`
- `popup.html`
- `popup.css`
- `popup.js`
- `content.js`
- `background.js`

## Load Unpacked

1. Open `chrome://extensions`
2. Enable Developer mode
3. Click Load unpacked
4. Select this folder

## How It Works

1. Open a YouTube watch page
2. Open the extension popup
3. The extension extracts the best available caption track
4. Copy the transcript or open ChatGPT with the prepared payload
