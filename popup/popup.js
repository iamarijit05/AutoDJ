
const tutorialSelect = document.getElementById("tutorialTab");
const musicSelect = document.getElementById("musicTab");
const pairButton = document.getElementById("pairButton");

const tabsList = document.getElementById("tabsList");
const pairingStatus = document.getElementById("pairingStatus");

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

async function loadTabs() {

    const tabs = await chrome.tabs.query({});

    availableTabs = tabs.filter(tab => isMusicTab(tab.url));

    tutorialSelect.innerHTML =
        '<option value="">Select tutorial tab</option>';

    musicSelect.innerHTML =
        '<option value="">Select music tab</option>';

    tabsList.innerHTML = "";

    availableTabs.forEach(tab => {

        if (isYouTube(tab.url)) {

            const option = document.createElement("option");

            option.value = tab.id;
            option.textContent = tab.title || "YouTube tab";

            tutorialSelect.appendChild(option);
        }

        const musicOption = document.createElement("option");

        musicOption.value = tab.id;
        musicOption.textContent = tab.title || "Untitled tab";

        musicSelect.appendChild(musicOption);

        const tabElement = document.createElement("div");

        tabElement.className = "tab-item";

        const title = document.createElement("div");
        title.className = "tab-title";
        title.textContent = tab.title || "Untitled tab";

        const url = document.createElement("div");
        url.className = "tab-url";
        url.textContent = tab.url || "";

        tabElement.append(title, url);
        tabsList.appendChild(tabElement);

    });

}

async function pairTabs() {

    const tutorialId = Number(tutorialSelect.value);
    const musicId = Number(musicSelect.value);

    if (!tutorialSelect.value || !musicSelect.value) {

        pairingStatus.textContent =
            "Please select both tabs first.";

        return;
    }

    if (tutorialId === musicId) {

        pairingStatus.textContent =
            "Tutorial and music tabs cannot be the same.";

        return;
    }

    const tutorial = availableTabs.find(
        tab => tab.id === tutorialId
    );

    const music = availableTabs.find(
        tab => tab.id === musicId
    );

    if (!tutorial || !music) {

        pairingStatus.textContent =
            "Selected tabs are no longer available.";

        return;
    }

    if (!isYouTube(tutorial.url)) {

        pairingStatus.textContent =
            "Please select a YouTube tutorial tab.";

        return;
    }

    const pairing = {
        tutorialTabId: tutorialId,
        musicTabId: musicId,
        active: true
    };

    await chrome.storage.local.set({ pairing });

    pairingStatus.textContent =
        "Successfully paired: " +
        tutorial.title + " → " + music.title;

}

pairButton.addEventListener("click", pairTabs);

loadTabs();
