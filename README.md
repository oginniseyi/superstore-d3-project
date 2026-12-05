# Interactive Superstore Sales & Profit Explorer

**Student:** Oluwaseyi Oginni  
**Course:** FA26: Visualizing Info  
**Final project technology:** D3.js

## Files

- `index.html` — live interactive D3 visualization
- `documentation.html` — project documentation, design rationale, screenshots, findings, and video section
- `data/superstore.csv` — cleaned 8-attribute project dataset (10,194 rows)
- `js/d3.v3.min.js` — local D3 library so the project does not depend on a CDN
- `js/visualization.js` — data loading, aggregation, scales, axes, rendering, filters, tooltips, and linked interaction
- `css/style.css` — project styling
- `images/` — wireframe and screenshots used in documentation
- `video-script.txt` — 2–4 minute narration script

## Recommended GitHub repository

Create a public repository named:

`superstore-d3-project`

For the GitHub username **oginniseyi**, the expected Pages URLs will be:

- Visualization: `https://oginniseyi.github.io/superstore-d3-project/`
- Documentation: `https://oginniseyi.github.io/superstore-d3-project/documentation.html`

## Upload and publish to GitHub Pages

1. Sign in to GitHub.
2. Click the **+** icon at the top-right and choose **New repository**.
3. Repository name: `superstore-d3-project`.
4. Set the repository to **Public** and create it.
5. Choose **uploading an existing file**.
6. Open the extracted project folder on your computer and drag **all files and folders inside it** into the GitHub upload area. Do not upload only the ZIP file.
7. Commit the files to the `main` branch.
8. In the repository, open **Settings → Pages**.
9. Under **Build and deployment**, choose **Deploy from a branch**.
10. Select branch **main** and folder **/(root)**, then Save.
11. After Pages is enabled, open the public visualization and documentation URLs above in Chrome and test the filters/tooltips.

## Add the required YouTube video

1. Use a screen recorder while the published visualization is open in Chrome.
2. Follow `video-script.txt`; keep the recording between 2 and 4 minutes.
3. Upload the video to YouTube. Unlisted is normally sufficient unless your instructor requires Public.
4. On YouTube, choose **Share → Embed** and copy the iframe code.
5. Open `documentation.html` in GitHub's editor.
6. Search for `video-placeholder` and replace the entire `<div class="video-placeholder"> ... </div>` block inside `video-wrap` with the YouTube `<iframe ...></iframe>` embed code.
7. Commit the edit and refresh the GitHub Pages documentation URL to confirm the video appears.

## Canvas submission

Submit the public GitHub Pages URL requested by the Canvas form. Do **not** submit `localhost`, `127.0.0.1`, `file://`, or the ZIP file as the assignment URL.

## Local testing (optional)

From the project folder you can run:

`python -m http.server 8000`

Then open `http://localhost:8000` in Chrome for local testing only. The final Canvas submission must still be the GitHub Pages URL.
