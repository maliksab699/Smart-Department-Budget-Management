-- ==========================================================
-- Smart College Department Budget Management System
-- ANSI SQL Seed Data (PostgreSQL / MySQL compatible)
-- ==========================================================

-- Categories
INSERT INTO categories (id, name, description, is_default) VALUES
(1, 'Infrastructure', 'Classrooms, furniture, building maintenance', 1),
(2, 'Equipment', 'Hardware, instruments, machines, devices', 1),
(3, 'Laboratory', 'Lab consumables, testing equipment, apparatus', 1),
(4, 'Software', 'Software licenses, subscriptions, cloud credits', 1),
(5, 'Events', 'Conferences, technical fests, workshops, seminars', 1),
(6, 'Maintenance', 'Equipment servicing, repairs, AMC contracts', 1),
(7, 'Training', 'Faculty development, staff skill enhancement', 1),
(8, 'Research', 'Research grants, project development, publications', 1),
(9, 'Travel', 'Academic conferences, study tours, official visits', 1),
(10, 'Stationery', 'Office supplies, printing, paper, stationery', 1),
(11, 'Utilities', 'Power, internet bandwidth, cloud utilities', 1),
(12, 'Miscellaneous', 'Incidental and unforeseen departmental expenses', 1)
ON CONFLICT (id) DO NOTHING;

-- Colleges
INSERT INTO colleges (id, name, code, total_budget, currency, financial_year) VALUES
(1, 'Mysuru Institute of Technology', 'MIT', 20000000.00, 'INR', '2026-2027')
ON CONFLICT (id) DO NOTHING;

-- Departments
INSERT INTO departments (id, college_id, name, code, description, allocated_budget) VALUES
(1, 1, 'Computer Science & Engineering', 'CSE', 'Focus on Computing, Cloud & AI', 5000000.00),
(2, 1, 'Electronics & Communication Engineering', 'ECE', 'Focus on Embedded Systems & VLSI', 4000000.00),
(3, 1, 'Mechanical Engineering', 'ME', 'Focus on Robotics, CAD/CAM & Thermal Systems', 3500000.00),
(4, 1, 'Civil Engineering', 'Civil', 'Focus on Structural & Geotechnical Engineering', 3000000.00),
(5, 1, 'Artificial Intelligence & Data Science', 'AIDS', 'Focus on Deep Learning & Big Data', 3500000.00)
ON CONFLICT (id) DO NOTHING;

-- Users (Stored in DB)
INSERT INTO users (id, username, full_name, email, role, college_id, department_id, is_active, last_login_at) VALUES
(1, 'college_admin', 'Dr. Suresh Rao (Principal & College Admin)', 'principal@mit.edu', 'COLLEGE_ADMIN', 1, NULL, 1, '2026-10-08 10:15:00'),
(2, 'cse_admin', 'Dr. Ananya Sharma (HOD - CSE)', 'hod.cse@mit.edu', 'DEPARTMENT_ADMIN', 1, 1, 1, '2026-10-08 10:45:00'),
(3, 'cse_admin', 'Dr. Ananya Sharma (HOD - CSE)', 'hod.cse@mit.edu', 'DEPARTMENT_ADMIN', 1, 1, 1, '2026-10-08 10:45:00'),
(4, 'ece_admin', 'Dr. Rajesh Hegde (HOD - ECE)', 'hod.ece@mit.edu', 'DEPARTMENT_ADMIN', 1, 2, 1, '2026-10-08 09:50:00'),
(5, 'me_admin', 'Dr. Vikram Gowda (HOD - Mechanical)', 'hod.me@mit.edu', 'DEPARTMENT_ADMIN', 1, 3, 1, '2026-10-07 16:30:00'),
(6, 'civil_admin', 'Dr. B. R. Patil (HOD - Civil)', 'hod.civil@mit.edu', 'DEPARTMENT_ADMIN', 1, 4, 1, '2026-10-08 11:10:00'),
(7, 'aids_admin', 'Dr. Priya Murthy (HOD - AI & DS)', 'hod.aids@mit.edu', 'DEPARTMENT_ADMIN', 1, 5, 1, '2026-10-08 08:45:00')
ON CONFLICT (id) DO NOTHING;
