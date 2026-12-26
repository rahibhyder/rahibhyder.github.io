/* =========================================
   BROWNIAN MOTION SIMULATION
   Rahib Hyder
   ========================================= */

(() => {

  "use strict";


  /* =======================================
     CANVAS SETUP
     ======================================= */

  const canvas = document.getElementById(
    "brownian-canvas"
  );

  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  if (!ctx) return;


  /* =======================================
     CONFIGURATION

     Customize the appearance here.
     ======================================= */

  const CONFIG = {

    // Particle color (RGB)
    color: "49, 89, 184",

    // Particle transparency
    minOpacity: 0.10,
    maxOpacity: 0.32,

    // Particle density
    pixelsPerParticle: 11500,

    // Minimum and maximum particle counts
    minParticles: 25,
    maxParticles: 200,

    // Default visual particle radius
    baseSize: 2.4,

    // Physical-to-screen conversion
    pixelsPerMicrometer: 1.4,

    // Cursor interaction
    mouseRadius: 110,
    mouseStrength: 110,

    // Limit canvas resolution for performance
    maxPixelRatio: 2

  };


  /* =======================================
     DEFAULT PHYSICAL PARAMETERS
     ======================================= */

  const DEFAULTS = {

    temperature: 298,

    viscosity: 1.0,

    radius: 10

  };


  /* =======================================
     PHYSICAL CONSTANTS
     ======================================= */

  const BOLTZMANN = 1.380649e-23;


  /* =======================================
     SIMULATION STATE
     ======================================= */

  let temperature = DEFAULTS.temperature;

  let viscosity = DEFAULTS.viscosity;

  let radius = DEFAULTS.radius;

  let particles = [];

  let width = 0;
  let height = 0;

  let lastTime = null;

  let animationId = null;

  let diffusion = 0;


  /* =======================================
     ACCESSIBILITY
     ======================================= */

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  let paused = reducedMotion.matches;


  /* =======================================
     CURSOR POSITION
     ======================================= */

  const mouse = {

    x: 0,
    y: 0,

    active: false

  };


  /* =======================================
     HTML CONTROLS
     ======================================= */

  const temperatureSlider =
    document.getElementById("temperature");

  const viscositySlider =
    document.getElementById("viscosity");

  const radiusSlider =
    document.getElementById("radius");

  const temperatureValue =
    document.getElementById("temperature-value");

  const viscosityValue =
    document.getElementById("viscosity-value");

  const radiusValue =
    document.getElementById("radius-value");

  const resetButton =
    document.getElementById("reset-button");

  const pauseButton =
    document.getElementById("pause-button");


  /* =======================================
     RANDOM NUMBER HELPERS
     ======================================= */

  function randomBetween(min, max) {

    return min + Math.random() * (max - min);

  }


  /*
    Box–Muller transform.

    Generates two independent Gaussian
    random numbers with mean 0 and
    standard deviation 1.
  */

  function gaussianPair() {

    const u = 1 - Math.random();

    const v = Math.random();

    const magnitude = Math.sqrt(
      -2 * Math.log(u)
    );

    const angle = 2 * Math.PI * v;

    return [

      magnitude * Math.cos(angle),

      magnitude * Math.sin(angle)

    ];

  }


  /* =======================================
     STOKES–EINSTEIN EQUATION

     D = kBT / (6πηr)
     ======================================= */

  function calculateDiffusion() {

    // Convert mPa·s to Pa·s
    const eta = viscosity * 1e-3;

    // Convert nanometers to meters
    const r = radius * 1e-9;

    // Diffusion coefficient in m²/s
    const D =
      (BOLTZMANN * temperature) /
      (6 * Math.PI * eta * r);

    // Convert m²/s to µm²/s
    return D * 1e12;

  }


  /* =======================================
     PARTICLE CLASS
     ======================================= */

  class Particle {

    constructor() {

      this.x = Math.random() * width;

      this.y = Math.random() * height;

      this.opacity = randomBetween(

        CONFIG.minOpacity,

        CONFIG.maxOpacity

      );

      // Small visual variation
      this.sizeFactor = randomBetween(
        0.75,
        1.25
      );

    }


    /* Calculate the displayed radius */

    getSize() {

      const scale = Math.sqrt(
        radius / DEFAULTS.radius
      );

      return Math.max(

        0.8,

        CONFIG.baseSize *
        scale *
        this.sizeFactor

      );

    }


    /* Update particle position */

    update(dt, sigma) {

      const [dx, dy] = gaussianPair();


      // Brownian displacement

      this.x += dx * sigma;

      this.y += dy * sigma;


      /* Cursor repulsion */

      if (mouse.active) {

        const diffX = this.x - mouse.x;

        const diffY = this.y - mouse.y;

        const distance = Math.hypot(
          diffX,
          diffY
        );

        if (

          distance < CONFIG.mouseRadius &&
          distance > 0

        ) {

          const force = Math.pow(

            1 - distance / CONFIG.mouseRadius,

            2

          );

          const displacement =
            force *
            CONFIG.mouseStrength *
            dt;

          this.x +=
            (diffX / distance) *
            displacement;

          this.y +=
            (diffY / distance) *
            displacement;

        }

      }


      /* Periodic boundaries */

      this.x =
        ((this.x % width) + width) % width;

      this.y =
        ((this.y % height) + height) % height;

    }


    /* Render particle */

    draw() {

      ctx.beginPath();

      ctx.arc(

        this.x,

        this.y,

        this.getSize(),

        0,

        Math.PI * 2

      );

      ctx.fillStyle =
        `rgba(${CONFIG.color}, ${this.opacity})`;

      ctx.fill();

    }

  }


  /* =======================================
     CREATE PARTICLES
     ======================================= */

  function getParticleCount() {

    const area = width * height;

    const count = Math.round(
      area / CONFIG.pixelsPerParticle
    );

    return Math.min(

      CONFIG.maxParticles,

      Math.max(CONFIG.minParticles, count)

    );

  }


  function createParticles() {

    particles = [];

    const count = getParticleCount();

    for (let i = 0; i < count; i++) {

      particles.push(new Particle());

    }

  }


  /* =======================================
     CANVAS RESIZING
     ======================================= */

  function resizeCanvas() {

    const oldWidth = width;

    const oldHeight = height;

    width = Math.max(1, window.innerWidth);

    height = Math.max(1, window.innerHeight);

    const pixelRatio = Math.min(

      window.devicePixelRatio || 1,

      CONFIG.maxPixelRatio

    );

    canvas.width = Math.round(
      width * pixelRatio
    );

    canvas.height = Math.round(
      height * pixelRatio
    );

    canvas.style.width = width + "px";

    canvas.style.height = height + "px";

    ctx.setTransform(

      pixelRatio, 0,

      0, pixelRatio,

      0, 0

    );


    // Preserve particle positions when resizing

    if (oldWidth && oldHeight) {

      particles.forEach(particle => {

        particle.x *= width / oldWidth;

        particle.y *= height / oldHeight;

      });

    }


    // Adjust particle density

    const count = getParticleCount();

    while (particles.length < count) {

      particles.push(new Particle());

    }

    if (particles.length > count) {

      particles.length = count;

    }

    render();

  }


  /* =======================================
     RENDER
     ======================================= */

  function render() {

    ctx.clearRect(0, 0, width, height);

    particles.forEach(particle => {

      particle.draw();

    });

  }


  /* =======================================
     ANIMATION LOOP
     ======================================= */

  function animate(timestamp) {

    animationId = null;

    if (paused || document.hidden) {

      lastTime = null;

      return;

    }

    if (lastTime === null) {

      lastTime = timestamp;

    }


    // Time elapsed in seconds

    const dt = Math.min(

      (timestamp - lastTime) / 1000,

      0.05

    );

    lastTime = timestamp;


    // Standard deviation of displacement

    const sigma =
      Math.sqrt(2 * diffusion * dt) *
      CONFIG.pixelsPerMicrometer;


    // Update all particles

    particles.forEach(particle => {

      particle.update(dt, sigma);

    });

    render();

    animationId = requestAnimationFrame(
      animate
    );

  }


  /* =======================================
     START AND STOP ANIMATION
     ======================================= */

  function updateAnimation() {

    if (animationId !== null) {

      cancelAnimationFrame(animationId);

      animationId = null;

    }

    lastTime = null;

    if (pauseButton) {

      pauseButton.textContent =
        paused ? "Resume" : "Pause";

    }

    if (!paused && !document.hidden) {

      animationId = requestAnimationFrame(
        animate
      );

    } else {

      render();

    }

  }


  /* =======================================
     UPDATE PARAMETER DISPLAYS
     ======================================= */

  function updateControls() {

    if (temperatureValue) {

      temperatureValue.textContent =
        temperature + " K";

    }

    if (viscosityValue) {

      viscosityValue.textContent =
        viscosity.toFixed(1) + " mPa·s";

    }

    if (radiusValue) {

      radiusValue.textContent =
        radius + " nm";

    }

    diffusion = calculateDiffusion();

    render();

  }


  /* =======================================
     TEMPERATURE SLIDER
     ======================================= */

  temperatureSlider?.addEventListener(

    "input",

    function () {

      temperature = Number(this.value);

      updateControls();

    }

  );


  /* =======================================
     VISCOSITY SLIDER
     ======================================= */

  viscositySlider?.addEventListener(

    "input",

    function () {

      viscosity = Number(this.value);

      updateControls();

    }

  );


  /* =======================================
     PARTICLE RADIUS SLIDER
     ======================================= */

  radiusSlider?.addEventListener(

    "input",

    function () {

      radius = Number(this.value);

      updateControls();

    }

  );


  /* =======================================
     RESET BUTTON
     ======================================= */

  resetButton?.addEventListener(

    "click",

    function () {

      temperature = DEFAULTS.temperature;

      viscosity = DEFAULTS.viscosity;

      radius = DEFAULTS.radius;

      if (temperatureSlider) {

        temperatureSlider.value = temperature;

      }

      if (viscositySlider) {

        viscositySlider.value = viscosity;

      }

      if (radiusSlider) {

        radiusSlider.value = radius;

      }

      mouse.active = false;

      createParticles();

      updateControls();

    }

  );


  /* =======================================
     PAUSE BUTTON
     ======================================= */

  pauseButton?.addEventListener(

    "click",

    function () {

      paused = !paused;

      updateAnimation();

    }

  );


  /* =======================================
     MOUSE INTERACTION
     ======================================= */

  window.addEventListener(

    "pointermove",

    function (event) {

      if (event.pointerType === "touch") {

        return;

      }

      mouse.x = event.clientX;

      mouse.y = event.clientY;

      mouse.active = true;

    },

    { passive: true }

  );


  document.documentElement.addEventListener(

    "pointerleave",

    function () {

      mouse.active = false;

    }

  );


  window.addEventListener("blur", () => {

    mouse.active = false;

  });


  /* =======================================
     WINDOW EVENTS
     ======================================= */

  window.addEventListener(

    "resize",

    resizeCanvas

  );


  document.addEventListener(

    "visibilitychange",

    updateAnimation

  );


  reducedMotion.addEventListener(

    "change",

    event => {

      paused = event.matches;

      updateAnimation();

    }

  );


  /* =======================================
     INITIALIZE SIMULATION
     ======================================= */

  resizeCanvas();

  updateControls();

  updateAnimation();

})();
