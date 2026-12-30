(() => {
const spotifyController = window.__autodjMusicController;

function getSpotifyPlaybackButton(action) {
    const button = document.querySelector(
        'button[data-testid="control-button-playpause"]'
    );

    if (!button) return null;

    const label = (
        button.getAttribute("aria-label") ||
        button.getAttribute("title") ||
        ""
    ).toLowerCase();

    if (action === "PAUSE" && label.includes("pause")) return button;
    if (action === "RESUME" && label.includes("play")) return button;
    return null;
}

if (spotifyController) {
    spotifyController.registerAdapter({
        pause() {
            const button = getSpotifyPlaybackButton("PAUSE");
            if (!button) return false;
            button.click();
            console.log("AutoDJ: Spotify paused from player controls");
            return true;
        },

        resume() {
            const button = getSpotifyPlaybackButton("RESUME");
            if (!button) return false;
            button.click();
            console.log("AutoDJ: Spotify resumed from player controls");
            return true;
        }
    });
}
})();
