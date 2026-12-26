/* =========================================
   TECTONIC PLATES & SEISMIC WAVES
   Rahib Hyder
   ========================================= */

(() => {

  "use strict";


  /* =======================================
     CANVAS
     ======================================= */

  const canvas = document.getElementById(
    "tectonics-canvas"
  );

  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  if (!ctx) return;


  // Static map stored separately

  const mapCanvas = document.createElement(
    "canvas"
  );

  const mapCtx = mapCanvas.getContext("2d");


  /* =======================================
     HTML ELEMENTS
     ======================================= */

  const statusText = document.getElementById(
    "seismic-status"
  );

  const coordinates = document.getElementById(
    "seismic-coordinates"
  );

  const resetButton = document.getElementById(
    "seismic-reset"
  );


  /* =======================================
     CUSTOMIZATION
     ======================================= */

  const CONFIG = {

    // Background colors

    ocean: "#0b1422",

    oceanCenter: "#101f32",

    land: "#1b3045",

    coastline: "#344d63",

    grid: "rgba(145, 180, 215, 0.065)",

    // Plate boundary colors

    boundary: "rgba(92, 200, 178, 0.65)",

    boundaryGlow: "rgba(92, 200, 178, 0.09)",

    // Seismic wave colors

    pWave: "139, 202, 255",

    sWave: "233, 187, 118",

    epicenter: "230, 240, 255",

    // Animation duration in milliseconds

    duration: 4800,

    // Maximum wave radius as a fraction
    // of the map width

    maxRadius: 0.22,

    // Maximum simultaneous earthquakes

    maxEvents: 4,

    // Enable occasional scroll-triggered events

    scrollEvents: true,

    // Minimum time between scroll events

    scrollCooldown: 9000,

    // Display map grid

    showGrid: true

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
     STATE
     ======================================= */

  let width = 0;

  let height = 0;

  let pixelRatio = 1;

  let landData = null;

  let plateData = null;

  let boundaryPoints = [];

  let events = [];

  let animationId = null;

  let lastScrollEvent = -Infinity;

  let mapReady = false;

  let mapVisible = false;

  let lastScrollY = window.scrollY;


  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );


  /* =======================================
     MAP PROJECTION

     Equirectangular projection
     ======================================= */

  function project(lon, lat) {

    const x = (lon + 180) / 360 * width;

    const y = (90 - lat) / 180 * height;

    return [x, y];

  }


  function unproject(x, y) {

    const lon = x / width * 360 - 180;

    const lat = 90 - y / height * 180;

    return [lon, lat];

  }


  /* =======================================
     FORMAT COORDINATES
     ======================================= */

  function formatCoordinates(lon, lat) {

    const latitude =
      Math.abs(lat).toFixed(1) +
      "° " +
      (lat >= 0 ? "N" : "S");

    const longitude =
      Math.abs(lon).toFixed(1) +
      "° " +
      (lon >= 0 ? "E" : "W");

    return latitude + "   " + longitude;

  }


  /* =======================================
     RESIZE CANVAS
     ======================================= */

  function resizeCanvas() {

    const rect = canvas.getBoundingClientRect();

    width = rect.width;

    height = rect.height;

    if (!width || !height) return;

    pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      2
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

    drawStaticMap();

    render(performance.now());

  }


  /* =======================================
     OCEAN BACKGROUND
     ======================================= */

  function drawOcean() {

    const gradient =
      mapCtx.createRadialGradient(

        width / 2,

        height / 2,

        0,

        width / 2,

        height / 2,

        width * 0.65

      );

    gradient.addColorStop(
      0,
      CONFIG.oceanCenter
    );

    gradient.addColorStop(
      1,
      CONFIG.ocean
    );

    mapCtx.fillStyle = gradient;

    mapCtx.fillRect(0, 0, width, height);

  }


  /* =======================================
     LATITUDE AND LONGITUDE GRID
     ======================================= */

  function drawGrid() {

    if (!CONFIG.showGrid) return;

    mapCtx.strokeStyle = CONFIG.grid;

    mapCtx.lineWidth = 0.65;

    mapCtx.beginPath();


    // Longitude

    for (let lon = -180; lon <= 180; lon += 30) {

      const [x] = project(lon, 0);

      mapCtx.moveTo(x, 0);

      mapCtx.lineTo(x, height);

    }


    // Latitude

    for (let lat = -90; lat <= 90; lat += 30) {

      const [, y] = project(0, lat);

      mapCtx.moveTo(0, y);

      mapCtx.lineTo(width, y);

    }

    mapCtx.stroke();

  }


  /* =======================================
     DRAW GEOGRAPHIC POLYGONS
     ======================================= */

  function drawPolygon(rings) {

    mapCtx.beginPath();

    rings.forEach(ring => {

      ring.forEach(([lon, lat], index) => {

        const [x, y] = project(lon, lat);

        if (index === 0) {

          mapCtx.moveTo(x, y);

        } else {

          mapCtx.lineTo(x, y);

        }

      });

      mapCtx.closePath();

    });

    mapCtx.fillStyle = CONFIG.land;

    mapCtx.fill("evenodd");

    mapCtx.strokeStyle = CONFIG.coastline;

    mapCtx.lineWidth = 0.55;

    mapCtx.stroke();

  }


  /* =======================================
     DRAW CONTINENTS
     ======================================= */

  function drawLand() {

    if (!landData) return;

    landData.features.forEach(feature => {

      const geometry = feature.geometry;

      if (!geometry) return;

      if (geometry.type === "Polygon") {

        drawPolygon(geometry.coordinates);

      }

      if (geometry.type === "MultiPolygon") {

        geometry.coordinates.forEach(
          drawPolygon
        );

      }

    });

  }


  /* =======================================
     DRAW TECTONIC BOUNDARIES
     ======================================= */

  function drawBoundaryLine(points) {

    let previousX = null;

    points.forEach(([lon, lat], index) => {

      const [x, y] = project(lon, lat);


      // Prevent lines crossing the entire map
      // near the international date line.

      if (

        index === 0 ||

        previousX === null ||

        Math.abs(x - previousX) > width / 2

      ) {

        mapCtx.moveTo(x, y);

      } else {

        mapCtx.lineTo(x, y);

      }

      previousX = x;

    });

  }


  function drawBoundaries() {

    if (!plateData) return;

    mapCtx.save();

    mapCtx.lineJoin = "round";

    mapCtx.lineCap = "round";

    mapCtx.beginPath();


    plateData.features.forEach(feature => {

      const geometry = feature.geometry;

      if (!geometry) return;

      if (geometry.type === "LineString") {

        drawBoundaryLine(
          geometry.coordinates
        );

      }

      if (geometry.type === "MultiLineString") {

        geometry.coordinates.forEach(
          drawBoundaryLine
        );

      }

    });


    // Soft glow

    mapCtx.strokeStyle = CONFIG.boundaryGlow;

    mapCtx.lineWidth = 3.5;

    mapCtx.stroke();


    // Main boundary lines

    mapCtx.strokeStyle = CONFIG.boundary;

    mapCtx.lineWidth = width < 500
      ? 0.65
      : 0.95;

    mapCtx.stroke();

    mapCtx.restore();

  }


  /* =======================================
     BUILD STATIC MAP
     ======================================= */

  function drawStaticMap() {

    mapCtx.clearRect(0, 0, width, height);

    drawOcean();

    drawGrid();

    drawLand();

    drawBoundaries();

  }


  /* =======================================
     CREATE SEISMIC EVENT
     ======================================= */

  function createEvent(lon, lat) {

    if (!mapReady) return;

    const event = {

      lon,

      lat,

      start: performance.now(),

      magnitude: 0.75 + Math.random() * 0.25

    };

    events.push(event);


    // Prevent excessive visual clutter

    if (events.length > CONFIG.maxEvents) {

      events.shift();

    }


    if (coordinates) {

      coordinates.textContent =
        formatCoordinates(lon, lat);

    }

    if (statusText) {

      statusText.textContent =
        "Seismic event";

    }


    if (reducedMotion.matches) {

      // Display a stationary wave diagram
      // for users who prefer reduced motion.

      events = [event];

      render(event.start + CONFIG.duration * 0.3);

      return;

    }

    startAnimation();

  }


  /* =======================================
     RANDOM PLATE BOUNDARY EVENT
     ======================================= */

  function randomBoundaryEvent() {

    if (!boundaryPoints.length) return;

    const index = Math.floor(
      Math.random() * boundaryPoints.length
    );

    const [lon, lat] = boundaryPoints[index];

    createEvent(lon, lat);

  }


  /* =======================================
     DRAW INDIVIDUAL WAVE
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
     DRAW SEISMIC EVENT
     ======================================= */

  function drawEvent(event, now) {

    const elapsed = now - event.start;

    const progress =
      elapsed / CONFIG.duration;

    if (progress < 0 || progress >= 1) {

      return;

    }

    const [x, y] = project(
      event.lon,
      event.lat
    );


    const maxRadius =
      width *
      CONFIG.maxRadius *
      event.magnitude;


    const fade = Math.pow(
      1 - progress,
      1.35
    );


    // P-waves travel faster.

    const pRadius = maxRadius * progress;


    // Simplified S-wave speed ratio.

    const sRadius = pRadius * 0.57;


    // Repeat near map edges.

    const centers = [x];

    if (x - pRadius < 0) {

      centers.push(x + width);

    }

    if (x + pRadius > width) {

      centers.push(x - width);

    }


    centers.forEach(centerX => {


      // Primary wave

      drawRing(
        centerX,
        y,
        pRadius,
        CONFIG.pWave,
        0.78 * fade,
        1.15
      );


      // Fainter trailing P-wave

      drawRing(
        centerX,
        y,
        pRadius * 0.88,
        CONFIG.pWave,
        0.24 * fade,
        0.8
      );


      // Secondary wave

      drawRing(
        centerX,
        y,
        sRadius,
        CONFIG.sWave,
        0.75 * fade,
        1.15
      );


      // Fainter trailing S-wave

      drawRing(
        centerX,
        y,
        sRadius * 0.84,
        CONFIG.sWave,
        0.22 * fade,
        0.8
      );

    });


    // Epicenter glow

    const glow = ctx.createRadialGradient(

      x, y, 0,

      x, y, 13

    );

    glow.addColorStop(
      0,
      `rgba(${CONFIG.epicenter}, ${0.45 * fade})`
    );

    glow.addColorStop(
      1,
      `rgba(${CONFIG.epicenter}, 0)`
    );

    ctx.fillStyle = glow;

    ctx.fillRect(
      x - 13,
      y - 13,
      26,
      26
    );


    // Epicenter point

    ctx.beginPath();

    ctx.arc(
      x,
      y,
      2.3,
      0,
      Math.PI * 2
    );

    ctx.fillStyle =
      `rgba(${CONFIG.epicenter}, ${fade})`;

    ctx.fill();

  }


  /* =======================================
     RENDER MAP AND EVENTS
     ======================================= */

  function render(now) {

    if (!width || !height) return;

    ctx.clearRect(0, 0, width, height);

    ctx.drawImage(

      mapCanvas,

      0,

      0,

      width,

      height

    );

    events.forEach(event => {

      drawEvent(event, now);

    });

  }


  /* =======================================
     ANIMATION LOOP

     Runs only during seismic events.
     ======================================= */

  function animate(now) {

    animationId = null;

    events = events.filter(event => {

      return now - event.start < CONFIG.duration;

    });

    render(now);

    if (events.length > 0) {

      animationId = requestAnimationFrame(
        animate
      );

    } else {

      if (statusText) {

        statusText.textContent = "Ready";

      }

    }

  }


  function startAnimation() {

    if (animationId !== null) return;

    animationId = requestAnimationFrame(
      animate
    );

  }


  /* =======================================
     CLICK INTERACTION
     ======================================= */

  canvas.addEventListener("click", event => {

    const rect = canvas.getBoundingClientRect();

    const x = event.clientX - rect.left;

    const y = event.clientY - rect.top;

    const [lon, lat] = unproject(x, y);

    createEvent(lon, lat);

  });


  /* =======================================
     KEYBOARD INTERACTION
     ======================================= */

  canvas.addEventListener("keydown", event => {

    if (

      event.key === "Enter" ||

      event.key === " "

    ) {

      event.preventDefault();

      randomBoundaryEvent();

    }

  });


  /* =======================================
     RESET BUTTON
     ======================================= */

  resetButton?.addEventListener("click", () => {

    events = [];

    if (animationId !== null) {

      cancelAnimationFrame(animationId);

      animationId = null;

    }

    if (coordinates) {

      coordinates.textContent =
        "—° N   —° E";

    }

    if (statusText && mapReady) {

      statusText.textContent = "Ready";

    }

    render(performance.now());

  });


  /* =======================================
     SCROLL INTERACTION
     ======================================= */

  const observer = new IntersectionObserver(

    entries => {

      entries.forEach(entry => {

        mapVisible =
          entry.isIntersecting &&
          entry.intersectionRatio >= 0.4;

      });

    },

    {

      threshold: [0, 0.4, 1]

    }

  );

  observer.observe(canvas);


  window.addEventListener(

    "scroll",

    () => {

      const currentScrollY = window.scrollY;

      const distance = Math.abs(
        currentScrollY - lastScrollY
      );

      if (distance < 30) return;

      lastScrollY = currentScrollY;


      if (!CONFIG.scrollEvents) return;

      if (!mapVisible) return;

      if (!mapReady) return;

      if (reducedMotion.matches) return;

      if (events.length > 0) return;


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


      // Collect real plate boundary coordinates
      // for scroll-triggered earthquakes.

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


      // Avoid triggering events beneath
      // the map's text overlays.

      boundaryPoints = boundaryPoints.filter(

        ([lon, lat]) => {

          return lat > -65 && lat < 68;

        }

      );


      mapReady = true;

      drawStaticMap();

      render(performance.now());


      if (statusText) {

        statusText.textContent = "Ready";

      }

    } catch (error) {

      console.error(
        "Unable to load geographic data:",
        error
      );

      if (statusText) {

        statusText.textContent =
          "Map unavailable";

      }

    }

  }


  /* =======================================
     RESPONSIVE RESIZING
     ======================================= */

  const resizeObserver = new ResizeObserver(

    () => {

      resizeCanvas();

    }

  );

  resizeObserver.observe(canvas);


  /* =======================================
     INITIALIZE
     ======================================= */

  resizeCanvas();

  loadMap();

})();
