export const reviewedOn = "3 December 2026";

export const companies = [
  {
    "id": "sarvam",
    "name": "Sarvam AI",
    "mark": "Sa",
    "color": "lavender",
    "sector": "Speech & language AI",
    "location": "Bengaluru · Delhi",
    "track": [
      "AI & ML",
      "Backend"
    ],
    "summary": "Indian-language models with developer APIs for speech recognition, translation and synthesis.",
    "sources": {
      "stt": [
        "Saaras API documentation",
        "https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras"
      ],
      "tts": [
        "Bulbul language documentation",
        "https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/how-to/set-the-language"
      ],
      "jobs": [
        "Sarvam careers",
        "https://www.sarvam.ai/careers"
      ],
      "intern": [
        "Product research internship listing mirror",
        "https://app.prupro.com/internships/2606"
      ],
      "ml": [
        "Speech data intern listing · historical/indexed",
        "https://jobs.ashbyhq.com/sarvam/5588ec03-74d6-4b45-aa66-bace8ce1d38b"
      ],
      "team": [
        "Sarvam founders and investors",
        "https://www.sarvam.ai/about-us"
      ]
    },
    "signals": [
      {
        "kind": "Product",
        "source": "stt",
        "text": "The Saaras documentation describes transcription, transliteration and code-mixed output modes."
      },
      {
        "kind": "Product",
        "source": "tts",
        "text": "The Bulbul documentation lists Marathi among supported languages and documents REST, HTTP streaming and WebSocket interfaces."
      },
      {
        "kind": "Hiring",
        "source": "jobs",
        "text": "The careers page lists dedicated evaluation, API platform and telephony roles."
      }
    ],
    "tasks": [
      {
        "title": "Marathi–English speech evaluation set",
        "track": "AI & ML",
        "weeks": "8–10 weeks",
        "sources": [
          "stt",
          "jobs"
        ],
        "tech": [
          "Python",
          "pandas",
          "pytest",
          "Saaras API"
        ],
        "skills": "Speech evaluation, transcription normalization, error analysis",
        "hypothesis": "A small code-switching benchmark could make regressions easier to spot for mixed Marathi–English audio.",
        "deliverable": "An approved 100-utterance fixture set, a baseline of word error rates with error categories, and a reproducible evaluation script.",
        "dependency": "Approved audio and reference transcripts, API quota, and a speech-team reviewer."
      },
      {
        "title": "Streaming speech latency benchmark",
        "track": "Backend",
        "weeks": "8–10 weeks",
        "sources": [
          "tts",
          "jobs"
        ],
        "tech": [
          "Python",
          "asyncio",
          "WebSocket",
          "Bulbul API"
        ],
        "skills": "Asynchronous networking, latency measurement, test design",
        "hypothesis": "A reproducible comparison could help developers understand first-audio latency and reconnect behaviour across streaming modes.",
        "deliverable": "A test runner for a fixed prompt set, p50/p95 first-audio timing and reconnect reports, and a short usage guide.",
        "dependency": "An approved test quota, published API limits and a reviewer on the speech or API platform team."
      }
    ],
    "size": {
      "label": "Multiple engineering teams",
      "detail": "The careers page separates product engineering, platform infrastructure and security. A reliable team size was unavailable.",
      "sources": [
        "jobs"
      ]
    },
    "mentor": {
      "label": "Potential reviewers",
      "detail": "Dedicated evaluation and API platform roles suggest relevant reviewers. Individual availability and review cadence are unknown.",
      "sources": [
        "jobs"
      ],
      "status": "potential"
    },
    "capacity": {
      "label": "Engineering hiring signal",
      "detail": "Public engineering listings and disclosed investors suggest general hiring activity. Summer intern headcount and stipend are unknown.",
      "sources": [
        "jobs",
        "team"
      ],
      "status": "signal"
    },
    "history": {
      "label": "Intern roles documented",
      "detail": "An indexed Sarvam speech-data engineering internship and a third-party mirror of a product research internship show prior recruiting activity. Check the careers page for current openings.",
      "sources": [
        "intern",
        "ml"
      ],
      "status": "documented"
    },
    "urgency": {
      "label": "Hiring-aligned",
      "detail": "Current evaluations and platform hiring suggest these are active engineering areas. Intern-specific priorities still need validation.",
      "sources": [
        "jobs"
      ],
      "status": "active"
    },
    "fit": {
      "label": "Intern route documented",
      "detail": "Prior intern listings provide a route to investigate. Ask about a May–July intake, duration and Bengaluru or Delhi expectations.",
      "sources": [
        "intern",
        "jobs"
      ],
      "status": "route"
    },
    "decision": [
      [
        "Dr. Pratyush Kumar",
        "Co-founder · potential technical sponsor",
        "team"
      ],
      [
        "Dr. Vivek Raghavan",
        "Co-founder · company-listed",
        "team"
      ]
    ],
    "recruiting": [
      [
        "Sarvam careers",
        "Official recruiting channel",
        "jobs"
      ]
    ],
    "next": "Check the careers page for a speech or platform intern opening. If the date range is unclear, verify whether the team can support an 8–10 week May–July project."
  },
  {
    "id": "appsmith",
    "name": "Appsmith",
    "mark": "A",
    "color": "aqua",
    "sector": "Developer tools",
    "location": "Remote company",
    "track": [
      "Full-stack",
      "Backend"
    ],
    "summary": "Open-source development platform for building internal tools and connecting them to external data.",
    "sources": {
      "release": [
        "Appsmith GitHub releases",
        "https://github.com/appsmithorg/appsmith/releases?after=v1.5.7"
      ],
      "openai": [
        "OpenAI datasource docs",
        "https://docs.appsmith.com/connect-data/reference/open-ai"
      ],
      "repo": [
        "Appsmith open-source repository",
        "https://github.com/appsmithorg/appsmith"
      ],
      "team": [
        "Appsmith team and leadership",
        "https://www.appsmith.com/team"
      ],
      "jobs": [
        "Appsmith careers",
        "https://www.appsmith.com/careers"
      ]
    },
    "signals": [
      {
        "kind": "Release",
        "source": "release",
        "date": "October 2026",
        "text": "The v2.5.1 notes say the legacy Appsmith AI datasource reached end of life and direct users toward provider datasources."
      },
      {
        "kind": "Product",
        "source": "openai",
        "text": "The OpenAI datasource guide documents how external provider connections are configured."
      },
      {
        "kind": "Open source",
        "source": "repo",
        "text": "Appsmith maintains its platform source and contribution entry points on GitHub."
      }
    ],
    "tasks": [
      {
        "title": "AI datasource migration starter kit",
        "track": "Full-stack",
        "weeks": "6–8 weeks",
        "sources": [
          "release",
          "openai"
        ],
        "tech": [
          "JavaScript",
          "REST",
          "JSON",
          "Appsmith"
        ],
        "skills": "Integration testing, technical writing, example application design",
        "hypothesis": "A tested example could help teams recreate common flows after migrating away from the legacy datasource.",
        "deliverable": "A sample app for two query patterns, a mapping guide, and a mock-backed checklist for authentication, error responses and output shape.",
        "dependency": "Maintainer agreement on a target provider and legacy flows worth documenting."
      },
      {
        "title": "Datasource integration contract tests",
        "track": "Backend",
        "weeks": "8–10 weeks",
        "sources": [
          "repo",
          "openai"
        ],
        "tech": [
          "Java",
          "JUnit",
          "WireMock",
          "REST"
        ],
        "skills": "HTTP mocking, integration testing, error handling",
        "hypothesis": "A scoped contract suite could give maintainers quicker feedback on how a datasource handles provider errors.",
        "deliverable": "A mock-backed test suite for one plugin covering success, timeout, rate-limit and malformed responses, with a CI command and contributor notes.",
        "dependency": "A maintainer to confirm the plugin, existing test conventions and expected error behaviour."
      }
    ],
    "size": {
      "label": "Distributed product team",
      "detail": "The team page reports 80+ employees and a remote setup. Careers describes cross-functional pods. The headcount is company-reported and undated.",
      "sources": [
        "team",
        "jobs"
      ]
    },
    "mentor": {
      "label": "Potential reviewers",
      "detail": "An open-source repository and a named CTO provide a path to find a reviewer. Dedicated intern mentorship is unverified.",
      "sources": [
        "team",
        "repo"
      ],
      "status": "potential"
    },
    "capacity": {
      "label": "Limited public signal",
      "detail": "The careers page showed no open roles at the research check. It invites proposals via its talent network. Intern budget remains unknown.",
      "sources": [
        "jobs"
      ],
      "status": "limited"
    },
    "history": {
      "label": "Unknown",
      "detail": "A public engineering intern intake was not verified in the sources reviewed.",
      "sources": [],
      "status": "unknown"
    },
    "urgency": {
      "label": "Release-aligned",
      "detail": "The legacy datasource removal provides a concrete reason to check migration needs. The team’s summer priority is unknown.",
      "sources": [
        "release"
      ],
      "status": "active"
    },
    "fit": {
      "label": "Timing unverified",
      "detail": "The proposed scopes fit the calendar on paper. A paid summer slot, remote eligibility and supervision need confirmation.",
      "sources": [
        "jobs"
      ],
      "status": "unverified"
    },
    "decision": [
      [
        "Arpit Mohan",
        "Co-founder & CTO · company-listed",
        "team"
      ]
    ],
    "recruiting": [
      [
        "Devin McIntire",
        "Head of People · company-listed",
        "team"
      ],
      [
        "Appsmith careers",
        "Talent network and openings",
        "jobs"
      ]
    ],
    "next": "Check the contribution issues for overlap, then use a small sample or test case to frame a project proposal if a summer intake is available."
  },
  {
    "id": "postman",
    "name": "Postman",
    "mark": "P",
    "color": "amber",
    "sector": "API tooling",
    "location": "Bengaluru roles",
    "track": [
      "Backend",
      "Developer tools"
    ],
    "summary": "API development platform with tooling for collections, command-line workflows and automated testing.",
    "sources": {
      "cli": [
        "CLI Generator announcement",
        "https://blog.postman.com/introducing-the-cli-generator/"
      ],
      "runs": [
        "Collection runs in Postman CLI",
        "https://learning.postman.com/docs/postman-cli/postman-cli-run-collection"
      ],
      "jobs": [
        "Postman open positions",
        "https://www.postman.com/company/careers/open-positions/"
      ],
      "team": [
        "About Postman and its founders",
        "https://www.postman.com/company/about-postman/"
      ],
      "funding": [
        "Series D announcement",
        "https://blog.postman.com/postman-announces-series-d/"
      ]
    },
    "signals": [
      {
        "kind": "Release",
        "source": "cli",
        "date": "20 April 2026",
        "text": "Postman announced a generator that turns OpenAPI specs or Postman Collections into command-line tools."
      },
      {
        "kind": "Product",
        "source": "runs",
        "text": "The Postman CLI documentation describes running API collections and integrating those runs into CI workflows."
      },
      {
        "kind": "Hiring",
        "source": "jobs",
        "text": "The public openings page lists engineering roles in Bengaluru, including backend and systems work."
      }
    ],
    "tasks": [
      {
        "title": "OpenAPI-to-CLI compatibility fixtures",
        "track": "Developer tools",
        "weeks": "8–10 weeks",
        "sources": [
          "cli"
        ],
        "tech": [
          "OpenAPI",
          "YAML",
          "Node.js",
          "Shell"
        ],
        "skills": "API schema design, test harnesses, golden-file testing",
        "hypothesis": "A fixture matrix could highlight CLI generation edge cases across different OpenAPI input shapes.",
        "deliverable": "Twelve public or synthetic specifications covering pagination, enum parameters and multipart requests, smoke tests for the generated commands, and a reproducible compatibility report.",
        "dependency": "An agreed generator build and maintainer review of unsupported spec features."
      },
      {
        "title": "Reusable API collection CI template",
        "track": "Backend",
        "weeks": "6–8 weeks",
        "sources": [
          "runs"
        ],
        "tech": [
          "Postman CLI",
          "GitHub Actions",
          "JavaScript",
          "JSON"
        ],
        "skills": "CI pipelines, API test design, debugging reports",
        "hypothesis": "A small reference repo could make it easier for API teams to adopt repeatable collection checks.",
        "deliverable": "A demo API and collection with a CI workflow, five test scenarios, sample failure reports and setup instructions.",
        "dependency": "A developer-experience reviewer to select the target CI setup and reporting format."
      }
    ],
    "size": {
      "label": "Multiple engineering teams",
      "detail": "The openings page shows teams spanning flows, backend and engineering management. No verified count for the local team was available.",
      "sources": [
        "jobs"
      ]
    },
    "mentor": {
      "label": "Potential reviewers",
      "detail": "The product and hiring evidence point to API tooling teams. A designated summer mentor is unknown.",
      "sources": [
        "cli",
        "jobs"
      ],
      "status": "potential"
    },
    "capacity": {
      "label": "Engineering hiring signal",
      "detail": "Bengaluru engineering jobs are listed. The 2021 Series D provides historical funding context. 2027 intern headcount is unknown.",
      "sources": [
        "jobs",
        "funding"
      ],
      "status": "signal"
    },
    "history": {
      "label": "Unknown",
      "detail": "An official engineering internship route for this location was not verified in the reviewed sources.",
      "sources": [],
      "status": "unknown"
    },
    "urgency": {
      "label": "Release relevance",
      "detail": "The CLI release makes compatibility a reasonable area to explore. A team-confirmed gap or deadline is unknown.",
      "sources": [
        "cli"
      ],
      "status": "steady"
    },
    "fit": {
      "label": "Timing unverified",
      "detail": "Bengaluru engineering presence is documented. The May–July dates, team match and internship eligibility need confirmation.",
      "sources": [
        "jobs"
      ],
      "status": "unverified"
    },
    "decision": [
      [
        "Ankit Sobti",
        "Co-founder · potential sponsor, team owner unconfirmed",
        "team"
      ]
    ],
    "recruiting": [
      [
        "Postman open positions",
        "Official recruiting channel",
        "jobs"
      ]
    ],
    "next": "Look for the engineering manager who owns CLI or developer experience and check whether that team runs a summer internship intake."
  }
];
