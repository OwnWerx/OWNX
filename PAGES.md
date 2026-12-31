# Pages publication

OwnWerx.com is a static, non-commercial protocol site. The authoritative source is `site/` on `main`; `gh-pages` contains only that directory's contents at its root. The receipt workflow uses Web Crypto locally and requires HTTPS (localhost is suitable for development). Fonts and steward-supplied brand assets are served locally; there are no external asset requests, analytics, wallet integrations, backend services, or credentials.

Repository administrator setup:
1. In Settings → Pages, select **Deploy from a branch**, `gh-pages`, `/(root)`. Save.
2. Until the custom domain is connected, use https://ownwerx.github.io/OWNX/ with no CNAME file. When authorised, configure and verify ownwerx.com, configure DNS and enforce HTTPS. Update the canonical/OG URLs and sitemap/robots to the connected host in the same release.
3. Confirm the homepage and `.well-known/ownwerx.json` resolve under the active Pages URL; the manifest must remain at specification status until actual chain deployments are verified.
4. Publish changes from reviewed public source to the publication branch only. Do not use a private contract repository for Pages and do not include contract builds, audit files or deployment credentials. No custom Actions workflow is necessary. If one is introduced later, pin every action to its full commit SHA and scope permissions to Pages only.

No public deployment or chain address should be added to the manifest until verified. The receipt tool remains useful without such a deployment.
