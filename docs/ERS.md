# Especificación de Requisitos del Sistema (ERS)

Versión: 0.1
Fecha: 2025-12-17
Autor: Equipo de desarrollo

## 1. Resumen ejecutivo
Este documento define los requisitos funcionales y no funcionales del proyecto "PokéGame" — una aplicación web para capturar y combatir Pokémon por zonas.

## 2. Alcance
Incluye la aplicación frontend (Next.js) y los servicios de backend relacionados con:
- Gestión de usuarios y sesión (login/logout).
- Listado por zonas de Pokémon.
- Sistema de batalla (iniciar batalla, seleccionar ataques, resultados, XP).
- Gestión de roster/entrenador (capturas, equipo, inventario).

Queda fuera: integraciones con servicios terceros no documentados aquí, marketplaces y funciones de pago.

## 3. Actores
- Usuario/Entrenador: registra, inicia sesión, captura y batalla.
- Administrador: gestiona datos (solo si existe módulo admin).

## 4. Requisitos funcionales (selección)
- RF-001: Registro e inicio de sesión con token.
- RF-002: Visualizar Zonas y pokémons disponibles.
- RF-003: Generar aparición de un Pokémon salvaje en una zona.
- RF-004: Iniciar batalla contra Pokémon salvaje.
- RF-005: (Importante) Seleccionar ataques manualmente en cada turno (ATAQUE, ATAQUE FUERTE, CURAR, HUIR).
- RF-006: Mostrar barras de HP para jugador y enemigo.
- RF-007: Capturar Pokémon tras debilitamiento (probabilidades dependientes de HP y nivel).
- RF-008: Guardar Pokémon capturado en la cuenta del usuario.
- RF-009: Gestionar equipo (añadir/quitar, límite 6).

Cada requisito tendrá un criterio de aceptación (ver sección 8).

## 5. Requisitos no funcionales
- RNF-001: Respuesta de UI < 300ms para acciones locales.
- RNF-002: Soportar 1000 usuarios concurrentes (objetivo inicial).
- RNF-003: Autenticación basada en Bearer token (HTTPS obligatorio).
- RNF-004: Compatibilidad con Chrome/Edge/Firefox recientes.

## 6. Reglas de negocio
- Un equipo máximo de 6 Pokémon.
- XP y niveles: sistema simple (ver código `levelXp`).
- Tiempo de reanimación tras debilitamiento: configurable (REVIVE_MS).

## 7. Casos de uso (resumen)
- CU-01: Usuario inicia sesión y ve zonas.
- CU-02: Usuario selecciona zona y aparece Pokémon salvaje.
- CU-03: Usuario inicia batalla y selecciona acciones por turno.
- CU-04: Usuario captura Pokémon tras debilitamiento.

## 8. Criterios de aceptación (ejemplos)
- RF-005: Durante una batalla, la interfaz no ejecuta ataques automáticamente; el usuario debe seleccionar la acción. Cada acción actualiza el log y modifica HP correctamente.
- RF-008: Tras captura exitosa, el Pokémon queda persistido en `/usuarios/{username}/pokemons`.

## 9. Dependencias y supuestos
- API backend disponible en `https://pokedex-app-omb3.onrender.com` (u otro endpoint configurado).
- Permisos CORS habilitados para el frontend.

---

(Documento base — revisar y ampliar por el equipo de producto)
