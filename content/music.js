console.log("AutoDJ: Shared music controller loaded");

if (!window.__autodjMusicController) {
    const controller = {
        adapter: null,
        lastPausedMedia: null,
        adapterPaused: false,
        resumeTimer: null
    };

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
                if (element.shadowRoot) scan(element.shadowRoot);
            });
        }

        scan(document);
        return mediaElements;
    }

    function findMusicElement() {
        const mediaElements = getMediaElements();
        return (
            mediaElements.find(media => !media.paused && !media.ended) ||
            mediaElements.find(media => media.currentSrc || media.src)
        );
    }

    function pauseMusic() {
        clearTimeout(controller.resumeTimer);
        controller.adapterPaused = Boolean(
            controller.adapter?.pause?.()
        );

        if (controller.adapterPaused) return;

        getMediaElements().forEach(media => {
            if (!media.paused && !media.ended) {
                controller.lastPausedMedia = media;
                media.pause();
            }
        });
    }

    async function resumeMusic() {
        if (controller.adapterPaused) {
            const resumed = controller.adapter?.resume?.();
            controller.adapterPaused = false;
            if (resumed) return;
        }

        const media =
            controller.lastPausedMedia?.isConnected &&
            controller.lastPausedMedia.paused
                ? controller.lastPausedMedia
                : findMusicElement();

        if (!media) {
            console.warn("AutoDJ: No playable media found");
            return;
        }

        try {
            await media.play();
        } catch (error) {
            console.warn("AutoDJ: Resume failed:", error.message);
        }
    }

    chrome.runtime.onMessage.addListener(message => {
        if (message.type !== "MUSIC_COMMAND") return;

        clearTimeout(controller.resumeTimer);
        if (message.action === "PAUSE") {
            pauseMusic();
        } else if (message.action === "RESUME") {
            controller.resumeTimer = setTimeout(
                resumeMusic,
                message.delay ?? 2000
            );
        }
    });

    controller.registerAdapter = adapter => {
        controller.adapter = adapter;
    };

    window.__autodjMusicController = controller;
}

// Provider files run in the same injection before this message is handled.
setTimeout(() => {
    chrome.runtime.sendMessage({ type: "MUSIC_READY" }).catch(() => {});
}, 0);
