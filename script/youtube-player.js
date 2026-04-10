export class YouTubePlayer {
  constructor(tvContentContainer) {
    this.tvContentContainer = tvContentContainer;
    this.youtubePlayer = null;
    this.youtubePlayerReady = false;

    // Ensure referrer policy is set properly
    this.ensureReferrerPolicy();
    
    this.initializeYouTubePlayer();
  }

  /**
   * Ensure proper referrer policy is set for YouTube compatibility
   * This fixes Error 153: Video player configuration error
   */
  ensureReferrerPolicy() {
    // Check if referrer meta tag already exists
    let referrerMeta = document.querySelector('meta[name="referrer"]');
    
    if (!referrerMeta) {
      // Create and add referrer meta tag if it doesn't exist
      referrerMeta = document.createElement('meta');
      referrerMeta.name = 'referrer';
      referrerMeta.content = 'strict-origin-when-cross-origin';
      document.head.insertBefore(referrerMeta, document.head.firstChild);
      console.log('Added referrer policy meta tag');
    } else if (referrerMeta.content === 'no-referrer') {
      // Fix problematic no-referrer policy
      referrerMeta.content = 'strict-origin-when-cross-origin';
      console.log('Updated referrer policy from no-referrer');
    }
  }

  initializeYouTubePlayer() {
    this.youtubeContainer = document.createElement("div");
    this.youtubeContainer.classList.add("youtube-container");
    this.youtubeContainer.id = "youtube-container";
    this.youtubeContainer.style.display = "none"; // Initially hidden
    this.tvContentContainer.appendChild(this.youtubeContainer);

    const playerDiv = document.createElement("div");
    playerDiv.id = "youtube-player";
    this.youtubeContainer.appendChild(playerDiv);

    // Use a Promise to handle the API readiness
    this.loadYouTubeAPI().then(() => {
      this.initYouTubePlayer();
    }).catch((error) => {
      console.error("Error loading YouTube IFrame API:", error);
    });
  }

  loadYouTubeAPI() {
    return new Promise((resolve, reject) => {
      // Check if the YT object is already present
      if (window.YT && window.YT.Player) {
        resolve();
      } else {
        // Check if the script is already being loaded
        if (document.getElementById("youtube-iframe-api")) {
          // If script is already loading, poll until it's ready
          const interval = setInterval(() => {
            if (window.YT && window.YT.Player) {
              clearInterval(interval);
              resolve();
            }
          }, 100);
        } else {
          // Load the YouTube IFrame API script with proper attributes
          const tag = document.createElement("script");
          tag.src = "https://www.youtube.com/iframe_api";
          tag.id = "youtube-iframe-api";
          tag.async = true;
          tag.defer = true;
          // Set referrerpolicy on the script tag itself
          tag.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
          
          const firstScriptTag = document.getElementsByTagName("script")[0];
          firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

          // Set up the API ready callback
          window.onYouTubeIframeAPIReady = () => {
            console.log("YouTube IFrame API ready");
            resolve();
          };
        }

        // Set a timeout to reject the promise if API fails to load
        setTimeout(() => {
          if (!window.YT || !window.YT.Player) {
            reject(new Error("YouTube IFrame API failed to load after 10 seconds."));
          }
        }, 10000); // 10 seconds timeout
      }
    });
  }

  initYouTubePlayer() {
    try {
      this.youtubePlayer = new YT.Player("youtube-player", {
        height: "100%",
        width: "100%",
        playerVars: {
          autoplay: 1,
          controls: 0,
          loop: 1,
          modestbranding: 1,
          rel: 0,
          iv_load_policy: 3,
          disablekb: 1,
          fs: 0,
          playsinline: 1,
          origin: window.location.origin,
          // Additional security parameters
          allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
        },
        events: {
          onReady: (event) => {
            this.youtubePlayerReady = true;
            console.log("YouTube player ready");
          },
          onStateChange: (event) => {
            console.log(`YouTube player state change: ${event.data}`);
            if (event.data === YT.PlayerState.ENDED) {
              try {
                const playlist = this.youtubePlayer?.getPlaylist?.();
                const hasPlaylist = Array.isArray(playlist) && playlist.length > 0;
                if (hasPlaylist) {
                  // If we're at the end of the playlist, restart from the first video
                  const idx = this.youtubePlayer.getPlaylistIndex();
                  if (idx >= playlist.length - 1) {
                    this.youtubePlayer.playVideoAt(0);
                  }
                  // Otherwise, do nothing and allow YouTube to auto-advance to the next video
                } else {
                  // No playlist: loop the single video
                  event.target.playVideo();
                }
              } catch (e) {
                console.error("Error handling ENDED state:", e);
                // Fallback to looping the video to avoid a stall
                try { event.target.playVideo(); } catch {}
              }
            }
          },
          onError: (event) => {
            console.error(`YouTube player error: ${event.data}`, event);
            // Handle specific error codes
            switch (event.data) {
              case 2:
                console.error("Invalid parameter in request.");
                break;
              case 5:
                console.error("The requested content cannot be played in an HTML5 player.");
                break;
              case 100:
                console.error("Video not found or removed.");
                break;
              case 101:
              case 150:
                console.error(
                  "Video playback not allowed by the video owner."
                );
                break;
              case 153:
                console.error(
                  "Error 153: Video player configuration error. This is usually caused by referrer policy issues. " +
                  "Ensure the page has the correct referrer policy set."
                );
                // Attempt recovery by retrying with a slight delay
                setTimeout(() => {
                  try {
                    if (this.youtubePlayer && this.youtubePlayerReady) {
                      this.youtubePlayer.playVideo();
                      console.log("Attempted to recover from Error 153");
                    }
                  } catch (retryError) {
                    console.error("Recovery attempt failed:", retryError);
                  }
                }, 1000);
                break;
              default:
                console.error("An unknown error occurred.");
            }
            // Additional error handling or fallback can be added here
          },
        },
      });
    } catch (error) {
      console.error("Error initializing YouTube player:", error);
    }
  }

  updateYouTubePlayer(videoId, isPlaylist = false, isLive = false) {
    if (!this.youtubePlayerReady) {
      console.error("YouTube player not ready, cannot update");
      return;
    }

    this.youtubeContainer.style.display = "block"; // Show the YouTube container

    try {
      const currentVideoData = this.youtubePlayer.getVideoData();
      const currentVideoId = currentVideoData.video_id || "";
      const currentPlaylistId = currentVideoData.list || "";

      console.log(
        `Current video ID: ${currentVideoId}, New video ID: ${videoId}`
      );

      if (isPlaylist) {
        if (currentPlaylistId === videoId) {
          console.log(
            "The same playlist is already playing, no need to reload."
          );
          this.youtubePlayer.playVideo(); // Resume playing if the playlist is the same
        } else {
          this.youtubePlayer.loadPlaylist({
            listType: "playlist",
            list: videoId,
            index: 0,
            startSeconds: 0,
            suggestedQuality: "default",
          });
        }
      } else if (isLive) {
        if (currentVideoId === videoId) {
          console.log(
            "The same live video is already playing, no need to reload."
          );
          this.youtubePlayer.playVideo(); // Resume playing if the live video is the same
        } else {
          this.youtubePlayer.loadVideoById({ videoId });
        }
      } else if (currentVideoId === videoId) {
        console.log("The same video is already playing, no need to reload.");
        this.youtubePlayer.playVideo(); // Resume playing if the video is the same
      } else {
        this.youtubePlayer.loadVideoById({ videoId });
      }
    } catch (error) {
      console.error("Error updating YouTube player:", error);
    }
  }

  setContentFitMode(mode) {
    if (mode === "cover") {
      this.youtubeContainer.style.left = "-15%";
      this.youtubeContainer.style.width = "130%";
    } else {
      this.youtubeContainer.style.left = "0";
      this.youtubeContainer.style.width = "100%";
    }
  }

  hideYouTubePlayer() {
    if (this.youtubeContainer) {
      this.youtubeContainer.style.display = "none"; // Hide the YouTube container
    }
    if (this.youtubePlayerReady && this.youtubePlayer) {
      console.log("Pausing YouTube player");
      try {
        this.youtubePlayer.pauseVideo();
      } catch (error) {
        console.error("Error pausing YouTube player:", error);
      }
    }
  }

  getPlayerState() {
    if (this.youtubePlayer) {
      try {
        return this.youtubePlayer.getPlayerState();
      } catch (error) {
        console.error("Error getting player state:", error);
        return -1;
      }
    }
    return -1; // Player state is not available
  }

  setVolume(volume) {
    if (this.youtubePlayer && typeof this.youtubePlayer.setVolume === 'function') {
      try {
        this.youtubePlayer.setVolume(volume);
      } catch (error) {
        console.error("Error setting volume:", error);
      }
    }
  }

  playVideo() {
    if (this.youtubePlayer) {
      try {
        this.youtubePlayer.playVideo();
      } catch (error) {
        console.error("Error playing video:", error);
      }
    }
  }

  pauseVideo() {
    if (this.youtubePlayer) {
      try {
        this.youtubePlayer.pauseVideo();
      } catch (error) {
        console.error("Error pausing video:", error);
      }
    }
  }
}
