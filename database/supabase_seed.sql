-- Sample data. Run after supabase_schema.sql.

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
  (1, 'Computer Lab PC', 'Desktop computers in the computer laboratories', FALSE, FALSE, 1, NULL),
  (2, 'Projector', 'Portable projectors for presentations', FALSE, FALSE, 1, NULL),
  (3, 'AutoCAD Workstation', 'AutoCAD-capable computers', TRUE, FALSE, 2, 1),
  (4, 'Welding Machine', 'Welding machines in the workshop', TRUE, TRUE, 2, 2);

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

-- Reset ID counters after inserting explicit ids
SELECT setval(pg_get_serial_sequence('qualification', 'qualification_id'), (SELECT MAX(qualification_id) FROM qualification));
SELECT setval(pg_get_serial_sequence('staff', 'staff_id'), (SELECT MAX(staff_id) FROM staff));
SELECT setval(pg_get_serial_sequence('student', 'student_id'), (SELECT MAX(student_id) FROM student));
SELECT setval(pg_get_serial_sequence('equipment_category', 'category_id'), (SELECT MAX(category_id) FROM equipment_category));
SELECT setval(pg_get_serial_sequence('equipment_unit', 'equipment_id'), (SELECT MAX(equipment_id) FROM equipment_unit));
SELECT setval(pg_get_serial_sequence('access_request', 'request_id'), (SELECT MAX(request_id) FROM access_request));
SELECT setval(pg_get_serial_sequence('equipment_assignment', 'assignment_id'), (SELECT MAX(assignment_id) FROM equipment_assignment));
SELECT setval(pg_get_serial_sequence('usage_record', 'usage_id'), (SELECT MAX(usage_id) FROM usage_record));
SELECT setval(pg_get_serial_sequence('incident_record', 'incident_id'), (SELECT MAX(incident_id) FROM incident_record));
SELECT setval(pg_get_serial_sequence('maintenance_record', 'maintenance_id'), (SELECT MAX(maintenance_id) FROM maintenance_record));
