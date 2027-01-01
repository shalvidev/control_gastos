-- Migración incremental para habilitar "Olvidé mi contraseña".
-- Ejecuta este script en phpMyAdmin seleccionando la base de datos actual.
-- No modifica ni borra datos existentes de usuarios ni gastos.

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
