# Public implementation roadmap

Founding stewards: ScienceWerx Inc. and KNOWDYN.

OwnWerx's three tracks advance in parallel:

- **Core & Receipts:** immutable 100 million OWNX settlement asset; interoperable ProCont schemas; free, wallet-free contribution receipts and independent verification on OwnWerx.com.
- **Economics & Markets:** modular research assets, contribution reward mechanics and optional funding mechanisms. Markets remain experimental until individually qualified; independently developed implementations need not adopt any particular validation policy.
- **Distribution:** publisher and preprint adapters, portable receipt exports, funder pilots and support for open-science and public-goods funding.

The canonical site hosts open specifications, discovery information and free receipt tools. Commercial and fiat rails are separate. No research rights are transferred merely by a receipt or token; cryptographic validity is not scientific validity.

Active pre-audit Solidity implementation, internal tests, deployment preparation and remediation are maintained privately. Following qualification and authorised release, the public repository will publish the selected verified release source, deterministic build configuration, ABI and bytecode hashes, and actual deployment references. No production addresses are implied before deployment.

Public Pages source: `site/`. The discovery manifest must be served at `/.well-known/ownwerx.json`, with dot-prefixed paths included. If publishing via Actions, pin all actions by full commit SHA and grant only the required Pages permissions; no contract deployment credentials may be present in the Pages workflow.
