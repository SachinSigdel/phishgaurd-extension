// Service worker — handles extension lifecycle
chrome.runtime.onInstalled.addListener(() => {
  console.log('PhishGuard installed!');
  chrome.storage.local.clear();
});