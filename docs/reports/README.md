# Arca Verification Reports & Audits (`docs/reports/`)

Laporan empiris hasil eksekusi suite pengujian, benchmark head-to-head, dan audit keamanan ofensif:

| Dokumen | Deskripsi | Reproduksi |
| :--- | :--- | :--- |
| [`engineering-report.md`](./engineering-report.md) | Verifikasi compiler, 19 crate workspace, ASan+UBSan oracle, dan 11 E2E showcase. | `./scripts/check_arch.sh && ./showcases/tests/run_all.sh` |
| [`benchmark-report.md`](./benchmark-report.md) | Komparasi **Bun vs. Go vs. Rust vs. Arca** (HTTP, SQLite WAL, Crypto, Footprint). | `./showcases/benchmarks/run_benchmarks.sh` |
| [`security-audit.md`](./security-audit.md) | Audit putih & PoC dinamis untuk 14 temuan CVE/CWE + hasil fuzzing ASan+UBSan. | `./scripts/check_sec.sh && ./arca/tests/fuzz/run_fuzz.sh 10` |
