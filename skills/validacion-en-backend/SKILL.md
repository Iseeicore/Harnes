---
name: validacion-en-backend
description: "Trigger: validar datos del usuario, formulario, endpoint, DTO, webhook, reglas de negocio, el front ya valida. Enforces every input and business rule in the backend; frontend checks are UX only."
license: Apache-2.0
metadata:
  author: "Iseeicore"
  version: "1.0"
---

## Activation Contract

Load when writing, changing or reviewing code that receives data from a user or an external caller: forms, API endpoints, DTOs, query or path params, headers, uploaded files, webhook or chat payloads. Applies to frontend and backend changes alike.

## Hard Rules

- The backend validates every input at its boundary (type, length, format, range, allowed values) with a schema before using it, whether or not the frontend validates it.
- The backend enforces business rules and authorization itself: ownership, role, state transitions, limits, uniqueness. Never trust IDs, roles, prices, states or totals sent by the client.
- Frontend validation is user experience only. Never put a security or business rule only in the frontend, and never remove or skip a backend check because "the frontend already prevents it".
- Never treat hidden fields, disabled inputs, client-computed values or browser-set headers as authority.
- Reject invalid input with a 4xx and a stable error code; do not silently coerce or truncate it.
- When the frontend and backend rules differ, the backend wins and the frontend mirrors it.
- Database constraints are the last line of defense, not the only one.

## Decision Gates

| Situation | Action |
|---|---|
| New field or form | Add the backend schema rule first, then mirror it in the frontend |
| "The frontend already validates this" | Keep or add the backend check; say which rule it enforces |
| Rule needs server-only data (uniqueness, permissions, current state) | Enforce it only in the backend; the frontend shows the backend error |
| Text shown back to users | Validate and normalize on backend input, escape on frontend output |
| Rule found only in the frontend | Report it as a defect and add the backend rule |

## Execution Steps

1. List every input the change accepts: body, query, params, headers, files, webhook payloads.
2. For each one, locate the backend validation; add it at the boundary if missing.
3. Locate the business and authorization rules; enforce them on the server.
4. Add a test that calls the backend directly with invalid or forbidden input and expects the rejection.
5. Only then add or adjust frontend validation for user experience, reusing the backend messages.

## Output Contract

Return: each input with the file:line of its backend rule, the tests that prove the rejection, and any rule that exists only in the frontend, flagged as a defect.
