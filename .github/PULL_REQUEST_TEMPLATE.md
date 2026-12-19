## Summary

Describe what changed and why.

## Checklist

- [ ] Backend changes include tests under `backend/tests/` and `pytest -v backend/tests` passes.
- [ ] Frontend changes compile cleanly with `npm --prefix frontend run build`.
- [ ] Offline or unconfigured infrastructure states report accurate statuses (no fabricated metrics).
- [ ] Any new or modified mutating routes use `get_writer_user` and `record_audit`.
