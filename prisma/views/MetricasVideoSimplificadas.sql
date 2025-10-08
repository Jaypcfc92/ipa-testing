-- =============================================================================
-- VISTA: MetricasVideoSimplificadas
-- =============================================================================
-- PROPÓSITO: 
--   Proporciona métricas esenciales de visualización de videos con detección 
--   inteligente de comportamiento de skip (saltos al final del video).
--
-- MÉTRICAS PRINCIPALES:
--   1. Clics en enlaces (load page events)
--   2. Reproducciones de video (play events)  
--   3. Porcentaje de visualización REAL (excluye saltos)
--   4. Fechas y horas de visualización
--   5. Likes/Dislikes por video
--   6. Detección de saltos y comportamiento de skip
--   7. Intentos de compartir por red social (WhatsApp, Facebook, Instagram, etc.)
--   8. Análisis de secuencia de visualización por grupo (vio todos de seguido)
--
-- LÓGICA CLAVE:
--   - Tiempo realmente visto: Solo progreso continuo ≤2 segundos
--   - Saltos detectados: Cualquier salto >2 segundos
--   - Skip al final: Llega al 90%+ pero ve <30% del contenido real
-- =============================================================================

CREATE OR REPLACE VIEW public."MetricasVideoSimplificadas"
AS WITH 
-- -----------------------------------------------------------------------------
-- CTE 1: CLICS EN ENLACES
-- -----------------------------------------------------------------------------
-- Cuenta cuántas veces cada usuario hizo clic en el enlace del video
-- Evento clave: 'load page' = usuario accedió al enlace
-- -----------------------------------------------------------------------------
clics_enlace AS (
    SELECT 
        l."userId",
        l.url,
        COUNT(*) AS total_clics_enlace,              -- Total de clics en el enlace
        MIN(l."createdAt") AS primera_fecha_clic,    -- Primera vez que hizo clic
        MAX(l."createdAt") AS ultima_fecha_clic      -- Última vez que hizo clic
    FROM "Log" l
    WHERE l.type = 'video' AND l.event = 'load page'
    GROUP BY l."userId", l.url
),

-- -----------------------------------------------------------------------------
-- CTE 2: REPRODUCCIONES DE VIDEO (SESIONES REALES)
-- -----------------------------------------------------------------------------
-- Una reproducción = una sesión de visualización completa, no cada 'play'
-- Lógica: Cuenta 'play' events que inician una nueva sesión de visualización
-- 
-- NUEVA SESIÓN cuando:
--   1. Es el primer 'play' después de 'load page'
--   2. Es un 'play' después de que el video terminó ('ended')  
--   3. Es un 'play' después de un salto significativo al inicio (restart)
-- 
-- NO ES NUEVA SESIÓN:
--   - 'play' después de 'pause' (resumir la misma sesión)
--   - 'play' consecutivos sin eventos significativos entre ellos
-- -----------------------------------------------------------------------------
reproducciones AS (
    WITH eventos_ordenados AS (
        SELECT 
            l."userId",
            l.url,
            l.event,
            l."currentTime",
            l."createdAt",
            -- Obtener el evento anterior para cada 'play'
            LAG(l.event) OVER (
                PARTITION BY l."userId", l.url 
                ORDER BY l."createdAt"
            ) AS evento_anterior,
            -- Obtener el tiempo anterior para detectar reinicios
            LAG(l."currentTime") OVER (
                PARTITION BY l."userId", l.url 
                ORDER BY l."createdAt"
            ) AS tiempo_anterior
        FROM "Log" l
        WHERE l.type = 'video'
            AND l.event IN ('play', 'pause', 'ended', 'load page', 'seeked')
    )
    SELECT 
        "userId",
        url,
        -- Contar solo 'play' events que inician una nueva sesión
        COUNT(CASE 
            WHEN event = 'play' AND (
                evento_anterior IS NULL                          -- Primer evento
                OR evento_anterior = 'load page'                -- Después de cargar página
                OR evento_anterior = 'ended'                    -- Después de terminar video
                OR (evento_anterior = 'seeked' AND "currentTime" < 5)  -- Reinicio al inicio
            ) THEN 1 
        END) AS total_reproducciones
    FROM eventos_ordenados
    GROUP BY "userId", url
),

-- -----------------------------------------------------------------------------
-- CTE 3: FILTRAR DATOS PARA ANÁLISIS DE PROGRESO
-- -----------------------------------------------------------------------------
-- Excluye eventos 'seeking' porque generan ruido en el análisis de saltos.
-- Solo incluye eventos que representan progreso real o cambios de posición.
-- 
-- EVENTOS INCLUIDOS:
--   - 'time update': Progreso normal del video
--   - 'progress': Buffer/carga del video  
--   - 'seeked': Finalización de un salto
--   - 'pause': Usuario pausó
--   - 'ended': Video terminó
-- 
-- EVENTOS EXCLUIDOS:
--   - 'seeking': Mientras el usuario arrastra (genera múltiples eventos)
-- -----------------------------------------------------------------------------
datos_sin_seeking AS (
    SELECT 
        l."userId",
        l.url,
        l."currentTime",                             -- Tiempo actual en el video
        l.duration,                                  -- Duración total del video
        l."createdAt",                              -- Timestamp del evento
        l.event                                     -- Tipo de evento
    FROM "Log" l
    WHERE l.type = 'video' 
        AND l."currentTime" IS NOT NULL 
        AND l.duration IS NOT NULL
        AND l.event NOT IN ('seeking')              -- Excluir seeking para evitar ruido
        AND l.event IN ('time update', 'seeked', 'pause', 'ended', 'progress')
),

-- -----------------------------------------------------------------------------
-- CTE 4: AGREGAR TIEMPO ANTERIOR PARA DETECTAR SALTOS
-- -----------------------------------------------------------------------------
-- Usa la función LAG para obtener el tiempo del evento anterior.
-- Esto permite calcular la diferencia de tiempo entre eventos consecutivos
-- y detectar si hubo un salto o progreso natural.
-- 
-- PARTICIÓN: Por usuario y video (cada sesión por separado)
-- ORDEN: Por timestamp (cronológico)
-- -----------------------------------------------------------------------------
datos_con_lag AS (
    SELECT 
        "userId",
        url,
        "currentTime",                               -- Tiempo actual del evento
        duration,
        "createdAt",
        event,
        lag("currentTime") OVER (                   -- Tiempo del evento anterior
            PARTITION BY "userId", url              -- Por usuario-video
            ORDER BY "createdAt"                    -- En orden cronológico
        ) AS tiempo_anterior
    FROM datos_sin_seeking
),

-- -----------------------------------------------------------------------------
-- CTE 5: ANÁLISIS PRINCIPAL DE VISUALIZACIÓN
-- -----------------------------------------------------------------------------
-- Aquí ocurre la magia: calcula métricas clave distinguiendo entre 
-- progreso natural vs saltos artificiales.
-- 
-- LÓGICA DE TIEMPO REALMENTE VISTO:
--   - Solo cuenta diferencias ≤2 segundos como "tiempo real visto"
--   - Excluye saltos de flechas (5 seg) y saltos grandes (skip al final)
--   - Solo eventos de progreso natural ('time update', 'progress')
-- 
-- LÓGICA DE DETECCIÓN DE SALTOS:
--   - Cualquier salto >2 segundos se considera un salto real
--   - Incluye saltos de flechas (5 seg) y skip al final (cientos de seg)
-- -----------------------------------------------------------------------------
analisis_progreso AS (
    SELECT 
        "userId",
        url,
        MAX("currentTime") AS tiempo_maximo_alcanzado,    -- Punto más lejano alcanzado
        MAX(duration) AS duracion_video,                  -- Duración total del video
        MIN("createdAt") AS primera_interaccion,          -- Primera interacción
        MAX("createdAt") AS ultima_interaccion,           -- Última interacción
        
        -- TIEMPO REALMENTE VISTO: Solo progreso continuo natural
        -- Ejemplo: 10.5 -> 11.2 segundos = 0.7 segundos realmente vistos ✅
        -- Ejemplo: 15.0 -> 20.0 segundos = 0 segundos (salto de 5 seg) ❌
        SUM(CASE 
            WHEN event IN ('time update', 'progress')      -- Solo eventos de progreso
                AND tiempo_anterior IS NOT NULL
                AND "currentTime" > tiempo_anterior        -- Progreso hacia adelante
                AND ("currentTime" - tiempo_anterior) <= 2 -- Máximo 2 seg = progreso natural
            THEN "currentTime" - tiempo_anterior           -- Sumar tiempo real visto
            ELSE 0                                         -- Ignorar saltos
        END) AS tiempo_realmente_visto,
        
        -- DETECCIÓN DE SALTOS: Cualquier cambio >2 segundos
        -- Ejemplo: 15.0 -> 20.0 = salto de 5 seg (flechas) ✅
        -- Ejemplo: 30.0 -> 350.0 = salto de 320 seg (skip al final) ✅
        COUNT(CASE 
            WHEN tiempo_anterior IS NOT NULL 
                AND ("currentTime" - tiempo_anterior) > 2  -- Salto mayor a 2 seg
                AND event IN ('seeked', 'time update', 'progress')
            THEN 1 
        END) AS total_saltos
        
    FROM datos_con_lag
    GROUP BY "userId", url
),

-- -----------------------------------------------------------------------------
-- CTE 6: ENGAGEMENT INDIVIDUAL (LIKES/DISLIKES POR USUARIO)
-- -----------------------------------------------------------------------------
-- Captura los likes y dislikes que cada usuario específico dio a cada video.
-- Ahora es por usuario individual, no totales globales.
-- -----------------------------------------------------------------------------
engagement AS (
    SELECT 
        l."userId",
        l.url,
        COUNT(CASE WHEN l.event = 'like' THEN 1 END) AS usuario_likes,      -- Likes dados por este usuario
        COUNT(CASE WHEN l.event = 'dislike' THEN 1 END) AS usuario_dislikes -- Dislikes dados por este usuario
    FROM "Log" l
    WHERE l.type = 'video' AND l.event IN ('like', 'dislike')
    GROUP BY l."userId", l.url
),

-- -----------------------------------------------------------------------------
-- CTE 7: INTENTOS DE COMPARTIR POR RED SOCIAL
-- -----------------------------------------------------------------------------
-- Captura cuántas veces cada usuario intentó compartir en cada red social.
-- Los eventos de compartir tienen el formato: 'share - [red_social]'
-- Ejemplos: 'share - whatsapp', 'share - facebook', 'share - instagram', etc.
-- -----------------------------------------------------------------------------
intentos_compartir AS (
    SELECT 
        l."userId",
        l.url,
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
        -- Total general de intentos de compartir (suma de todas las redes)
        COUNT(CASE WHEN l.event LIKE 'share - %' THEN 1 END) AS total_intentos_compartir
    FROM "Log" l
    WHERE l.type = 'video' AND l.event LIKE 'share - %'
    GROUP BY l."userId", l.url
),

-- -----------------------------------------------------------------------------
-- CTE 8: ANÁLISIS DE SECUENCIA DE VISUALIZACIÓN POR GRUPO
-- -----------------------------------------------------------------------------
-- Determina si un usuario vio todos los videos de su grupo de seguido
-- Criterios:
-- 1. Gap máximo: 2 horas entre videos
-- 2. "Vio completo": estado_visualizacion = 'Vio completo'
-- 3. Solo videos que existen en BD
-- -----------------------------------------------------------------------------
analisis_secuencia_grupo AS (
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
        FROM (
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
        ) uvi
        LEFT JOIN analisis_progreso ap ON uvi.usuario_id = ap."userId" AND uvi.video_id = ap.url
        WHERE ap.primera_interaccion IS NOT NULL -- Solo videos que fueron vistos
    ),
    
    -- Contar total de videos en el grupo
    total_videos_grupo AS (
        SELECT 
            uvi.grupo_usuario,
            COUNT(DISTINCT uvi.video_id) AS total_videos_en_grupo
        FROM (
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
        ) uvi
        GROUP BY uvi.grupo_usuario
    )
    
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
    FROM (
        SELECT 
            vo.*,
            ROW_NUMBER() OVER (PARTITION BY vo.usuario_id ORDER BY vo.primera_interaccion) AS orden_secuencial_esperado
        FROM videos_ordenados vo
    ) vo
    JOIN total_videos_grupo tvg ON vo.grupo_usuario = tvg.grupo_usuario
    GROUP BY vo.usuario_id, vo.grupo_usuario, tvg.total_videos_en_grupo
),

-- -----------------------------------------------------------------------------
-- CTE 9: INFORMACIÓN BASE DE USUARIOS Y VIDEOS
-- -----------------------------------------------------------------------------
-- Obtiene la información básica combinando usuarios, grupos y videos.
-- Esto crea la matriz base de todas las combinaciones usuario-video posibles.
-- -----------------------------------------------------------------------------
info_usuario_video AS (
    SELECT DISTINCT
        u.id as usuario_id,                         -- ID único del usuario
        u.username as nombre_usuario,               -- Nombre del usuario
        u."group" as grupo_usuario,                 -- Grupo al que pertenece
        v."B" as video_id,                         -- ID del video
        vid.name as nombre_video                   -- Nombre del video
    FROM "User" u
    JOIN "Group" g ON u."group" = g.name          -- Relacionar usuario con grupo
    JOIN "_GroupToVideo" v ON g.id = v."A"        -- Videos asignados al grupo
    JOIN "Video" vid ON v."B" = vid.id            -- Información del video
    WHERE u."group" IS NOT NULL
)

-- =============================================================================
-- CONSULTA PRINCIPAL: COMBINAR TODAS LAS MÉTRICAS
-- =============================================================================
-- Une todos los CTEs para generar el resultado final con métricas completas
-- por cada combinación usuario-video.
-- =============================================================================

SELECT 
    -- INFORMACIÓN BÁSICA
    uvi.usuario_id,
    uvi.nombre_usuario,
    uvi.grupo_usuario,
    uvi.video_id,
    uvi.nombre_video,
    
    -- =================================================================
    -- MÉTRICA 1: CLICS EN ENLACE
    -- =================================================================
    -- Cuántas veces el usuario hizo clic en el enlace del video
    COALESCE(ce.total_clics_enlace, 0) AS clics_enlace,
    
    -- =================================================================
    -- MÉTRICA 2: REPRODUCCIONES
    -- =================================================================
    -- Cuántas veces el usuario presionó play en el video
    COALESCE(r.total_reproducciones, 0) AS reproducciones,
    
    -- =================================================================
    -- MÉTRICA 3: PORCENTAJE DE VISUALIZACIÓN REAL
    -- =================================================================
    -- Porcentaje basado SOLO en tiempo realmente visto (progreso natural)
    -- Excluye saltos de flechas y skip al final
    -- Ejemplo: 9.1 seg vistos de 96.3 seg total = 9.46%
    CASE 
        WHEN ap.duracion_video > 0 THEN 
            ROUND((ap.tiempo_realmente_visto / ap.duracion_video * 100)::numeric, 2)
        ELSE 0
    END AS porcentaje_visualizacion_real,
    
    -- =================================================================
    -- ESTADO DE COMPLETITUD (Compatibilidad con UserVideoWatchStatus)
    -- =================================================================
    -- Determina si el usuario "completó" el video técnicamente
    -- Basado en si llegó al 95% del video (independiente de saltos)
    CASE 
        WHEN ap.tiempo_maximo_alcanzado >= (ap.duracion_video * 0.95) 
        THEN 'Complete'                                -- Llegó cerca del final
        ELSE 'Incomplete'                              -- No llegó al final
    END AS estado_completitud,
    
    -- =================================================================
    -- ESTADO DE VISUALIZACIÓN (Análisis de comportamiento)
    -- =================================================================
    -- Analiza QUÉ TIPO de visualización fue (calidad del engagement)
    -- Combina tiempo máximo alcanzado vs tiempo realmente visto
    CASE 
        WHEN ap.tiempo_maximo_alcanzado >= (ap.duracion_video * 0.9) 
             AND ap.tiempo_realmente_visto < (ap.duracion_video * 0.3) 
        THEN 'Saltó al final'                          -- Skip behavior detectado
        WHEN ap.tiempo_realmente_visto >= (ap.duracion_video * 0.8) 
        THEN 'Vio completo'                           -- Visualización genuina alta
        WHEN ap.tiempo_realmente_visto >= (ap.duracion_video * 0.5) 
        THEN 'Vio la mitad'                           -- Visualización parcial buena
        WHEN ap.tiempo_realmente_visto > 0 
        THEN 'Vio parcialmente'                       -- Algo de engagement
        ELSE 'No vio'                                 -- Sin interacción real
    END AS estado_visualizacion,
    
    -- =================================================================
    -- MÉTRICA 4: FECHA Y HORA DE VISUALIZACIÓN
    -- =================================================================
    -- Cuándo el usuario interactuó por primera vez con el video
    TO_CHAR(ap.primera_interaccion, 'YYYY-MM-DD') AS fecha_visualizacion,
    (ap.primera_interaccion - INTERVAL '5 hours')::time AS hora_visualizacion,  -- UTC-5
    
    -- =================================================================
    -- MÉTRICA 5: LIKES/DISLIKES DEL USUARIO INDIVIDUAL
    -- =================================================================
    -- Engagement específico de este usuario con este video
    COALESCE(eng.usuario_likes, 0) AS usuario_likes,
    COALESCE(eng.usuario_dislikes, 0) AS usuario_dislikes,
    
    -- =================================================================
    -- MÉTRICA 6: INTENTOS DE COMPARTIR POR RED SOCIAL
    -- =================================================================
    -- Cuántas veces el usuario intentó compartir en cada red social específica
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
    COALESCE(ic.total_intentos_compartir, 0) AS total_intentos_compartir,
    
    -- =================================================================
    -- MÉTRICA 7: ANÁLISIS DE SECUENCIA DE VISUALIZACIÓN POR GRUPO
    -- =================================================================
    -- Determina si el usuario vio todos los videos de su grupo de seguido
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
    
    -- Métricas adicionales de secuencia
    COALESCE(asg.total_videos_vistos, 0) AS videos_vistos_del_grupo,
    COALESCE(asg.total_videos_en_grupo, 0) AS total_videos_en_grupo,
    COALESCE(asg.videos_vistos_completos, 0) AS videos_vistos_completos,
    COALESCE(asg.gaps_mayores_2h, 0) AS gaps_mayores_2h,
    COALESCE(asg.videos_en_orden_secuencial, 0) AS videos_en_orden_secuencial,
    asg.inicio_secuencia,
    asg.fin_secuencia,
    
    -- =================================================================
    -- MÉTRICAS ADICIONALES PARA ANÁLISIS DETALLADO
    -- =================================================================
    COALESCE(ap.total_saltos, 0) AS numero_saltos,                              -- Saltos detectados
    ROUND(COALESCE(ap.tiempo_realmente_visto, 0)::numeric, 2) AS segundos_realmente_vistos,  -- Tiempo real
    ROUND(COALESCE(ap.duracion_video, 0)::numeric, 2) AS duracion_total_segundos             -- Duración total

-- =============================================================================
-- JOINS: COMBINAR TODOS LOS DATOS
-- =============================================================================
-- LEFT JOINs aseguran que veamos todos los usuarios-videos, incluso si no
-- tienen datos en algunas tablas (ej: nunca hicieron clic, nunca reprodujeron)
-- =============================================================================
FROM info_usuario_video uvi                                                    -- Tabla base: todos los usuarios-videos
LEFT JOIN clics_enlace ce ON uvi.usuario_id = ce."userId" AND uvi.video_id = ce.url      -- Clics (puede ser NULL)
LEFT JOIN reproducciones r ON uvi.usuario_id = r."userId" AND uvi.video_id = r.url       -- Reproducciones (puede ser NULL)
LEFT JOIN analisis_progreso ap ON uvi.usuario_id = ap."userId" AND uvi.video_id = ap.url -- Progreso (puede ser NULL)
LEFT JOIN engagement eng ON uvi.usuario_id = eng."userId" AND uvi.video_id = eng.url     -- Likes individuales (puede ser NULL)
LEFT JOIN intentos_compartir ic ON uvi.usuario_id = ic."userId" AND uvi.video_id = ic.url -- Intentos de compartir (puede ser NULL)
LEFT JOIN analisis_secuencia_grupo asg ON uvi.usuario_id = asg.usuario_id AND uvi.grupo_usuario = asg.grupo_usuario -- Análisis de secuencia (puede ser NULL)

-- =============================================================================
-- ORDENAMIENTO: RESULTADOS ORGANIZADOS
-- =============================================================================
-- Ordena por usuario primero, luego por video para facilitar análisis
-- =============================================================================
ORDER BY uvi.nombre_usuario, uvi.nombre_video;
