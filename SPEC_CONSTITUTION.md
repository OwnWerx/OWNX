# OwnWerx protocol constitution

Version 0.1.0 | Founding stewards: ScienceWerx Inc. and KNOWDYN

## Purpose
OwnWerx establishes open economic infrastructure for scientific contribution, ownership and funding. The design derives from Khalid Saqr's *Ownwerx: A Cryptocurrency Backed by Science*. Three objectives constrain implementation: capitalise reference infrastructure through grants and co-funded pilots; preserve complete downstream freedom; earn scholarly adoption through immediately useful contribution receipts.

## Permanent settlement invariants
- Ethereum mainnet reference asset: OWNX, ERC-20 with EIP-2612 permit, 18 decimals, exactly 100,000,000 OWNX (100000000000000000000000000 base units), minted once at genesis.
- No subsequent mint, burn, owner, proxy, upgrade, blacklist, discretionary pause, freeze, transfer tax, forced transfer or application-dependent transfer hook. Neither steward receives privileged token authority.
- Genesis amounts and destinations are explicit constructor/deployment inputs, summing exactly to the supply, reconciled with verified vault contracts. Freeze before final testnet qualification at the OWNX–1 parameter freeze; any modification invalidates affected qualification. No mutable allocation override.
- Genesis vault contracts are non-upgradeable. Release ceilings, epoch boundaries and reserve protections must be deterministic, bounded and enforceable by code, not discretionary confiscation or suspension. Treasury spend authorisation does not confer token control. No external module can compel an unauthorised vault transfer.
- Supply definitions: total is constant; circulating is total minus explicitly locked balances under a documented disjoint partition. Report locked contribution reserve, locked treasury, any other locked balance and circulating assets without double counting. Cumulative ProCont releases are flows, not another additive supply partition.

## Open contribution and asset layers
- ProCont uses signed, portable receipts with a statement, proofs and separately evaluated lifecycle metadata: self-declared, independently-attested, institutionally-verified, disputed. A valid signature establishes a signed claim, not scientific truth, ORCID ownership or institutional endorsement.
- Browser-native signing and verification must work without cryptocurrency, a wallet, an account or gas. An ORCID URI is a claimed identifier by default; permissioned OAuth/verified bindings are optional adapters.
- Registry events are discovery signals, never directly consumed by an EVM contract as historical evidence. Funded claims use domain-separated EIP-712 attestations, on-chain epoch/nonce commitments, and consumed claim tracking. EIP-191 is an optional portable proof format, not an implicit funded-claim authorisation. Canonical claim identity must exclude signature bytes and bind the specific issuance entitlement to prevent alternative-signature and cross-vault replay.
- A reward vault must enforce allocation, epoch, beneficiary, authorised verifier-policy and replay constraints; scientific validity remains verifier-dependent. Alternative permissionless verifier sets and registries are welcome, and can define different rules outside the reference reserve. No central oracle is required to verify signatures.
- ERC-1155 modules and funding/auction mechanisms may be replaced or forked without changing OWNX. Research fractions convey no automatic copyright, patent, legal ownership or licence; any such rights depend on a separate valid agreement. Metadata must identify the nature and limits of the rights.
- Receipt statements must not include unpublished confidential material, reviewer identities without consent, personal data or private peer-review contents on-chain. Hashes of sensitive data are not inherently anonymous. Dispute, supersession and revocation records supplement, rather than erase, prior claims.

## Provenance without gatekeeping
OwnWerx.com and github.com/OwnWerx/OWNX identify the reference implementation via versioned specs, deterministic source/compiler settings, chain IDs, deployment addresses, runtime bytecode Keccak-256 and exact released ABI SHA-256 digests. The manifest records observations and provenance, not exclusive validator accreditation. Anyone may publish another module or trust policy. Stewards maintain reference artefacts; neither has an exclusive protocol key.

## Distribution and finance
GitHub Pages is reserved for public specifications, manifests, documentation and free receipt tools. Transactional/commercial or fiat-onramp interfaces belong on separate infrastructure, not the canonical Pages site. The receipt wedge precedes financial onboarding. Seek non-dilutive open-science grants, public-goods funding and co-funded publisher/funder pilots; preserve distinct non-profit donation accounting and market activity. No promised token returns, tax benefits, guaranteed funding or appreciation. No funding pool or live market before its own safety and applicable compliance gates.

## Licensing and custody
Reference implementations and open schemas are intended for MIT or Apache-2.0 release. Definitive licence selection and application, genesis splits, deployment addresses, signer configuration and funded market parameters are intentionally unresolved here. No deployment secrets, custody or signing keys are transferred to an assistant or contractor. Mainnet actions require separate founder authorisation.

## Change boundary
This constitution binds the reference implementation. Later specifications may refine receipt and market modules. They cannot introduce privileges into deployed OWNX or redefine its fixed genesis supply. Independent implementations remain free.
