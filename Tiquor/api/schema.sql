-- Tiquor watch store — database schema (MySQL / MariaDB)
-- Run this once in phpMyAdmin (or `mysql -u root tiquor < schema.sql`), then run seed.sql.

CREATE DATABASE IF NOT EXISTS tiquor
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tiquor;

DROP TABLE IF EXISTS products;

CREATE TABLE products (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  slug       VARCHAR(160) NOT NULL UNIQUE,          -- matches the frontend slugify(name); used in URLs
  brand      VARCHAR(100) NOT NULL,
  name       VARCHAR(160) NOT NULL,
  type       VARCHAR(255) NULL,                      -- the "Blue dial · Steel bracelet" line
  mrp        INT NULL,
  price      INT NULL,
  image      VARCHAR(160) NULL,                      -- file name only, e.g. 'timex-blue' or 'dw-classic.jpg'
  gender     ENUM('men','women') NULL,
  credit     JSON NULL,                              -- {author, license, source} for CC photos, else NULL
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_brand  (brand),
  INDEX idx_gender (gender)
) ENGINE=InnoDB;
