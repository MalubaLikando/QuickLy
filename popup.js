const toggleButton = document.getElementById("toggle-button");
const stateText = document.getElementById("state-text");
const stateDot = document.getElementById("state-dot");
const notice = document.getElementById("notice");

let isBusy = false;
let isUnavailable = false;

init();

toggleButton.addEventListener("click", async () => {
  if (isUnavailable || isBusy) {
    return;
  }

  setBusy(true);
  setNotice("");

  try {
    const tab = await getActiveTab();
    if (!tab.id || !tab.url || isRestrictedTab(tab.url)) {
      isUnavailable = true;
      paintUnavailable();
      return;
    }

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"]
    });

    const enabled = await getHoverState(tab.id);
    isUnavailable = false;
    paintState(enabled);
  } catch (error) {
    setNotice(error.message || "Could not toggle hover mode.");
  } finally {
    setBusy(false);
  }
});

async function init() {
  setBusy(true);

  try {
    const tab = await getActiveTab();
    if (!tab.id || !tab.url || isRestrictedTab(tab.url)) {
      isUnavailable = true;
      paintUnavailable();
      return;
    }

    const enabled = await getHoverState(tab.id);
    isUnavailable = false;
    paintState(enabled);
  } catch {
    isUnavailable = true;
    paintUnavailable();
  } finally {
    setBusy(false);
  }
}

function setBusy(nextBusy) {
  isBusy = nextBusy;
  toggleButton.disabled = isBusy || isUnavailable;

  if (isBusy) {
    toggleButton.textContent = "Working...";
  }
}

function setNotice(text) {
  notice.textContent = text;
}

function paintUnavailable() {
  stateDot.className = "state-dot off";
  stateText.textContent = "Unavailable on this tab";
  toggleButton.textContent = "Open a Website Tab";
  toggleButton.disabled = true;
}

function paintState(isEnabled) {
  stateDot.className = `state-dot ${isEnabled ? "on" : "off"}`;
  stateText.textContent = isEnabled ? "Hover mode is on" : "Hover mode is off";
  toggleButton.textContent = isEnabled ? "Disable Hover Mode" : "Enable Hover Mode";
  toggleButton.disabled = isBusy || isUnavailable;
}

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0] || null;
}

function isRestrictedTab(url) {
  return /^(chrome|edge|about|brave):\/\//.test(url);
}

async function getHoverState(tabId) {
  const [result] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => Boolean(window.__quickDictionaryHoverCleanup)
  });

  return Boolean(result?.result);
}
