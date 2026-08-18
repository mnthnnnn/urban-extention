try {
  chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: true }).catch(() => {});
  chrome.action?.onClicked?.addListener((tab) => {
    if (chrome.sidePanel?.open && tab?.windowId) {
      chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
    }
  });
} catch (_) {}

importScripts("ultrax-native-background-router.js");
importScripts("ultrax-license-dev-mode.js");
importScripts("ultrax-sidebar-bridge.js");
importScripts("background.js");
