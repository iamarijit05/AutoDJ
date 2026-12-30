
console.log("AutoDJ background service worker started");

chrome.tabs.onRemoved.addListener(async (closedTabId) => {

    const result = await chrome.storage.local.get("pairing");

    const pairing = result.pairing;

    if (!pairing || !pairing.active) return;

    // Tutorial tab closed
    if (pairing.tutorialTabId === closedTabId) {

        pairing.tutorialConnected = false;

        await chrome.storage.local.set({
            pairing,
            lastNotice: "Tutorial tab was closed."
        });

        console.log("AutoDJ: Tutorial tab disconnected");

    }

    // Music tab closed
    else if (pairing.musicTabId === closedTabId) {

        await chrome.storage.local.remove("pairing");

        await chrome.storage.local.set({
            lastNotice: "Music tab was closed. Pairing stopped."
        });

        console.log("AutoDJ: Music tab closed. Pairing removed.");

    }

});
