# MASTER GOALS SPECIFICATION — ProjectArca (`v0.2027` Production & Performance Edition)

## 1. North Star & Feedback Loop Protocol
Jadikan **Arca** bahasa pemrograman *systems-to-web* yang matang, ramah manusia & AI Agent, serta mampu bersaing/menggantikan **Go** dan **Rust** di beban kerja produksi (Web API, Storage, CLI, Desktop, dan Native Compute).

Setiap Track & Sub-Goal dijalankan lewat siklus:
1. **Plan / CR** di `docs/change_requests/`
2. **Implement** (0 stubs / 0 mocks)
3. **Verify** (`./scripts/check_arch.sh`, `./showcases/tests/run_all.sh`, `./showcases/benchmarks/run_benchmarks.sh`)
4. **Commit & Sync** (`arca/`, `libs/*`, `showcases/`, `project-arca`, `docs/`, `.forge/board_tasks.json`)
5. **Evaluate** — lanjut ke CR perbaikan jika ada kriteria yang belum terpenuhi.

## 2. Track Overview
- **Track 1 (`v0.2027.01`):** Enforce `let mut` & `enum` match exhaustiveness + full dogfooding (`lumbung-s3`, `my-ai-router`, `arca-kv`, `kilat-js`, benchmarks) + 100% snippet `docs/` terverifikasi `arca check --json`.
- **Track 2 (`v0.2027.02`):** `arca-web` multi-core `SO_REUSEPORT` (`>= 65k RPS @c50`, `p99 <= 2.10 ms`, `RSS <= 8.0 MB`), object-level `output.c` build cache (`Warm <= 300 ms`), AIR `mem2reg` + typed binary-op (`Primes 200k <= 5 ms`).
- **Track 3 (`v0.2027.03`):** `DESK-01` (`desk_linux.c`, `desk_win.c`, OS-conditional `[c_sources]`), `BACK-02` (Cranelift `--backend=cranelift` dev build `< 200 ms`), `APP-02` (`oris-vector-db`, `forge-ade-proto`).
