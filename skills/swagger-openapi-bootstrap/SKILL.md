---
name: swagger-openapi-bootstrap
description: "Trigger: configurar swagger, documentar api con openapi, anotaciones swagger, buenas prácticas openapi, generar documentación de api. Sets up or hardens OpenAPI/Swagger docs for any backend stack using verified doc-fidelity principles."
license: MIT
metadata:
  author: cesar-huayaney
  version: "1.0"
---

## Activation Contract

Load when the user asks to set up, harden, or review Swagger/OpenAPI documentation in a backend project — any language/framework — or asks to "documentar la API", "configurar swagger", "anotar endpoints", "que el schema coincida con el JSON real", "buenas prácticas de OpenAPI".

## Hard Rules

- The generated schema MUST reflect the real wire format. If the app serializes with a non-default naming/casing strategy, wire the doc generator to the app's own serializer instance — never accept the generator's default.
- Every operation MUST document every realistic response status (not just 200), each tied to the real condition that produces it; if the app has its own business-error-code envelope, state which code maps to which HTTP status — verified against the actual exception/error-mapping code, never guessed.
- Every field's description, example, and required/optional flag MUST come from the real model/validation code — auto-derive constraints (length/pattern/required) from the framework's validation annotations/decorators instead of hand-typing duplicate prose.
- Scan/registration MUST be scoped to the real API surface (controller/route package) — never the whole app.
- Pin the OpenAPI library's version explicitly; never let it float on a transitive default.
- Before writing config that changes already-generated docs, show the user a summary of what changed.

## Decision Gates

| Detected stack | Mechanism to apply |
|---|---|
| Spring Boot (`pom.xml`/`build.gradle` has `spring-boot`) | `springdoc-openapi-starter-webmvc-ui` (or `-webflux-ui`). See `assets/spring-springdoc-example.md`. |
| NestJS | `@nestjs/swagger` (`DocumentBuilder`, `@ApiTags`/`@ApiOperation`/`@ApiResponse`/`@ApiProperty`). Fetch current API via Context7 before writing config. |
| Express/Fastify (no Nest) | `swagger-jsdoc`/`swagger-ui-express` or a schema-first `openapi.yaml`. Fetch current API via Context7. |
| FastAPI | Native OpenAPI from Pydantic models + path decorators. Fetch current idioms via Context7. |
| Django | `drf-spectacular` (or equivalent). Fetch current API via Context7. |
| Anything else / unclear | Apply the Hard Rules as a manual checklist; do not fabricate annotation/decorator names — confirm via Context7 or the framework's own docs first. |

## Execution Steps

1. Detect the stack and its actual JSON casing/serialization config (not assumed).
2. Resolve the framework's OpenAPI library; add or pin it explicitly if missing/unpinned.
3. Create or verify ONE central OpenAPI metadata config (title, description, version, contact, license) — not scattered per-controller.
4. If the app's casing differs from the generator's default, reuse the app's real serializer instance in the generator config.
5. Scope discovery to the real API package/route folder.
6. Set deterministic UI ordering if the library supports it.
7. Per controller/route group: one tag with a description.
8. Per operation: summary + description naming the real business rule (read the handler, don't guess); enumerate every realistic status with its real cause and, if applicable, its business error code.
9. Per field: description + example + required flag, sourced from the real model; let the framework auto-derive constraints from validation code.
10. Check for a validated-body vs. undocumented-query/path-param asymmetry (body fields get auto-derived constraints, loose params don't) — add the missing annotation, or document the constraint explicitly if the framework can't derive it.
11. Present a change summary before writing config that alters already-generated docs.

## Output Contract

The OpenAPI setup (central config + per-operation/field annotations, added or verified) plus a compliance checklist against every Hard Rule — pass/fail/not-applicable, each with file:line evidence.

## References

- `references/openapi-doc-principles.md` — the doc-fidelity principles behind each Hard Rule, framework-agnostic.
- `assets/spring-springdoc-example.md` — verified Spring Boot + springdoc worked example (config bean, `application.yml` block, controller annotation pattern) to adapt, not copy verbatim, into other Spring projects.
