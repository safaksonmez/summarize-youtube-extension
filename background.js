chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== "YT_SUMMARY_GET_PLAYER_DATA") {
    return;
  }

  (async () => {
    try {
      if (!sender.tab || typeof sender.tab.id !== "number") {
        sendResponse({
          ok: false,
          error: "Missing sender tab."
        });
        return;
      }

      const result = await chrome.scripting.executeScript({
        target: { tabId: sender.tab.id },
        world: "MAIN",
        func: () => {
          const getPlayerResponse = () => {
            const moviePlayer = document.getElementById("movie_player");

            if (moviePlayer && typeof moviePlayer.getPlayerResponse === "function") {
              try {
                return moviePlayer.getPlayerResponse();
              } catch (error) {
              }
            }

            if (window.ytInitialPlayerResponse) {
              return window.ytInitialPlayerResponse;
            }

            const rawPlayerResponse =
              window.ytplayer &&
              window.ytplayer.config &&
              window.ytplayer.config.args &&
              window.ytplayer.config.args.player_response;

            if (typeof rawPlayerResponse === "string") {
              try {
                return JSON.parse(rawPlayerResponse);
              } catch (error) {
              }
            }

            return null;
          };

          const playerResponse = getPlayerResponse();
          const titleFromPage = document.title.replace(/\s*-\s*YouTube\s*$/, "").trim();
          const title =
            (playerResponse &&
              playerResponse.videoDetails &&
              typeof playerResponse.videoDetails.title === "string" &&
              playerResponse.videoDetails.title) ||
            titleFromPage;
          const captionTracks =
            playerResponse &&
            playerResponse.captions &&
            playerResponse.captions.playerCaptionsTracklistRenderer &&
            Array.isArray(playerResponse.captions.playerCaptionsTracklistRenderer.captionTracks)
              ? playerResponse.captions.playerCaptionsTracklistRenderer.captionTracks
              : [];

          return {
            title,
            captionTracks
          };
        }
      });

      const playerData = result && result[0] ? result[0].result : null;

      if (!playerData) {
        sendResponse({
          ok: false,
          error: "Player data was unavailable."
        });
        return;
      }

      sendResponse({
        ok: true,
        title: typeof playerData.title === "string" ? playerData.title : "",
        captionTracks: Array.isArray(playerData.captionTracks) ? playerData.captionTracks : []
      });
    } catch (error) {
      sendResponse({
        ok: false,
        error: error instanceof Error ? error.message : "Failed to read player data."
      });
    }
  })();

  return true;
});
