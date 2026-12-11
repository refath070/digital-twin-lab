# Digital Twin Lab website

## Preview and edit

1. Open `index.html` in a browser to preview the site.
2. Open `editor.html` after publishing the site to GitHub Pages. Connect to your repository before editing to load the latest saved content.
3. Choose Current students, Alumni, Collaborators, Supervisor photo, Research themes, Dashboards, Publications, or News. Publications support a title, authors, journal, year, and DOI or paper link. For profile photos and dashboard thumbnails, you can upload JPG, PNG or WebP files up to 12 MB each. The editor resizes them and includes them in the content file.
4. Click **Update website**. The editor commits `assets/content.js` to the publishing branch. GitHub Pages redeploys the site automatically. Check **Settings → Pages** or the repository’s **Actions** tab to see when it finishes.
5. Use **Download backup** to keep an offline copy or manually publish by replacing `assets/content.js`. Use **Import a saved file** to load an offline copy after connecting. Importing a backup replaces the draft, so check it before publishing.

To connect, create a [fine-grained GitHub token](https://github.com/settings/personal-access-tokens/new). Under **Repository access**, select only the lab repository. Set **Contents** to **Read and write** under repository permissions. Paste the token into the editor on your own device. The editor sends it directly to GitHub’s API and keeps it in memory until you disconnect or close the page. You can also open the editor locally. The **Update website** button publishes to the connected GitHub Pages repository.

## Publish for free on GitHub Pages

1. Sign in to GitHub and create a public repository owned by your lab or team. Use a name such as `digital-twin-lab`.
2. Upload the extracted website files to the repository’s root, including the entire `assets` folder. The repository root should contain `index.html` and `editor.html`. If the site is already published, upload the new `editor.html`, `assets/editor.js`, `assets/editor-publish.js`, and `assets/editor.css` to upgrade the editor while keeping your current content.
3. Open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
4. Use **Visit site** in the Pages settings after GitHub finishes publishing. Update files in the same branch to publish future changes.

GitHub Pages guide: https://docs.github.com/en/pages/quickstart

## Content

- Supervisor profile and institutional contact: https://kuet.ac.bd/idm/ihossain
- Institute of Disaster Management: https://kuet.ac.bd/idm
- Publication links lead to the individual papers. The hero is an AI-generated mangrove illustration.
- Edit `index.html` to change the name, supervisor profile, or contact copy.
