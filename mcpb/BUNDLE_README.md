# vocce transcribe — Claude Desktop Extension

Transcribe local audio/video files to text + SRT/VTT subtitles via vocce's hosted
Whisper large-v3. No API key required.

## Install

Drag `vocce-transcribe.mcpb` into Claude Desktop → Settings → Extensions.

## Usage

Ask Claude things like:

> Transcribe ~/Downloads/meeting.mp4 and list the action items.

Claude calls the `transcribe` tool; the file is uploaded to vocce's backend and the
transcript (text + SRT + VTT) comes back into the conversation.

## Configuration

- **vocce API base URL** (optional): override the backend endpoint. Leave the default
  (`https://api.vocce.io/api/v1`) for the hosted service.

## Privacy Policy

Audio/video files you transcribe are uploaded to vocce's servers for processing.
See the vocce privacy policy: https://vocce.io/privacy

## Support

Issues and questions: https://github.com/cmoonagent/vocce-agent/issues
More tools (CLI, GitHub Action, n8n node): https://github.com/cmoonagent/vocce-agent · https://vocce.io
