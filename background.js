
console.log("AutoDJ background service worker started");

function getMusicControllerFiles(url) {
    let hostname;
    try {
        hostname = new URL(url).hostname;
    } catch {
        return null;
    }

    if (hostname === "open.spotify.com") {
        return ["content/music.js", "content/spotify.js"];
    }

    if (hostname === "music.youtube.com") {
        return ["content/music.js", "content/youtube-music.js"];
    }

    if (hostname === "www.youtube.com") {
        return ["content/music.js"];
    }

    return null;
}

async function injectSelectedScript(tabId, url) {
    try {
        const result = await chrome.storage.local.get("pairing");
        const pairing = result.pairing;

        if (!pairing || !pairing.active) return;

        let file = null;

        if (pairing.tutorialTabId === tabId) {
            file = "content/tutorial.js";
        } else if (pairing.musicTabId === tabId) {
            file = getMusicControllerFiles(url);
        }

        if (!file) return;

        await chrome.scripting.executeScript({
            target: { tabId },
            files: [file]
        });

        console.log("AutoDJ: Injected", file);

    } catch (error) {
        console.log("AutoDJ injection error:", error.message);
    }
}

async function applyMusicState(state) {
    const result = await chrome.storage.local.get([
        "pairing",
        "resumeDelay"
    ]);

    const pairing = result.pairing;

    if (!pairing || !pairing.active) return;

    let action;

    if (state === "PLAYING" || state === "BUFFERING") {
        action = "PAUSE";
    } else if (state === "PAUSED" || state === "ENDED") {
        action = "RESUME";
    } else {
        return;
    }

    try {
        await chrome.tabs.sendMessage(pairing.musicTabId, {
            type: "MUSIC_COMMAND",
            action,
            delay: result.resumeDelay ?? 2000
        });

        console.log("AutoDJ music command:", action);

    } catch (error) {
        console.log(
            "AutoDJ: Could not contact music controller:",
            error.message
        );
    }
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === "complete") {
        injectSelectedScript(tabId, tab.url);
    }
});

chrome.runtime.onMessage.addListener((message, sender) => {

    if (message.type === "TUTORIAL_STATE") {

        chrome.storage.local.get("pairing").then(async result => {
            const pairing = result.pairing;

            if (
                !pairing ||
                !pairing.active ||
                pairing.tutorialTabId !== sender.tab?.id
            ) {
                return;
            }

            await chrome.storage.local.set({
                tutorialState: message.state
            });

            console.log("Tutorial state:", message.state);

            await applyMusicState(message.state);
        });
    }

    if (message.type === "MUSIC_READY") {

        chrome.storage.local.get([
            "pairing",
            "tutorialState"
        ]).then(async result => {

            const pairing = result.pairing;

            if (
                !pairing ||
                !pairing.active ||
                pairing.musicTabId !== sender.tab?.id
            ) {
                return;
            }

            if (result.tutorialState) {
                await applyMusicState(result.tutorialState);
            }
        });
    }
});

chrome.tabs.onRemoved.addListener(async closedTabId => {

    const result = await chrome.storage.local.get([
        "pairing",
        "resumeDelay"
    ]);

    const pairing = result.pairing;
    const resumeDelay = result.resumeDelay ?? 2000;

    if (!pairing || !pairing.active) return;

    if (pairing.tutorialTabId === closedTabId) {

        pairing.tutorialConnected = false;

        await chrome.storage.local.set({
            pairing,
            tutorialState: "DISCONNECTED",
            lastNotice: "Tutorial tab was closed."
        });

        try {
            await chrome.tabs.sendMessage(pairing.musicTabId, {
                type: "MUSIC_COMMAND",
                action: "RESUME",
                delay: resumeDelay
            });

        } catch (error) {
            console.log("Music controller unavailable:", error.message);
        }

        console.log("AutoDJ: Tutorial tab disconnected");

    } else if (pairing.musicTabId === closedTabId) {

        await chrome.storage.local.remove([
            "pairing",
            "tutorialState"
        ]);

        await chrome.storage.local.set({
            lastNotice: "Music tab was closed. Pairing stopped."
        });

        console.log("AutoDJ: Music tab closed. Pairing removed.");
    }
});
