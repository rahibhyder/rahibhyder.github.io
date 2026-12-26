/* =========================================
   SCIENCE OLYMPIAD TEST ARCHIVE

   Add new tests and seasons below.
   ========================================= */

const seasons = {

  "2026–2027": [
   {
      event: "Dynamic Planet",
      tournament: "Massachusetts Science Olympiad State Tournament",
      division: "C",
      test: "",
      key: ""
    },
   
     {
      event: "Rocks and Minerals",
      tournament: "Stanford Science Olympiad Invitational",
      division: "C",
      authors: "Connor Chang",
      test: "",
      key: ""
    },
   
     {
      event: "Rocks and Minerals",
      tournament: "Golden Gate Science Olympiad Invitational",
      division: "C",
      authors: "Advai Srinivasan and Ellie Chang",
      test: "",
      key: ""
    },
     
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
      event: "Astronomy",
      tournament: "Lexington Invitational",
      division: "C",
      authors: "Ethan Chen",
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
    },

     {
      event: "Rocks and Minerals",
      tournament: "Jordan Invitational",
      division: "C",
      authors: "Aaron Wu, Shaleen Bhattacharya, Edlyn Wang, and Gio Nicolai",
      test: "",
      key: ""
    },

   {
      event: "Meteorology",
      tournament: "Harvard Invitational",
      division: "B",
      test: "",
      key: ""
    },

   {
      event: "Rocks and Minerals",
      tournament: "Mason Invitational",
      division: "C",
      authors: "Giovanni Nicolai and Angela Tang",
      test: "",
      key: ""
    },

      {
      event: "Rocks and Minerals",
      tournament: "GullSO Invitational",
      division: "C",
      authors: "Elliot Wallis and Kunal Shah",
      test: "",
      key: ""
    },
   
   {
      event: "Meteorology",
      tournament: "Mason Invitational",
      division: "B",
      authors: "William Huang",
      test: "",
      key: ""
    },

   {
      event: "Rocks and Minerals",
      tournament: "Rickards Invitational",
      division: "C",
      authors: "Emmy Bonser",
      test: "",
      key: ""
    }
   
  ],

"2024–2025": [
       {
      event: "Dynamic Planet",
      tournament: "Lexington Invitational",
      division: "C",
      authors: "Shreyas Ekanathan and Raymond Gao",
      test: "",
      key: ""
    },

       {
      event: "Dynamic Planet",
      tournament: "GullSO Invitational",
      division: "C",
      authors: "Edlyn Wang",
      test: "",
      key: ""
    }
   
],

"2023–2024": [
       {
      event: "Dynamic Planet",
      tournament: "Lexington Invitational",
      division: "B and C",
      authors: "David Zhou, Shreyas Ekanathan, and Zack Zhang",
      test: "",
      key: ""
    },

       {
      event: "Fossils",
      tournament: "Lexington Invitational",
      division: "B and C",
      authors: "David Zhou",
      test: "",
      key: ""
    },

   {
      event: "Dynamic Planet",
      tournament: "Massachusetts Science Olympiad State Tournament",
      division: "B",
      authors: "David Zhou",
      test: "",
      key: ""
    },
   
],

"2022–2023": [
       {
      event: "Rocks and Minerals",
      tournament: "Lexington Invitational",
      division: "C",
      authors: "Jaime Yu and David Zhou",
      test: "",
      key: ""
    },

       {
      event: "Dynamic Planet",
      tournament: "Lexington Invitational",
      division: "B",
      authors: "Ryan Eto and Arran Ferguson",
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
