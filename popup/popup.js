
const tabsList = document.getElementById("tabsList");

async function loadTabs() {

    const tabs = await chrome.tabs.query({});

    tabsList.innerHTML = "";

    const supportedTabs = tabs.filter(tab => {
        return (
            tab.url?.startsWith("https://www.youtube.com/") ||
            tab.url?.startsWith("https://music.youtube.com/") ||
            tab.url?.startsWith("https://open.spotify.com/")
        );
    });

    if (supportedTabs.length === 0) {
        tabsList.innerHTML = "<p>No supported music or video tabs found.</p>";
        return;
    }

    supportedTabs.forEach(tab => {

        const tabElement = document.createElement("div");

        tabElement.className = "tab-item";

        tabElement.innerHTML = `
            <div class="tab-title">
                ${escapeHTML(tab.title || "Untitled tab")}
            </div>

            <div class="tab-url">
                ${escapeHTML(tab.url || "")}
            </div>
        `;

        tabsList.appendChild(tabElement);

    });
}

function escapeHTML(value) {
    return value.replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

loadTabs();
