-- Scholaris: complete database (all phases). Import once in phpMyAdmin > Import. Safe to re-run.

CREATE DATABASE IF NOT EXISTS scholaris CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE scholaris;
CREATE TABLE IF NOT EXISTS schools (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  logo_path VARCHAR(255) NULL,
  address VARCHAR(255) NULL, phone VARCHAR(50) NULL, email VARCHAR(150) NULL,
  motto VARCHAR(255) NULL, currency VARCHAR(10) NOT NULL DEFAULT 'USD',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  school_id INT NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','teacher','accountant','parent','student') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
) ENGINE=InnoDB;


CREATE TABLE IF NOT EXISTS academic_years (
  id INT AUTO_INCREMENT PRIMARY KEY, school_id INT NOT NULL, name VARCHAR(50) NOT NULL,
  start_date DATE NULL, end_date DATE NULL, is_current TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS terms (
  id INT AUTO_INCREMENT PRIMARY KEY, school_id INT NOT NULL, year_id INT NOT NULL, name VARCHAR(50) NOT NULL,
  start_date DATE NULL, end_date DATE NULL, is_current TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
  FOREIGN KEY (year_id) REFERENCES academic_years(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS classes (
  id INT AUTO_INCREMENT PRIMARY KEY, school_id INT NOT NULL, name VARCHAR(80) NOT NULL, teacher_id INT NULL,
  UNIQUE KEY uq_class (school_id, name),
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
  FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS subjects (
  id INT AUTO_INCREMENT PRIMARY KEY, school_id INT NOT NULL, name VARCHAR(100) NOT NULL, code VARCHAR(20) NULL,
  UNIQUE KEY uq_subject (school_id, name),
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS class_subjects (
  id INT AUTO_INCREMENT PRIMARY KEY, school_id INT NOT NULL, class_id INT NOT NULL, subject_id INT NOT NULL, teacher_id INT NULL,
  UNIQUE KEY uq_cs (class_id, subject_id),
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS teachers (
  user_id INT PRIMARY KEY, school_id INT NOT NULL, staff_no VARCHAR(30) NULL, phone VARCHAR(30) NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY, school_id INT NOT NULL, admission_no VARCHAR(30) NOT NULL, full_name VARCHAR(150) NOT NULL,
  gender ENUM('male','female') NULL, dob DATE NULL, class_id INT NULL, user_id INT NULL, parent_id INT NULL,
  guardian_name VARCHAR(150) NULL, guardian_phone VARCHAR(30) NULL,
  status ENUM('active','left') NOT NULL DEFAULT 'active', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_adm (school_id, admission_no),
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE SET NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (parent_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS attendance (
  id INT AUTO_INCREMENT PRIMARY KEY, school_id INT NOT NULL, student_id INT NOT NULL, class_id INT NULL,
  att_date DATE NOT NULL, status ENUM('present','absent','late') NOT NULL,
  UNIQUE KEY uq_att (student_id, att_date),
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS grade_scales (
  id INT AUTO_INCREMENT PRIMARY KEY, school_id INT NOT NULL, min_score DECIMAL(5,2) NOT NULL, grade VARCHAR(5) NOT NULL, remark VARCHAR(50) NULL,
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS exams (
  id INT AUTO_INCREMENT PRIMARY KEY, school_id INT NOT NULL, term_id INT NOT NULL, class_id INT NOT NULL, subject_id INT NOT NULL,
  name VARCHAR(80) NOT NULL, type ENUM('class','exam') NOT NULL DEFAULT 'class', max_score DECIMAL(6,2) NOT NULL DEFAULT 100, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
  FOREIGN KEY (term_id) REFERENCES terms(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS results (
  id INT AUTO_INCREMENT PRIMARY KEY, school_id INT NOT NULL, exam_id INT NOT NULL, student_id INT NOT NULL, score DECIMAL(6,2) NOT NULL,
  UNIQUE KEY uq_res (exam_id, student_id),
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS report_remarks (
  id INT AUTO_INCREMENT PRIMARY KEY, school_id INT NOT NULL, student_id INT NOT NULL, term_id INT NOT NULL, remark VARCHAR(255) NOT NULL,
  UNIQUE KEY uq_rem (student_id, term_id),
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (term_id) REFERENCES terms(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS fees (
  id INT AUTO_INCREMENT PRIMARY KEY, school_id INT NOT NULL, term_id INT NOT NULL, class_id INT NULL,
  name VARCHAR(100) NOT NULL, amount DECIMAL(12,2) NOT NULL,
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
  FOREIGN KEY (term_id) REFERENCES terms(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY, school_id INT NOT NULL, student_id INT NOT NULL, term_id INT NOT NULL,
  amount DECIMAL(12,2) NOT NULL, method ENUM('cash','bank','mobile_money','online') NOT NULL DEFAULT 'cash',
  reference VARCHAR(100) NULL, note VARCHAR(255) NULL, paid_at DATE NOT NULL, received_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_pay_ref (school_id, reference),
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
  FOREIGN KEY (term_id) REFERENCES terms(id) ON DELETE RESTRICT,
  FOREIGN KEY (received_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notices (
  id INT AUTO_INCREMENT PRIMARY KEY, school_id INT NOT NULL, title VARCHAR(150) NOT NULL, body TEXT NOT NULL,
  audience ENUM('all','staff','parent','student') NOT NULL DEFAULT 'all', author_id INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, message VARCHAR(255) NOT NULL, link VARCHAR(255) NULL,
  read_at TIMESTAMP NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY idx_notif (user_id, read_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY, school_id INT NOT NULL, user_id INT NULL, action VARCHAR(60) NOT NULL,
  detail VARCHAR(500) NULL, ip VARCHAR(45) NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY idx_audit (school_id, created_at),
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS role_permissions (
  school_id INT NOT NULL, page VARCHAR(40) NOT NULL, role VARCHAR(20) NOT NULL, allowed TINYINT(1) NOT NULL,
  PRIMARY KEY (school_id, page, role),
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS school_settings (
  school_id INT NOT NULL, k VARCHAR(60) NOT NULL, v TEXT NULL,
  PRIMARY KEY (school_id, k),
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS message_log (
  id INT AUTO_INCREMENT PRIMARY KEY, school_id INT NOT NULL, channel VARCHAR(20) NOT NULL, recipient VARCHAR(40) NOT NULL,
  message TEXT NOT NULL, status VARCHAR(20) NOT NULL, info VARCHAR(255) NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY idx_msg (school_id, created_at),
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
) ENGINE=InnoDB;
