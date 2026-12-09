# Engineering principles (always-on triggers)

Apply proportionally to the change. A principle never justifies touching code outside the requested scope;
a violation found outside scope is reported as a separate proposal.

## SOLID
- S: one reason to change per class/module.
- O: extend through new implementations, not by editing working code.
- L: implementations honor the contract of their interface.
- I: small interfaces, shaped by the consumer.
- D: depend on interfaces (ports); concrete classes are injected.

## OOP
- Model the domain with classes/objects that own their behavior and invariants.
- Composition over inheritance.
- In Go: structs + methods + interfaces; no inheritance exists, use composition and embedding.

## REST (client-server and browser apps)
- Resources as nouns, HTTP verbs for actions, correct status codes.
- Stateless requests; the server keeps no client session state between calls unless decided.
- Consistent JSON bodies for success and error.

## DDD
- Always (strategic): ubiquitous language from the business, one folder per bounded context/feature,
  domain at the center with no framework imports.
- Only when the domain has invariants (tactical): entities, value objects, aggregates, domain events.
  For plain CRUD, do not add tactical patterns: that would contradict the minimal-change rule.

## Data contract (DTO + interface)
- Before writing an endpoint, inspect the DB schema and ask the user which fields are the minimum.
- Request DTO: only the fields the client must send.
- Response DTO: only the fields the client needs. Never expose entities or internal columns.
- Interface: the typed contract shared by producer and consumer (same fields as the DTO).
- Validate every input in the backend (see the `validacion-en-backend` skill).

## Errors
- Every error has: stable code, HTTP status, message, cause.
- Catalog lives in `docs/errores.md`; a new error is added there in the same change.
- One error body shape across the API.

## API documentation
- Every endpoint documented with OpenAPI/Swagger (see the `swagger-openapi-bootstrap` skill).

## Versioning
- Version by folders: `api/v1/<feature>/`, `api/v2/<feature>/`.
- The client sees the version in the public route: `/api/v1/...`. Folder and route always match.
- The route prefix is declared once per version (router, module, or blueprint), never as a string
  repeated in each controller.
- The mechanism depends on the framework: before implementing, look up the framework's native way to
  group routes under a prefix or version (check current docs, do not assume), and record it as a
  decision in the project.
