# Rules — frontend

Source: `Vaults-codigo-depurados/Frontend` (IDs in brackets). Also apply `ambos.md`.

## F1 — Explicit UI states and request hygiene [FE05, FE06]
- Loading, empty, and error states are explicit; an error is never shown as an empty list.
- Prevent double submission.
- Ignore stale responses and clean up subscriptions on unmount.

## F2 — Minimum accessibility [FE01, FE02]
- Button for actions, link for navigation.
- Every control has a label and works with the keyboard.
- Dialogs manage focus (move in on open, return on close).
