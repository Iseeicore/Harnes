# Spring Boot + springdoc-openapi — verified worked example

Adapt package names, field names, and business text to the target project. Don't copy content
verbatim across projects — only the mechanism is generic.

## 1. Dependency (pin the version explicitly)

```xml
<properties>
    <springdoc.version>2.6.0</springdoc.version> <!-- check the current version before reuse -->
</properties>

<dependency>
    <groupId>org.springdoc</groupId>
    <artifactId>springdoc-openapi-starter-webmvc-ui</artifactId>
    <version>${springdoc.version}</version>
</dependency>
```

Use `springdoc-openapi-starter-webflux-ui` instead for a reactive (WebFlux) app.

## 2. Central metadata + serializer-alignment config

```java
@Configuration
public class OpenApiConfig {

    /**
     * Makes springdoc generate the schema with the app's own ObjectMapper (whatever naming
     * strategy it uses). Without this bean springdoc uses its own default ObjectMapper and the
     * schema/UI will show a different casing than the real API — see principle #1.
     */
    @Bean
    public ModelResolver modelResolver(ObjectMapper objectMapper) {
        return new ModelResolver(objectMapper);
    }

    @Bean
    public OpenAPI apiOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("{service-name}")
                        .description("{one sentence, business terms}")
                        .version("{version}")
                        .contact(new Contact().name("{team}").email("{email}").url("{url}"))
                        .license(new License().name("{license}").url("{url}")))
                .externalDocs(new ExternalDocumentation()
                        .description("{institutional docs}")
                        .url("{url}"));
    }
}
```

Only add the `ModelResolver` bean if the app's serializer actually differs from springdoc's
default (e.g. `SNAKE_CASE`, custom date format). If the app uses plain default Jackson camelCase,
this bean is unnecessary — don't add config for a problem that doesn't exist.

## 3. `application.yml` block

```yaml
springdoc:
  api-docs:
    enabled: true
    path: /v3/api-docs
  swagger-ui:
    enabled: true
    path: /swagger-ui.html
    operations-sorter: method
    tags-sorter: alpha
  packages-to-scan: {root.package}.controller
```

## 4. Controller annotation pattern

```java
@RestController
@RequestMapping("/api/v1/{resource}")
@Tag(name = "{Bounded area}", description = "{what this controller owns}")
public class ResourceController {

    @PostMapping("/{action}")
    @Operation(summary = "{short imperative label}",
            description = "{what it actually does in business terms, naming the real "
                    + "service/query it calls}")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "{real success condition}"),
            @ApiResponse(responseCode = "404", description = "{real not-found condition} "
                    + "(business code {X} if the app has an error envelope)"),
            @ApiResponse(responseCode = "409", description = "{real conflict condition} "
                    + "(business code {X})"),
            @ApiResponse(responseCode = "422", description = "{real domain-validation condition} "
                    + "(business code {X})")
    })
    public ResponseEntity<ResponseDto> action(@Valid @RequestBody RequestDto request) {
        // ...
    }

    @GetMapping("/list")
    @Operation(summary = "{short label}", description = "{real filtering/paging logic}")
    public ResponseEntity<ListResponse> list(
            @Parameter(description = "{enumerate the real valid values here, e.g. "
                    + "'A | B | C (empty = default)'}")
            @RequestParam(required = false) String filter
    ) {
        // ...
    }
}
```

Every response status listed must be one the code can actually produce — cross-check against the
real exception/error-mapping class before writing the list, don't enumerate generic HTTP
boilerplate.

## 5. DTO field pattern

```java
public record RequestDto(

        @Schema(description = "{what it means AND what happens to it downstream, e.g. "
                + "'se guarda en tabla.columna' or 'se recibe pero no se persiste'}",
                example = "{a realistic value}",
                requiredMode = Schema.RequiredMode.REQUIRED)
        @NotBlank
        @Pattern(regexp = "...")
        String field
) {}
```

springdoc reads `@NotBlank`/`@Size`/`@Pattern` automatically and adds `minLength`/`maxLength`/
`pattern` to the generated schema — don't also hand-type those constraints into the `@Schema`
description; that duplicates information that can drift.

## 6. The asymmetry to check (principle #10)

Raw `@RequestParam`/`@PathVariable` primitives get NO automatic constraint derivation the way a
`@Valid @RequestBody` model does. If the handler enforces a closed value set on a query param at
runtime, either validate it with the same Jakarta annotations (`@Pattern` directly on the
parameter, with `@Validated` on the controller class) so springdoc can derive it too, or at
minimum spell the valid values out in `@Parameter(description = ...)` — never leave it as
unconstrained free text when the server will actually reject most of that free text.
