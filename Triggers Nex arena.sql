-- ============================================================
-- NEXARENA - Esquema relacional + Triggers + Procedimientos
-- Dialecto: MySQL 8+ / MariaDB 10.3+
-- (Notas al final para adaptar a PostgreSQL / SQL Server)
-- ============================================================

CREATE DATABASE IF NOT EXISTS nexarena;
USE nexarena;

-- ============================================================
-- 1. ESQUEMA (tablas equivalentes a tus colecciones de Mongo)
-- ============================================================

CREATE TABLE usuarios (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    username        VARCHAR(50)  NOT NULL UNIQUE,
    email           VARCHAR(150) NOT NULL UNIQUE,
    password        VARCHAR(255) NOT NULL,
    mmr             INT DEFAULT 1000,
    rango           VARCHAR(50) DEFAULT 'Sin rango',
    fecha_registro  DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE administradores (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id      INT NOT NULL,
    nivel_permiso   VARCHAR(50) DEFAULT 'admin',
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE comunidades (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    nombre          VARCHAR(100) NOT NULL,
    descripcion     TEXT,
    miembros        INT DEFAULT 0
);

-- Equivalente al arreglo "usuarios_unidos"
CREATE TABLE comunidad_usuarios (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    comunidad_id    INT NOT NULL,
    usuario_id      INT NOT NULL,
    fecha_union     DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_comunidad_usuario (comunidad_id, usuario_id),
    FOREIGN KEY (comunidad_id) REFERENCES comunidades(id) ON DELETE CASCADE,
    FOREIGN KEY (usuario_id)   REFERENCES usuarios(id)    ON DELETE CASCADE
);

CREATE TABLE retos (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    retador_id      INT NOT NULL,
    retado_id       INT NOT NULL,
    juego           VARCHAR(100) NOT NULL,
    estado          ENUM('pendiente','aceptado','rechazado','finalizado') DEFAULT 'pendiente',
    ganador_id      INT NULL,
    fecha           DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (retador_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (retado_id)  REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (ganador_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

CREATE TABLE torneos (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    nombre_torneo   VARCHAR(150) NOT NULL,
    juego           VARCHAR(100) NOT NULL,
    modalidad       VARCHAR(50)  NOT NULL,
    nivel           VARCHAR(50)  DEFAULT 'todos',
    fecha_inicio    DATETIME NOT NULL,
    fecha_fin       DATETIME NOT NULL,
    estado          VARCHAR(30) DEFAULT 'abierto',
    id_admin        INT NULL,
    FOREIGN KEY (id_admin) REFERENCES administradores(id) ON DELETE SET NULL
);

CREATE TABLE inscripciones (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id          INT NOT NULL,
    torneo_id           INT NOT NULL,
    fecha_inscripcion   DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_usuario_torneo (usuario_id, torneo_id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (torneo_id)  REFERENCES torneos(id)  ON DELETE CASCADE
);

CREATE TABLE estadisticas (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id          INT NOT NULL,
    juego               VARCHAR(100) NOT NULL,
    partidas_jugadas    INT DEFAULT 0,
    victorias           INT DEFAULT 0,
    derrotas            INT DEFAULT 0,
    UNIQUE KEY uq_usuario_juego (usuario_id, juego),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE auditoria_torneos (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    torneo_id       INT NOT NULL,
    accion          VARCHAR(20) NOT NULL,   -- 'INSERT' / 'UPDATE'
    estado          VARCHAR(30),
    id_admin        INT NULL,
    fecha_evento    DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 2. TRIGGERS
-- ============================================================

DELIMITER //

-- ------------------------------------------------------------
-- Trigger 1a/1b: sincronizar "miembros" en comunidades
-- (equivalente a mantener miembros = tamaño de usuarios_unidos)
-- ------------------------------------------------------------
CREATE TRIGGER trg_sync_miembros_insert
AFTER INSERT ON comunidad_usuarios
FOR EACH ROW
BEGIN
    UPDATE comunidades
    SET miembros = (SELECT COUNT(*) FROM comunidad_usuarios WHERE comunidad_id = NEW.comunidad_id)
    WHERE id = NEW.comunidad_id;
END //

CREATE TRIGGER trg_sync_miembros_delete
AFTER DELETE ON comunidad_usuarios
FOR EACH ROW
BEGIN
    UPDATE comunidades
    SET miembros = (SELECT COUNT(*) FROM comunidad_usuarios WHERE comunidad_id = OLD.comunidad_id)
    WHERE id = OLD.comunidad_id;
END //

-- ------------------------------------------------------------
-- Trigger 2: evitar retos duplicados
-- (en tus datos originales, LunaMapper vs Brayan18 tenían dos
--  retos "aceptado" idénticos: este trigger lo bloquea a nivel BD)
-- ------------------------------------------------------------
CREATE TRIGGER trg_validar_reto_duplicado
BEFORE INSERT ON retos
FOR EACH ROW
BEGIN
    DECLARE existe INT;

    SELECT COUNT(*) INTO existe
    FROM retos
    WHERE retador_id = NEW.retador_id
      AND retado_id  = NEW.retado_id
      AND juego      = NEW.juego
      AND estado IN ('pendiente','aceptado');

    IF existe > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Ya existe un reto activo entre estos dos jugadores para este juego';
    END IF;
END //

-- ------------------------------------------------------------
-- Trigger 3: al aceptar un reto, registrar partida jugada
-- para ambos jugadores en estadisticas
-- ------------------------------------------------------------
CREATE TRIGGER trg_actualizar_estadisticas_reto
AFTER UPDATE ON retos
FOR EACH ROW
BEGIN
    IF NEW.estado = 'aceptado' AND OLD.estado <> 'aceptado' THEN
        INSERT INTO estadisticas (usuario_id, juego, partidas_jugadas)
        VALUES (NEW.retador_id, NEW.juego, 1)
        ON DUPLICATE KEY UPDATE partidas_jugadas = partidas_jugadas + 1;

        INSERT INTO estadisticas (usuario_id, juego, partidas_jugadas)
        VALUES (NEW.retado_id, NEW.juego, 1)
        ON DUPLICATE KEY UPDATE partidas_jugadas = partidas_jugadas + 1;
    END IF;
END //

-- ------------------------------------------------------------
-- Trigger 4: crear fila base de estadísticas al registrar usuario
-- ------------------------------------------------------------
CREATE TRIGGER trg_crear_estadisticas_usuario
AFTER INSERT ON usuarios
FOR EACH ROW
BEGIN
    INSERT INTO estadisticas (usuario_id, juego, partidas_jugadas, victorias, derrotas)
    VALUES (NEW.id, 'general', 0, 0, 0);
END //

-- ------------------------------------------------------------
-- Trigger 5a/5b: auditoría de torneos (creación y cambios de estado)
-- ------------------------------------------------------------
CREATE TRIGGER trg_auditar_torneo_insert
AFTER INSERT ON torneos
FOR EACH ROW
BEGIN
    INSERT INTO auditoria_torneos (torneo_id, accion, estado, id_admin)
    VALUES (NEW.id, 'INSERT', NEW.estado, NEW.id_admin);
END //

CREATE TRIGGER trg_auditar_torneo_update
AFTER UPDATE ON torneos
FOR EACH ROW
BEGIN
    IF NEW.estado <> OLD.estado THEN
        INSERT INTO auditoria_torneos (torneo_id, accion, estado, id_admin)
        VALUES (NEW.id, 'UPDATE', NEW.estado, NEW.id_admin);
    END IF;
END //

DELIMITER ;

-- ============================================================
-- 3. EVENTO PROGRAMADO (equivalente a un scheduled trigger / cron)
--    Cierra torneos cuya fecha_fin ya pasó
-- ============================================================

SET GLOBAL event_scheduler = ON;

DELIMITER //
CREATE EVENT evt_cerrar_torneos_vencidos
ON SCHEDULE EVERY 1 HOUR
DO
BEGIN
    UPDATE torneos
    SET estado = 'finalizado'
    WHERE fecha_fin < NOW() AND estado = 'abierto';
END //
DELIMITER ;

-- ============================================================
-- 4. PROCEDIMIENTOS ALMACENADOS
-- ============================================================

DELIMITER //

-- ------------------------------------------------------------
-- sp_unirse_comunidad
-- ------------------------------------------------------------
CREATE PROCEDURE sp_unirse_comunidad (
    IN p_usuario_id   INT,
    IN p_comunidad_id INT
)
BEGIN
    DECLARE ya_existe INT;

    SELECT COUNT(*) INTO ya_existe
    FROM comunidad_usuarios
    WHERE usuario_id = p_usuario_id AND comunidad_id = p_comunidad_id;

    IF ya_existe > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El usuario ya pertenece a esta comunidad';
    ELSE
        INSERT INTO comunidad_usuarios (comunidad_id, usuario_id)
        VALUES (p_comunidad_id, p_usuario_id);
        -- trg_sync_miembros_insert actualiza el contador automáticamente
    END IF;
END //

-- ------------------------------------------------------------
-- sp_crear_reto
-- ------------------------------------------------------------
CREATE PROCEDURE sp_crear_reto (
    IN p_retador_id INT,
    IN p_retado_id  INT,
    IN p_juego      VARCHAR(100)
)
BEGIN
    IF p_retador_id = p_retado_id THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No puedes retarte a ti mismo';
    ELSE
        INSERT INTO retos (retador_id, retado_id, juego, estado)
        VALUES (p_retador_id, p_retado_id, p_juego, 'pendiente');
        -- trg_validar_reto_duplicado revisa duplicados automáticamente
    END IF;
END //

-- ------------------------------------------------------------
-- sp_aceptar_reto
-- ------------------------------------------------------------
CREATE PROCEDURE sp_aceptar_reto (
    IN p_reto_id INT
)
BEGIN
    DECLARE v_estado VARCHAR(20);

    SELECT estado INTO v_estado FROM retos WHERE id = p_reto_id;

    IF v_estado IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Reto no encontrado';
    ELSEIF v_estado <> 'pendiente' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Este reto ya fue procesado';
    ELSE
        UPDATE retos SET estado = 'aceptado' WHERE id = p_reto_id;
        -- trg_actualizar_estadisticas_reto actualiza partidas_jugadas automáticamente
    END IF;
END //

-- ------------------------------------------------------------
-- sp_registrar_resultado_reto
-- ------------------------------------------------------------
CREATE PROCEDURE sp_registrar_resultado_reto (
    IN p_reto_id    INT,
    IN p_ganador_id INT
)
BEGIN
    DECLARE v_estado VARCHAR(20);
    DECLARE v_retador INT;
    DECLARE v_retado  INT;
    DECLARE v_juego   VARCHAR(100);
    DECLARE v_perdedor INT;

    SELECT estado, retador_id, retado_id, juego
    INTO v_estado, v_retador, v_retado, v_juego
    FROM retos WHERE id = p_reto_id;

    IF v_estado IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Reto no encontrado';
    ELSEIF v_estado <> 'aceptado' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El reto debe estar aceptado antes de registrar resultado';
    ELSEIF p_ganador_id NOT IN (v_retador, v_retado) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El ganador debe ser uno de los participantes del reto';
    ELSE
        SET v_perdedor = IF(p_ganador_id = v_retador, v_retado, v_retador);

        UPDATE estadisticas
        SET victorias = victorias + 1
        WHERE usuario_id = p_ganador_id AND juego = v_juego;

        UPDATE estadisticas
        SET derrotas = derrotas + 1
        WHERE usuario_id = v_perdedor AND juego = v_juego;

        UPDATE usuarios SET mmr = mmr + 15 WHERE id = p_ganador_id;
        UPDATE usuarios SET mmr = GREATEST(mmr - 10, 0) WHERE id = v_perdedor;

        UPDATE retos SET estado = 'finalizado', ganador_id = p_ganador_id WHERE id = p_reto_id;
    END IF;
END //

-- ------------------------------------------------------------
-- sp_inscribirse_torneo
-- ------------------------------------------------------------
CREATE PROCEDURE sp_inscribirse_torneo (
    IN p_usuario_id INT,
    IN p_torneo_id  INT
)
BEGIN
    DECLARE v_estado VARCHAR(30);
    DECLARE ya_inscrito INT;

    SELECT estado INTO v_estado FROM torneos WHERE id = p_torneo_id;

    IF v_estado IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Torneo no encontrado';
    ELSEIF v_estado <> 'abierto' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Las inscripciones para este torneo están cerradas';
    ELSE
        SELECT COUNT(*) INTO ya_inscrito
        FROM inscripciones
        WHERE usuario_id = p_usuario_id AND torneo_id = p_torneo_id;

        IF ya_inscrito > 0 THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ya estás inscrito en este torneo';
        ELSE
            INSERT INTO inscripciones (usuario_id, torneo_id)
            VALUES (p_usuario_id, p_torneo_id);
        END IF;
    END IF;
END //

DELIMITER ;

-- ============================================================
-- 5. EJEMPLOS DE USO
-- ============================================================
-- CALL sp_unirse_comunidad(1, 3);
-- CALL sp_crear_reto(1, 2, 'Valorant · Oro III · 1v1');
-- CALL sp_aceptar_reto(1);
-- CALL sp_registrar_resultado_reto(1, 1);
-- CALL sp_inscribirse_torneo(1, 1);

-- ============================================================
-- NOTAS DE PORTABILIDAD
-- ============================================================
-- PostgreSQL:
--   - No usa DELIMITER; los triggers necesitan una FUNCTION en PL/pgSQL
--     + un CREATE TRIGGER ... EXECUTE FUNCTION aparte.
--   - SIGNAL SQLSTATE se reemplaza por RAISE EXCEPTION.
--   - No existen EVENTS: usa pg_cron o un job externo para evt_cerrar_torneos_vencidos.
--   - ENUM se define con CREATE TYPE estado_reto AS ENUM (...).
--
-- SQL Server:
--   - Los procedimientos usan CREATE PROCEDURE ... AS BEGIN ... END (sin DELIMITER).
--   - SIGNAL SQLSTATE se reemplaza por THROW o RAISERROR.
--   - No hay EVENTS: usa SQL Server Agent Jobs para el cierre automático de torneos.
-- ============================================================