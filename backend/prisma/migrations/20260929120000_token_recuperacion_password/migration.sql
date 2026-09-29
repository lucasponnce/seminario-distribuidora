-- AlterTable
-- Token de recuperación de contraseña: se guarda en texto plano y se descarta al
-- usar el enlace. Nullable a propósito para no romper el seed, que inserta
-- Usuario con una lista explícita de columnas.
ALTER TABLE "Usuario" ADD COLUMN     "reset_password_token" VARCHAR(100),
ADD COLUMN     "reset_password_expires" TIMESTAMP(3);
