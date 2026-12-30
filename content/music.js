console.log("AutoDJ: Music controller loaded");

let resumeTimer = null;
let lastPausedMedia = null;

function getMediaElements() {
    return Array.from(
        document.querySelectorAll("audio, video")
    );
}

function findMusicElement() {
    const mediaElements = getMediaElements();

    // Prefer an element that is currently playing.
    const playingMedia = mediaElements.find(
        media => !media.paused && !media.ended
    );

    if (playingMedia) return playingMedia;

    // Otherwise, find an element with a media source.
    return mediaElements.find(
        media => media.currentSrc || media.src
    );
}

function pauseMusic() {
    clearTimeout(resumeTimer);

    const mediaElements = getMediaElements();

    mediaElements.forEach(media => {
        if (!media.paused) {
            lastPausedMedia = media;
            media.pause();
        }
    });

    console.log("AutoDJ: Music paused");
}

async function resumeMusic() {
    const media =
        lastPausedMedia?.isConnected
            ? lastPausedMedia
            : findMusicElement();

    if (!media) {
        console.log("AutoDJ: No music player found");
        return;
    }

    try {
        await media.play();

        console.log("AutoDJ: Music resumed");

    } catch (error) {
        console.warn(
            "AutoDJ: Browser blocked music playback",
            error.message
        );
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

// Tell the background script that the music controller is ready.
chrome.runtime.sendMessage({
    type: "MUSIC_READY"
}).catch(() => {});