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
        const modelEndpoint = "asl-dataset-p9yw8-ay3wr/1";
        const apiKey = "XwZroqwz7q0jK3TWLCin";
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
