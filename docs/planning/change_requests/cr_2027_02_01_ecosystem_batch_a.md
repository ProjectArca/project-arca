# CR-2027.02-01 (Batch A) — Core Backend Ecosystem Libraries

Status: **DONE & VERIFIED**

## Scope Completed
- `CR-01` (`STD-02`): `library/std/regex.arca` + `library/runtime/arca_regex.c`, `std/env.load_dotenv`, `std/time.{format_iso8601,parse_iso8601}`, `std/log.{info_json,warn_json,error_json}`, and `arca/tests/std/regex_env_time_log.arca` (`run_std.sh` 4/4 PASS).
- `CR-02` (`LIB-PG`): `libs/arca-pg/` (`PgDatabase`, `PgPool`, `PgTransaction`, `PgParams`, `PgResult`, `PgQueryBuilder` with `$1..$n`, `PgMigrator`, `parse_dsn`; `run_pg_e2e.sh` 10 checks PASS, 0 `extern fn`).
- `CR-03` (`LIB-REDIS`): `libs/arca-redis/` (pure Arca RESP2 client over `std/net`; `run_redis_e2e.sh` 15 checks PASS against live `ArcaKV`, 0 `extern fn`).
- `CR-04` (`LIB-VAL` & `WEB-WS`): `libs/arca-validate/` (`Schema.object` Zod-style validator; `run_validate_e2e.sh` 6 checks PASS, 0 `extern fn`) + RFC 6455 WebSocket (`libs/arca-web/csrc/ws.c`, `src/ws.arca`, `ctx.upgrade_ws()`, `run_web_e2e.sh` PASS incl. Ping/Pong & Echo).

## Verification
- `./scripts/check_arch.sh` — PASS (all files <= 400 lines, 19 crates, `arca-air-eval`, `run_std.sh` 4/4).
- `./showcases/tests/run_all.sh` — PASS (10/10 stages).
