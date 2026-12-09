# OpenAPI doc-fidelity principles

Each principle below maps to a Hard Rule in `SKILL.md`. They are framework-agnostic; the exact
mechanism (annotation, decorator, config key) changes per stack — verify it via Context7 or the
framework's own docs before applying, don't reuse Spring syntax on a non-Spring project.

## 1. The schema must match the real wire format

A doc generator that builds its own default serializer will silently disagree with the app's
actual JSON casing/format the moment the app customizes it (snake_case, custom date format,
polymorphic types, etc.). Always point the generator at the app's real serializer/encoder
instance, or explicitly mirror its config — never trust the generator's default.

*Failure mode observed in the wild*: a Spring app configured with
`spring.jackson.property-naming-strategy: SNAKE_CASE` but no doc-generator wiring produces a
Swagger UI showing camelCase fields while the API actually speaks snake_case — anyone coding
against the docs ships broken requests.

## 2. Centralize API-level metadata

Title, description, version, contact, license, external docs — one place, one bean/module/config
object. Scattering title strings across controllers/routes produces drift the moment one is
updated and the others aren't.

## 3. Scope discovery to the real API surface

Auto-scanning the whole app (not just the controller/route package) risks exposing internal
config/utility classes as public schema. Scope it explicitly.

## 4. Deterministic ordering

Sort operations and tags predictably (alphabetical, by method, whatever the library offers).
Non-deterministic ordering makes generated-doc diffs in code review noisy for no reason.

## 5. One tag per bounded area, with a description

Tags group endpoints in the UI. One tag per controller/route-module/bounded context, each with a
short description of what that area owns — not ad hoc per-method tags.

## 6. Operation docs must name the real business rule

`summary` is a short imperative label. `description` must say what the operation *actually does*
in business terms — reference the real function/query/service method it calls, not a generic
"creates a resource" sentence a human could write without reading the code.

## 7. Every realistic response status, tied to its real cause

Document every status code the operation can actually produce (not just the happy path), each
with the condition that triggers it, read from the real exception/error-handling code. If the app
has its own business-error-code envelope (a `{codigo, mensaje}` shape, an `error_code` field,
etc.), state which business code maps to which HTTP status in the same place — the OpenAPI spec
should teach a consumer the full error contract, not just the transport-level status.

## 8. Field-level truth, not just field-level shape

Every field needs a description, a realistic example, and an explicit required/optional flag —
sourced from the real model and its persistence mapping. If a field is accepted but not
persisted/used downstream, say so in the description. A schema that only states the type is a
missed opportunity; a schema that states the *behavior* of the field is worth reading instead of
the source code.

## 9. Auto-derive constraints, don't hand-duplicate them

Most OpenAPI-integration libraries read the framework's own validation annotations/decorators
(required, min/max length, regex pattern, enum) and turn them into schema constraints
automatically. Rely on that instead of typing the same constraint twice in prose — prose drifts
from code, generated constraints can't.

## 10. Watch for the body-vs-query/path asymmetry

Request-body fields usually go through a validated model class, so the doc generator picks up
their constraints automatically. Raw query/path parameters are often plain primitives with no
validation annotation attached, even when the handler enforces a closed value set on them at
runtime — the generated docs then under-represent what the server actually accepts. Check every
query/path parameter against the code that validates it; add the missing annotation, or if the
framework genuinely can't derive it, write the constraint explicitly into the parameter's
description instead of leaving it silently looser than the body fields next to it.

## 11. Pin the doc library's version

An unpinned/transitively-resolved OpenAPI library version means the generated spec's shape can
shift on an unrelated dependency bump. Pin it as its own explicit property/entry.
