// Create Caption Box
const captionBox = document.createElement("div");

captionBox.style.position = "fixed";
captionBox.style.bottom = "80px";
captionBox.style.left = "50%";
captionBox.style.transform = "translateX(-50%)";
captionBox.style.background = "rgba(0,0,0,0.7)";
captionBox.style.color = "white";
captionBox.style.padding = "12px 20px";
captionBox.style.borderRadius = "10px";
captionBox.style.fontSize = "20px";
captionBox.style.zIndex = "9999";
captionBox.style.pointerEvents = "none"; // Let clicks pass through
captionBox.style.transition = "all 0.3s ease";
captionBox.style.fontFamily = "Google Sans, Roboto, Arial, sans-serif";

captionBox.innerText = "Waiting for signs...";
document.body.appendChild(captionBox);

// Helper to update text
function updateCaption(text) {
    if (text) {
        captionBox.innerText = text;
        captionBox.style.display = "block";
    }
}

// --- TEXT TO SPEECH (TTS) ---
function speakText(text) {
    if (!text) return;
    // Use browser's native speech synthesis
    // Cancel previous utterance if overlapping? 
    // window.speechSynthesis.cancel(); 

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
}

// --- TEXT TO SIGN (Floating Frame) ---
// --- DRAGGABLE WIDGET CONTAINER ---
const widgetContainer = document.createElement("div");
widgetContainer.style.position = "fixed";
widgetContainer.style.top = "100px";
widgetContainer.style.right = "20px";
widgetContainer.style.width = "350px"; // Default
widgetContainer.style.height = "350px"; // Fixed height
widgetContainer.style.zIndex = "10000";
widgetContainer.style.display = "flex";
widgetContainer.style.flexDirection = "column";
widgetContainer.style.backgroundColor = "#0f172a"; // slate-900
widgetContainer.style.borderRadius = "16px"; // rounded-2xl
widgetContainer.style.boxShadow = "0 25px 50px -12px rgba(0, 0, 0, 0.5)"; // shadow-2xl
widgetContainer.style.border = "1px solid rgba(255, 255, 255, 0.1)";
widgetContainer.style.overflow = "hidden";
widgetContainer.style.transition = "width 0.3s ease, height 0.3s ease, opacity 0.3s ease";
widgetContainer.style.fontFamily = "Google Sans, Roboto, Arial, sans-serif";

// --- TOGGLE BUTTON ---
const toggleBtn = document.createElement("button");
toggleBtn.innerText = "Hide Sign App";
toggleBtn.style.position = "fixed";
toggleBtn.style.top = "60px";
toggleBtn.style.right = "20px";
toggleBtn.style.zIndex = "10001"; // Above the container
toggleBtn.style.padding = "8px 12px";
toggleBtn.style.backgroundColor = "#0f172a";
toggleBtn.style.color = "white";
toggleBtn.style.border = "1px solid rgba(255,255,255,0.1)";
toggleBtn.style.borderRadius = "8px";
toggleBtn.style.cursor = "pointer";
toggleBtn.style.fontFamily = "Google Sans, Roboto, Arial, sans-serif";
toggleBtn.style.fontSize = "12px";
toggleBtn.style.boxShadow = "0 4px 6px -1px rgba(0, 0, 0, 0.1)";

toggleBtn.onclick = () => {
    if (widgetContainer.style.display === "none") {
        widgetContainer.style.display = "flex";
        toggleBtn.innerText = "Hide Sign App";
    } else {
        widgetContainer.style.display = "none";
        toggleBtn.innerText = "Show Sign App";
    }
};
document.body.appendChild(toggleBtn);

// --- DRAGGABLE HANDLE ---
const dragHandle = document.createElement("div");
dragHandle.style.height = "24px";
dragHandle.style.width = "100%";
dragHandle.style.backgroundColor = "rgba(0, 0, 0, 0.2)"; // Subtle dark strip
dragHandle.style.cursor = "grab";
dragHandle.style.display = "flex";
dragHandle.style.justifyContent = "center";
dragHandle.style.alignItems = "center";
dragHandle.style.flexShrink = "0"; // Don't shrink

// Handle Indicator
const handleBar = document.createElement("div");
handleBar.style.width = "40px";
handleBar.style.height = "4px";
handleBar.style.backgroundColor = "rgba(255, 255, 255, 0.2)";
handleBar.style.borderRadius = "2px";
dragHandle.appendChild(handleBar);

widgetContainer.appendChild(dragHandle);

// --- CONTENT IFRAME ---
const widgetIframe = document.createElement("iframe");
widgetIframe.src = "https://warm-granita-139ca3.netlify.app/";
widgetIframe.style.width = "100%";
widgetIframe.style.flex = "1"; // Fill remaining height
widgetIframe.style.border = "none";
widgetIframe.style.background = "white"; // Ensure clean background
widgetContainer.appendChild(widgetIframe);

document.body.appendChild(widgetContainer);

// --- DRAG LOGIC ---
let isDragging = false;
let startX, startY, initialLeft, initialTop;

dragHandle.onmousedown = (e) => {
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    initialLeft = widgetContainer.offsetLeft;
    initialTop = widgetContainer.offsetTop;
    dragHandle.style.cursor = "grabbing";

    // Prevent text selection during drag
    document.body.style.userSelect = "none";

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
};

function onMouseMove(e) {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    // Unset 'right' so 'left' takes precedence comfortably
    widgetContainer.style.right = "auto";
    widgetContainer.style.left = `${initialLeft + dx}px`;
    widgetContainer.style.top = `${initialTop + dy}px`;
}

function onMouseUp() {
    isDragging = false;
    dragHandle.style.cursor = "grab";
    document.body.style.userSelect = ""; // Restore selection
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('mouseup', onMouseUp);
}


// --- STATE FOR ACTIONS ---
let lastProcessedText = "";
let lastProcessedTime = 0;
const ACTION_COOLDOWN = 3000; // Only repeat action after 3 sec if detected again

function handleActions(text) {
    if (!text) return;

    // Prevent spamming the same word
    const now = Date.now();
    if (text === lastProcessedText && (now - lastProcessedTime < ACTION_COOLDOWN)) {
        return;
    }

    lastProcessedText = text;
    lastProcessedTime = now;

    // Perform Actions
    speakText(text);
    sendToChat(text);
}

// --- AUTO SEND TO CHAT ---
// --- AUTO SEND TO CHAT ---
function sendToChat(text) {
    try {
        console.log("Attempting to send to chat:", text);

        // 1. Find the Text Area (Google Meet & Webex support)
        const textarea = document.querySelector(
            'textarea[name="chatTextInput"],' + // Google Meet
            'textarea[aria-label*="Send a message"],' + // Google Meet Generic
            'div[role="textbox"][aria-label*="message"],' + // Common Webex/Teams
            'div[data-testid="chat-input-text-area"],' + // Some Webex versions
            'div[contenteditable="true"][role="textbox"]' // Generic Fallback
        );

        if (!textarea) {
            console.warn("Chat sending skipped: Chat window not found/open.");
            return;
        }

        // 2. Simulate Typing (Robust for React/Angular)
        textarea.focus();

        // Method A: execCommand (Legacy but reliable)
        const success = document.execCommand('insertText', false, text);

        // Method B: Direct manipulation if A fails
        if (!success) {
            if (textarea.tagName === 'TEXTAREA' || textarea.tagName === 'INPUT') {
                const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
                nativeInputValueSetter.call(textarea, text);
            } else {
                textarea.innerText = text; // contenteditable
            }

            // Dispatch input events
            textarea.dispatchEvent(new Event('input', { bubbles: true }));
            textarea.dispatchEvent(new Event('change', { bubbles: true }));
        }

        // 3. Trigger Send (Try 'Enter' key first, then Button)
        setTimeout(() => {
            // Webex often sends on Enter
            const enterEvent = new KeyboardEvent('keydown', {
                bubbles: true, cancelable: true, keyCode: 13, key: 'Enter', code: 'Enter'
            });
            textarea.dispatchEvent(enterEvent);

            // Google Meet & others often valid Send Button
            const sendButton = document.querySelector(
                'button[aria-label*="Send"],' +
                'div[role="button"][aria-label*="Send"],' +
                'button[data-testid="chat-send-button"]' // Webex specific
            );

            if (sendButton) {
                if (!sendButton.disabled && sendButton.getAttribute('aria-disabled') !== 'true') {
                    sendButton.click();
                    console.log("Clicked Send button.");
                } else {
                    console.log("Send button found but disabled.");
                }
            } else {
                console.log("No send button found, relying on Enter key.");
            }
        }, 100);

    } catch (e) {
        console.error("Auto-Send failed:", e);
    }
}

// Processing Loop
const INTERVAL_MS = 1000; // Adjust as needed
let isProcessing = false;

async function captureAndPredict() {
    if (isProcessing) return;
    isProcessing = true;

    try {
        // Find the largest video element (assumed to be the active speaker or self)
        const videos = Array.from(document.querySelectorAll("video"));
        if (videos.length === 0) {
            // console.log("No video found");
            return;
        }

        // Sort by visible area
        const largestVideo = videos.reduce((prev, current) => {
            const prevRect = prev.getBoundingClientRect();
            const currRect = current.getBoundingClientRect();
            const prevArea = prevRect.width * prevRect.height;
            const currArea = currRect.width * currRect.height;
            return currArea > prevArea ? current : prev;
        });

        if (largestVideo.paused || largestVideo.ended) {
            return;
        }

        // Draw to canvas
        const canvas = document.createElement("canvas");
        canvas.width = 640; // Resize for speed
        canvas.height = 480;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(largestVideo, 0, 0, canvas.width, canvas.height);

        // Get Base64
        const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
        const base64Image = dataUrl.split(",")[1];

        // Send to local server
        // Send to Roboflow Hosted Inference API
        const modelEndpoint = "asl-dataset-p9yw8-6kr2e/1";
        const apiKey = "d5oPu9yzIlN4HgpODhSw";
        const uploadURL = `https://detect.roboflow.com/${modelEndpoint}?api_key=${apiKey}`;

        const response = await fetch(uploadURL, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: base64Image
        });

        if (response.ok) {
            const data = await response.json();
            // Roboflow returns predictions array
            if (data.predictions && data.predictions.length > 0) {
                // Get best prediction
                const bestPrediction = data.predictions.reduce((prev, current) =>
                    (prev.confidence > current.confidence) ? prev : current
                );

                // Optional confidence threshold can be added here, e.g. > 0.4
                if (bestPrediction.confidence > 0.4) {
                    updateCaption(bestPrediction.class);
                    handleActions(bestPrediction.class);
                }
            }
        }

    } catch (err) {
        // console.error("Capture/Predict Error:", err);
    } finally {
        isProcessing = false;
    }
}

// Start loop
setInterval(captureAndPredict, INTERVAL_MS);

console.log("Sign Language Caption Extension Loaded");
