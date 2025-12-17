# Cobertura de Testing — PokéGame

Fecha: 2025-12-17

## Objetivo
Definir la matriz de trazabilidad entre requisitos y casos de prueba, y proponer el alcance de pruebas unitarias, de integración y end-to-end.

## Herramientas recomendadas
- Unitarias: Jest + React Testing Library
- Integración/E2E: Playwright o Cypress
- Linter/CI: ESLint, Prettier, GitHub Actions

## Matriz de trazabilidad (ejemplos)
- RF-002 (Zonas)
  - TC-001: Cargar lista de zonas (unit/integration)
  - TC-002: Abrir zona y listar pokémons (e2e)

- RF-004 / RF-005 (Batalla manual)
  - TC-010: Iniciar batalla y verificar que no hay ataques automáticos (unit)
  - TC-011: Ejecutar acción "Ataque" y verificar daño y log (unit/integration)
  - TC-012: Ejecutar "Curar" y verificar HP incrementado (unit)
  - TC-013: Completar batalla y verificar que se puede capturar (e2e)

- RF-008 (Captura)
  - TC-020: Captura exitosa persiste en backend (integration)

## Cobertura objetivo
- Unit tests: cubrir lógica de batalla, cálculo de daño, gestión de roster — objetivo 80% en módulos críticos.
- E2E: flujos clave (login, zona → batalla → captura) — al menos 5 casos críticos.

## Ejecución y reporte
- Ejecutar unit tests en CI en cada PR.
- Ejecutar e2e en rama `main` nightly o en PRs con etiqueta "e2e".

(Plantilla básica; crear tests reales con los IDs y scripts específicos.)
