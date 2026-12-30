const tutorialSelect = document.getElementById("tutorialTab");
const musicSelect = document.getElementById("musicTab");

const pairButton = document.getElementById("pairButton");
const unpairButton = document.getElementById("unpairButton");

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

  availableTabs = tabs.filter((tab) => isMusicTab(tab.url));

  tutorialSelect.innerHTML = '<option value="">Select tutorial tab</option>';

  musicSelect.innerHTML = '<option value="">Select music tab</option>';

  tabsList.innerHTML = "";

  availableTabs.forEach((tab) => {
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

  await loadSavedPairing();
}

async function loadSavedPairing() {
  const result = await chrome.storage.local.get(["pairing", "lastNotice"]);

  const pairing = result.pairing;

  if (!pairing) {
    pairingStatus.textContent = result.lastNotice || "No tabs paired yet.";

    unpairButton.hidden = true;

    return;
  }

  const tutorial = availableTabs.find(
    (tab) => tab.id === pairing.tutorialTabId,
  );

  const music = availableTabs.find((tab) => tab.id === pairing.musicTabId);

  tutorialSelect.value = tutorial ? String(tutorial.id) : "";
  musicSelect.value = music ? String(music.id) : "";

  const tutorialName = tutorial?.title || "Tutorial tab disconnected";
  const musicName = music?.title || "Music tab disconnected";

  pairingStatus.textContent = `Tutorial: ${tutorialName} | Music: ${musicName}`;

  if (!tutorial || !music || !pairing.tutorialConnected) {
    pairingStatus.textContent += " | Connection needs attention";
  } else {
    pairingStatus.textContent += " | Paired successfully";
  }

  unpairButton.hidden = false;
}

async function pairTabs() {
  const tutorialId = Number(tutorialSelect.value);
  const musicId = Number(musicSelect.value);

  if (!tutorialSelect.value || !musicSelect.value) {
    pairingStatus.textContent = "Please select both tabs first.";

    return;
  }

  if (tutorialId === musicId) {
    pairingStatus.textContent = "Tutorial and music tabs cannot be the same.";

    return;
  }

  const tutorial = availableTabs.find((tab) => tab.id === tutorialId);

  const music = availableTabs.find((tab) => tab.id === musicId);

  if (!tutorial || !music || !isYouTube(tutorial.url)) {
    pairingStatus.textContent = "Please select a valid YouTube tutorial tab.";

    return;
  }

  const pairing = {
    tutorialTabId: tutorialId,
    musicTabId: musicId,
    tutorialConnected: true,
    active: true,
  };

  await chrome.storage.local.set({
    pairing,
    tutorialState: "CONNECTING",
    lastNotice: "",
  });

  try {
    // Inject the tutorial detector.
    await chrome.scripting.executeScript({
      target: { tabId: tutorialId },
      files: ["content/tutorial.js"],
    });

    // Inject the music controller.
    await chrome.scripting.executeScript({
      target: { tabId: musicId },
      files: ["content/music.js"],
    });

    pairingStatus.textContent = `Successfully paired: ${tutorial.title} → ${music.title}`;
  } catch (error) {
    pairingStatus.textContent =
      "Pairing saved, but a controller could not start.";

    console.error("AutoDJ injection error:", error);
    return;
  }

  pairingStatus.textContent = `Successfully paired: ${tutorial.title} → ${music.title}`;

  unpairButton.hidden = false;
}

async function unpairTabs() {
  await chrome.storage.local.remove("pairing");

  await chrome.storage.local.set({
    lastNotice: "Tabs successfully unpaired.",
  });

  tutorialSelect.value = "";
  musicSelect.value = "";

  pairingStatus.textContent = "Tabs successfully unpaired.";

  unpairButton.hidden = true;
}

pairButton.addEventListener("click", pairTabs);

unpairButton.addEventListener("click", unpairTabs);

loadTabs();
