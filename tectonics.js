<!-- ======================================
     TECTONIC PLATES & SEISMIC WAVES
     ====================================== -->

<section class="tectonics-section">

  <div class="tectonics-heading">

    <h2>A little seismology.</h2>

    <button id="seismic-reset" type="button">
      Reset
    </button>

  </div>

  <p class="tectonics-description">
    Click anywhere on the map to generate a seismic event.
  </p>


  <!-- INTERACTIVE MAP -->

  <div class="tectonics-map">

    <canvas
      id="tectonics-canvas"
      tabindex="0"
      aria-label="Interactive world map of tectonic plate
      boundaries. Click to generate seismic waves or
      press Enter for a random seismic event.">
    </canvas>


    <!-- MAP STATUS -->

    <div class="map-status">

      <span class="status-dot"></span>

      <span id="seismic-status">
        Loading map
      </span>

    </div>


    <!-- EPICENTER COORDINATES -->

    <div class="map-coordinates"
         id="seismic-coordinates">

      —° N &nbsp; —° E

    </div>


    <!-- MAP LEGEND -->

    <div class="map-legend">

      <span class="legend-item">
        <span class="legend-line boundary-line"></span>
        Plate boundary
      </span>

      <span class="legend-item">
        <span class="legend-line p-wave-line"></span>
        P-wave
      </span>

      <span class="legend-item">
        <span class="legend-line s-wave-line"></span>
        S-wave
      </span>

    </div>

  </div>


  <!-- OPTIONAL EXPLANATION -->

  <details class="tectonics-explanation">

    <summary>What's happening here?</summary>

    <p>
      Earth's lithosphere is divided into tectonic
      plates that move relative to one another.
      Many earthquakes occur along their boundaries
      as accumulated stress is suddenly released.
    </p>

    <p>
      The faster, blue rings represent primary
      waves (P-waves), while the slower, gold rings
      represent secondary waves (S-waves).
    </p>

    <p>
      The map uses geographic plate boundary data.
      The seismic waves are a simplified visual
      representation rather than a real-time
      earthquake simulation.
    </p>

    <p class="map-attribution">

      Geographic data:
      <a href="https://github.com/fraxen/tectonicplates"
         target="_blank"
         rel="noopener">
        Peter Bird's PB2002 model
      </a>

      ·

      <a href="https://www.naturalearthdata.com/"
         target="_blank"
         rel="noopener">
        Natural Earth
      </a>

    </p>

  </details>

</section>
