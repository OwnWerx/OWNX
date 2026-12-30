# OwnWerx (OWNX)

Open economic infrastructure for science.

**Founding stewards:** ScienceWerx Inc. and KNOWDYN.

OwnWerx separates an immutable settlement asset from independently developed proof-of-contribution (ProCont), scientific funding and research asset applications. Stewardship denotes attribution and maintenance of the reference implementation; it grants no privileged control over the currency or independent applications.

- [Protocol constitution](SPEC_CONSTITUTION.md)
- [Public roadmap](IMPLEMENTATION.md)
- [Manifest schema](site/spec/ownwerx.schema.json)
- [ProCont receipt schema](site/spec/procont-schema.json)
- [EIP-712 attestation profiles](site/spec/procont-eip712.json)
- [Reference discovery manifest](site/.well-known/ownwerx.json)
- [Responsible disclosure](SECURITY.md)

Canonical domain: https://ownwerx.com. Public website source is in `site/`; the `gh-pages` branch contains the static publication package. See [Pages publishing](PAGES.md). The browser receipt tool is implemented in the Pages source, with local signing, export, verification, and attestation. The canonical website requires Pages activation and DNS verification; no token, funded vault, commercial offering or blockchain deployment is represented as live.

Pre-audit contract engineering is conducted in a separate private repository. Only qualified source releases, reproducible build settings, ABIs, bytecode hashes, verified release tags and deployment manifests will be published at release. The protocol's intended code/schema licensing remains MIT or Apache-2.0; the final licence will be applied before qualified reference release.
