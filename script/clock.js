export class Clock {
    constructor(clockContainer) {

      this.format = "24";
      this.color = "#e4e27e";
      this.font = "DotMatrix";
      
      this.clockContainer = clockContainer;

      this.initClockContainer()
    }

    initClockContainer() {

      // create clock container 
      const container = document.createElement("div");
      container.classList.add("clock-container")

      const clockImage = document.createElement("img")
      clockImage.id = "clock-image"
      clockImage.src = `resource/image/clock.png`

      const clock = document.createElement("div");
      clock.id = "clock"

      const hourTens = document.createElement("div");
      hourTens.id = "hour-tens"
      hourTens.classList.add("digit")
      const hourOnes = document.createElement("div");
      hourOnes.id = "hour-ones"
      hourOnes.classList.add("digit")
      const separator = document.createElement("div");
      const minuteTens = document.createElement("div");
      minuteTens.id = "minute-tens"
      minuteTens.classList.add("digit")
      const minuteOnes = document.createElement("div");
      minuteOnes.id = "minute-ones"
      minuteOnes.classList.add("digit")


      clock.appendChild(hourTens);
      clock.appendChild(hourOnes);
      clock.appendChild(separator);
      clock.appendChild(minuteTens);
      clock.appendChild(minuteOnes);
    
      this.clockContainer.appendChild(clockImage);
      this.clockContainer.appendChild(clock);

      this.hourTens = hourTens;
      this.hourOnes = hourOnes;
      this.minuteTens = minuteTens;
      this.minuteOnes = minuteOnes;
      this.clock = clock
    }
  
    start(updateInterval = 1000) {
      this.updateClock();
      this.intervalId = setInterval(() => this.updateClock(), updateInterval);
    }

    setWallpaperSettings(wallpaperSettings) {
      if (wallpaperSettings.clockFormat){
        this.format = wallpaperSettings.clockFormat;
        this.setClockFormat(this.format);
      }
      if (wallpaperSettings.clockColor){
        this.color = wallpaperSettings.clockColor;
        this.setClockFontColor(this.color);
      }
      if (wallpaperSettings.clockFont){
        this.font = wallpaperSettings.clockFont;
        this.setClockFont(this.font);
      }
    }

    setClockFormat(format) {
      console.log(`Clock format set to ${format}`);
      this.format = format.toString();
      this.updateClock()
    }

    setClockFont(font) {
      let selectedFont;
      let fontWidth;
      let fontHeight;
      let fontSize;

      switch (font) {
        case "dot":
          selectedFont = "DotMatrix"
          fontWidth = "30%"
          fontHeight = "30%"
          fontSize = "9.5vh"
          break;
        case "alarm":
          selectedFont = "Alarm Clock"
          fontWidth = "40%"
          fontHeight = "23%"
          fontSize = "9.5vh"
          break;
        case "technology":
          selectedFont = "Technology"
          fontWidth = "30%"
          fontHeight = "30%"
          fontSize = "9.5vh"
          break;
        case "open24":
          selectedFont = "Open24"
          fontWidth = "55%"
          fontHeight = "15%"
          fontSize = "9vh"
          break;
        case "arcade":
          selectedFont = "ARCADE_I"
          fontWidth = "106%"
          fontHeight = "27%"
          fontSize = "8vh"
          break;
        case "digital-7":
          selectedFont = "digital-7"
          fontWidth = "30%"
          fontHeight = "30%"
          fontSize = "9.5vh"
          break;
        case "gameover":
          selectedFont = "game_over"
          fontWidth = "30%"
          fontHeight = "30%"
          fontSize = "9.5vh"
          break;
        case "pixel":
          selectedFont = "LLPIXEL3"
          fontWidth = "48%"
          fontHeight = "20%"
          fontSize = "9vh"
          break;
        default: selectedFont = "DotMatrix";
      }
      console.log(`Clock font set to ${selectedFont}`);
      this.hourTens.style.fontFamily = selectedFont;
      this.hourOnes.style.fontFamily = selectedFont;
      this.minuteTens.style.fontFamily = selectedFont;
      this.minuteOnes.style.fontFamily = selectedFont;

      this.clockContainer.style.width = fontWidth
      this.clockContainer.style.height = fontHeight
      this.clock.style.fontSize = fontSize;
    }

    setClockFontColor(color) {
      console.log('set clock font color to', color);
      // convert the color to RGB format
      var customColor = color.toString().split(' ');
      customColor = customColor.map(function(c) {
          return Math.ceil(c * 255);
      });
      var customColorAsCSS = 'rgb(' + customColor + ')';
      this.hourTens.style.color = customColorAsCSS;
      this.hourOnes.style.color = customColorAsCSS;
      this.minuteTens.style.color = customColorAsCSS;
      this.minuteOnes.style.color = customColorAsCSS;
    }
  
    updateClock() {
      const now = new Date();

      // convert 24-hour time to 12-hour time if necessary
      let hours = now.getHours();
      if (this.format == "12" && hours > 12) {
        hours -= 12;
      }
      hours = hours.toString().padStart(2, "0");
      const minutes = now.getMinutes().toString().padStart(2, "0");

      // add the digit to the clock elements
      this.hourTens.textContent = hours[0];
      this.hourOnes.textContent = hours[1];
      this.minuteTens.textContent = minutes[0];
      this.minuteOnes.textContent = minutes[1];
      // this.hourTens.textContent = "0";
      // this.hourOnes.textContent = "0";
      // this.minuteTens.textContent = "0";
      // this.minuteOnes.textContent = "0";
    }
  
    stop() {
      clearInterval(this.intervalId);
    }
  }
  