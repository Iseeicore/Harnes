# Rules — backend

Source: `Vaults-codigo-depurados/Backend` (IDs in brackets). Also apply `ambos.md`.

## B1 — Bounded listings [BE05]
- Limit page size; allowed filters and sort fields are an explicit list.
- Sort order is stable. An invalid filter is rejected, never ignored.

## B2 — Safe queries [BE06]
- Parameterized queries only.
- Dynamic identifiers (column, sort direction) are checked against an allow list.
- The database role has minimal privileges.
- Check for N+1 when the change touches data access.

## B3 — Transactions, concurrency, idempotency [BE07, BE14]
- Define transaction boundaries and concurrency control explicitly.
- Idempotency requires an identity key and a defined scope.
- Persist critical work before confirming it to the caller.

## B4 — Migrations are immutable [BE08]
- Never edit a migration that was already applied; add a new one.
- Test both a fresh install and an upgrade with existing data.
