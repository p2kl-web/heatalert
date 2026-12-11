-- HeatAlert database (MySQL / MariaDB)
CREATE DATABASE IF NOT EXISTS heatstroke_project CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE heatstroke_project;

-- Caregiver account. `patient` = JSON array of {patient, clock_num, recipt_num}
CREATE TABLE IF NOT EXISTS `user` (
  `id`         INT AUTO_INCREMENT PRIMARY KEY,
  `name`       VARCHAR(100) NOT NULL,
  `email`      VARCHAR(150) NOT NULL UNIQUE,
  `password`   VARCHAR(100) NOT NULL,          -- bcrypt hash
  `tel`        VARCHAR(20)  NOT NULL DEFAULT '',
  `Thai`       CHAR(1)      NOT NULL DEFAULT '1', -- 1 = Thai UI
  `Alert`      CHAR(1)      NOT NULL DEFAULT '1', -- 1 = push alerts on
  `patient`    TEXT,
  `push_token` VARCHAR(255) NULL
);

-- One row per watch. `data` = JSON {body_temp, env_temp, heartrate, Location:[lat,lng]}
CREATE TABLE IF NOT EXISTS `clock` (
  `clock_num`  VARCHAR(50) NOT NULL,
  `recipt_num` VARCHAR(50) NOT NULL,
  `data`       TEXT,
  `risk`       TINYINT(1)  NOT NULL DEFAULT 0,  -- Random Forest result: 1 = heatstroke risk
  `updated_at` DATETIME    NULL,
  PRIMARY KEY (`clock_num`, `recipt_num`)
);

-- Existing database from the old version: run these instead of the CREATE TABLEs above
-- ALTER TABLE `user`  ADD COLUMN `push_token` VARCHAR(255) NULL;
-- ALTER TABLE `user`  MODIFY `password` VARCHAR(100) NOT NULL;
-- ALTER TABLE `clock` ADD COLUMN `risk` TINYINT(1) NOT NULL DEFAULT 0, ADD COLUMN `updated_at` DATETIME NULL;

-- Example watch (register it in the app with these two numbers)
INSERT IGNORE INTO `clock` (`clock_num`, `recipt_num`, `data`) VALUES
  ('w123456', 'O2931QP', '{"body_temp":0,"env_temp":0,"heartrate":0,"Location":[7.5532,99.5583]}');
