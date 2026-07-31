<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/f136551b-77cb-4720-8a41-a11e75723fdf

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Set `ADMIN_PASSCODE` (required to log into `/admin`) and `ADMIN_SESSION_SECRET` in
   [.env.local](.env.local). See [.env.example](.env.example). Without `ADMIN_PASSCODE`
   the admin dashboard and every admin API stay disabled.
4. Run the app:
   `npm run dev`
