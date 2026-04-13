const DEFAULT_PROMPT =
  "Summarize this YouTube video in concise bullet points and extract the most actionable insights.";

const STATUS_LOADING = "Loading...";
const STATUS_FOUND = "Transcript found";
const STATUS_EMPTY = "No transcript available";
const STATUS_ERROR = "Extraction failed";

let promptTextarea;
let transcriptTextarea;
let statusElement;
let copyButton;
let openButton;

let currentTitle = "";
let currentTranscript = "";

document.addEventListener("DOMContentLoaded", init);

async function init() {
  promptTextarea = document.getElementById("prompt");
  transcriptTextarea = document.getElementById("transcript");
  statusElement = document.getElementById("status");
  copyButton = document.getElementById("copyButton");
  openButton = document.getElementById("openButton");

  copyButton.addEventListener("click", handleCopyTranscript);
  openButton.addEventListener("click", handleOpenInChatGPT);
  promptTextarea.addEventListener("input", handlePromptInput);

  const storedPrompt = await loadStoredPrompt();
  promptTextarea.value = storedPrompt;

  await loadTranscript();
}

async function loadStoredPrompt() {
  const result = await chrome.storage.local.get("promptText");

  if (typeof result.promptText === "string") {
    return result.promptText;
  }

  return DEFAULT_PROMPT;
}

async function handlePromptInput() {
  await chrome.storage.local.set({
    promptText: promptTextarea.value
  });
}

async function loadTranscript() {
  setStatus(STATUS_LOADING, "loading");
  setTranscriptState("", "", false);

  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true
    });

    if (!tab || typeof tab.id !== "number") {
      setStatus(STATUS_EMPTY, "empty");
      return;
    }

    const response = await requestTranscriptFromTab(tab.id);

    if (!response || typeof response.status !== "string") {
      setStatus(STATUS_ERROR, "error");
      return;
    }

    if (response.status === "FOUND") {
      setTranscriptState(response.title || "", response.transcript || "", true);
      setStatus(STATUS_FOUND, "found");
      return;
    }

    if (response.status === "NO_TRANSCRIPT") {
      setTranscriptState(response.title || "", "", false);
      setStatus(STATUS_EMPTY, "empty");
      return;
    }

    setTranscriptState(response.title || "", "", false);
    setStatus(STATUS_ERROR, "error");
  } catch (error) {
    console.error("Transcript load failed:", error);
    setTranscriptState("", "", false);
    setStatus(STATUS_ERROR, "error");
  }
}

async function requestTranscriptFromTab(tabId) {
  try {
    return await chrome.tabs.sendMessage(tabId, {
      type: "YT_SUMMARY_EXTRACT"
    });
  } catch (error) {
    if (!isMissingReceiverError(error)) {
      throw error;
    }
  }

  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["content.js"]
    });
  } catch (error) {
    return {
      status: "NO_TRANSCRIPT"
    };
  }

  return chrome.tabs.sendMessage(tabId, {
    type: "YT_SUMMARY_EXTRACT"
  });
}

function isMissingReceiverError(error) {
  return Boolean(
    error &&
      typeof error.message === "string" &&
      error.message.includes("Receiving end does not exist")
  );
}

function setTranscriptState(title, transcript, hasTranscript) {
  currentTitle = title;
  currentTranscript = transcript;
  transcriptTextarea.value = transcript;
  copyButton.disabled = !hasTranscript;
  openButton.disabled = !hasTranscript;
}

function setStatus(text, stateClass) {
  statusElement.textContent = text;
  statusElement.className = "status";

  if (stateClass) {
    statusElement.classList.add(stateClass);
  }
}

async function handleCopyTranscript() {
  if (!currentTranscript) {
    return;
  }

  try {
    await copyText(currentTranscript);
  } catch (error) {
    console.error("Clipboard copy failed:", error);
  }
}

async function handleOpenInChatGPT() {
  if (!currentTranscript) {
    return;
  }

  const payload = buildPayload(
    promptTextarea.value.trim(),
    currentTitle,
    currentTranscript
  );

  try {
    await copyText(payload);
  } catch (error) {
    console.error("Payload copy failed:", error);
  }

  await chrome.tabs.create({
    url: "https://chatgpt.com/?q=" + encodeURIComponent(payload)
  });
}

function buildPayload(prompt, title, transcript) {
  return `${prompt}\n\nVideo title: ${title}\n\nTranscript:\n${transcript}`;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch (error) {
    const helperTextarea = document.createElement("textarea");
    helperTextarea.value = text;
    helperTextarea.setAttribute("readonly", "");
    helperTextarea.style.position = "fixed";
    helperTextarea.style.opacity = "0";
    helperTextarea.style.pointerEvents = "none";

    document.body.appendChild(helperTextarea);
    helperTextarea.focus();
    helperTextarea.select();
    helperTextarea.setSelectionRange(0, helperTextarea.value.length);

    let copied = false;

    try {
      copied = document.execCommand("copy");
    } finally {
      document.body.removeChild(helperTextarea);
    }

    if (!copied) {
      throw error;
    }
  }
}
