# Security policy

## Reporting a vulnerability

Please report privately, never in a public issue:

* **GitHub:** [Report a vulnerability](https://github.com/Lin8x/FluidLibrary/security/advisories/new) (preferred), or
* **Email:** lin8x.github@gmail.com. Encrypt with the release key if you like
  (fingerprint `9CBD F146 413D A27E EB00 08A6 B9AE 7C59 9A9C 4AAD`, [docs/release-key.asc](docs/release-key.asc)).

Include what you found, how to reproduce it, and the version (Settings > About & updates).
You'll get a reply within 7 days. Fixes for serious issues ship as soon as they're ready, with a
GitHub security advisory and credit if you want it.

## Supported versions

Only the latest stable release gets security fixes. Update from Settings > Updates.

## Scope

In scope: the apps, the server, the core library, release signing, install scripts and the
published images and packages. Especially interesting: anything that reveals the library file's
contents without the device key, lets the sync server read or alter data undetected, lets a book
file run script or reach the network while you read it, bypasses update verification, or lets one
device act after being revoked.

Out of scope: attacks needing an unlocked device in the attacker's hands, Open Library's and Google
Books' own services, and denial of service against a self-hosted server you don't own.

## How releases are protected

See [docs/verify.md](docs/verify.md): GPG-signed `SHA256SUMS`, minisign-signed desktop updates, a
pinned Android certificate, cosign-signed images, SBOMs and build provenance. Signing keys exist
only as GitHub Actions secrets and in an encrypted offline backup.
