# Catalyze Kenya app: hosting on Vercel

Thank you for hosting this! It's a plain static site plus one small function. There's no framework and no build step.

## What's in the folder

- `index.html`, `ui.js`, `style.css`, `install.js`, `sw.js` and `manifest.webmanifest`: the app itself.
- `brand/`: the logo, pictures, icons and Lato font (with its licence, OFL.txt).
- `api/index.js`: a small function at `/api` that passes the app's requests to our database service (Supabase). It stores nothing.
- `vercel.json`: security headers and the function's time limit.
- `package.json`: tells Vercel the function uses modern JavaScript.

## Steps

1. Create a **new Vercel project** on OneHope's team from this repository (catalyse-camp), the same way as the other two sites.
   - Root Directory: **app.catalyzecamp.com**
   - Framework preset: **Other**. Leave the build command and output directory empty.
   - Production branch: **main**, so nothing goes live until this folder is merged.
2. Add the address **app.catalyzecamp.com** to the project. Vercel shows the one DNS record to add on catalyzecamp.com. No new domain needs buying.
   - Please leave **ke.catalyzecamp.com** and **catalyzecamp.com** as they are.
3. Under **Settings → Environment Variables**, add these two. The Catalyze Kenya coordinator will share the values privately; please don't paste them in chats or emails.
   - `CATALYZE_FUNCTION_URL`
   - `CATALYZE_PROXY_SECRET`
4. Redeploy, then send the Catalyze Kenya coordinator the address.

Until step 3 is done, the page loads but registration shows "The app is not configured yet." That's expected.

## Good to know

- The page talks only to its own `/api`. The security headers block other scripts, frames and outside connections.
- The function keeps no data and no logs of form contents.
- This is a test build. Its forms say "sample" and "simulated" on purpose until the pilot has been signed off.
