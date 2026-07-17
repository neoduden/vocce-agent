# vocce transcribe — Claude Desktop Extension

Six media & study tools for Claude, backed by vocce's hosted GPU pipeline — transcribe,
summarize, study notes, flashcards, document Q&A, and PDF compression. No API key required.

## Install

Drag `vocce-transcribe.mcpb` into Claude Desktop → Settings → Extensions.

## Usage

Ask Claude things like:

> Transcribe ~/Downloads/meeting.mp4 and list the action items.
> Summarize this lecture recording as Cornell notes.
> Make 10 flashcards from ~/Docs/chapter3.mp3.
> What did the customer say about pricing? (ask ~/calls/demo.mp4)
> Compress ~/Desktop/slides.pdf.

Tools: `transcribe` · `summarize` · `generate_notes` · `generate_flashcards` ·
`ask_document` · `compress_pdf`. Files are uploaded to vocce's backend for processing;
results come back into the conversation.

## Configuration

- **vocce API base URL** (optional): override the backend endpoint. Leave the default
  (`https://api.vocce.io/api/v1`) for the hosted service.

## Privacy Policy

Audio/video files you transcribe are uploaded to vocce's servers for processing.
See the vocce privacy policy: https://vocce.io/privacy

## Support

Issues and questions: https://github.com/cmoonagent/vocce-agent/issues
More tools (CLI, GitHub Action, n8n node): https://github.com/cmoonagent/vocce-agent · https://vocce.io
