/* =========================================
   SCIENCE OLYMPIAD TEST ARCHIVE

   Add new tests and seasons below.
   ========================================= */

const seasons = {

  "2026–2027": [

    {
      event: "Rocks and Minerals",
      tournament: "Mason Invitational",
      division: "C",
      authors: "Ziang Zhuang",
      test: "",
      key: ""
    },

    {
      event: "Remote Sensing",
      tournament: "UT Invitational",
      division: "B and C",
      authors: "Shreyas Ekanathan",
      test: "",
      key: ""
    }

  ],


  "2025–2026": [

    {
      event: "Dynamic Planet",
      tournament: "Lexington Invitational",
      division: "C",
      authors: "Dylan Yang",
      test: "",
      key: ""
    },

    {
      event: "Rocks and Minerals",
      tournament: "Lexington Invitational",
      division: "C",
      authors: "Giovanni Nicolai and William Yan",
      test: "",
      key: ""
    }

  ]

};


/* =========================================
   AUTOMATIC TEST FORMATTING
   ========================================= */

function createTest({

  event,
  tournament,
  division,
  authors,
  test,
  key,
  resources,
  notes,
  comments,
  restricted = false,
  reason = "Not Releasable"

}) {

  return `

    <div class="test-wrapper">

      <div class="test-entry">

        <div class="test-info">

          <h3>${event}</h3>

          <p>
            ${tournament} ·
            ${division === "B and C"
              ? "Divisions B and C"
              : "Division " + division}
          </p>

          ${authors
            ? `<p>Co-written with ${authors}</p>`
            : ""
          }

          ${notes
            ? `<p class="test-notes">${notes}</p>`
            : ""
          }

        </div>


        <div class="test-links">

          ${restricted

            ? `

              <span class="test-restricted">
                ${reason}
              </span>

            `

            : `

              ${test
                ? `<a href="${test}"
                      target="_blank"
                      rel="noopener">
                      Test ↗
                   </a>`
                : ""
              }

              ${key
                ? `<a href="${key}"
                      target="_blank"
                      rel="noopener">
                      Key ↗
                   </a>`
                : ""
              }

              ${resources
                ? `<a href="${resources}"
                      target="_blank"
                      rel="noopener">
                      Resources ↗
                   </a>`
                : ""
              }

              ${!test && !key && !resources
                ? `<span class="test-unavailable">
                     Coming soon
                   </span>`
                : ""
              }

            `

          }

        </div>

      </div>


      ${comments
        ? `

          <details class="test-comments">

            <summary>Comments</summary>

            <div class="test-comments-content">

              ${comments
                .trim()
                .split(/\n\s*\n/)
                .map(paragraph =>
                  `<p>${paragraph.trim()}</p>`
                )
                .join("")
              }

            </div>

          </details>

        `
        : ""
      }

    </div>

  `;

}

/* =========================================
   GENERATE COLLAPSIBLE SEASONS
   ========================================= */

const archive = document.getElementById("test-archive");

archive.innerHTML = Object.entries(seasons)

  .map(([year, tests], index) => `

    <details class="season-dropdown"
             ${index === 0 ? "open" : ""}>

      <summary class="season-heading">

        ${year}

        <span class="test-count">

          ${tests.length}
          ${tests.length === 1 ? "test" : "tests"}

        </span>

      </summary>

      ${tests.map(createTest).join("")}

    </details>

  `)

  .join("");
