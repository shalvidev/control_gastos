-- Esquema para importar en phpMyAdmin de Hostinger Cloud / Shared (hPanel).
-- IMPORTANTE: Crea primero la base de datos desde hPanel -> Bases de datos
-- y selecciónala en phpMyAdmin antes de ejecutar este script.
-- Se omiten CREATE DATABASE y USE porque hPanel restringe esas sentencias en SQL.

CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(190) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS gastos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NULL,
    producto VARCHAR(150) NOT NULL,
    precio DECIMAL(12,2) NOT NULL,
    descripcion TEXT,
    fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_gastos_usuario (usuario_id),
    INDEX idx_gastos_usuario_fecha (usuario_id, fecha_registro, id),
    CONSTRAINT fk_gastos_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    token_hash CHAR(64) NOT NULL UNIQUE,
    expira_en DATETIME NOT NULL,
    usado_en DATETIME NULL,
    fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_reset_usuario (usuario_id),
    INDEX idx_reset_expira (expira_en),
    CONSTRAINT fk_reset_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        ON DELETE CASCADE
);
