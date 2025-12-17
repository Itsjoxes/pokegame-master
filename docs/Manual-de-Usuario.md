# Manual de Usuario — PokéGame

Versión: 0.1
Fecha: 2025-12-17

## Introducción
Bienvenido a PokéGame. Esta guía explica cómo usar la aplicación: crear cuenta, explorar zonas, combatir y capturar Pokémon.

## Requisitos previos
- Navegador moderno (Chrome, Edge, Firefox).
- Conexión a Internet.
- Cuenta de usuario (registro en la app si está disponible).

## Inicio de sesión
1. Ir a `/pages/login`.
2. Introduce usuario y contraseña.
3. Tras login, el sistema guarda un token en cookie/localStorage.

## Navegación básica
- Inicio: vista principal.
- Zonas (Pokémon por Zonas): elegir una zona para ver especies y wild spawns.
- Mis Pokémon: ver y gestionar pokémon capturados.
- Cuenta: ajustes y logout.

## Batallas (manual)
1. Selecciona una zona y espera que aparezca un Pokémon salvaje.
2. Haz clic en "Luchar" para iniciar la batalla.
3. En cada turno, selecciona una acción entre:
   - "Ataque": ataque estándar.
   - "Ataque fuerte" / "Especial": mayor daño con cooldown/limitación.
   - "Curar": recuperar HP parcial.
   - "Huir": intentar escapar.
4. Tras tu acción, si el Pokémon salvaje no está debilitado, éste atacará.
5. Cuando el salvaje llega a 0 HP, podrás intentar capturarlo con mayor probabilidad.

Consejos:
- Observa la barra de HP de ambos.
- Si tu Pokémon se debilita, puedes cambiar a otro del equipo (si queda alguno).

## Gestión del equipo
- Puedes capturar Pokémon y se guardarán en "Mis Pokémon".
- Marca hasta 6 Pokémon en el equipo.
- Puedes liberar o evolucionar (si cumple condiciones).

## Preguntas frecuentes
- ¿Por qué falló la captura? Las probabilidades dependen del nivel y HP del salvaje.
- ¿Error 401/403? Revisa sesión; inicia sesión de nuevo.

---

(Guía base — se pueden añadir capturas de pantalla y ejemplos de uso.)
