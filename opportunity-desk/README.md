# Opportunity Desk

Opportunity Desk is an evidence-based internship discovery dashboard for May–July 2027. It links public engineering signals to scoped project ideas and shows feasibility and application status alongside each opportunity.

- Search and filter companies, compare up to three side by side, and open the evidence behind each proposed project.
- Review the proposed deliverable, technology, mentorship signals, hiring capacity and summer timing.
- Track applications, add companies manually and prepare editable outreach drafts for review.

## Run locally

Use Node.js 24 or newer. The project has no npm dependencies.

```sh
npm run dev
```

Open [localhost:4173](http://127.0.0.1:4173). The preview starts with sample companies and uses in-memory SQLite, so tracker edits reset when the server restarts. Approving a draft opens it in Gmail for manual sending. LinkedIn notes are copyable.

## Build and hosting

```sh
npm run build
```

The build produces a Worker ES module at `dist/server/index.js`. The hosted app was built for a private ChatGPT Sites deployment with a D1 binding named `DB` and the SQL migration in `drizzle/`. The source includes a portable hosting manifest. Keep the Worker behind a trusted gateway that sets `oai-authenticated-user-id` after sign-in and restricts `/mcp` and `/research-service` to the owner. Use the preview adapter on loopback for local development.

## Research workflow

`get_research_status` returns recent batch IDs and priority companies. `save_company_research` imports a batch of 30–45 proposals and supports identical retries by batch ID. Each proposal includes its public evidence URL, an inferred challenge, a scoped contribution and a measurable outcome. These tools have no outreach capability.

This repository includes public sample company information and placeholder applicant details.
