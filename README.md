# Opportunity Desk

An interactive portfolio demo for finding engineering internship opportunities from public evidence. Try the May–July 2027 example workspace to shortlist companies, compare up to three proposed projects, review draft outreach, and track sample applications.

The landing page uses a Canvas 2D lens rendered from procedural gold filaments. It tilts on hover, can be paused, and renders a still image when reduced motion is enabled.

## Run locally

From this directory, run `python3 -m http.server 4173 --bind 127.0.0.1 --directory public` and open http://127.0.0.1:4173.

The demo uses sample company records and saves edits in your browser. Drafts are copyable. The demo has no account, send integration, shared database, or connection to the private research workspace.

## Deploy to Vercel

Import this directory as a Vercel project. Use the Other framework preset, leave the build command empty, and serve the `public` directory. The included `vercel.json` sets the framework and output directory.
