(() => {
const youtubeMusicController = window.__autodjMusicController;

function getYouTubeMusicPlaybackButton(action) {
    const expectedLabel = action === "PAUSE" ? "pause" : "play";
    const buttons = document.querySelectorAll(
        "ytmusic-player-bar button, " +
        "ytmusic-player-bar tp-yt-paper-icon-button"
    );

    return Array.from(buttons).find(button => {
        const label = (
            button.getAttribute("aria-label") ||
            button.getAttribute("title") ||
            ""
        ).trim().toLowerCase();

        return label === expectedLabel || label.startsWith(`${expectedLabel} `);
    }) || null;
}

if (youtubeMusicController) {
    youtubeMusicController.registerAdapter({
        pause() {
            const button = getYouTubeMusicPlaybackButton("PAUSE");
            if (!button) return false;
            button.click();
            console.log("AutoDJ: YouTube Music paused from player controls");
            return true;
        },

        resume() {
            const button = getYouTubeMusicPlaybackButton("RESUME");
            if (!button) return false;
            button.click();
            console.log("AutoDJ: YouTube Music resumed from player controls");
            return true;
        }
    });
}
})();
