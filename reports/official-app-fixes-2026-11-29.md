# Correcciones de la auditoría del 29 de noviembre de 2026

Cambios aplicados a los once hallazgos del informe de comparación con la app oficial.

| Hallazgo | Corrección |
|---|---|
| Auxiliares ausentes de la exportación | Se exportan sus unidades, mejoras, refuerzos y cantidades de equipo; la impresión utiliza el mismo contenido. |
| Notas de Battle Traits omitidas | El catálogo conserva las reglas del grupo. Reference y Realmgate muestran las notas de Idoneth y Khorne. |
| Equipo limitado a una selección exclusiva | Cantidades independientes por opción, incluidos cero y cantidades superiores a uno. La validación informa del total exigido y del introducido. Guardado, visor, importación y exportación utilizan las mismas cantidades. |
| Temporadas antiguas con reglas de 2026-27 | Solo se puede crear con la temporada implementada. Las antiguas aparecen como no disponibles; las listas antiguas muestran un aviso y no presentan Realmgate ni tácticas de 2026 como si fueran sus reglas. No se afirma que las reglas de temporadas antiguas estén implementadas. |
| Exportación propia no reimportable | Se acepta el texto exportado por la app. Se añade una copia de seguridad JSON versionada y reimportable, con referencias al catálogo y comprobación de restauración de unidades. |
| Borrado independiente del líder | El líder tiene su propia acción Remove. Su regimiento y sus unidades se conservan, o se vacían según la preferencia. Se puede añadir un nuevo héroe al mismo regimiento; los líderes obligatorios están protegidos. |
| Preferencia Legends ausente | Se incorporan 139 entradas Legends de las facciones activas a una colección separada. La preferencia controla su aparición en Storm Forge. Las listas conservan esas unidades al guardar y señalan que no son válidas en juego equilibrado. |
| Jerarquía de configuración diferente | UNIT SIZE precede a WEAPON OPTIONS. Las mejoras especiales se agrupan en OTHER ENHANCEMENTS; artefactos, rasgos heroicos y monstruosos conservan sus categorías. |
| Unit Details incompleto | Incluye perfiles de armas, composición y alternativas de equipo, cantidades y tamaño de peana. |
| Lore del Allopex ausente | Se añade un resumen original del trasfondo observado. Es un resumen, no una transcripción literal del texto oficial. |
| Battle Traits planos en Realmgate | Se distinguen los Battle Traits de Idoneth, Tides of the Sea y Tides of the Storm, con desplegables y las notas explicativas. |

## Compatibilidad y comprobaciones

- Las selecciones de equipo guardadas con el formato anterior se convierten a cantidades. Los regimientos sin héroe mantienen sus unidades al recargar.
- La copia JSON conserva las cantidades inválidas introducidas por el usuario; el validador las señala sin sustituir automáticamente otras opciones.
- Las copias se importan como listas nuevas, conservando la original.
- La incorporación de Legends no cambia los perfiles, puntos, habilidades, palabras clave ni detalles de las unidades activas existentes. Se comprobó por comparación de los datos antes y después.
- Batería completa: **167 pruebas aprobadas**.
- Comprobaciones adicionales tras los últimos cambios de importación, restauración y presentación: **32 pruebas aprobadas**.
- También se comprobaron el mensaje de exceso de equipo y las 17 pruebas del validador tras ajustar ese mensaje.
- ESLint y compilación de producción correctos. No se modificó la autenticación ni se revocaron sesiones.

Pruebas principales de las correcciones: `scripts/audit-fixes-20261129.test.mjs` y `scripts/warscroll-completeness.test.mjs`.
