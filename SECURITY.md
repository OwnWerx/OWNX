# Security and responsible disclosure

Founding stewards: ScienceWerx Inc. and KNOWDYN.

Please report suspected vulnerabilities privately to the OwnWerx maintainers, not in public issues, pull requests or discussions. Use GitHub's private vulnerability reporting channel for this repository once enabled: https://github.com/OwnWerx/OWNX/security/advisories/new.

A dedicated responsible-disclosure mailbox is pending confirmation by the founding stewards. If private reporting is unavailable, contact a founding steward privately to arrange a secure disclosure channel; do not post vulnerability details publicly.

Include affected versions, relevant impact and a minimal safe reproduction. Do not submit secrets or access other users' data. Do not exploit live systems; do not make unsolicited transactions or tests against production funds. Allow coordinated remediation before public disclosure.

No live settlement deployment is represented by the current specification manifest. Contract research and remediation are handled privately until qualification. Verified releases and provenance will be published upon authorised launch.

Maintainers must not commit credentials, RPC tokens, CI secrets, private keys or seed phrases. Main branch changes should require reviewed PRs, secret scanning and push protection where available. GitHub Actions must be pinned to full commit SHAs. No Pages workflow may have custody or deployment access.
