# Putting Vision 4 Revision online (GitHub Pages) — beginner guide

This guide assumes you have never used GitHub. It takes about 20 minutes the first time. Everything is free.

You will:
1. get the project onto your computer,
2. create a free GitHub account,
3. publish the project to GitHub with the **GitHub Desktop** app (no command line), and
4. switch on **GitHub Pages**, which gives you a web address that works on any device.

---

## Part 1 — Get the project onto your computer

1. Download **`vision-4-revision.zip`** (the file Claude sent you).
2. Find it in your *Downloads* folder and unzip it:
   - **Mac:** double-click the zip. A folder `vision-4-revision` appears.
   - **Windows:** right-click the zip → **Extract All…** → **Extract**.
3. Move the `vision-4-revision` folder somewhere permanent, e.g. your *Documents* folder.
   (Keep the folder intact — it contains a hidden `.git` folder with the project history, which GitHub Desktop uses.)

*Optional: try it locally now.* Mac: double-click `start.command` (if macOS says it can't be opened,
right-click it → **Open** → **Open**). Windows: double-click `start.bat`. A browser tab opens at
`http://localhost:8000`. These need Python; if that's a hassle, skip this — the online version in Part 4 needs nothing installed.

## Part 2 — Create a GitHub account

1. Go to <https://github.com/signup>.
2. Enter your email, choose a password and a **username** (it will appear in your web address,
   e.g. `https://yourname.github.io/...`), and verify your email.
3. The free plan is all you need.

## Part 3 — Publish the project with GitHub Desktop

1. Download GitHub Desktop from <https://desktop.github.com> and install it.
2. Open it and choose **Sign in to GitHub.com**. Your browser opens; click **Authorize desktop**, then return to the app.
   If asked to "Configure Git", keep the suggested name/email and click **Finish**.
3. In GitHub Desktop: **File → Add local repository…** → **Choose…** → select the `vision-4-revision` folder
   → **Add repository**.
4. Click the blue **Publish repository** button (top bar).
   - Name: `vision-4-revision` (or anything you like — it becomes part of the web address).
   - **Untick "Keep this code private".** (Free GitHub Pages needs a public repository. Your *progress* is never
     uploaded — it stays in your browser — only the app's code and questions are public.)
   - Click **Publish repository**.
5. When it finishes, choose **Repository → View on GitHub** to open it in your browser.

<details>
<summary>Alternative without GitHub Desktop (upload in the browser)</summary>

1. On github.com click **+** (top right) → **New repository**. Name it `vision-4-revision`, choose **Public**,
   leave everything else unticked, click **Create repository**.
2. Click **uploading an existing file**.
3. Open the `vision-4-revision` folder on your computer, select **everything except the `tests` folder** and drag
   it onto the upload page (GitHub accepts at most 100 files per upload). Click **Commit changes**.
4. Click **Add file → Upload files** again, drag in the `tests` folder, **Commit changes**.

(Hidden files such as `.nojekyll` and `.github` are optional; on a Mac you can show them in Finder with
⌘ + Shift + . if you want to include them.)
</details>

## Part 4 — Turn on GitHub Pages

1. On your repository page on github.com, click **Settings** (the gear tab, top right of the repository).
2. In the left sidebar click **Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Under **Branch**, choose **`main`** and folder **`/ (root)`**, then click **Save**.
5. Wait 1–2 minutes and refresh the page. A box appears: **"Your site is live at
   `https://<your-username>.github.io/vision-4-revision/`"**. Click **Visit site**.
6. Bookmark that address (and on a phone, "Add to Home Screen").

That's it — the app now works from any browser, for free.

## Keeping your progress safe

Your answers are stored **in the browser you use**, not on GitHub. Different browsers, computers, or a private
window each have separate data. Use **Settings → Export data** every week or two and keep the file
(e.g. in your cloud drive). To continue on another device, open the site there and use **Settings → Import**.

## Updating the app later

If you (or Claude) change files later:
- **GitHub Desktop:** put the changed files into your `vision-4-revision` folder, open GitHub Desktop, type a short
  summary (bottom left), click **Commit to main**, then **Push origin**. The site updates within a couple of minutes.
- **Browser:** on the repository page use **Add file → Upload files** with the changed files and **Commit changes**.

Updating the app never deletes your progress (it lives in your browser), but exporting a backup first never hurts.

## Troubleshooting

| Problem | Fix |
|---|---|
| Pages shows a 404 | Wait a few minutes; check Settings → Pages shows branch `main` and `/ (root)`; make sure `index.html` is at the top level of the repository, not inside another folder. |
| The page says "Please open via a local web server" | You opened `index.html` directly from your computer. Use the GitHub Pages address (or the start script). |
| Maths shows as raw `$...$` text | The `vendor` folder didn't upload. Upload it again. |
| My progress disappeared | You may be in a different browser, profile or private window, or the browser data was cleared. Import your latest backup. |
| GitHub Desktop "Publish" is greyed out / asks for an account | Sign in via **File → Options → Accounts** (Windows) or **GitHub Desktop → Settings → Accounts** (Mac). |
