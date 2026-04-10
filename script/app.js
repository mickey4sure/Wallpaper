import { Clock } from "./clock.js";
import { Calendar } from "./calendar.js";
import { TVContentManager } from "./tv.js";
import { debounce, splitCSVStr, processMediaProperties } from "./utils.js";

document.addEventListener("DOMContentLoaded", async () => {
  console.log("Document ready, initializing...");
  // Ensure hidden by default until ready (in case of hot reloads)
  document.body.classList.remove("app-ready");
  const {
    calendarYearMonth,
    clockContainer,
    tvInfoOverlay,
    tvContentContainer,
    tvScreen,
    crtContainer,
    noiseCanvas,
    tvSwitch,
    switchInput,
    switchChannel,
    switchPlayState,
    switchChannelStaticSound,
    switchChannelSwitchSound,
  } = getDOMElements();

  console.log("DOM elements fetched");

  let tv_dict = {
    av: { state: true, content: ["default"] },
    music: { state: true, content: ["default"] },
    weather: { state: true, content: ["default", "map"] },
    video: { state: true, content: [""] },
    image: { state: true, content: [""] },
    youtube: { state: true, content: [] },
    gif: { state: true, content: [""] },
    game: { state: true, content: ["bangboo_jump"] },
  };

  let mediaContentTracker = {
    video: {
      url: [],
      dir: [],
    },
    image: {
      url: [],
      dir: [],
    },
    gif: {
      url: [],
      dir: [],
    },
  };

  let wallpaperSettings = {
    fps: 15,
    mediaintegration: false,
    isAudioVisual: true,
    musicVisualizerStyle: "gooeyWave",
    weather_api: "xxxxxxxxxxxxxxxxxxx", //8
    weather_latitude: 51.507351,
    weather_longitude: -0.127758,
    object_fit: "cover",
    master_volume: 0.3, // 0-1
    intro_volume: 0.5, // 0-1
    // weather_city: "Taipei"
    page_scale: 1.0,
    page_scale_disabled: true
  };

  console.log("Wallpaper Setting:", wallpaperSettings);

  const clock = new Clock(clockContainer);
  clock.start();
  console.log("Clock started");

  const calendar = new Calendar(
    calendarYearMonth,
    document.getElementById("calendar-header"),
    document.getElementById("calendar-grid")
  );
  calendar.start();
  console.log("Calendar started");

  // Initialize TV Content Manager
  let tvContentManager = null;

  let isFirstLoad = true; // Flag to track if it's the first load

  const debouncedProcessVideo = debounce(async function (properties) {
    await processMediaProperties(
      properties,
      "video",
      mediaContentTracker,
      tv_dict
    );
  }, 3500);

  const debouncedProcessImage = debounce(async function (properties) {
    await processMediaProperties(
      properties,
      "image",
      mediaContentTracker,
      tv_dict
    );
  }, 3500);

  const debouncedProcessGif = debounce(async function (properties) {
    await processMediaProperties(
      properties,
      "gif",
      mediaContentTracker,
      tv_dict
    );
  }, 3500);
  
  // This function contains the logic for applying changes to the TVContentManager
  function applyChanges(updateType) {
    console.log("Applying changes to tvContentManager...");

    if (isFirstLoad) {
      isFirstLoad = false;
      tvContentManager = new TVContentManager(
        tvScreen,
        tvContentContainer,
        tvInfoOverlay,
        noiseCanvas,
        crtContainer,
        wallpaperSettings
      );
      console.log("TVContentManager initialized");

      initializeEventListeners(
        tvContentManager,
        tvSwitch,
        switchInput,
        switchChannel,
        switchPlayState,
        switchChannelStaticSound,
        switchChannelSwitchSound
      );
    }

    if (updateType.has("tv_dict")) {
      // Load presets and apply settings to the manager
      tvContentManager.loadPresets(tv_dict);
    }

    tvContentManager.setWallpaperSettings(wallpaperSettings, updateType);

    if (updateType.has("clock")) {
      clock.setWallpaperSettings(wallpaperSettings);
    }

    if (updateType.has("scale")) {
      if (wallpaperSettings.page_scale_disabled)
        setPageScale(wallpaperSettings.page_scale);
      else setPageScale(1.0);
    }

    if (tvContentManager.isFirstLoad()) {
      console.log("Loading initial content...");
      try {
        if (updateType.has("defaultInput")) {
          setTimeout(() => {
            tvContentManager.setInput(wallpaperSettings.defaultInput);
            updateDial(tvContentManager, switchInput, switchChannel)
          }, 5000);
        } else {
          tvContentManager.loadContent();
        }
        console.log("Initial content loaded and animation started");
        // Reveal UI after first successful content load
        document.body.classList.add("app-ready");
      } catch (error) {
        console.error("Error during initial content loading: ", error);
      }
    }
  }

  const applyQuickChangesDebounced = debounce(applyChanges, 500);

  const applySlowChangesDebounced = debounce(applyChanges, 5000);

  // Function to apply changes with a customizable delay
  function debouncedApplyChangesToManager(updateType, delayType) {
    // if (!applyChangesDebounced || delayDuration) {
    //   // Create or recreate the debounced function with the new delay
    //   applyChangesDebounced = debounce(applyChanges, delayDuration);
    // }

    if (delayType == "quick") {
      applyQuickChangesDebounced(updateType);
    } else {
      applySlowChangesDebounced(updateType);
    }
  }

  const applyWallpaperUserProperties = async function (properties) {
    console.log("user properties received:", properties);
    let updateType = new Set();
    if (
      properties.image_channel ||
      properties.image_url ||
      properties.image_dir
    ) {
      if (properties.image_channel) {
        tv_dict["image"].state = properties.image_channel.value;
      }
      await processMediaProperties(
        properties,
        "image",
        mediaContentTracker,
        tv_dict
      );
      //   if (isFirstLoad) {
      //     await processMediaProperties(
      //       properties,
      //       "image",
      //       mediaContentTracker,
      //       tv_dict
      //     );
      //   } else {
      //     debouncedProcessImage(properties);
      //   }
      updateType.add("tv_dict");
    }
    if (
      properties.video_channel ||
      properties.video_url ||
      properties.video_dir
    ) {
      if (properties.video_channel) {
        tv_dict["video"].state = properties.video_channel.value;
      }
      await processMediaProperties(
        properties,
        "video",
        mediaContentTracker,
        tv_dict
      );
      //   if (isFirstLoad) {
      //     await processMediaProperties(
      //       properties,
      //       "video",
      //       mediaContentTracker,
      //       tv_dict
      //     );
      //   } else {
      //     debouncedProcessVideo(properties);
      //   }
      updateType.add("tv_dict");
    }
    if (properties.gif_channel || properties.gif_url || properties.gif_dir) {
      if (properties.gif_channel) {
        tv_dict["gif"].state = properties.gif_channel.value;
      }
      await processMediaProperties(
        properties,
        "gif",
        mediaContentTracker,
        tv_dict
      );
      //   if (isFirstLoad) {
      //     await processMediaProperties(
      //       properties,
      //       "gif",
      //       mediaContentTracker,
      //       tv_dict
      //     );
      //   } else {
      //     debouncedProcessGif(properties);
      //   }
      updateType.add("tv_dict");
    }
    if (properties.master_volume) {
      wallpaperSettings.master_volume = properties.master_volume.value;
      updateType.add("youtube");
      updateType.add("video");
    }

    if (properties.intro_volume) {
      wallpaperSettings.intro_volume = properties.intro_volume.value;
      updateType.add("music");
    }

    if (properties.object_fit) {
      wallpaperSettings.object_fit = properties.object_fit.value;
      updateType.add("music");
      updateType.add("youtube");
      updateType.add("image");
    }

    if (properties.music_visualizer_style) {
      wallpaperSettings.musicVisualizerStyle =
        properties.music_visualizer_style.value;
      updateType.add("music");
    }

    if (properties.youtube_channel) {
      tv_dict.youtube.state = properties.youtube_channel.value;
      updateType.add("tv_dict");
    }
    if (properties.youtube_url) {
      tv_dict.youtube.content = splitCSVStr(properties.youtube_url.value);
      updateType.add("tv_dict");
    }

    if (properties.game_channel) {
      tv_dict.game.state = properties.game_channel.value;
      updateType.add("tv_dict");
    }

    if (properties.weather_channel) {
      tv_dict.weather.state = properties.weather_channel.value;
      updateType.add("tv_dict");
    }

    if (properties.weather_api) {
      wallpaperSettings.weather_api = properties.weather_api.value;
      updateType.add("weather");
    }

    if (properties.weatherunit) {
      wallpaperSettings.weather_unit = properties.weatherunit.value;
      updateType.add("weather");
    }

    if (properties.weather_latitude) {
      wallpaperSettings.weather_latitude = properties.weather_latitude.value;
      updateType.add("weather");
    }
    if (properties.weather_longitude) {
      wallpaperSettings.weather_longitude = properties.weather_longitude.value;
      updateType.add("weather");
    }

    if (properties.weather_padded_digit) {
      wallpaperSettings.weather_padded_digit =
        properties.weather_padded_digit.value;
      updateType.add("weather");
      updateType.add("quick");
    }

    // if (properties.weather_map){
    //   wallpaperSettings.weather_map = properties.weather_map.value;
    //   updateType.add("weather");
    //   updateType.add("quick");
    // }

    if (properties.weather_map_layer) {
      wallpaperSettings.weather_map_layer = properties.weather_map_layer.value;
      updateType.add("weather");
      // updateType.add("quick");
    }
    
    if (properties.weather_map_zoom) {
      wallpaperSettings.weather_map_zoom = properties.weather_map_zoom.value;
      updateType.add("weather");
      // updateType.add("quick");
    }

    if (properties.auto_resize) {
      wallpaperSettings.page_scale_disabled = !properties.auto_resize.value;
      updateType.add("scale");
    }

    if (properties.resize) {
      wallpaperSettings.page_scale = properties.resize.value;
      updateType.add("scale");
    }

    if (properties.clock_format){
      wallpaperSettings.clockFormat = properties.clock_format.value;
      updateType.add("clock");
      updateType.add("quick");
    }

    if (properties.clock_color){
      wallpaperSettings.clockColor = properties.clock_color.value;
      updateType.add("clock");
      updateType.add("slow");
    }

    if (properties.clock_font){
      wallpaperSettings.clockFont = properties.clock_font.value;
      updateType.add("clock");
      updateType.add("quick");
    }

    if (properties.default_input){
      wallpaperSettings.defaultInput = properties.default_input.value;
      updateType.add("defaultInput");
    }


    // Debounce the final application to tvContentManager
    if (isFirstLoad) {
      applyChanges(updateType);
    } else {
      if (
        updateType.has("tv_dict") ||
        (updateType.has("weather") && !updateType.has("quick"))
      ) {
        debouncedApplyChangesToManager(updateType, "slow");
      } else {
        debouncedApplyChangesToManager(updateType, "quick");
      }
    }
  };

  if (window.wallpaperRegisterMediaPropertiesListener) {
    window.wallpaperPropertyListener = {
      applyGeneralProperties: function (properties) {
        console.log("General properties received:", properties);
        let updateType = new Set();
        if (properties.fps) {
          wallpaperSettings.fps = properties.fps;
          updateType.add("fps");
        }
        if (properties.mediaintegration != undefined) {
          console.log(
            "Media integration changed:",
            properties.mediaintegration
          );
          wallpaperSettings.mediaintegration = properties.mediaintegration;
          updateType.add("music");
        }
        // tvContentManager.setWallpaperSettings(wallpaperSettings, updateType);
        debouncedApplyChangesToManager(updateType, "quick");
      },
      applyUserProperties: applyWallpaperUserProperties,
    };
  } else {
    let tv_dict = {
      av: { state: true, content: ["default"] },
      music: { state: true, content: ["default"] },
      weather: { state: true, content: ["default"] },
      video: {
        state: true,
        content: [""],
      },
      image: { state: true, content: [""] },
      youtube: { state: true, content: ["dC8EaBIyXK4"] },
      gif: {
        state: true,
        content: [
          "https://fastcdn.hoyoverse.com/mi18n/nap_global/m03111446031031/upload/fbced05af4f87a50f17c1a42e26adaa8_6939632208878191557.gif",
        ],
      },
      game: { state: true, content: ["bangboo_jump"] },
    };

    if (isFirstLoad) {
      isFirstLoad = false;
      tvContentManager = new TVContentManager(
        tvScreen,
        tvContentContainer,
        tvInfoOverlay,
        noiseCanvas,
        crtContainer,
        wallpaperSettings
      );
      console.log("TVContentManager initialized");
      initializeEventListeners(
        tvContentManager,
        tvSwitch,
        switchInput,
        switchChannel,
        switchPlayState,
        switchChannelStaticSound,
        switchChannelSwitchSound
      );
    }

    console.log("Loading presets...");
    tvContentManager.loadPresets(tv_dict);
    if (tvContentManager.isFirstLoad()) {
      console.log("Loading initial content...");
      try {
        tvContentManager.loadContent();
        console.log("Initial content loaded and animation started");
  // Reveal UI after first successful content load (no wallpaper engine props path)
  document.body.classList.add("app-ready");
      } catch (error) {
        console.error("Error during initial content loading: ", error);
      }
    }
  }

  console.log("tv dictionary initialized:", tv_dict);
});

function getDOMElements() {
  console.log("Fetching DOM elements...");
  return {
    calendarYearMonth: document.getElementById("calendar-year-month"),
    clockContainer: document.getElementById("clock-container-id"),
    tvInfoOverlay: document.getElementById("tv-info-overlay"),
    tvContentContainer: document.getElementById("tv-content-container"),
    tvScreen: document.getElementById("tv-screen-id"),
    crtContainer: document.getElementById("crt-container"),
    noiseCanvas: document.getElementById("noise-canvas"),
    tvSwitch: document.getElementById("tv-switch"),
    switchInput: document.getElementById("switch-input"),
    switchChannel: document.getElementById("switch-channel"),
    switchPlayState: document.getElementById("switch-play-state"),
    switchChannelStaticSound: document.getElementById("switch-channel-static"),
    switchChannelSwitchSound: document.getElementById("switch-channel-switch"),
    // switchChannelStaticSound = document.getElementById('switch-channel-');
  };
}

function updateDial(tvContentManager, switchInput, switchChannel) {
  const turnAngle = 180;
  const inputAngle =
    (turnAngle * tvContentManager.getInputDict().index) /
    tvContentManager.getInputDict().length;
  console.log(tvContentManager.getInputDict().length)
  switchInput.style.transform = `rotateZ(-${inputAngle}deg)`;
  const channelAngle =
    (turnAngle * tvContentManager.getChannelDict().index) /
    tvContentManager.getChannelDict().length;
  switchChannel.style.transform = `rotateZ(-${channelAngle}deg)`;
}

function initializeEventListeners(
  tvContentManager,
  tvSwitch,
  switchInput,
  switchChannel,
  switchPlayState,
  switchChannelStaticSound,
  switchChannelSwitchSound
) {
  console.log("Setting up event listeners...");
  const cooldownTime = 800;

  // Utility function to handle cooldown
  function handleCooldown(element) {
    element.disabled = true;
    setTimeout(() => {
      element.disabled = false;
    }, cooldownTime);
  }

  tvSwitch.addEventListener("change", (event) => {
    if (event.target.checked) {
      tvContentManager.turnOn();
      switchChannelSwitchSound.play();
    } else {
      tvContentManager.turnOff();
      switchChannelSwitchSound.play();
      // console.log("Checkbox is unchecked");
    }

    handleCooldown(tvSwitch); // Apply cooldown to tvSwitch
  });

  switchInput.addEventListener("click", () => {
    const isChanged = tvContentManager.nextInput();
    if (isChanged) {
      // switchChannelStaticSound.play();
      updateDial(tvContentManager, switchInput, switchChannel);
    }

    handleCooldown(switchInput); // Apply cooldown to switchInput
  });

  switchChannel.addEventListener("click", () => {
    const isChanged = tvContentManager.nextChannel();
    if (isChanged) {
      // switchChannelStaticSound.play();
      updateDial(tvContentManager, switchInput, switchChannel);
    }

    handleCooldown(switchChannel); // Apply cooldown to switchChannel
  });

  switchPlayState.addEventListener("click", () => {
    tvContentManager.switchPlayState();

    handleCooldown(switchPlayState); // Apply cooldown to switchPlayState
  });
}

// Resize / scale entire page content by scaling the centered #wallpaper container
function setPageScale(scale) {
  let s = parseFloat(scale);
  if (!isFinite(s) || s <= 0) s = 1;

  // Scale the main centered container so it stays centered via body flex
  const wallpaper = document.getElementById("wallpaper");

  // Scale around the center to avoid top-left anchoring
  wallpaper.style.transformOrigin = "center center";
  wallpaper.style.transform = s === 1 ? "" : `scale(${s})`;
}