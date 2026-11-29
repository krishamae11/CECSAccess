-- CECSAccess original MySQL database (structure + data)
CREATE DATABASE IF NOT EXISTS cecsaccess_db;
USE cecsaccess_db;

CREATE TABLE qualification (
  qualification_id INT AUTO_INCREMENT PRIMARY KEY,
  qualification_name VARCHAR(100) NOT NULL UNIQUE,
  qualification_description TEXT,
  validity_period_months INT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE staff (
  staff_id INT AUTO_INCREMENT PRIMARY KEY,
  staff_number VARCHAR(20) NOT NULL UNIQUE,
  first_name VARCHAR(50) NOT NULL,
  middle_name VARCHAR(50),
  last_name VARCHAR(50) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  contact_number VARCHAR(20),
  password_hash VARCHAR(200) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE student (
  student_id INT AUTO_INCREMENT PRIMARY KEY,
  student_number VARCHAR(20) NOT NULL UNIQUE,
  first_name VARCHAR(50) NOT NULL,
  last_name VARCHAR(50) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  program VARCHAR(50),
  year_level INT,
  contact_number VARCHAR(20),
  student_status ENUM('Active','Inactive') NOT NULL DEFAULT 'Active',
  password_hash VARCHAR(200) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE student_qualification (
  student_id INT NOT NULL,
  qualification_id INT NOT NULL,
  date_obtained DATE NOT NULL,
  expiry_date DATE,
  PRIMARY KEY (student_id, qualification_id),
  FOREIGN KEY (student_id) REFERENCES student(student_id),
  FOREIGN KEY (qualification_id) REFERENCES qualification(qualification_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE equipment_category (
  category_id INT AUTO_INCREMENT PRIMARY KEY,
  category_name VARCHAR(60) NOT NULL UNIQUE,
  category_description TEXT,
  requires_training TINYINT(1) NOT NULL DEFAULT 0,
  requires_supervision TINYINT(1) NOT NULL DEFAULT 0,
  responsible_staff_id INT NOT NULL,
  required_qualification_id INT,
  FOREIGN KEY (responsible_staff_id) REFERENCES staff(staff_id),
  FOREIGN KEY (required_qualification_id) REFERENCES qualification(qualification_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE equipment_unit (
  equipment_id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  asset_tag VARCHAR(30) NOT NULL UNIQUE,
  equipment_name VARCHAR(100) NOT NULL,
  equipment_description TEXT,
  location VARCHAR(100),
  equipment_status ENUM('Available','Assigned','Maintenance') NOT NULL DEFAULT 'Available',
  FOREIGN KEY (category_id) REFERENCES equipment_category(category_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE access_request (
  request_id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  category_id INT NOT NULL,
  purpose VARCHAR(255) NOT NULL,
  request_date DATE NOT NULL,
  requested_start TIME NOT NULL,
  requested_end TIME NOT NULL,
  request_status ENUM('Pending','Approved','Rejected','Completed') NOT NULL DEFAULT 'Pending',
  reviewed_at DATETIME,
  reviewed_by INT,
  remarks VARCHAR(500),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES student(student_id),
  FOREIGN KEY (category_id) REFERENCES equipment_category(category_id),
  FOREIGN KEY (reviewed_by) REFERENCES staff(staff_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE equipment_assignment (
  assignment_id INT AUTO_INCREMENT PRIMARY KEY,
  request_id INT NOT NULL UNIQUE,
  equipment_id INT NOT NULL,
  assigned_by INT NOT NULL,
  supervising_staff_id INT,
  assigned_at DATETIME NOT NULL,
  assignment_status ENUM('Assigned','In use','Awaiting return','Returned') NOT NULL,
  checkout_time DATETIME,
  return_time DATETIME,
  FOREIGN KEY (request_id) REFERENCES access_request(request_id),
  FOREIGN KEY (equipment_id) REFERENCES equipment_unit(equipment_id),
  FOREIGN KEY (assigned_by) REFERENCES staff(staff_id),
  FOREIGN KEY (supervising_staff_id) REFERENCES staff(staff_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE usage_record (
  usage_id INT AUTO_INCREMENT PRIMARY KEY,
  assignment_id INT NOT NULL UNIQUE,
  usage_start_time DATETIME,
  usage_end_time DATETIME,
  usage_status VARCHAR(20),
  completion_notes TEXT,
  FOREIGN KEY (assignment_id) REFERENCES equipment_assignment(assignment_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE condition_record (
  assignment_id INT NOT NULL,
  condition_stage ENUM('Before Use','After Use') NOT NULL,
  recorded_by INT NOT NULL,
  condition_status ENUM('Good','Fair','Damaged') NOT NULL,
  notes TEXT,
  recorded_at DATETIME NOT NULL,
  PRIMARY KEY (assignment_id, condition_stage),
  FOREIGN KEY (assignment_id) REFERENCES equipment_assignment(assignment_id),
  FOREIGN KEY (recorded_by) REFERENCES staff(staff_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE incident_record (
  incident_id INT AUTO_INCREMENT PRIMARY KEY,
  assignment_id INT NOT NULL,
  reported_by INT,
  reported_by_student_id INT,
  incident_date DATETIME NOT NULL,
  incident_type VARCHAR(50) NOT NULL,
  description TEXT NOT NULL,
  incident_status ENUM('Reported','Investigating','Resolved') NOT NULL,
  FOREIGN KEY (assignment_id) REFERENCES equipment_assignment(assignment_id),
  FOREIGN KEY (reported_by) REFERENCES staff(staff_id),
  FOREIGN KEY (reported_by_student_id) REFERENCES student(student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE maintenance_record (
  maintenance_id INT AUTO_INCREMENT PRIMARY KEY,
  equipment_id INT NOT NULL,
  handled_by INT NOT NULL,
  maintenance_date DATE NOT NULL,
  maintenance_type VARCHAR(50) NOT NULL,
  maintenance_status VARCHAR(30) NOT NULL,
  details TEXT,
  FOREIGN KEY (equipment_id) REFERENCES equipment_unit(equipment_id),
  FOREIGN KEY (handled_by) REFERENCES staff(staff_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO qualification (qualification_id, qualification_name, qualification_description, validity_period_months) VALUES
  (1, 'AutoCAD Certification', 'Certified AutoCAD training', 12),
  (2, 'Welding Safety Training', 'Basic welding safety and PPE', 12);

INSERT INTO staff (staff_id, staff_number, first_name, middle_name, last_name, email, contact_number, password_hash) VALUES
  (1, 'STF-001', 'Dante', NULL, 'Reyes', 'dante.reyes@cec.edu.ph', '0917-111-0001', 'scrypt$3a862dab3fa32d27b6f43924ad3d017f$838e889467f418ad1d9c9866616a36126312cbdb83a87bcb99aa25a0ff0ced07eee7b44677b500ef32909bfc662f672ec92f7e95c9677f3d14cb41909302206a'),
  (2, 'STF-002', 'Liza', 'M.', 'Santos', 'liza.santos@cec.edu.ph', '0917-111-0002', 'scrypt$a3f524ffa06986cf1f0a5d2e2e452799$6db8987311553a62ba4cf8f251e9155bfc9d4c11305b77651eb573957e90cb8b580efb01ab3ad5033dbec46aa1ad2ed5152a0c56670b159f00b3b78bbb8a933a');

INSERT INTO student (student_id, student_number, first_name, last_name, email, program, year_level, contact_number, student_status, password_hash) VALUES
  (1, '2026-0001', 'Princess Mae', 'Davez', 'princess.davez@cec.edu.ph', 'BSIT', 3, '0918-222-0001', 'Active', 'scrypt$7c9ebd69a707e5a42005ee747d8c1239$08e24f641caebe7b56388cf855d911de8cd879eca2c48c9ccbed1920677fa9fd0ac67f5534f3c12e9caf6c29e89e84af1ccee29de91241968a3793fe4726cdd6'),
  (2, '2026-0002', 'Krisha Mae', 'Dador', 'krisha.dador@cec.edu.ph', 'BSIT', 3, '0918-222-0002', 'Active', 'scrypt$e16c343120e4da916a24392cfaaab062$bddc6efc010b96658e43d258ab87ca30fb0bb7431a34ffd8c51143120d3c200e3b64867caa51a02ee31d503c8653290cf3926a030e473f4ccb1be0d9014e8565'),
  (3, '2026-0003', 'Princess Karyll', 'Chavez', 'princess.chavez@cec.edu.ph', 'BSIT', 3, '0918-222-0003', 'Active', 'scrypt$779b0aac06756fc68fd4a8c70b7158af$56325cb5139f04420869511128105dd137d1fdeba75d8e9ad660b37e2cdbc3a82434b0ff1fb05d254668baf9dd392e99c14bbdb694669f43c9d945cfa5f04f21'),
  (4, '2026-0004', 'Mark', 'Villanueva', 'mark.villanueva@cec.edu.ph', 'BSCpE', 2, '0918-222-0004', 'Active', 'scrypt$4d81033ca6c69144dc26d8258931837e$9eb544d6a46f0b31e46c1e4dad5865d4b4afbdafb7d0419d8fedb3abdd53bf59e2458c53c2c34e343bbc71caa6c9acfc8a168933d439f8dee74ff5290b6c2319');

INSERT INTO student_qualification (student_id, qualification_id, date_obtained, expiry_date) VALUES
  (1, 1, '2026-06-30', '2027-06-30'),
  (3, 1, '2026-02-10', '2027-02-10');

INSERT INTO equipment_category (category_id, category_name, category_description, requires_training, requires_supervision, responsible_staff_id, required_qualification_id) VALUES
  (1, 'Computer Lab PC', 'Desktop computers in the computer laboratories', 0, 0, 1, NULL),
  (2, 'Projector', 'Portable projectors for presentations', 0, 0, 1, NULL),
  (3, 'AutoCAD Workstation', 'AutoCAD-capable computers', 1, 0, 2, 1),
  (4, 'Welding Machine', 'Welding machines in the workshop', 1, 1, 2, 2);

INSERT INTO equipment_unit (equipment_id, category_id, asset_tag, equipment_name, equipment_description, location, equipment_status) VALUES
  (1, 1, 'PC-01', 'Lab Desktop PC 1', NULL, 'Computer Lab 1', 'Available'),
  (2, 1, 'PC-02', 'Lab Desktop PC 2', NULL, 'Computer Lab 1', 'Available'),
  (3, 1, 'PC-03', 'Lab Desktop PC 3', NULL, 'Computer Lab 2', 'Assigned'),
  (4, 2, 'PRJ-01', 'Portable Projector 1', NULL, 'AV Room', 'Available'),
  (5, 2, 'PRJ-02', 'Portable Projector 2', NULL, 'AV Room', 'Maintenance'),
  (6, 3, 'CAD-01', 'CAD Workstation 1', NULL, 'CAD Room', 'Available'),
  (7, 3, 'CAD-02', 'CAD Workstation 2', NULL, 'CAD Room', 'Available'),
  (8, 4, 'WLD-01', 'Welding Machine 1', NULL, 'Workshop', 'Available');

INSERT INTO access_request (request_id, student_id, category_id, purpose, request_date, requested_start, requested_end, request_status, reviewed_at, reviewed_by, remarks, created_at, updated_at) VALUES
  (1, 1, 1, 'Programming project coding session', '2026-11-12', '13:00', '16:00', 'Completed', '2026-11-11 10:00:00', 1, NULL, '2026-11-10 08:30:00', '2026-11-10 08:30:00'),
  (2, 2, 1, 'Thesis chapter 3 writing', '2026-11-13', '09:00', '11:00', 'Completed', '2026-11-12 10:00:00', 1, NULL, '2026-11-11 08:30:00', '2026-11-11 08:30:00'),
  (3, 3, 2, 'Capstone defense rehearsal', '2026-11-16', '14:00', '16:00', 'Completed', '2026-11-13 10:00:00', 1, NULL, '2026-11-12 08:30:00', '2026-11-12 08:30:00'),
  (4, 1, 3, 'AutoCAD floor plan activity', '2026-12-02', '13:00', '16:00', 'Approved', '2026-11-14 10:00:00', 2, NULL, '2026-11-13 08:30:00', '2026-11-13 08:30:00'),
  (5, 4, 4, 'Metal fabrication practice', '2026-12-01', '08:00', '10:00', 'Rejected', '2026-11-15 10:00:00', 2, 'Welding needs a supervising instructor on that date.', '2026-11-14 08:30:00', '2026-11-14 08:30:00'),
  (6, 2, 1, 'Online class presentation', '2026-12-04', '14:00', '16:00', 'Pending', NULL, NULL, NULL, '2026-11-15 08:30:00', '2026-11-15 08:30:00'),
  (7, 1, 2, 'Thesis consultation slides', '2026-12-03', '09:00', '11:00', 'Pending', NULL, NULL, NULL, '2026-11-16 08:30:00', '2026-11-16 08:30:00'),
  (8, 3, 1, 'Capstone documentation', '2026-11-29', '10:00', '12:00', 'Approved', '2026-11-18 10:00:00', 1, NULL, '2026-11-17 08:30:00', '2026-11-17 08:30:00'),
  (9, 4, 1, 'Database project demo prep', '2026-12-05', '10:00', '12:00', 'Pending', NULL, NULL, NULL, '2026-11-18 08:30:00', '2026-11-18 08:30:00'),
  (10, 2, 3, 'Structural drawing submission', '2026-12-07', '09:00', '12:00', 'Rejected', '2026-11-20 10:00:00', 2, 'AutoCAD certification is not yet on record.', '2026-11-19 08:30:00', '2026-11-19 08:30:00'),
  (11, 3, 3, 'Site development plan', '2026-12-08', '13:00', '17:00', 'Approved', '2026-11-21 10:00:00', 2, NULL, '2026-11-20 08:30:00', '2026-11-20 08:30:00'),
  (12, 1, 1, 'Web development lab exercise', '2026-12-09', '08:00', '10:00', 'Pending', NULL, NULL, NULL, '2026-11-21 08:30:00', '2026-11-21 08:30:00'),
  (13, 4, 2, 'Org general assembly slides', '2026-12-10', '15:00', '17:00', 'Approved', '2026-11-23 10:00:00', 1, NULL, '2026-11-22 08:30:00', '2026-11-22 08:30:00'),
  (14, 2, 1, 'Research paper formatting', '2026-12-11', '13:00', '15:00', 'Pending', NULL, NULL, NULL, '2026-11-23 08:30:00', '2026-11-23 08:30:00'),
  (15, 3, 4, 'Welding practice with instructor', '2026-12-12', '08:00', '11:00', 'Pending', NULL, NULL, NULL, '2026-11-24 08:30:00', '2026-11-24 08:30:00'),
  (16, 1, 2, 'Practice defense presentation', '2026-12-14', '09:00', '10:30', 'Pending', NULL, NULL, NULL, '2026-11-25 08:30:00', '2026-11-25 08:30:00');

INSERT INTO equipment_assignment (assignment_id, request_id, equipment_id, assigned_by, supervising_staff_id, assigned_at, assignment_status, checkout_time, return_time) VALUES
  (1, 1, 1, 1, NULL, '2026-11-11 09:00:00', 'Returned', '2026-11-12 13:00:00', '2026-11-12 16:10:00'),
  (2, 2, 2, 1, NULL, '2026-11-12 09:00:00', 'Returned', '2026-11-13 09:00:00', '2026-11-13 11:05:00'),
  (3, 3, 4, 1, NULL, '2026-11-13 09:00:00', 'Returned', '2026-11-16 14:00:00', '2026-11-16 16:05:00'),
  (4, 8, 3, 1, NULL, '2026-11-28 09:30:00', 'In use', '2026-11-29 10:05:00', NULL);

INSERT INTO usage_record (usage_id, assignment_id, usage_start_time, usage_end_time, usage_status, completion_notes) VALUES
  (1, 1, '2026-11-12 13:00:00', '2026-11-12 16:00:00', 'Completed', 'Finished the activity.'),
  (2, 2, '2026-11-13 09:00:00', '2026-11-13 11:00:00', 'Completed', 'Thesis chapter done.'),
  (3, 3, '2026-11-16 14:00:00', '2026-11-16 16:00:00', 'Completed', 'Rehearsal finished.'),
  (4, 4, '2026-11-29 10:05:00', NULL, 'In use', NULL);

INSERT INTO condition_record (assignment_id, condition_stage, recorded_by, condition_status, notes, recorded_at) VALUES
  (1, 'Before Use', 1, 'Good', 'Clean, no issues', '2026-11-12 13:00:00'),
  (1, 'After Use', 1, 'Good', 'Returned on time', '2026-11-12 16:10:00'),
  (2, 'Before Use', 1, 'Good', 'Clean, no issues', '2026-11-13 09:00:00'),
  (2, 'After Use', 1, 'Good', 'Returned on time', '2026-11-13 11:05:00'),
  (3, 'Before Use', 1, 'Good', 'Clean, no issues', '2026-11-16 14:00:00'),
  (3, 'After Use', 1, 'Good', 'Returned on time', '2026-11-16 16:05:00'),
  (4, 'Before Use', 1, 'Good', 'Clean, no issues', '2026-11-29 10:05:00');

INSERT INTO incident_record (incident_id, assignment_id, reported_by, reported_by_student_id, incident_date, incident_type, description, incident_status) VALUES
  (1, 2, NULL, 2, '2026-11-13 11:00:00', 'Malfunction', 'Keyboard key stuck on PC-02.', 'Resolved');

INSERT INTO maintenance_record (maintenance_id, equipment_id, handled_by, maintenance_date, maintenance_type, maintenance_status, details) VALUES
  (1, 5, 1, '2026-11-25', 'Repair', 'In progress', 'Projector lamp replacement');
