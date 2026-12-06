# Security Policy (`ProjectArca`)

## Supported Versions

| Release / Branch | Supported | Hardening Standard |
| :--- | :--- | :--- |
| `0.2026.13` / `main` | Yes | Full ASan+UBSan oracle, `-fstack-protector-strong`, `-D_FORTIFY_SOURCE=2`, `-fPIE`, constant-time crypto (`CRYPTO_memcmp`), hardened HTTP/SQL/IPC/supply-chain |
| `< 0.2026.13` | No | Upgrade to `0.2026.13`+ |

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

- Email security reports via GitHub Security Advisories (`https://github.com/ProjectArca/arca/security/advisories/new`) or contact the ProjectArca maintainers privately.
- Include:
  1. Affected repository, file, and commit SHA.
  2. Steps or Proof-of-Concept (PoC) to reproduce.
  3. Impact / CWE classification if known.
- We acknowledge reports within 48 hours and target coordinated remediation before public disclosure.

## Built-in Security Baseline (`CR-2027.02-SEC-01`)
- **Compiler & Binary Hardening:** Default `-fstack-protector-strong`, `-fPIE`, `-D_FORTIFY_SOURCE=2` (`-O2`/`-O3`/`-Os`/`-Oz`), Linux RELRO/NOW/NX (`-Wl,-z,relro,-z,now,-z,noexecstack`), `MAX_PARSE_DEPTH = 256`, sanitized C identifiers & escaped `--embed-dir` literals.
- **Supply Chain Integrity:** Strict validation of git URLs, tags, and dependency names in `arca.toml` (`git clone -- ...`), plus `arca.lock` SHA-1 commit pinning verification unless `ARCA_LOCK_UPDATE=1`.
- **Network & Crypto Defaults:** HTTP/1.1 16 KB header cap (`431`), strict CRLF / NUL-byte / request-smuggling (`400`) rejection, SSRF link-local metadata block (`169.254.0.0/16`), TLS `SSL_VERIFY_PEER` + `SSL_set1_host`, constant-time token/MAC comparison (`constant_time_eq` via OpenSSL `CRYPTO_memcmp`), JWT `alg == "HS256"` + `exp` enforcement, and `OPENSSL_cleanse` memory erasure.
- **Audit Report:** See [`docs/reports/security-audit.md`](./docs/reports/security-audit.md) and automated checks [`./scripts/check_sec.sh`](./scripts/check_sec.sh).
