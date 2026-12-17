<a href="https://github.com/VAIBHAVIIIIIII"><img src="sketch.svg" width="100%" alt="Opportunity Desk — where should i apply? Back to Vaibhavi’s sketchbook"/></a>

## Opportunity Desk

**Explore:** [Local demo](#run-locally) · [Deployment](#deploy-to-vercel) · [Full application](#full-application-source)

| Discover | Compare | Act |
| --- | --- | --- |
| Explore sample engineering opportunities | Evaluate project ideas and company context | Draft outreach and track applications in the full application |


An interactive portfolio demo for exploring engineering internship opportunities, comparing project ideas and drafting outreach. The workspace uses sample records and saves edits locally in your browser.

The landing page features a procedural canvas lens, with pause and reduced-motion support.

## Run locally

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

Open http://127.0.0.1:4173. This is a demo: it has no account, email sending, shared database or connection to a private research workspace.

## Deploy to Vercel

Import the repository using the Other framework preset and no build command. The project files are in the repository root.

## Full application source

The [Opportunity Desk application](opportunity-desk/) includes a company comparison dashboard, an application tracker, editable outreach drafts, and a Worker-backed research import service. See its [README](opportunity-desk/README.md) for local setup and hosting requirements.
