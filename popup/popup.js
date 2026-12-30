const tutorialSelect = document.getElementById("tutorialTab");
const musicSelect = document.getElementById("musicTab");
const pairButton = document.getElementById("pairButton");
const delaySelect = document.getElementById("delaySelect");

const pairingStatus = document.getElementById("pairingStatus");
const statusText = document.getElementById("statusText");

const playbackState = document.getElementById("playbackState");
const playbackIndicator = document.getElementById("playbackIndicator");

const unpairButton = document.getElementById("unpairButton");

async function unpairTabs() {
    const result = await chrome.storage.local.get("pairing");
    const pairing = result.pairing;

    if (pairing?.musicTabId) {
        try {
            await chrome.tabs.sendMessage(pairing.musicTabId, {
                type: "MUSIC_COMMAND",
                action: "RESUME",
                delay: 0
            });
        } catch (error) {
            console.log("AutoDJ: Music controller unavailable.");
        }
    }

    await chrome.storage.local.remove([
        "pairing",
        "tutorialState"
    ]);

    await chrome.storage.local.set({
        lastNotice: "Tabs successfully disconnected."
    });

    tutorialSelect.value = "";
    musicSelect.value = "";

    updatePlayback("WAITING");
    setPairingStatus("Tabs successfully disconnected.");
    unpairButton.hidden = true;
}

unpairButton.addEventListener("click", unpairTabs);
let availableTabs = [];

function isYouTube(url) {
    return url?.startsWith("https://www.youtube.com/");
}

function isMusicTab(url) {
    return (
        url?.startsWith("https://www.youtube.com/") ||
        url?.startsWith("https://music.youtube.com/") ||
        url?.startsWith("https://open.spotify.com/")
    );
}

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

function setPairingStatus(message, connected = false) {
    statusText.textContent = message;
    pairingStatus.classList.toggle("connected", connected);
}

function updatePlayback(state) {
    const displayNames = {
        PLAYING: "PLAYING",
        PAUSED: "PAUSED",
        BUFFERING: "BUFFERING",
        ENDED: "ENDED",
        CONNECTING: "CONNECTING",
        DISCONNECTED: "DISCONNECTED",
        ERROR: "ERROR"
    };

    playbackState.textContent = displayNames[state] || "WAITING";

    playbackIndicator.classList.toggle(
        "active",
        state === "PLAYING" || state === "BUFFERING"
    );
}

async function loadTabs() {
    const tabs = await chrome.tabs.query({});

    availableTabs = tabs.filter(tab => isMusicTab(tab.url));

    tutorialSelect.innerHTML =
        '<option value="">Select YouTube tutorial</option>';

    musicSelect.innerHTML =
        '<option value="">Select music tab</option>';

    availableTabs.forEach(tab => {
        if (isYouTube(tab.url)) {
            const option = document.createElement("option");
            option.value = tab.id;
            option.textContent = tab.title || "YouTube tutorial";
            tutorialSelect.appendChild(option);
        }

        const musicOption = document.createElement("option");
        musicOption.value = tab.id;
        musicOption.textContent = tab.title || "Music tab";
        musicSelect.appendChild(musicOption);
    });

    await loadSavedData();
}

async function loadSavedData() {
    const result = await chrome.storage.local.get([
        "pairing",
        "tutorialState",
        "resumeDelay",
        "lastNotice"
    ]);

    const pairing = result.pairing;

    delaySelect.value = String(result.resumeDelay ?? 2000);

    if (!pairing) {
        unpairButton.hidden = true;
        setPairingStatus(
            result.lastNotice || "No tabs connected yet."
        );

        updatePlayback("WAITING");
        return;
    }
    unpairButton.hidden = false;
    const tutorial = availableTabs.find(
        tab => tab.id === pairing.tutorialTabId
    );

    const music = availableTabs.find(
        tab => tab.id === pairing.musicTabId
    );

    tutorialSelect.value = tutorial
        ? String(tutorial.id)
        : "";

    musicSelect.value = music
        ? String(music.id)
        : "";

    if (!tutorial || !music) {
        setPairingStatus("A paired tab is disconnected.");
        updatePlayback("DISCONNECTED");
        return;
    }

    setPairingStatus(
        `Connected: ${tutorial.title} → ${music.title}`,
        true
    );

    updatePlayback(result.tutorialState || "CONNECTING");
}

async function pairTabs() {
    const tutorialId = Number(tutorialSelect.value);
    const musicId = Number(musicSelect.value);

    if (!tutorialSelect.value || !musicSelect.value) {
        setPairingStatus("Select both tabs first.");
        return;
    }

    if (tutorialId === musicId) {
        setPairingStatus("Choose two different tabs.");
        return;
    }

    const tutorial = availableTabs.find(
        tab => tab.id === tutorialId
    );

    const music = availableTabs.find(
        tab => tab.id === musicId
    );

    if (!tutorial || !music || !isYouTube(tutorial.url)) {
        setPairingStatus("Select a valid YouTube tutorial.");
        return;
    }

    const pairing = {
        tutorialTabId: tutorialId,
        musicTabId: musicId,
        tutorialConnected: true,
        active: true
    };

    await chrome.storage.local.set({
        pairing,
        tutorialState: "CONNECTING",
        lastNotice: ""
    });

    try {
        await chrome.scripting.executeScript({
            target: { tabId: tutorialId },
            files: ["content/tutorial.js"]
        });

        const musicFiles = getMusicControllerFiles(music.url);
        if (!musicFiles) {
            throw new Error("This music tab is no longer supported.");
        }

        await chrome.scripting.executeScript({
            target: { tabId: musicId },
            files: musicFiles
        });

        setPairingStatus(
            `Connected: ${tutorial.title} → ${music.title}`,
            true
        );

        updatePlayback("CONNECTING");

    } catch (error) {
        setPairingStatus(
            "Pairing saved, but a controller could not start."
        );

        console.error("AutoDJ injection error:", error);
    }
}

async function saveResumeDelay() {
    const delay = Number(delaySelect.value);

    await chrome.storage.local.set({
        resumeDelay: delay
    });

    console.log(
        `AutoDJ: Resume delay set to ${delay / 1000} seconds`
    );
}

pairButton.addEventListener("click", pairTabs);
delaySelect.addEventListener("change", saveResumeDelay);

chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;

    if (changes.tutorialState) {
        updatePlayback(changes.tutorialState.newValue);
    }

    if (changes.pairing || changes.lastNotice) {
        loadSavedData();
    }

    if (changes.resumeDelay) {
        delaySelect.value = String(changes.resumeDelay.newValue);
    }
});

async function initialize() {
    const result = await chrome.storage.local.get("resumeDelay");

    if (result.resumeDelay === undefined) {
        await chrome.storage.local.set({
            resumeDelay: 2000
        });
    }

    await loadTabs();
}

initialize();
