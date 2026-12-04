# Opportunity Desk

Opportunity Desk is an evidence-based internship discovery dashboard for May–July 2027. It turns public engineering signals into scoped project ideas and keeps feasibility and application status visible alongside each opportunity.

- Search and filter companies, compare up to three side by side, and open the evidence behind each proposed project.
- Review the proposed deliverable, technology, mentorship signals, hiring capacity and summer timing.
- Track applications, add companies manually and prepare editable outreach drafts for review.

## Run locally

Use Node.js 24 or newer.

    npm run dev

Open http://127.0.0.1:4173. The preview starts with sample companies and uses an in-memory SQLite database, so tracker edits last until the preview server restarts. Approve a draft in the interface to open it in Gmail for manual sending. LinkedIn notes are copyable.

## Build

    npm run build

The output is a Worker ES module in `dist/server/index.js`. Hosted deployment requires a D1 binding named `DB`, the SQL migration in `drizzle/`, and a trusted sign-in gateway. The gateway must strip any client-supplied `oai-authenticated-user-id`, set it only after sign-in, and restrict the research service to the site owner before forwarding requests to the Worker. The local preview adapter is intended for development on loopback.

The sample project uses public company information and placeholder applicant details.
