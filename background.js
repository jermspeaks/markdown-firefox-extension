// Function to clean the URL by removing query parameters like `utm`
function cleanURL(url) {
  try {
    let urlObj = new URL(url);
    let searchParams = urlObj.searchParams;

    // Parameters to remove
    const paramsToRemove = [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
    ];

    // Remove specified search parameters
    paramsToRemove.forEach((param) => searchParams.delete(param));

    // Reconstruct the URL without the removed parameters
    urlObj.search = searchParams.toString();

    return urlObj.toString();
  } catch (error) {
    console.error("Error cleaning the URL:", error);
    return url; // Return the original URL if there's an error
  }
}

// Listen for the command from the shortcut
browser.commands.onCommand.addListener(async function (command) {
  console.log("Command received:", command);
  if (command === "copy-markdown-link") {
    let tabs = await browser.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];
    
    // Check if we can access this tab (some special pages like about: are restricted)
    if (tab.url.startsWith('about:') || tab.url.startsWith('moz-extension://')) {
      console.log('Cannot access special browser pages');
      return;
    }
    
    try {
      // Try to send message to existing content script
      await browser.tabs.sendMessage(tab.id, { action: "copyMarkdownLink" });
    } catch (e) {
      console.log('Content script not ready, injecting...');
      
      // Fallback: inject content script and then send message
      try {
        await browser.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['contentScript.js']
        });
        
        // Wait a moment for the script to initialize, then send the message
        setTimeout(async () => {
          try {
            await browser.tabs.sendMessage(tab.id, { action: "copyMarkdownLink" });
          } catch (err) {
            console.error('Failed to send message after injection:', err);
          }
        }, 100);
      } catch (err) {
        console.error('Failed to inject content script:', err);
      }
    }
  }
});

// Listen for messages from the content script
browser.runtime.onMessage.addListener(function (request, sender, sendResponse) {
  if (request.action === "cleanURL") {
    // Call cleanURL and return the cleaned URL to the sender
    sendResponse({ cleanedUrl: cleanURL(request.url) });
  }
});

browser.action.onClicked.addListener((tab) => {
  browser.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["contentScript.js"],
  });
});