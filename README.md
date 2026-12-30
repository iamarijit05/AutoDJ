# AutoDJ

AutoDJ is a browser extension that keeps a separate music tab in sync with a YouTube video tab. When the video starts playing, AutoDJ pauses the music. When the video pauses or ends, AutoDJ resumes the music after a configurable delay.

## Features

- Pair a YouTube video tab with a music tab from the extension popup.
- Control music playback on YouTube, YouTube Music, and Spotify Web Player.
- Pause music while the paired YouTube video is playing or buffering.
- Resume music when the video is paused or ends.
- Choose a resume delay of 1, 2, 3, 5, or 10 seconds.
- View the detected video playback state in the popup.
- Disconnect a pairing from the popup.
- Automatically clear the pairing if the music tab is closed. If the video tab is closed, AutoDJ resumes music and marks the video side disconnected.

## Requirements

- A Chromium-based browser that supports Manifest V3 extensions, such as Google Chrome or Microsoft Edge.
- One video tab at `youtube.com` and one music tab at `youtube.com`, `music.youtube.com`, or `open.spotify.com`.

AutoDJ is currently distributed as source code for local installation. The repository does not include a package manager configuration or build step.

## Install from this repository

1. Clone or download this repository and extract it if needed.
2. Open your browser's extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
3. Turn on **Developer mode**.
4. Choose **Load unpacked** and select the repository folder containing `manifest.json`.
5. Open a YouTube video and a supported music site in separate tabs. Reload tabs that were already open before installing the extension.
6. Open the AutoDJ toolbar popup to connect the tabs.

To update a local installation after changing or pulling the source, use **Reload** for AutoDJ on the extensions page. Reload the affected site tabs as well so their content scripts are current.

## How to use

1. Open a YouTube video tab and the tab where your music is playing. The video tab must be on `www.youtube.com`; the music tab can be on YouTube, YouTube Music, or Spotify.
2. Open the AutoDJ popup.
3. Under **Video tab**, select the YouTube video to monitor.
4. Under **Music tab**, select the tab whose playback AutoDJ should control.
5. Select **Connect tabs**. The popup shows the connection and current video state.
6. Adjust **Resume delay** if desired. The setting is saved automatically.
7. Select **Disconnect pairing** to stop AutoDJ managing the tabs. Disconnecting also sends a resume command to the music tab.

Keep both tabs open while paired. You can use other tabs normally; AutoDJ only reacts to playback from the selected video tab and sends commands to the selected music tab.

## Playback behavior

| Video state | Music action |
| --- | --- |
| Playing | Pause immediately |
| Buffering | Pause immediately |
| Paused | Resume after the selected delay |
| Ended | Resume after the selected delay |
| Error or another unrecognized state | No new playback command |

When the video tab is closed, AutoDJ resumes the paired music tab immediately using the saved delay and records that the video tab disconnected. When the music tab is closed, the pairing is removed. Closing or reloading a site can interrupt its content script; if control stops working, reload the site tab and reconnect from the popup.

## Project layout

```text
AutoDJ/
├── manifest.json            # Extension metadata, permissions, and entry points
├── background.js            # Tab lifecycle, script injection, and playback coordination
├── content/
│   ├── tutorial.js          # Observes the paired YouTube video's playback state
│   ├── music.js             # Shared music pause/resume controller
│   ├── spotify.js           # Spotify Web Player control adapter
│   └── youtube-music.js     # YouTube Music control adapter
└── popup/
    ├── popup.html           # Extension popup structure
    ├── popup.css            # Popup styling
    └── popup.js             # Tab selection, pairing, settings, and status display
```

### Playback coordination

The popup stores the selected tab IDs, pairing status, last observed video state, and resume delay in `chrome.storage.local`. The background service worker injects the video observer and the appropriate music controller into the selected tabs. The video observer reports playback changes to the service worker, which sends `PAUSE` or delayed `RESUME` commands to the music controller.

The shared music controller uses provider controls for Spotify and YouTube Music. On ordinary YouTube, it controls available audio or video media elements directly. Site interfaces can change, so provider-specific controls may need updates if a site redesign makes playback control stop working.

## Permissions

The extension requests these Chrome permissions:

- `tabs` to list tabs for selection and track when paired tabs close or finish loading.
- `storage` to save the pairing, playback state, and resume delay locally.
- `scripting` to inject the extension's controllers into the selected tabs.

Host access is limited in the manifest to `www.youtube.com`, `music.youtube.com`, and `open.spotify.com`, which are the sites AutoDJ supports.

## Troubleshooting

**A tab does not appear in the popup**

- Check that it is at one of the supported site addresses.
- The video selector only lists `www.youtube.com` tabs; the music selector lists YouTube, YouTube Music, and Spotify tabs.
- Reload the extension and site tab if either was opened before installation or an extension update.

**The popup says a controller could not start**

- Confirm both selected tabs are still open and on supported sites.
- Reload the site tab, reopen the popup, and connect the tabs again.
- Check the browser extension's service worker and the affected tab's developer console for injection errors.

**Music does not pause or resume**

- Confirm the video and music tabs are different and the music site is playing.
- Check that the video state in the popup changes as the video plays, pauses, buffers, or ends.
- Some site updates or playback restrictions may prevent the extension from controlling the player's current interface. Reload the site and try again.

**Music resumes later than expected**

- Check the **Resume delay** setting in the popup. Resume commands use this saved delay; pause commands are immediate.

## Development

The extension consists of plain JavaScript, HTML, and CSS. There is no build command or dependency installation step. Edit the source, reload AutoDJ from the browser's extensions page, and reload site tabs to pick up content-script changes.

## License

No license file is currently included. Add a `LICENSE` file before redistributing the project with explicit license terms.
