-- CECSAccess for Supabase (PostgreSQL). Run first in the SQL Editor.

CREATE TABLE qualification (
  qualification_id SERIAL PRIMARY KEY,
  qualification_name VARCHAR(100) NOT NULL UNIQUE,
  qualification_description TEXT,
  validity_period_months INT
);

CREATE TABLE staff (
  staff_id SERIAL PRIMARY KEY,
  staff_number VARCHAR(20) NOT NULL UNIQUE,
  first_name VARCHAR(50) NOT NULL,
  middle_name VARCHAR(50),
  last_name VARCHAR(50) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  contact_number VARCHAR(20),
  password_hash VARCHAR(200) NOT NULL
);

CREATE TABLE student (
  student_id SERIAL PRIMARY KEY,
  student_number VARCHAR(20) NOT NULL UNIQUE,
  first_name VARCHAR(50) NOT NULL,
  last_name VARCHAR(50) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  program VARCHAR(50),
  year_level INT,
  contact_number VARCHAR(20),
  student_status VARCHAR(20) NOT NULL DEFAULT 'Active' CHECK (student_status IN ('Active','Inactive')),
  password_hash VARCHAR(200) NOT NULL
);

CREATE TABLE student_qualification (
  student_id INT NOT NULL REFERENCES student(student_id),
  qualification_id INT NOT NULL REFERENCES qualification(qualification_id),
  date_obtained DATE NOT NULL,
  expiry_date DATE,
  PRIMARY KEY (student_id, qualification_id)
);

CREATE TABLE equipment_category (
  category_id SERIAL PRIMARY KEY,
  category_name VARCHAR(60) NOT NULL UNIQUE,
  category_description TEXT,
  requires_training BOOLEAN NOT NULL DEFAULT FALSE,
  requires_supervision BOOLEAN NOT NULL DEFAULT FALSE,
  responsible_staff_id INT NOT NULL REFERENCES staff(staff_id),
  required_qualification_id INT REFERENCES qualification(qualification_id)
);

CREATE TABLE equipment_unit (
  equipment_id SERIAL PRIMARY KEY,
  category_id INT NOT NULL REFERENCES equipment_category(category_id),
  asset_tag VARCHAR(30) NOT NULL UNIQUE,
  equipment_name VARCHAR(100) NOT NULL,
  equipment_description TEXT,
  location VARCHAR(100),
  equipment_status VARCHAR(20) NOT NULL DEFAULT 'Available' CHECK (equipment_status IN ('Available','Assigned','Maintenance'))
);

CREATE TABLE access_request (
  request_id SERIAL PRIMARY KEY,
  student_id INT NOT NULL REFERENCES student(student_id),
  category_id INT NOT NULL REFERENCES equipment_category(category_id),
  purpose VARCHAR(255) NOT NULL,
  request_date DATE NOT NULL,
  requested_start TIME NOT NULL,
  requested_end TIME NOT NULL,
  request_status VARCHAR(20) NOT NULL DEFAULT 'Pending' CHECK (request_status IN ('Pending','Approved','Rejected','Completed')),
  reviewed_at TIMESTAMP,
  reviewed_by INT REFERENCES staff(staff_id),
  remarks VARCHAR(500),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE equipment_assignment (
  assignment_id SERIAL PRIMARY KEY,
  request_id INT NOT NULL UNIQUE REFERENCES access_request(request_id),
  equipment_id INT NOT NULL REFERENCES equipment_unit(equipment_id),
  assigned_by INT NOT NULL REFERENCES staff(staff_id),
  supervising_staff_id INT REFERENCES staff(staff_id),
  assigned_at TIMESTAMP NOT NULL,
  assignment_status VARCHAR(20) NOT NULL CHECK (assignment_status IN ('Assigned','In use','Awaiting return','Returned')),
  checkout_time TIMESTAMP,
  return_time TIMESTAMP
);

CREATE TABLE usage_record (
  usage_id SERIAL PRIMARY KEY,
  assignment_id INT NOT NULL UNIQUE REFERENCES equipment_assignment(assignment_id),
  usage_start_time TIMESTAMP,
  usage_end_time TIMESTAMP,
  usage_status VARCHAR(20),
  completion_notes TEXT
);

CREATE TABLE condition_record (
  assignment_id INT NOT NULL REFERENCES equipment_assignment(assignment_id),
  condition_stage VARCHAR(20) NOT NULL CHECK (condition_stage IN ('Before Use','After Use')),
  recorded_by INT NOT NULL REFERENCES staff(staff_id),
  condition_status VARCHAR(20) NOT NULL CHECK (condition_status IN ('Good','Fair','Damaged')),
  notes TEXT,
  recorded_at TIMESTAMP NOT NULL,
  PRIMARY KEY (assignment_id, condition_stage)
);

CREATE TABLE incident_record (
  incident_id SERIAL PRIMARY KEY,
  assignment_id INT NOT NULL REFERENCES equipment_assignment(assignment_id),
  reported_by INT REFERENCES staff(staff_id),
  reported_by_student_id INT REFERENCES student(student_id),
  incident_date TIMESTAMP NOT NULL,
  incident_type VARCHAR(50) NOT NULL,
  description TEXT NOT NULL,
  incident_status VARCHAR(20) NOT NULL CHECK (incident_status IN ('Reported','Investigating','Resolved'))
);

CREATE TABLE maintenance_record (
  maintenance_id SERIAL PRIMARY KEY,
  equipment_id INT NOT NULL REFERENCES equipment_unit(equipment_id),
  handled_by INT NOT NULL REFERENCES staff(staff_id),
  maintenance_date DATE NOT NULL,
  maintenance_type VARCHAR(50) NOT NULL,
  maintenance_status VARCHAR(30) NOT NULL,
  details TEXT
);

-- Lock the tables from the public Data API; Express keeps full access
ALTER TABLE qualification ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE student ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_qualification ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipment_category ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipment_unit ENABLE ROW LEVEL SECURITY;
ALTER TABLE access_request ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipment_assignment ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_record ENABLE ROW LEVEL SECURITY;
ALTER TABLE condition_record ENABLE ROW LEVEL SECURITY;
ALTER TABLE incident_record ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_record ENABLE ROW LEVEL SECURITY;
