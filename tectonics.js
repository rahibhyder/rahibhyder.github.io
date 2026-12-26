/* =========================================
   TECTONIC PLATE BACKGROUND
   Rahib Hyder
   ========================================= */

(() => {

  "use strict";


  /* =======================================
     CANVAS SETUP
     ======================================= */

  const canvas = document.getElementById(
    "tectonics-canvas"
  );

  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  if (!ctx) return;


  // Cache the static map separately.

  const mapCanvas = document.createElement(
    "canvas"
  );

  const mapCtx = mapCanvas.getContext("2d");

  if (!mapCtx) return;


  /* =======================================
     CONFIGURATION

     Change these settings to customize
     the appearance of the background.
     ======================================= */

  const CONFIG = {

  // Background color

  background: "#faf9f5",


  // Geographic features

  land: "rgba(105, 134, 170, 0.10)",

  coastline: "rgba(80, 110, 150, 0.22)",

  boundary: "rgba(55, 100, 165, 0.36)",

  boundaryGlow: "rgba(65, 112, 167, 0.04)",


  // Overall static map visibility

  mapOpacity: 0.32,


  // Seismic wave colors

  pWave: "38, 89, 170",

  sWave: "190, 125, 35",

  epicenter: "30, 65, 135",


  // Seismic wave visibility

  pOpacity: 0.65,

  sOpacity: 0.60,


  // Animation duration

  duration: 4500,


  // Maximum seismic wave radius

  maxRadius: 260,


  // Maximum simultaneous earthquakes

  maxEvents: 5,


  // Earthquakes only occur when clicking

  clickEvents: true,

  scrollEvents: false,

  scrollCooldown: 15000,

  initialEvent: false,


  // Map positioning

  mapScale: 1.04,

  centerLongitude: -160,


  // Rendering resolution

  maxPixelRatio: 2

};

  /* =======================================
     GEOGRAPHIC DATA
     ======================================= */

  const LAND_URL =
    "https://raw.githubusercontent.com/" +
    "nvkelso/natural-earth-vector/master/" +
    "geojson/ne_110m_land.geojson";

  const PLATES_URL =
    "https://raw.githubusercontent.com/" +
    "fraxen/tectonicplates/master/" +
    "GeoJSON/PB2002_boundaries.json";


  /* =======================================
     SIMULATION STATE
     ======================================= */

  let width = 0;

  let height = 0;

  let pixelRatio = 1;

  let mapWidth = 0;

  let mapHeight = 0;

  let offsetX = 0;

  let offsetY = 0;

  let landData = null;

  let plateData = null;

  let boundaryPoints = [];

  let visibleBoundaryPoints = [];

  let events = [];

  let animationId = null;

  let mapReady = false;

  let lastScrollEvent = performance.now();

  let lastScrollY = window.scrollY;


  /* =======================================
     ACCESSIBILITY
     ======================================= */

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );


  /* =======================================
     MAP PROJECTION

     Preserves a 2:1 geographic aspect ratio.
     ======================================= */

  function project(lon, lat) {

    const x =
      ((lon + 180) / 360) *
      mapWidth +
      offsetX;

    const y =
      ((90 - lat) / 180) *
      mapHeight +
      offsetY;

    return [x, y];

  }


  function unproject(x, y) {

    let lon =
      ((x - offsetX) / mapWidth) *
      360 -
      180;

    const lat =
      90 -
      ((y - offsetY) / mapHeight) *
      180;

    // Normalize longitude.

    lon = ((lon + 540) % 360) - 180;

    return [lon, lat];

  }


  /* =======================================
     RESIZE BACKGROUND
     ======================================= */

  function resizeCanvas() {

    width = window.innerWidth;

    height = window.innerHeight;

    if (!width || !height) return;


    pixelRatio = Math.min(

      window.devicePixelRatio || 1,

      CONFIG.maxPixelRatio

    );


    canvas.width = Math.round(
      width * pixelRatio
    );

    canvas.height = Math.round(
      height * pixelRatio
    );

    mapCanvas.width = canvas.width;

    mapCanvas.height = canvas.height;


    ctx.setTransform(

      pixelRatio, 0,

      0, pixelRatio,

      0, 0

    );

    mapCtx.setTransform(

      pixelRatio, 0,

      0, pixelRatio,

      0, 0

    );


    // Fill the viewport without stretching
    // geographic features.

    mapWidth = Math.max(

      width,

      height * 2

    ) * CONFIG.mapScale;


    mapHeight = mapWidth / 2;


    offsetX =
      (width - mapWidth) / 2 -
      (CONFIG.centerLongitude / 360) *
      mapWidth;


    offsetY =
      (height - mapHeight) / 2;


    updateVisibleBoundaries();

    drawStaticMap();

    render(performance.now());

  }


  /* =======================================
     DRAW CONTINENTS
     ======================================= */

  function drawPolygon(rings, shift = 0) {

    mapCtx.beginPath();

    rings.forEach(ring => {

      ring.forEach(([lon, lat], index) => {

        const [x, y] = project(lon, lat);

        if (index === 0) {

          mapCtx.moveTo(x + shift, y);

        } else {

          mapCtx.lineTo(x + shift, y);

        }

      });

      mapCtx.closePath();

    });


    mapCtx.fillStyle = CONFIG.land;

    mapCtx.fill("evenodd");


    mapCtx.strokeStyle = CONFIG.coastline;

    mapCtx.lineWidth = 0.65;

    mapCtx.stroke();

  }


  function drawLand(shift = 0) {

    if (!landData) return;


    landData.features.forEach(feature => {

      const geometry = feature.geometry;

      if (!geometry) return;


      if (geometry.type === "Polygon") {

        drawPolygon(

          geometry.coordinates,

          shift

        );

      }


      if (geometry.type === "MultiPolygon") {

        geometry.coordinates.forEach(

          polygon => drawPolygon(
            polygon,
            shift
          )

        );

      }

    });

  }


  /* =======================================
     DRAW FAULT AND PLATE BOUNDARY LINES
     ======================================= */

  function drawBoundaryLine(points, shift = 0) {

    let previousX = null;

    points.forEach(([lon, lat], index) => {

      const [x, y] = project(lon, lat);


      // Avoid connecting across the
      // international date line.

      if (

        index === 0 ||

        previousX === null ||

        Math.abs(x - previousX) > mapWidth / 2

      ) {

        mapCtx.moveTo(x + shift, y);

      } else {

        mapCtx.lineTo(x + shift, y);

      }

      previousX = x;

    });

  }


  function drawBoundaries(shift = 0) {

    if (!plateData) return;


    mapCtx.save();

    mapCtx.lineCap = "round";

    mapCtx.lineJoin = "round";

    mapCtx.beginPath();


    plateData.features.forEach(feature => {

      const geometry = feature.geometry;

      if (!geometry) return;


      if (geometry.type === "LineString") {

        drawBoundaryLine(

          geometry.coordinates,

          shift

        );

      }


      if (geometry.type === "MultiLineString") {

        geometry.coordinates.forEach(

          line => drawBoundaryLine(
            line,
            shift
          )

        );

      }

    });


    // Very faint boundary glow

    mapCtx.strokeStyle = CONFIG.boundaryGlow;

    mapCtx.lineWidth = 3;

    mapCtx.stroke();


    // Main tectonic boundaries

    mapCtx.strokeStyle = CONFIG.boundary;

    mapCtx.lineWidth = 0.95;

    mapCtx.stroke();


    mapCtx.restore();

  }


  /* =======================================
     CREATE STATIC BACKGROUND
     ======================================= */

  function drawStaticMap() {

    mapCtx.clearRect(0, 0, width, height);


    mapCtx.fillStyle = CONFIG.background;

    mapCtx.fillRect(0, 0, width, height);


    // Draw the main map.

    drawLand();

    drawBoundaries();


    // Repeat the map horizontally if
    // the center longitude is adjusted.

    if (offsetX > 0) {

      drawLand(-mapWidth);

      drawBoundaries(-mapWidth);

    }

    if (offsetX + mapWidth < width) {

      drawLand(mapWidth);

      drawBoundaries(mapWidth);

    }

  }


  /* =======================================
     FIND VISIBLE TECTONIC BOUNDARIES
     ======================================= */

  function updateVisibleBoundaries() {

    visibleBoundaryPoints = [];


    boundaryPoints.forEach(([lon, lat]) => {

      const [x, y] = project(lon, lat);


      for (const shift of [

        -mapWidth,

        0,

        mapWidth

      ]) {

        const screenX = x + shift;


        if (

          screenX > 20 &&

          screenX < width - 20 &&

          y > 20 &&

          y < height - 20

        ) {

          visibleBoundaryPoints.push([
            screenX,
            y
          ]);

        }

      }

    });

  }


  /* =======================================
     CREATE AN EARTHQUAKE
     ======================================= */

function createEvent(x, y) {

  if (!width || !height) return;

  if (reducedMotion.matches) return;


    events.push({

      x,

      y,

      start: performance.now(),

      strength: 0.75 + Math.random() * 0.25

    });


    if (events.length > CONFIG.maxEvents) {

      events.shift();

    }


    // Update the optional coordinate display.

    const coordinateDisplay =
      document.getElementById(
        "seismic-coordinates"
      );

    if (coordinateDisplay) {

      const [lon, lat] = unproject(x, y);

      const latitude =
        Math.abs(lat).toFixed(1) +
        "° " +
        (lat >= 0 ? "N" : "S");

      const longitude =
        Math.abs(lon).toFixed(1) +
        "° " +
        (lon >= 0 ? "E" : "W");

      coordinateDisplay.textContent =
        latitude + " · " + longitude;

    }


    startAnimation();

  }


  /* =======================================
     GENERATE A RANDOM EARTHQUAKE

     Selects a location along an actual
     visible tectonic boundary.
     ======================================= */

  function randomBoundaryEvent() {

    if (!visibleBoundaryPoints.length) return;

    const index = Math.floor(

      Math.random() *
      visibleBoundaryPoints.length

    );

    const [x, y] =
      visibleBoundaryPoints[index];

    createEvent(x, y);

  }


  /* =======================================
     DRAW A SINGLE WAVE
     ======================================= */

  function drawRing(

    x,

    y,

    radius,

    color,

    opacity,

    lineWidth

  ) {

    if (radius <= 0 || opacity <= 0) return;


    ctx.beginPath();

    ctx.arc(

      x,

      y,

      radius,

      0,

      Math.PI * 2

    );


    ctx.strokeStyle =
      `rgba(${color}, ${opacity})`;

    ctx.lineWidth = lineWidth;

    ctx.stroke();

  }


  /* =======================================
     DRAW SEISMIC RIPPLES
     ======================================= */

  function drawEvent(event, now) {

    const elapsed = now - event.start;

    const progress =
      elapsed / CONFIG.duration;


    if (progress < 0 || progress >= 1) {

      return;

    }


    const fade = Math.pow(
      1 - progress,
      1.3
    );


    const maximumRadius = Math.min(

      CONFIG.maxRadius,

      width * 0.35

    ) * event.strength;


    // Faster primary wave

    const pRadius =
      maximumRadius * progress;


    // Slower secondary wave

    const sRadius =
      pRadius * 0.57;


    // Primary wave

    drawRing(

      event.x,

      event.y,

      pRadius,

      CONFIG.pWave,

      CONFIG.pOpacity * fade,

      1.7

    );


    // Secondary wave

    drawRing(

      event.x,

      event.y,

      sRadius,

      CONFIG.sWave,

      CONFIG.sOpacity * fade,

      1.5

    );


    // Subtle trailing primary wave

    drawRing(

      event.x,

      event.y,

      pRadius * 0.86,

      CONFIG.pWave,

      0.16 * fade,

      0.8

    );


    // Epicenter glow

    const glow = ctx.createRadialGradient(

      event.x,

      event.y,

      0,

      event.x,

      event.y,

      14

    );


    glow.addColorStop(

      0,

      `rgba(${CONFIG.epicenter}, ${0.25 * fade})`

    );

    glow.addColorStop(

      1,

      `rgba(${CONFIG.epicenter}, 0)`

    );


    ctx.fillStyle = glow;

    ctx.fillRect(

      event.x - 14,

      event.y - 14,

      28,

      28

    );


    // Epicenter point

    ctx.beginPath();

    ctx.arc(

      event.x,

      event.y,

      2.5,

      0,

      Math.PI * 2

    );

    ctx.fillStyle =
      `rgba(${CONFIG.epicenter}, ${0.75 * fade})`;

    ctx.fill();

  }


  /* =======================================
     RENDER BACKGROUND
     ======================================= */

  function render(now) {

  if (!width || !height) return;


  // Clear the previous frame

  ctx.clearRect(0, 0, width, height);


  // Draw the off-white background

  ctx.fillStyle = CONFIG.background;

  ctx.fillRect(0, 0, width, height);


  // Draw the geographic map at reduced opacity

  ctx.save();

  ctx.globalAlpha = CONFIG.mapOpacity;

  ctx.drawImage(

    mapCanvas,

    0,

    0,

    width,

    height

  );

  ctx.restore();


  // Draw seismic waves at their own opacity

  events.forEach(event => {

    drawEvent(event, now);

  });

}

  /* =======================================
     ANIMATION LOOP

     Stops completely when no seismic
     events are active.
     ======================================= */

  function animate(now) {

    animationId = null;


    events = events.filter(event => {

      return now - event.start <
        CONFIG.duration;

    });


    render(now);


    if (events.length > 0) {

      animationId = requestAnimationFrame(
        animate
      );

    }

  }


  function startAnimation() {

    if (animationId !== null) return;

    animationId = requestAnimationFrame(
      animate
    );

  }


 /* =======================================
   CLICK ANYWHERE TO GENERATE AN EARTHQUAKE
   ======================================= */

document.addEventListener(

  "click",

  function (event) {

    if (!CONFIG.clickEvents) return;

    if (reducedMotion.matches) return;


    // Ignore keyboard-generated clicks

    if (event.detail === 0) return;


    // Generate a seismic event at the
    // exact location of the click.

    createEvent(

      event.clientX,

      event.clientY

    );

  },

  {

    capture: true,

    passive: true

  }

);

  /* =======================================
     SCROLL INTERACTION
     ======================================= */

  window.addEventListener(

    "scroll",

    () => {

      if (!CONFIG.scrollEvents) return;

      if (!mapReady) return;

      if (reducedMotion.matches) return;

      if (events.length > 0) return;


      const currentY = window.scrollY;

      const distance = Math.abs(
        currentY - lastScrollY
      );


      if (distance < 80) return;

      lastScrollY = currentY;


      const now = performance.now();


      if (

        now - lastScrollEvent <
        CONFIG.scrollCooldown

      ) {

        return;

      }


      lastScrollEvent = now;

      randomBoundaryEvent();

    },

    { passive: true }

  );


  /* =======================================
     OPTIONAL FOOTER BUTTON
     ======================================= */

  const earthquakeButton =
    document.getElementById(
      "generate-earthquake"
    );


  earthquakeButton?.addEventListener(

    "click",

    () => {

      randomBoundaryEvent();

    }

  );


  /* =======================================
     LOAD GEOGRAPHIC DATA
     ======================================= */

  async function fetchGeoJSON(url) {

    const response = await fetch(url);

    if (!response.ok) {

      throw new Error(
        `Map data error: ${response.status}`
      );

    }

    return response.json();

  }


  async function loadMap() {

    try {

      const [land, plates] = await Promise.all([

        fetchGeoJSON(LAND_URL),

        fetchGeoJSON(PLATES_URL)

      ]);


      landData = land;

      plateData = plates;

      boundaryPoints = [];


      plateData.features.forEach(feature => {

        const geometry = feature.geometry;

        if (!geometry) return;


        if (geometry.type === "LineString") {

          boundaryPoints.push(
            ...geometry.coordinates
          );

        }


        if (geometry.type === "MultiLineString") {

          geometry.coordinates.forEach(line => {

            boundaryPoints.push(...line);

          });

        }

      });


      mapReady = true;


      updateVisibleBoundaries();

      drawStaticMap();

      render(performance.now());


      if (

        CONFIG.initialEvent &&

        !reducedMotion.matches

      ) {

        setTimeout(

          randomBoundaryEvent,

          1200

        );

      }

    } catch (error) {

      console.error(
        "Unable to load tectonic map:",
        error
      );

      // The website remains usable with
      // its regular off-white background.

    }

  }


  /* =======================================
     RESPONSIVE RESIZING
     ======================================= */

  let resizeTimer;


  window.addEventListener("resize", () => {

    clearTimeout(resizeTimer);

    resizeTimer = setTimeout(() => {

      events = [];

      resizeCanvas();

    }, 120);

  });


  /* =======================================
     REDUCED MOTION PREFERENCES
     ======================================= */

  reducedMotion.addEventListener(

    "change",

    event => {

      if (event.matches) {

        events = [];

        if (animationId !== null) {

          cancelAnimationFrame(animationId);

          animationId = null;

        }

        render(performance.now());

      }

    }

  );


  /* =======================================
     INITIALIZE
     ======================================= */

  resizeCanvas();

  loadMap();

})();
