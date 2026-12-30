
console.log("AutoDJ: Music controller loaded");

if (window.__autodjMusicControllerLoaded) {
    console.log("AutoDJ: Controller already running");
} else {
    window.__autodjMusicControllerLoaded = true;

    let resumeTimer = null;
    let lastPausedMedia = null;

    function getMediaElements() {
        const mediaElements = [];
        const visited = new Set();

        function scan(root) {
            if (!root || visited.has(root)) return;
            visited.add(root);

            root.querySelectorAll("audio, video").forEach(media => {
                mediaElements.push(media);
            });

            root.querySelectorAll("*").forEach(element => {
                if (element.shadowRoot) {
                    scan(element.shadowRoot);
                }
            });
        }

        scan(document);

        return mediaElements;
    }

    function findPlayingMedia() {
        return getMediaElements().find(
            media => !media.paused && !media.ended
        );
    }

    function findMusicElement() {
        const mediaElements = getMediaElements();

        return (
            mediaElements.find(media => !media.paused && !media.ended) ||
            mediaElements.find(media => media.currentSrc || media.src)
        );
    }

    function getSpotifyButton(action) {
        const button = document.querySelector(
            'button[data-testid="control-button-playpause"]'
        );
    
        if (!button) return null;
    
        const label = (
            button.getAttribute("aria-label") || ""
        ).toLowerCase();
    
        if (action === "PAUSE" && label.includes("pause")) {
            return button;
        }
    
        if (action === "RESUME" && label.includes("play")) {
            return button;
        }
    
        return null;
    }     

    function pauseMusic() {
        clearTimeout(resumeTimer);

        const mediaElements = getMediaElements();

        let pausedSomething = false;

        mediaElements.forEach(media => {
            if (!media.paused && !media.ended) {
                lastPausedMedia = media;
                media.pause();
                pausedSomething = true;
            }
        });

        if (!pausedSomething && location.hostname === "open.spotify.com") {
            const pauseButton = getSpotifyButton("PAUSE");

            if (pauseButton) {
                pauseButton.click();
            }
        }

        console.log("AutoDJ: Pause command executed");
    }

    async function resumeMusic() {
        if (location.hostname === "open.spotify.com") {
            const playButton = getSpotifyButton("RESUME");
    
            if (playButton) {
                playButton.click();
                console.log("AutoDJ: Spotify resumed using player control");
                return;
            }
        }
    
        const media =
            lastPausedMedia?.isConnected && lastPausedMedia.paused
                ? lastPausedMedia
                : findMusicElement();
    
        if (!media) {
            console.warn("AutoDJ: No playable media found");
            return;
        }
    
        try {
            await media.play();
            console.log("AutoDJ: Music resumed");
        } catch (error) {
            console.warn("AutoDJ: Resume failed:", error.message);
        }
    }

    function handleMusicCommand(message) {
        clearTimeout(resumeTimer);

        if (message.action === "PAUSE") {
            pauseMusic();
            return;
        }

        if (message.action === "RESUME") {
            const delay = message.delay ?? 2000;

            resumeTimer = setTimeout(() => {
                resumeMusic();
            }, delay);
        }
    }

    chrome.runtime.onMessage.addListener(message => {
        if (message.type === "MUSIC_COMMAND") {
            handleMusicCommand(message);
        }
    });

    chrome.runtime.sendMessage({
        type: "MUSIC_READY"
    }).catch(() => {});
}
