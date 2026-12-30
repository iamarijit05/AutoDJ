if (!window.__autodjTutorialListener) {
    window.__autodjTutorialListener = true;

    let currentVideo = null;

    function sendPlaybackState(state) {
        chrome.runtime.sendMessage({
            type: "TUTORIAL_STATE",
            state
        }).catch(() => {});
    }

    function detectState(video) {
        if (video.ended) {
            sendPlaybackState("ENDED");
        } else if (video.error) {
            sendPlaybackState("ERROR");
        } else if (video.readyState < 3 && !video.paused) {
            sendPlaybackState("BUFFERING");
        } else if (video.paused) {
            sendPlaybackState("PAUSED");
        } else {
            sendPlaybackState("PLAYING");
        }
    }

    function attachVideo(video) {
        if (currentVideo === video) return;

        currentVideo = video;

        video.addEventListener("play", () => {
            sendPlaybackState("PLAYING");
        });

        video.addEventListener("playing", () => {
            sendPlaybackState("PLAYING");
        });

        video.addEventListener("pause", () => {
            detectState(video);
        });

        video.addEventListener("waiting", () => {
            sendPlaybackState("BUFFERING");
        });

        video.addEventListener("stalled", () => {
            sendPlaybackState("BUFFERING");
        });

        video.addEventListener("ended", () => {
            sendPlaybackState("ENDED");
        });

        video.addEventListener("error", () => {
            sendPlaybackState("ERROR");
        });

        detectState(video);
    }

    function findVideo() {
        const video = document.querySelector("video");

        if (video) {
            attachVideo(video);
        }
    }

    findVideo();

    const observer = new MutationObserver(findVideo);

    observer.observe(document.documentElement, {
        childList: true,
        subtree: true
    });
}