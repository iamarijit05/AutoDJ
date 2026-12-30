console.log("AutoDJ background service worker started");

async function injectTutorialScript(tabId) {
    try {
        const result = await chrome.storage.local.get("pairing");
        const pairing = result.pairing;

        if (
            !pairing ||
            !pairing.active ||
            pairing.tutorialTabId !== tabId
        ) {
            return;
        }

        await chrome.scripting.executeScript({
            target: { tabId },
            files: ["content/tutorial.js"]
        });

        console.log("AutoDJ: Tutorial detection injected");

    } catch (error) {
        console.log("AutoDJ injection error:", error.message);
    }
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (changeInfo.status === "complete") {
        injectTutorialScript(tabId);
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
        });
    }
});

chrome.tabs.onRemoved.addListener(async closedTabId => {

    const result = await chrome.storage.local.get("pairing");
    const pairing = result.pairing;

    if (!pairing || !pairing.active) return;

    if (pairing.tutorialTabId === closedTabId) {

        pairing.tutorialConnected = false;

        await chrome.storage.local.set({
            pairing,
            tutorialState: "DISCONNECTED",
            lastNotice: "Tutorial tab was closed."
        });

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