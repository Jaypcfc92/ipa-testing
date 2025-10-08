# Documentación: Lógica de Cálculo de Métricas de Video

## Vista: MetricasVideoSimplificadas

### Propósito General

Esta vista proporciona métricas esenciales de visualización de videos con detección inteligente de comportamiento de skip (saltos al final del video). Distingue entre tiempo realmente visto vs. saltos artificiales para obtener métricas más precisas del engagement real del usuario. Además, incluye métricas detalladas de intentos de compartir por red social específica y análisis de secuencia de visualización por grupo para determinar si un usuario vio todos los videos de su grupo de seguido.

---

## 1. CTE: Clics en Enlaces (`clics_enlace`)

### Objetivo

Contar cuántas veces cada usuario hizo clic en el enlace del video.

### Lógica

```sql
SELECT
    l."userId",
    l.url,
    COUNT(*) AS total_clics_enlace,
    MIN(l."createdAt") AS primera_fecha_clic,
    MAX(l."createdAt") AS ultima_fecha_clic
FROM "Log" l
WHERE l.type = 'video' AND l.event = 'load page'
```

### Puntos Clave

- **Evento clave**: `'load page'` = usuario accedió al enlace
- **Agrupación**: Por `userId` y `url` (video específico)
- **Métricas generadas**:
  - `total_clics_enlace`: Total de veces que hizo clic
  - `primera_fecha_clic`: Primera vez que accedió
  - `ultima_fecha_clic`: Última vez que accedió

---

## 2. CTE: Reproducciones (`reproducciones`)

### Objetivo

Contar sesiones reales de visualización, no cada evento 'play' individual.

### Lógica de Nueva Sesión

Una reproducción se cuenta como nueva sesión cuando:

1. **Primer evento**: Es el primer 'play' después de 'load page'
2. **Reinicio completo**: Es un 'play' después de que el video terminó ('ended')
3. **Reinicio al inicio**: Es un 'play' después de un salto significativo al inicio (restart)

### NO es Nueva Sesión

- 'play' después de 'pause' (resumir la misma sesión)
- 'play' consecutivos sin eventos significativos entre ellos

### Implementación

```sql
WITH eventos_ordenados AS (
    SELECT
        l."userId", l.url, l.event, l."currentTime", l."createdAt",
        LAG(l.event) OVER (PARTITION BY l."userId", l.url ORDER BY l."createdAt") AS evento_anterior,
        LAG(l."currentTime") OVER (PARTITION BY l."userId", l.url ORDER BY l."createdAt") AS tiempo_anterior
    FROM "Log" l
    WHERE l.type = 'video' AND l.event IN ('play', 'pause', 'ended', 'load page', 'seeked')
)
SELECT
    "userId", url,
    COUNT(CASE
        WHEN event = 'play' AND (
            evento_anterior IS NULL OR
            evento_anterior = 'load page' OR
            evento_anterior = 'ended' OR
            (evento_anterior = 'seeked' AND "currentTime" < 5)
        ) THEN 1
    END) AS total_reproducciones
FROM eventos_ordenados
```

---

## 3. CTE: Filtrar Datos (`datos_sin_seeking`)

### Objetivo

Excluir eventos 'seeking' que generan ruido en el análisis de saltos.

### Eventos Incluidos

- `'time update'`: Progreso normal del video
- `'progress'`: Buffer/carga del video
- `'seeked'`: Finalización de un salto
- `'pause'`: Usuario pausó
- `'ended'`: Video terminó

### Eventos Excluidos

- `'seeking'`: Mientras el usuario arrastra (genera múltiples eventos)

### Implementación

```sql
SELECT
    l."userId", l.url, l."currentTime", l.duration, l."createdAt", l.event
FROM "Log" l
WHERE l.type = 'video'
    AND l."currentTime" IS NOT NULL
    AND l.duration IS NOT NULL
    AND l.event NOT IN ('seeking')
    AND l.event IN ('time update', 'seeked', 'pause', 'ended', 'progress')
```

---

## 4. CTE: Agregar Tiempo Anterior (`datos_con_lag`)

### Objetivo

Usar la función LAG para obtener el tiempo del evento anterior y detectar saltos.

### Lógica

```sql
SELECT
    "userId", url, "currentTime", duration, "createdAt", event,
    lag("currentTime") OVER (
        PARTITION BY "userId", url
        ORDER BY "createdAt"
    ) AS tiempo_anterior
FROM datos_sin_seeking
```

### Partición y Orden

- **PARTICIÓN**: Por usuario y video (cada sesión por separado)
- **ORDEN**: Por timestamp (cronológico)

---

## 5. CTE: Análisis Principal (`analisis_progreso`)

### Objetivo

Calcular métricas clave distinguiendo entre progreso natural vs saltos artificiales.

### Lógica de Tiempo Realmente Visto

Solo cuenta diferencias ≤2 segundos como "tiempo real visto":

```sql
SUM(CASE
    WHEN event IN ('time update', 'progress')
        AND tiempo_anterior IS NOT NULL
        AND "currentTime" > tiempo_anterior
        AND ("currentTime" - tiempo_anterior) <= 2
    THEN "currentTime" - tiempo_anterior
    ELSE 0
END) AS tiempo_realmente_visto
```

**Ejemplos**:

- ✅ `10.5 → 11.2 segundos` = 0.7 segundos realmente vistos
- ❌ `15.0 → 20.0 segundos` = 0 segundos (salto de 5 seg)

### Lógica de Detección de Saltos

Cualquier cambio >2 segundos se considera un salto real:

```sql
COUNT(CASE
    WHEN tiempo_anterior IS NOT NULL
        AND ("currentTime" - tiempo_anterior) > 2
        AND event IN ('seeked', 'time update', 'progress')
    THEN 1
END) AS total_saltos
```

**Ejemplos**:

- ✅ `15.0 → 20.0` = salto de 5 seg (flechas)
- ✅ `30.0 → 350.0` = salto de 320 seg (skip al final)

---

## 6. CTE: Engagement Individual (`engagement`)

### Objetivo

Capturar likes y dislikes que cada usuario específico dio a cada video.

### Implementación

```sql
SELECT
    l."userId", l.url,
    COUNT(CASE WHEN l.event = 'like' THEN 1 END) AS usuario_likes,
    COUNT(CASE WHEN l.event = 'dislike' THEN 1 END) AS usuario_dislikes
FROM "Log" l
WHERE l.type = 'video' AND l.event IN ('like', 'dislike')
GROUP BY l."userId", l.url
```

---

## 7. CTE: Intentos de Compartir (`intentos_compartir`)

### Objetivo

Capturar cuántas veces cada usuario intentó compartir en cada red social específica.

### Lógica

Los eventos de compartir tienen el formato: `'share - [red_social]`

**Ejemplos de eventos**:

- `'share - whatsapp'`
- `'share - facebook'`
- `'share - instagram'`
- `'share - tiktok'`
- etc.

### Implementación

```sql
SELECT
    l."userId", l.url,
    -- Contar intentos por cada red social específica
    COUNT(CASE WHEN l.event = 'share - whatsapp' THEN 1 END) AS intentos_whatsapp,
    COUNT(CASE WHEN l.event = 'share - facebook' THEN 1 END) AS intentos_facebook,
    COUNT(CASE WHEN l.event = 'share - messenger' THEN 1 END) AS intentos_messenger,
    COUNT(CASE WHEN l.event = 'share - instagram' THEN 1 END) AS intentos_instagram,
    COUNT(CASE WHEN l.event = 'share - tiktok' THEN 1 END) AS intentos_tiktok,
    COUNT(CASE WHEN l.event = 'share - x' THEN 1 END) AS intentos_x,
    COUNT(CASE WHEN l.event = 'share - youtube' THEN 1 END) AS intentos_youtube,
    COUNT(CASE WHEN l.event = 'share - gmail' THEN 1 END) AS intentos_gmail,
    COUNT(CASE WHEN l.event = 'share - telegram' THEN 1 END) AS intentos_telegram,
    COUNT(CASE WHEN l.event = 'share - snapchat' THEN 1 END) AS intentos_snapchat,
    COUNT(CASE WHEN l.event = 'share - pinterest' THEN 1 END) AS intentos_pinterest,
    -- Total general de intentos de compartir
    COUNT(CASE WHEN l.event LIKE 'share - %' THEN 1 END) AS total_intentos_compartir
FROM "Log" l
WHERE l.type = 'video' AND l.event LIKE 'share - %'
GROUP BY l."userId", l.url
```

### Redes Sociales Incluidas

- **WhatsApp** (`intentos_whatsapp`)
- **Facebook** (`intentos_facebook`)
- **Messenger** (`intentos_messenger`)
- **Instagram** (`intentos_instagram`)
- **TikTok** (`intentos_tiktok`)
- **X (Twitter)** (`intentos_x`)
- **YouTube** (`intentos_youtube`)
- **Gmail** (`intentos_gmail`)
- **Telegram** (`intentos_telegram`)
- **Snapchat** (`intentos_snapchat`)
- **Pinterest** (`intentos_pinterest`)

### Puntos Clave

- **Evento clave**: `'share - [red_social]'` = usuario intentó compartir
- **Agrupación**: Por `userId` y `url` (video específico)
- **Métricas generadas**: Contador individual por cada red social + total general
- **Sin validación**: Cada clic se registra independientemente (no valida si ya intentó antes)

---

## 8. CTE: Análisis de Secuencia de Visualización por Grupo (`analisis_secuencia_grupo`)

### Objetivo

Determinar si un usuario vio todos los videos de su grupo de seguido, aplicando criterios específicos de completitud, temporalidad y orden.

### Criterios de Evaluación

La lógica se basa en tres criterios fundamentales:

1. **Completitud**: ¿Vio todos los videos del grupo?
2. **Calidad de Visualización**: ¿Los vio completamente (≥80% del tiempo real)?
3. **Secuencialidad**: ¿Los vio de seguido (gaps ≤2 horas y en orden)?

### Lógica de Implementación

#### **Paso 1: Ordenar Videos por Tiempo de Visualización**

```sql
WITH videos_ordenados AS (
    SELECT
        uvi.usuario_id,
        uvi.grupo_usuario,
        uvi.video_id,
        uvi.nombre_video,
        ap.primera_interaccion,
        ap.ultima_interaccion,
        ap.tiempo_maximo_alcanzado,
        ap.duracion_video,
        ap.tiempo_realmente_visto,
        -- Calcular estado_visualizacion aquí mismo
        CASE
            WHEN ap.tiempo_maximo_alcanzado >= (ap.duracion_video * 0.9)
                 AND ap.tiempo_realmente_visto < (ap.duracion_video * 0.3)
            THEN 'Saltó al final'
            WHEN ap.tiempo_realmente_visto >= (ap.duracion_video * 0.8)
            THEN 'Vio completo'
            WHEN ap.tiempo_realmente_visto >= (ap.duracion_video * 0.5)
            THEN 'Vio la mitad'
            WHEN ap.tiempo_realmente_visto > 0
            THEN 'Vio parcialmente'
            ELSE 'No vio'
        END AS estado_visualizacion,
        -- Orden de visualización basado en primera interacción
        ROW_NUMBER() OVER (
            PARTITION BY uvi.usuario_id, uvi.grupo_usuario
            ORDER BY ap.primera_interaccion
        ) AS orden_visualizacion,
        -- Tiempo de finalización del video anterior
        LAG(ap.ultima_interaccion) OVER (
            PARTITION BY uvi.usuario_id, uvi.grupo_usuario
            ORDER BY ap.primera_interaccion
        ) AS video_anterior_fin
    FROM info_usuario_video uvi
    LEFT JOIN analisis_progreso ap ON uvi.usuario_id = ap."userId" AND uvi.video_id = ap.url
    WHERE ap.primera_interaccion IS NOT NULL -- Solo videos que fueron vistos
)
```

#### **Paso 2: Contar Videos del Grupo**

```sql
total_videos_grupo AS (
    SELECT
        uvi.grupo_usuario,
        COUNT(DISTINCT uvi.video_id) AS total_videos_en_grupo
    FROM info_usuario_video uvi
    GROUP BY uvi.grupo_usuario
)
```

#### **Paso 3: Análisis de Secuencia**

```sql
SELECT
    vo.usuario_id,
    vo.grupo_usuario,
    tvg.total_videos_en_grupo,
    COUNT(*) AS total_videos_vistos,
    COUNT(CASE WHEN vo.estado_visualizacion = 'Vio completo' THEN 1 END) AS videos_vistos_completos,
    -- Verificar si hay gaps > 2 horas entre videos
    COUNT(CASE
        WHEN vo.video_anterior_fin IS NOT NULL
             AND (vo.primera_interaccion - vo.video_anterior_fin) > INTERVAL '2 hours'
        THEN 1
    END) AS gaps_mayores_2h,
    -- Verificar si el orden es secuencial (1,2,3,4...)
    COUNT(CASE
        WHEN vo.orden_visualizacion = vo.orden_secuencial_esperado
        THEN 1
    END) AS videos_en_orden_secuencial,
    -- Tiempo total de la secuencia
    MIN(vo.primera_interaccion) AS inicio_secuencia,
    MAX(vo.ultima_interaccion) AS fin_secuencia
FROM videos_ordenados vo
JOIN total_videos_grupo tvg ON vo.grupo_usuario = tvg.grupo_usuario
GROUP BY vo.usuario_id, vo.grupo_usuario, tvg.total_videos_en_grupo
```

### Criterios de Evaluación Detallados

#### **1. Completitud (¿Vio todos?)**

- **Condición**: `total_videos_vistos = total_videos_en_grupo`
- **Significado**: El usuario accedió a todos los videos asignados a su grupo
- **Ejemplo**: Grupo tiene 5 videos, usuario vio los 5

#### **2. Calidad de Visualización (¿Los vio bien?)**

- **Condición**: `videos_vistos_completos = total_videos_en_grupo`
- **Significado**: Todos los videos vistos tienen `estado_visualizacion = 'Vio completo'`
- **Criterio**: ≥80% del tiempo realmente visto (sin saltos significativos)
- **Ejemplo**: De 5 videos, los 5 fueron vistos completamente

#### **3. Secuencialidad Temporal (¿Los vio de seguido?)**

- **Condición**: `gaps_mayores_2h = 0`
- **Significado**: No hay gaps mayores a 2 horas entre videos
- **Cálculo**: `ultima_interaccion` del video anterior vs `primera_interaccion` del siguiente
- **Ejemplo**: Video 1 terminó a las 10:00, Video 2 empezó a las 10:30 (gap de 30 min ✅)

#### **4. Orden Secuencial (¿Los vio en orden?)**

- **Condición**: `videos_en_orden_secuencial = total_videos_en_grupo`
- **Significado**: Los videos fueron vistos en el orden correcto (1,2,3,4...)
- **Cálculo**: Compara el orden de visualización con el orden esperado
- **Ejemplo**: Vio Video 1, luego Video 2, luego Video 3 (orden correcto ✅)

### Estados de Secuencia

#### **🎯 "Vio todos de seguido"**

**Condiciones**: Todas las condiciones anteriores se cumplen

- ✅ Vio todos los videos del grupo
- ✅ Los vio completamente (≥80% tiempo real)
- ✅ Sin gaps >2 horas
- ✅ En orden secuencial

**Ejemplo**:

```
Grupo con 3 videos:
- Video 1: 10:00-10:30 (Vio completo)
- Video 2: 10:35-11:05 (Vio completo, gap 5 min)
- Video 3: 11:10-11:40 (Vio completo, gap 5 min)
Resultado: "Vio todos de seguido"
```

#### **📚 "Vio todos pero no de seguido"**

**Condiciones**: Completitud + Calidad, pero NO Secuencialidad

- ✅ Vio todos los videos del grupo
- ✅ Los vio completamente
- ❌ Con gaps >2 horas O no en orden

**Ejemplo**:

```
Grupo con 3 videos:
- Video 1: 10:00-10:30 (Vio completo)
- Video 3: 11:00-11:30 (Vio completo, saltó el 2)
- Video 2: 15:00-15:30 (Vio completo, gap 3.5 horas)
Resultado: "Vio todos pero no de seguido"
```

#### **🔄 "Vio parcialmente"**

**Condiciones**: Vio algunos videos completos, pero no todos

- ❌ No vio todos los videos del grupo
- ✅ Vio al menos uno completamente

**Ejemplo**:

```
Grupo con 3 videos:
- Video 1: 10:00-10:30 (Vio completo)
- Video 2: 10:35-10:50 (Vio la mitad)
- Video 3: No vio
Resultado: "Vio parcialmente"
```

#### **❌ "No vio ninguno"**

**Condiciones**: No vio ningún video completamente

- ❌ No vio ningún video del grupo completamente

**Ejemplo**:

```
Grupo con 3 videos:
- Video 1: 10:00-10:15 (Vio parcialmente)
- Video 2: No vio
- Video 3: No vio
Resultado: "No vio ninguno"
```

### Métricas Adicionales

- **`videos_vistos_del_grupo`**: Cuántos videos del grupo vio
- **`total_videos_en_grupo`**: Total de videos asignados al grupo
- **`videos_vistos_completos`**: Cuántos vio completamente
- **`gaps_mayores_2h`**: Cuántos gaps >2 horas tuvo
- **`videos_en_orden_secuencial`**: Cuántos vio en orden
- **`inicio_secuencia`**: Cuándo empezó a ver videos del grupo
- **`fin_secuencia`**: Cuándo terminó de ver videos del grupo

### Casos Especiales

#### **📱 Usuario con Múltiples Sesiones**

```
Día 1: Video 1 (10:00-10:30)
Día 2: Video 2 (09:00-09:30) - Gap de 22.5 horas
Día 2: Video 3 (09:35-10:05)
Resultado: "Vio todos pero no de seguido" (gap >2h)
```

#### **🔄 Usuario que Reinicia Videos**

```
Video 1: 10:00-10:15 (Vio parcialmente)
Video 1: 10:20-10:30 (Vio completo) - Reinició
Video 2: 10:35-11:05 (Vio completo)
Resultado: "Vio todos de seguido" (solo cuenta la sesión completa)
```

#### **⏰ Usuario con Visualización No Lineal**

```
Video 1: 10:00-10:30 (Vio completo)
Video 3: 10:35-11:05 (Vio completo) - Saltó el 2
Video 2: 11:10-11:40 (Vio completo)
Resultado: "Vio todos pero no de seguido" (no en orden)
```

---

## 9. CTE: Información Base (`info_usuario_video`)

### Objetivo

Crear la matriz base de todas las combinaciones usuario-video posibles.

### Implementación

```sql
SELECT DISTINCT
    u.id as usuario_id,
    u.username as nombre_usuario,
    u."group" as grupo_usuario,
    v."B" as video_id,
    vid.name as nombre_video
FROM "User" u
JOIN "Group" g ON u."group" = g.name
JOIN "_GroupToVideo" v ON g.id = v."A"
JOIN "Video" vid ON v."B" = vid.id
WHERE u."group" IS NOT NULL
```

---

## 10. Consulta Principal: Métricas Finales

### Métrica 1: Clics en Enlace

```sql
COALESCE(ce.total_clics_enlace, 0) AS clics_enlace
```

### Métrica 2: Reproducciones

```sql
COALESCE(r.total_reproducciones, 0) AS reproducciones
```

### Métrica 3: Porcentaje de Visualización Real

```sql
CASE
    WHEN ap.duracion_video > 0 THEN
        ROUND((ap.tiempo_realmente_visto / ap.duracion_video * 100)::numeric, 2)
    ELSE 0
END AS porcentaje_visualizacion_real
```

**Ejemplo**: 9.1 seg vistos de 96.3 seg total = 9.46%

### Estado de Completitud

```sql
CASE
    WHEN ap.tiempo_maximo_alcanzado >= (ap.duracion_video * 0.95)
    THEN 'Complete'
    ELSE 'Incomplete'
END AS estado_completitud
```

### Estado de Visualización (Análisis de Comportamiento)

```sql
CASE
    WHEN ap.tiempo_maximo_alcanzado >= (ap.duracion_video * 0.9)
         AND ap.tiempo_realmente_visto < (ap.duracion_video * 0.3)
    THEN 'Saltó al final'
    WHEN ap.tiempo_realmente_visto >= (ap.duracion_video * 0.8)
    THEN 'Vio completo'
    WHEN ap.tiempo_realmente_visto >= (ap.duracion_video * 0.5)
    THEN 'Vio la mitad'
    WHEN ap.tiempo_realmente_visto > 0
    THEN 'Vio parcialmente'
    ELSE 'No vio'
END AS estado_visualizacion
```

---

## Casuísticas Detalladas de Estados de Visualización

### 🎯 **"Saltó al final"**

**Condición**: `tiempo_maximo_alcanzado >= 90%` Y `tiempo_realmente_visto < 30%`

**Casuísticas**:

- **Skip al final clásico**: Usuario salta directamente al final del video (ej: 0s → 90s en video de 100s)
- **Búsqueda rápida**: Usuario busca algo específico al final (ej: conclusiones, resumen)
- **Verificación de duración**: Usuario solo quiere saber cuánto dura el video
- **Comportamiento de "preview"**: Usuario hace una vista previa rápida del contenido

**Ejemplo Práctico**:

```
Video de 100 segundos:
- Tiempo máximo alcanzado: 95 segundos (95%)
- Tiempo realmente visto: 25 segundos (25%)
- Resultado: "Saltó al final"
```

**Interpretación**: Engagement muy bajo, probablemente no vio el contenido principal.

---

### ✅ **"Vio completo"**

**Condición**: `tiempo_realmente_visto >= 80%`

**Casuísticas**:

- **Visualización completa**: Usuario vio la mayor parte del video sin saltos significativos
- **Visualización con pausas**: Usuario pausó y reanudó, pero vio la mayoría del contenido
- **Visualización con saltos menores**: Usuario saltó pequeñas partes (≤2 seg) pero vio el 80%+
- **Revisualización**: Usuario volvió a ver partes del video

**Ejemplo Práctico**:

```
Video de 100 segundos:
- Tiempo realmente visto: 85 segundos (85%)
- Resultado: "Vio completo"
```

**Interpretación**: Alto engagement, usuario consumió la mayor parte del contenido.

---

### 🔄 **"Vio la mitad"**

**Condición**: `tiempo_realmente_visto >= 50%` Y `< 80%`

**Casuísticas**:

- **Visualización parcial intencional**: Usuario vio la primera mitad y se aburrió
- **Visualización con saltos moderados**: Usuario saltó varias partes pero vio la mitad
- **Visualización interrumpida**: Usuario se distrajo o tuvo que pausar por tiempo prolongado
- **Búsqueda selectiva**: Usuario buscó información específica en diferentes partes

**Ejemplo Práctico**:

```
Video de 100 segundos:
- Tiempo realmente visto: 60 segundos (60%)
- Resultado: "Vio la mitad"
```

**Interpretación**: Engagement moderado, usuario mostró interés pero no completó la visualización.

---

### 📺 **"Vio parcialmente"**

**Condición**: `tiempo_realmente_visto > 0` Y `< 50%`

**Casuísticas**:

- **Visualización inicial**: Usuario solo vio el inicio del video
- **Visualización con muchos saltos**: Usuario saltó frecuentemente pero vio algo
- **Visualización interrumpida temprano**: Usuario se fue antes de la mitad
- **Búsqueda rápida**: Usuario buscó algo específico y se fue
- **Problemas técnicos**: Usuario tuvo problemas de conexión o reproducción

**Ejemplo Práctico**:

```
Video de 100 segundos:
- Tiempo realmente visto: 30 segundos (30%)
- Resultado: "Vio parcialmente"
```

**Interpretación**: Bajo engagement, usuario mostró interés mínimo.

---

### ❌ **"No vio"**

**Condición**: `tiempo_realmente_visto = 0`

**Casuísticas**:

- **Solo hizo clic**: Usuario accedió al enlace pero nunca reprodujo
- **Problemas de reproducción**: Video no se pudo reproducir por problemas técnicos
- **Acceso accidental**: Usuario hizo clic por error
- **Solo saltos**: Usuario solo hizo saltos sin ver contenido continuo
- **Carga fallida**: Video no se cargó correctamente

**Ejemplo Práctico**:

```
Video de 100 segundos:
- Tiempo realmente visto: 0 segundos (0%)
- Resultado: "No vio"
```

**Interpretación**: Sin engagement, usuario no consumió contenido real.

---

## Métrica 6: Intentos de Compartir por Red Social

### Objetivo

Mostrar cuántas veces cada usuario intentó compartir el video en cada red social específica.

### Implementación

```sql
-- Métricas individuales por red social
COALESCE(ic.intentos_whatsapp, 0) AS intentos_whatsapp,
COALESCE(ic.intentos_facebook, 0) AS intentos_facebook,
COALESCE(ic.intentos_messenger, 0) AS intentos_messenger,
COALESCE(ic.intentos_instagram, 0) AS intentos_instagram,
COALESCE(ic.intentos_tiktok, 0) AS intentos_tiktok,
COALESCE(ic.intentos_x, 0) AS intentos_x,
COALESCE(ic.intentos_youtube, 0) AS intentos_youtube,
COALESCE(ic.intentos_gmail, 0) AS intentos_gmail,
COALESCE(ic.intentos_telegram, 0) AS intentos_telegram,
COALESCE(ic.intentos_snapchat, 0) AS intentos_snapchat,
COALESCE(ic.intentos_pinterest, 0) AS intentos_pinterest,
-- Total general de intentos
COALESCE(ic.total_intentos_compartir, 0) AS total_intentos_compartir
```

### Ejemplos de Uso

#### Análisis por Red Social

```sql
SELECT
    nombre_usuario,
    nombre_video,
    intentos_whatsapp,
    intentos_facebook,
    intentos_instagram,
    total_intentos_compartir
FROM "MetricasVideoSimplificadas"
WHERE intentos_whatsapp > 0;
```

#### Usuarios Más Activos Compartiendo

```sql
SELECT
    nombre_usuario,
    SUM(total_intentos_compartir) as total_compartir_usuario
FROM "MetricasVideoSimplificadas"
GROUP BY nombre_usuario
ORDER BY total_compartir_usuario DESC;
```

#### Redes Sociales Más Populares

```sql
SELECT
    'WhatsApp' as red_social,
    SUM(intentos_whatsapp) as total_intentos
FROM "MetricasVideoSimplificadas"
UNION ALL
SELECT
    'Facebook' as red_social,
    SUM(intentos_facebook) as total_intentos
FROM "MetricasVideoSimplificadas"
UNION ALL
SELECT
    'Instagram' as red_social,
    SUM(intentos_instagram) as total_intentos
FROM "MetricasVideoSimplificadas"
ORDER BY total_intentos DESC;
```

### Casuísticas de Compartir

#### 📱 **Compartir Múltiple**

```
Usuario intenta compartir el mismo video en varias redes:
- 2 intentos en WhatsApp
- 1 intento en Facebook
- 1 intento en Instagram
- Total: 4 intentos de compartir
```

#### 🔄 **Compartir Repetido**

```
Usuario intenta compartir varias veces en la misma red:
- 3 intentos en WhatsApp
- 0 en otras redes
- Total: 3 intentos de compartir
```

#### 🎯 **Compartir Selectivo**

```
Usuario solo intenta compartir en una red específica:
- 1 intento en TikTok
- 0 en todas las demás
- Total: 1 intento de compartir
```

### Interpretación de Métricas

- **`intentos_[red_social]`**: Número específico de intentos en esa red social
- **`total_intentos_compartir`**: Suma de todos los intentos de compartir
- **Valor 0**: Usuario nunca intentó compartir en esa red social
- **Valor >0**: Usuario intentó compartir al menos una vez

---

## Métrica 7: Análisis de Secuencia de Visualización por Grupo

### Objetivo

Determinar si un usuario vio todos los videos de su grupo de seguido, aplicando criterios específicos de completitud, calidad y secuencialidad.

### Implementación

```sql
-- Estado principal de secuencia
CASE
    WHEN asg.total_videos_vistos = asg.total_videos_en_grupo
         AND asg.videos_vistos_completos = asg.total_videos_en_grupo
         AND asg.gaps_mayores_2h = 0
         AND asg.videos_en_orden_secuencial = asg.total_videos_en_grupo
    THEN 'Vio todos de seguido'
    WHEN asg.total_videos_vistos = asg.total_videos_en_grupo
         AND asg.videos_vistos_completos = asg.total_videos_en_grupo
    THEN 'Vio todos pero no de seguido'
    WHEN asg.videos_vistos_completos > 0
    THEN 'Vio parcialmente'
    ELSE 'No vio ninguno'
END AS estado_secuencia_grupo,

-- Métricas detalladas
COALESCE(asg.total_videos_vistos, 0) AS videos_vistos_del_grupo,
COALESCE(asg.total_videos_en_grupo, 0) AS total_videos_en_grupo,
COALESCE(asg.videos_vistos_completos, 0) AS videos_vistos_completos,
COALESCE(asg.gaps_mayores_2h, 0) AS gaps_mayores_2h,
COALESCE(asg.videos_en_orden_secuencial, 0) AS videos_en_orden_secuencial,
asg.inicio_secuencia,
asg.fin_secuencia
```

### Ejemplos de Uso

#### Análisis de Completitud por Grupo

```sql
SELECT
    grupo_usuario,
    COUNT(*) as total_usuarios,
    COUNT(CASE WHEN estado_secuencia_grupo = 'Vio todos de seguido' THEN 1 END) as completaron_seguido,
    COUNT(CASE WHEN estado_secuencia_grupo = 'Vio todos pero no de seguido' THEN 1 END) as completaron_no_seguido,
    COUNT(CASE WHEN estado_secuencia_grupo = 'Vio parcialmente' THEN 1 END) as vieron_parcialmente,
    COUNT(CASE WHEN estado_secuencia_grupo = 'No vio ninguno' THEN 1 END) as no_vieron_nada
FROM "MetricasVideoSimplificadas"
GROUP BY grupo_usuario
ORDER BY completaron_seguido DESC;
```

#### Usuarios que Completaron de Seguido

```sql
SELECT
    nombre_usuario,
    grupo_usuario,
    total_videos_en_grupo,
    videos_vistos_completos,
    gaps_mayores_2h,
    videos_en_orden_secuencial,
    inicio_secuencia,
    fin_secuencia
FROM "MetricasVideoSimplificadas"
WHERE estado_secuencia_grupo = 'Vio todos de seguido'
ORDER BY grupo_usuario, nombre_usuario;
```

#### Análisis de Gaps Temporales

```sql
SELECT
    nombre_usuario,
    grupo_usuario,
    gaps_mayores_2h,
    total_videos_en_grupo,
    CASE
        WHEN gaps_mayores_2h = 0 THEN 'Sin gaps'
        WHEN gaps_mayores_2h = 1 THEN '1 gap'
        ELSE CONCAT(gaps_mayores_2h, ' gaps')
    END as tipo_gaps
FROM "MetricasVideoSimplificadas"
WHERE gaps_mayores_2h > 0
ORDER BY gaps_mayores_2h DESC;
```

### Casuísticas de Secuencia

#### 🎯 **Secuencia Perfecta**

```
Usuario: Juan
Grupo: Marketing
Videos: 3
Timeline:
- Video 1: 10:00-10:30 (Vio completo)
- Video 2: 10:35-11:05 (Vio completo, gap 5 min)
- Video 3: 11:10-11:40 (Vio completo, gap 5 min)

Métricas:
- total_videos_vistos: 3
- total_videos_en_grupo: 3
- videos_vistos_completos: 3
- gaps_mayores_2h: 0
- videos_en_orden_secuencial: 3

Resultado: "Vio todos de seguido"
```

#### 📚 **Completo pero No Secuencial**

```
Usuario: María
Grupo: Ventas
Videos: 4
Timeline:
- Video 1: 09:00-09:30 (Vio completo)
- Video 3: 10:00-10:30 (Vio completo, saltó el 2)
- Video 2: 15:00-15:30 (Vio completo, gap 4.5 horas)
- Video 4: 15:35-16:05 (Vio completo, gap 5 min)

Métricas:
- total_videos_vistos: 4
- total_videos_en_grupo: 4
- videos_vistos_completos: 4
- gaps_mayores_2h: 1 (entre Video 3 y Video 2)
- videos_en_orden_secuencial: 2 (Video 1 y Video 4)

Resultado: "Vio todos pero no de seguido"
```

#### 🔄 **Visualización Parcial**

```
Usuario: Carlos
Grupo: Desarrollo
Videos: 5
Timeline:
- Video 1: 10:00-10:30 (Vio completo)
- Video 2: 10:35-10:50 (Vio la mitad)
- Video 3: No vio
- Video 4: No vio
- Video 5: No vio

Métricas:
- total_videos_vistos: 2
- total_videos_en_grupo: 5
- videos_vistos_completos: 1
- gaps_mayores_2h: 0
- videos_en_orden_secuencial: 1

Resultado: "Vio parcialmente"
```

### Interpretación de Métricas

- **`estado_secuencia_grupo`**: Estado principal que resume el comportamiento
- **`videos_vistos_del_grupo`**: Cuántos videos del grupo accedió
- **`total_videos_en_grupo`**: Total de videos asignados al grupo
- **`videos_vistos_completos`**: Cuántos vio completamente (≥80% tiempo real)
- **`gaps_mayores_2h`**: Cuántos gaps >2 horas tuvo entre videos
- **`videos_en_orden_secuencial`**: Cuántos vio en el orden correcto
- **`inicio_secuencia`**: Cuándo empezó a ver videos del grupo
- **`fin_secuencia`**: Cuándo terminó de ver videos del grupo

---

## Casos Especiales y Edge Cases

### 🔍 **Detección de Patrones de Comportamiento**

#### **Patrón "Zapping"**

```
Ejemplo: Usuario salta cada 10 segundos
- 0s → 10s → 20s → 30s → 40s → 50s
- Tiempo realmente visto: 10 segundos
- Tiempo máximo: 50 segundos
- Resultado: "Vio parcialmente" (10% real vs 50% máximo)
```

#### **Patrón "Reinicio"**

```
Ejemplo: Usuario reinicia varias veces
- Reproduce 0-30s, reinicia, reproduce 0-25s, reinicia
- Tiempo realmente visto: 30 segundos (solo cuenta progreso único)
- Resultado: "Vio parcialmente"
```

#### **Patrón "Búsqueda Selectiva"**

```
Ejemplo: Usuario busca secciones específicas
- 0-5s, salta a 30-35s, salta a 60-65s
- Tiempo realmente visto: 15 segundos
- Tiempo máximo: 65 segundos
- Resultado: "Vio parcialmente"
```

### ⚠️ **Consideraciones Importantes**

1. **Tiempo Realmente Visto vs Tiempo Máximo**:

   - **Tiempo Realmente Visto**: Solo progreso continuo ≤2 segundos
   - **Tiempo Máximo**: Punto más lejano alcanzado (incluye saltos)

2. **Detección de Saltos**:

   - Saltos ≤2 segundos: Se consideran progreso natural
   - Saltos >2 segundos: Se detectan como saltos reales

3. **Estados Mutuamente Excluyentes**:

   - Solo se asigna UN estado por usuario-video
   - Se evalúan en orden de prioridad (más específico primero)

4. **Casos Límite**:
   - Video muy corto (<10 segundos): Puede generar clasificaciones inesperadas
   - Videos con muchos saltos pequeños: Pueden tener bajo tiempo real pero alto tiempo máximo

### Métricas Adicionales

- `numero_saltos`: Total de saltos detectados
- `segundos_realmente_vistos`: Tiempo real de visualización
- `duracion_total_segundos`: Duración total del video
- `intentos_[red_social]`: Intentos de compartir por red social específica
- `total_intentos_compartir`: Total de intentos de compartir (suma de todas las redes)
- `estado_secuencia_grupo`: Estado de secuencia de visualización por grupo
- `videos_vistos_del_grupo`: Videos vistos del grupo asignado
- `total_videos_en_grupo`: Total de videos en el grupo
- `videos_vistos_completos`: Videos vistos completamente del grupo
- `gaps_mayores_2h`: Gaps temporales >2 horas entre videos
- `videos_en_orden_secuencial`: Videos vistos en orden secuencial
- `inicio_secuencia`: Timestamp de inicio de la secuencia
- `fin_secuencia`: Timestamp de fin de la secuencia

---

## Lógica de Joins

### LEFT JOINs

Todos los CTEs se unen con LEFT JOIN para asegurar que veamos todos los usuarios-videos, incluso si no tienen datos en algunas tablas:

```sql
FROM info_usuario_video uvi
LEFT JOIN clics_enlace ce ON uvi.usuario_id = ce."userId" AND uvi.video_id = ce.url
LEFT JOIN reproducciones r ON uvi.usuario_id = r."userId" AND uvi.video_id = r.url
LEFT JOIN analisis_progreso ap ON uvi.usuario_id = ap."userId" AND uvi.video_id = ap.url
LEFT JOIN engagement eng ON uvi.usuario_id = eng."userId" AND uvi.video_id = eng.url
LEFT JOIN intentos_compartir ic ON uvi.usuario_id = ic."userId" AND uvi.video_id = ic.url
LEFT JOIN analisis_secuencia_grupo asg ON uvi.usuario_id = asg.usuario_id AND uvi.grupo_usuario = asg.grupo_usuario
```

---

## Resumen de la Lógica Clave

1. **Tiempo Realmente Visto**: Solo progreso continuo ≤2 segundos
2. **Saltos Detectados**: Cualquier salto >2 segundos
3. **Skip al Final**: Llega al 90%+ pero ve <30% del contenido real
4. **Sesiones de Reproducción**: Cuenta inicios reales, no cada 'play'
5. **Engagement Individual**: Likes/dislikes por usuario específico
6. **Intentos de Compartir**: Tracking detallado por red social específica
7. **Análisis de Secuencia**: Determina si vio todos los videos del grupo de seguido
8. **Matriz Completa**: Todos los usuarios-videos, incluso sin interacción

Esta lógica permite distinguir entre engagement genuino y comportamiento de skip, proporcionando métricas más precisas para el análisis de contenido. Las métricas de compartir ofrecen insights adicionales sobre el comportamiento de difusión del contenido en diferentes plataformas sociales. El análisis de secuencia por grupo permite evaluar la completitud y calidad de la visualización de contenido educativo o formativo asignado a grupos específicos de usuarios.
