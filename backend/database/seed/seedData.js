/**
 * Realistic Demo Seed Data
 * College: Mysuru Institute of Technology (MIT)
 * 5 Departments, Users, Budgets, Expenses, Requests, Alerts, Audit Logs
 */

const categories = [
  { id: 1, name: 'Infrastructure', description: 'Classrooms, furniture, building maintenance' },
  { id: 2, name: 'Equipment', description: 'Hardware, instruments, machines, devices' },
  { id: 3, name: 'Laboratory', description: 'Lab consumables, testing equipment, apparatus' },
  { id: 4, name: 'Software', description: 'Software licenses, subscriptions, cloud credits' },
  { id: 5, name: 'Events', description: 'Conferences, technical fests, workshops, seminars' },
  { id: 6, name: 'Maintenance', description: 'Equipment servicing, repairs, AMC contracts' },
  { id: 7, name: 'Training', description: 'Faculty development, staff skill enhancement' },
  { id: 8, name: 'Research', description: 'Research grants, project development, publications' },
  { id: 9, name: 'Travel', description: 'Academic conferences, study tours, official visits' },
  { id: 10, name: 'Stationery', description: 'Office supplies, printing, paper, stationery' },
  { id: 11, name: 'Utilities', description: 'Power, internet bandwidth, cloud utilities' },
  { id: 12, name: 'Miscellaneous', description: 'Incidental and unforeseen departmental expenses' }
];

const colleges = [
  {
    id: 1,
    name: 'Mysuru Institute of Technology',
    code: 'MIT',
    total_budget: 20000000.0, // ₹2,00,00,000 (2 Crores)
    currency: 'INR',
    financial_year: '2026-2027'
  }
];

const departments = [
  {
    id: 1,
    college_id: 1,
    name: 'Computer Science & Engineering',
    code: 'CSE',
    description: 'Department of Computer Science & Engineering - Focus on Computing, Cloud & AI',
    allocated_budget: 5000000.0 // ₹50,00,000
  },
  {
    id: 2,
    college_id: 1,
    name: 'Electronics & Communication Engineering',
    code: 'ECE',
    description: 'Department of Electronics & Communication - Focus on Embedded Systems & VLSI',
    allocated_budget: 4000000.0 // ₹40,00,000
  },
  {
    id: 3,
    college_id: 1,
    name: 'Mechanical Engineering',
    code: 'ME',
    description: 'Department of Mechanical Engineering - Focus on Robotics, CAD/CAM & Thermal Systems',
    allocated_budget: 3500000.0 // ₹35,00,000
  },
  {
    id: 4,
    college_id: 1,
    name: 'Civil Engineering',
    code: 'Civil',
    description: 'Department of Civil Engineering - Focus on Structural, Geotechnical & Environmental Engineering',
    allocated_budget: 3000000.0 // ₹30,00,000
  },
  {
    id: 5,
    college_id: 1,
    name: 'Artificial Intelligence & Data Science',
    code: 'AIDS',
    description: 'Department of AI & Data Science - Focus on Deep Learning, NLP & Big Data',
    allocated_budget: 3500000.0 // ₹35,00,000
  }
];

const users = [
  {
    id: 1,
    username: 'college_admin',
    full_name: 'Dr. Suresh Rao (Principal & College Admin)',
    email: 'principal@mit.edu',
    role: 'COLLEGE_ADMIN',
    college_id: 1,
    department_id: null,
    last_login_at: '2026-10-08 10:15:00'
  },
  {
    id: 2,
    username: 'cse_admin',
    full_name: 'Dr. Ananya Sharma (HOD - CSE)',
    email: 'hod.cse@mit.edu',
    role: 'DEPARTMENT_ADMIN',
    college_id: 1,
    department_id: 1,
    last_login_at: '2026-10-08 10:45:00'
  },
  {
    id: 3,
    username: 'ece_admin',
    full_name: 'Dr. Rajesh Hegde (HOD - ECE)',
    email: 'hod.ece@mit.edu',
    role: 'DEPARTMENT_ADMIN',
    college_id: 1,
    department_id: 2,
    last_login_at: '2026-10-08 09:50:00'
  },
  {
    id: 4,
    username: 'me_admin',
    full_name: 'Dr. Vikram Gowda (HOD - Mechanical)',
    email: 'hod.me@mit.edu',
    role: 'DEPARTMENT_ADMIN',
    college_id: 1,
    department_id: 3,
    last_login_at: '2026-10-07 16:30:00'
  },
  {
    id: 5,
    username: 'civil_admin',
    full_name: 'Dr. B. R. Patil (HOD - Civil)',
    email: 'hod.civil@mit.edu',
    role: 'DEPARTMENT_ADMIN',
    college_id: 1,
    department_id: 4,
    last_login_at: '2026-10-08 11:10:00'
  },
  {
    id: 6,
    username: 'aids_admin',
    full_name: 'Dr. Priya Murthy (HOD - AI & DS)',
    email: 'hod.aids@mit.edu',
    role: 'DEPARTMENT_ADMIN',
    college_id: 1,
    department_id: 5,
    last_login_at: '2026-10-08 08:45:00'
  }
];

const budgets = [
  // CSE Budgets (Total: ₹50,00,000)
  {
    id: 1,
    department_id: 1,
    category_id: 2, // Equipment
    financial_year: '2026-2027',
    allocated_amount: 1800000.0,
    planned_amount: 1700000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'High-performance desktop workstations and smart monitors for CSE labs',
    status: 'ACTIVE'
  },
  {
    id: 2,
    department_id: 1,
    category_id: 4, // Software
    financial_year: '2026-2027',
    allocated_amount: 1200000.0,
    planned_amount: 1100000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'Cloud subscriptions (AWS, Azure) and developer tool licenses (JetBrains, GitHub Enterprise)',
    status: 'ACTIVE'
  },
  {
    id: 3,
    department_id: 1,
    category_id: 5, // Events
    financial_year: '2026-2027',
    allocated_amount: 800000.0,
    planned_amount: 750000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'National Level Hackathon, IEEE Student Conference & Coding Bootcamps',
    status: 'ACTIVE'
  },
  {
    id: 4,
    department_id: 1,
    category_id: 8, // Research
    financial_year: '2026-2027',
    allocated_amount: 700000.0,
    planned_amount: 650000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'Faculty publication grants, seed funding for IoT student innovations',
    status: 'ACTIVE'
  },
  {
    id: 5,
    department_id: 1,
    category_id: 6, // Maintenance
    financial_year: '2026-2027',
    allocated_amount: 500000.0,
    planned_amount: 450000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'Annual Maintenance Contracts (AMC) for servers, UPS and networking gear',
    status: 'ACTIVE'
  },

  // ECE Budgets (Total: ₹40,00,000)
  {
    id: 6,
    department_id: 2,
    category_id: 2, // Equipment
    financial_year: '2026-2027',
    allocated_amount: 1600000.0,
    planned_amount: 1500000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'Digital Storage Oscilloscopes, Spectrum Analyzers and FPGA boards',
    status: 'ACTIVE'
  },
  {
    id: 7,
    department_id: 2,
    category_id: 3, // Laboratory
    financial_year: '2026-2027',
    allocated_amount: 1200000.0,
    planned_amount: 1100000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'VLSI testing kits, communication transceivers and electronic components',
    status: 'ACTIVE'
  },
  {
    id: 8,
    department_id: 2,
    category_id: 4, // Software
    financial_year: '2026-2027',
    allocated_amount: 800000.0,
    planned_amount: 750000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'Cadence & MATLAB tool suite licenses',
    status: 'ACTIVE'
  },
  {
    id: 9,
    department_id: 2,
    category_id: 5, // Events
    financial_year: '2026-2027',
    allocated_amount: 400000.0,
    planned_amount: 350000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'National Robotics Symposium and Industry guest lectures',
    status: 'ACTIVE'
  },

  // ME Budgets (Total: ₹35,00,000)
  {
    id: 10,
    department_id: 3,
    category_id: 2, // Equipment
    financial_year: '2026-2027',
    allocated_amount: 1500000.0,
    planned_amount: 1400000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'CNC Trainer Machine, 3D Industrial Printer upgrades',
    status: 'ACTIVE'
  },
  {
    id: 11,
    department_id: 3,
    category_id: 6, // Maintenance
    financial_year: '2026-2027',
    allocated_amount: 1000000.0,
    planned_amount: 950000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'Workshop machine calibration, tooling replacement & safety gear',
    status: 'ACTIVE'
  },
  {
    id: 12,
    department_id: 3,
    category_id: 4, // Software
    financial_year: '2026-2027',
    allocated_amount: 600000.0,
    planned_amount: 550000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'SolidWorks and ANSYS Academic Multiphysics campus licenses',
    status: 'ACTIVE'
  },
  {
    id: 13,
    department_id: 3,
    category_id: 5, // Events
    financial_year: '2026-2027',
    allocated_amount: 400000.0,
    planned_amount: 350000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'Formula Student / BAJA competition vehicle design workshops',
    status: 'ACTIVE'
  },

  // Civil Budgets (Total: ₹30,00,000)
  {
    id: 14,
    department_id: 4,
    category_id: 3, // Laboratory
    financial_year: '2026-2027',
    allocated_amount: 1200000.0,
    planned_amount: 1100000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'Concrete technology testing materials, soil mechanics testing equipment',
    status: 'ACTIVE'
  },
  {
    id: 15,
    department_id: 4,
    category_id: 2, // Equipment
    financial_year: '2026-2027',
    allocated_amount: 1000000.0,
    planned_amount: 900000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'Total Station Surveying tools & digital compressive testing machines',
    status: 'ACTIVE'
  },
  {
    id: 16,
    department_id: 4,
    category_id: 6, // Maintenance
    financial_year: '2026-2027',
    allocated_amount: 500000.0,
    planned_amount: 450000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'Fluid mechanics flume restoration and structural lab calibration',
    status: 'ACTIVE'
  },
  {
    id: 17,
    department_id: 4,
    category_id: 5, // Events
    financial_year: '2026-2027',
    allocated_amount: 300000.0,
    planned_amount: 250000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'Smart Infrastructure & Sustainable Urban Planning Summit',
    status: 'ACTIVE'
  },

  // AI&DS Budgets (Total: ₹35,00,000)
  {
    id: 18,
    department_id: 5,
    category_id: 2, // Equipment
    financial_year: '2026-2027',
    allocated_amount: 1600000.0,
    planned_amount: 1500000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'NVIDIA RTX GPU workstations and edge compute nodes for Deep Learning',
    status: 'ACTIVE'
  },
  {
    id: 19,
    department_id: 5,
    category_id: 4, // Software
    financial_year: '2026-2027',
    allocated_amount: 1000000.0,
    planned_amount: 900000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'OpenAI Enterprise API credits, Weights & Biases, Snowflake Cloud',
    status: 'ACTIVE'
  },
  {
    id: 20,
    department_id: 5,
    category_id: 8, // Research
    financial_year: '2026-2027',
    allocated_amount: 600000.0,
    planned_amount: 500000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'Student publication grants in NeurIPS, ICML, CVPR workshops',
    status: 'ACTIVE'
  },
  {
    id: 21,
    department_id: 5,
    category_id: 5, // Events
    financial_year: '2026-2027',
    allocated_amount: 300000.0,
    planned_amount: 250000.0,
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    description: 'Generative AI Datathon and Kaggle community challenges',
    status: 'ACTIVE'
  }
];

const expenses = [
  // --- CSE EXPENSES (Total: ₹39,00,000 of ₹50,00,000 = 78% -> 🟡 ATTENTION) ---
  {
    id: 1,
    department_id: 1,
    category_id: 2, // Equipment
    budget_id: 1,
    description: 'Procurement of 25 High-spec Dell Core i7 Desktop PCs for Lab 3',
    amount: 1450000.0,
    date: '2026-05-15',
    vendor: 'Dell India Direct Corp',
    payment_method: 'RTGS / Bank Transfer',
    receipt_url: '/receipts/cse_dell_pc_inv4481.pdf',
    status: 'APPROVED',
    created_by: 2
  },
  {
    id: 2,
    department_id: 1,
    category_id: 4, // Software
    budget_id: 2,
    description: 'Annual Cloud Infrastructure Billing - AWS Educate & Sandbox Credits',
    amount: 980000.0,
    date: '2026-06-20',
    vendor: 'Amazon Web Services India',
    payment_method: 'Corporate Credit Card',
    receipt_url: '/receipts/cse_aws_inv8921.pdf',
    status: 'APPROVED',
    created_by: 2
  },
  {
    id: 3,
    department_id: 1,
    category_id: 5, // Events
    budget_id: 3,
    description: 'National 36-Hour Hackathon - Prizes, Catering & Guest Logistics',
    amount: 670000.0,
    date: '2026-08-10',
    vendor: 'Mysuru Event Hub Pvt Ltd',
    payment_method: 'Bank Transfer',
    receipt_url: '/receipts/cse_hackathon_inv201.pdf',
    status: 'APPROVED',
    created_by: 2
  },
  {
    id: 4,
    department_id: 1,
    category_id: 8, // Research
    budget_id: 4,
    description: 'Faculty Publication Fees & IEEE Computer Society Submissions',
    amount: 450000.0,
    date: '2026-09-05',
    vendor: 'IEEE Operations Center',
    payment_method: 'Wire Transfer',
    receipt_url: '/receipts/cse_ieee_research.pdf',
    status: 'APPROVED',
    created_by: 2
  },
  {
    id: 5,
    department_id: 1,
    category_id: 6, // Maintenance
    budget_id: 5,
    description: 'Departmental Server Room UPS Battery Replacement & AMC servicing',
    amount: 350000.0,
    date: '2026-09-22',
    vendor: 'APC Schneider Electric Partner',
    payment_method: 'Cheque',
    receipt_url: '/receipts/cse_ups_maintenance.pdf',
    status: 'APPROVED',
    created_by: 2
  },

  // --- ECE EXPENSES (Total: ₹37,60,000 of ₹40,00,000 = 94% -> 🟠 WARNING) ---
  {
    id: 6,
    department_id: 2,
    category_id: 2, // Equipment
    budget_id: 6,
    description: 'Keysight Digital Storage Oscilloscopes (4 Channels - 100MHz)',
    amount: 1520000.0,
    date: '2026-05-18',
    vendor: 'Keysight Technologies India',
    payment_method: 'Bank Transfer',
    receipt_url: '/receipts/ece_keysight_inv551.pdf',
    status: 'APPROVED',
    created_by: 3
  },
  {
    id: 7,
    department_id: 2,
    category_id: 3, // Laboratory
    budget_id: 7,
    description: 'Xilinx FPGA Vivado Development Boards & Component Kits',
    amount: 1140000.0,
    date: '2026-06-12',
    vendor: 'CoreEL Technologies Bengaluru',
    payment_method: 'Bank Transfer',
    receipt_url: '/receipts/ece_fpga_boards.pdf',
    status: 'APPROVED',
    created_by: 3
  },
  {
    id: 8,
    department_id: 2,
    category_id: 4, // Software
    budget_id: 8,
    description: 'Cadence EDA Tools Annual Academic License Renewal',
    amount: 780000.0,
    date: '2026-07-28',
    vendor: 'Cadence Design Systems',
    payment_method: 'Wire Transfer',
    receipt_url: '/receipts/ece_cadence_renewal.pdf',
    status: 'APPROVED',
    created_by: 3
  },
  {
    id: 9,
    department_id: 2,
    category_id: 5, // Events
    budget_id: 9,
    description: 'State Level Robotics Conclave & Drone Navigation Arena Setup',
    amount: 320000.0,
    date: '2026-08-30',
    vendor: 'Apex Techno Expos Mysuru',
    payment_method: 'Bank Transfer',
    receipt_url: '/receipts/ece_robotics_summit.pdf',
    status: 'APPROVED',
    created_by: 3
  },

  // --- ME EXPENSES (Total: ₹23,80,000 of ₹35,00,000 = 68% -> 🟢 HEALTHY) ---
  {
    id: 10,
    department_id: 3,
    category_id: 2, // Equipment
    budget_id: 10,
    description: 'Industrial 3D Printing System & High-Temperature Filament Spools',
    amount: 1050000.0,
    date: '2026-05-25',
    vendor: 'Divide By Zero Technologies',
    payment_method: 'Bank Transfer',
    receipt_url: '/receipts/me_3d_printer.pdf',
    status: 'APPROVED',
    created_by: 4
  },
  {
    id: 11,
    department_id: 3,
    category_id: 6, // Maintenance
    budget_id: 11,
    description: 'Lathe and Milling Machine Annual Calibration & Tooling Replacements',
    amount: 680000.0,
    date: '2026-07-15',
    vendor: 'HMT Machine Tools Bengaluru',
    payment_method: 'Cheque',
    receipt_url: '/receipts/me_lathe_maintenance.pdf',
    status: 'APPROVED',
    created_by: 4
  },
  {
    id: 12,
    department_id: 3,
    category_id: 4, // Software
    budget_id: 12,
    description: 'SolidWorks Campus 50-Seat Educational Network License',
    amount: 400000.0,
    date: '2026-08-05',
    vendor: 'Dassault Systèmes India',
    payment_method: 'Bank Transfer',
    receipt_url: '/receipts/me_solidworks_license.pdf',
    status: 'APPROVED',
    created_by: 4
  },
  {
    id: 13,
    department_id: 3,
    category_id: 5, // Events
    budget_id: 13,
    description: 'SAE BAJA Automobile Chassis Fabrication Camp & Expert Mentorship',
    amount: 250000.0,
    date: '2026-09-18',
    vendor: 'Motorsport Training Guild',
    payment_method: 'Bank Transfer',
    receipt_url: '/receipts/me_baja_camp.pdf',
    status: 'APPROVED',
    created_by: 4
  },

  // --- CIVIL EXPENSES (Total: ₹30,90,000 of ₹30,00,000 = 103% -> 🔴 OVERSPENT) ---
  {
    id: 14,
    department_id: 4,
    category_id: 3, // Laboratory
    budget_id: 14,
    description: 'Digital Compressive Strength Concrete Testing Machine (2000 kN)',
    amount: 1250000.0,
    date: '2026-05-10',
    vendor: 'Aimil Ltd Scientific Instruments',
    payment_method: 'Bank Transfer',
    receipt_url: '/receipts/civil_aimil_machine.pdf',
    status: 'APPROVED',
    created_by: 5
  },
  {
    id: 15,
    department_id: 4,
    category_id: 2, // Equipment
    budget_id: 15,
    description: 'Leica Total Station with Reflectorless EDM & Carbon Tripods',
    amount: 1040000.0,
    date: '2026-06-25',
    vendor: 'Leica Geosystems India',
    payment_method: 'Bank Transfer',
    receipt_url: '/receipts/civil_leica_total_station.pdf',
    status: 'APPROVED',
    created_by: 5
  },
  {
    id: 16,
    department_id: 4,
    category_id: 6, // Maintenance
    budget_id: 16,
    description: 'Emergency Hydraulic Flume Leakage Repair & Sump Waterproofing',
    amount: 520000.0,
    date: '2026-08-14',
    vendor: 'Mysuru Structural Repair Solutions',
    payment_method: 'Cheque',
    receipt_url: '/receipts/civil_flume_repair.pdf',
    status: 'APPROVED',
    created_by: 5
  },
  {
    id: 17,
    department_id: 4,
    category_id: 5, // Events
    budget_id: 17,
    description: 'State Level Sustainable Infrastructure & Smart Materials Symposium',
    amount: 280000.0,
    date: '2026-09-28',
    vendor: 'Green Building Conclave Organizers',
    payment_method: 'Bank Transfer',
    receipt_url: '/receipts/civil_green_symposium.pdf',
    status: 'APPROVED',
    created_by: 5
  },

  // --- AI&DS EXPENSES (Total: ₹15,75,000 of ₹35,00,000 = 45% -> 🟢 HEALTHY) ---
  {
    id: 18,
    department_id: 5,
    category_id: 2, // Equipment
    budget_id: 18,
    description: 'NVIDIA RTX 4090 Dedicated Deep Learning Rig with Liquid Cooling',
    amount: 820000.0,
    date: '2026-06-08',
    vendor: 'Supermicro Systems India',
    payment_method: 'Bank Transfer',
    receipt_url: '/receipts/aids_gpu_rig.pdf',
    status: 'APPROVED',
    created_by: 6
  },
  {
    id: 19,
    department_id: 5,
    category_id: 4, // Software
    budget_id: 19,
    description: 'OpenAI Enterprise Tokens & Hugging Face Hub Academic Tier',
    amount: 430000.0,
    date: '2026-07-19',
    vendor: 'OpenAI LLC / Cloud Reseller',
    payment_method: 'Credit Card',
    receipt_url: '/receipts/aids_openai_credits.pdf',
    status: 'APPROVED',
    created_by: 6
  },
  {
    id: 20,
    department_id: 5,
    category_id: 8, // Research
    budget_id: 20,
    description: 'Dataset Purchases & Annotations for Kannada NLP Speech Corpus',
    amount: 210000.0,
    date: '2026-08-25',
    vendor: 'Linguistic Data Consortium Partner',
    payment_method: 'Bank Transfer',
    receipt_url: '/receipts/aids_corpus_dataset.pdf',
    status: 'APPROVED',
    created_by: 6
  },
  {
    id: 21,
    department_id: 5,
    category_id: 5, // Events
    budget_id: 21,
    description: 'Inter-College GenAI Promptathon & Agent Showcase Competition',
    amount: 115000.0,
    date: '2026-09-30',
    vendor: 'TechSpark Karnataka',
    payment_method: 'Bank Transfer',
    receipt_url: '/receipts/aids_genai_fest.pdf',
    status: 'APPROVED',
    created_by: 6
  }
];

const budgetRequests = [
  {
    id: 1,
    department_id: 1, // CSE
    category_id: 2, // Equipment
    requested_amount: 500000.0,
    reason: 'Expansion of GPU compute node for final-year AI/ML student capstone projects.',
    supporting_document: '/docs/requests/cse_gpu_proposal.pdf',
    status: 'PENDING',
    reviewed_by: null,
    review_comment: null,
    requested_by: 2
  },
  {
    id: 2,
    department_id: 2, // ECE
    category_id: 4, // Software
    requested_amount: 400000.0,
    reason: 'Additional 30 seats for VLSI Design Tool licenses required due to 20% intake increase.',
    supporting_document: '/docs/requests/ece_vlsi_expansion.pdf',
    status: 'APPROVED',
    reviewed_by: 1,
    review_comment: 'Approved by Principal. Essential for AICTE compliance and laboratory adequacy.',
    requested_by: 3
  },
  {
    id: 3,
    department_id: 4, // Civil
    category_id: 6, // Maintenance
    requested_amount: 350000.0,
    reason: 'Deficit coverage for urgent hydraulic flume repair and non-destructive testing machine.',
    supporting_document: '/docs/requests/civil_deficit_letter.pdf',
    status: 'PENDING',
    reviewed_by: null,
    review_comment: null,
    requested_by: 5
  },
  {
    id: 4,
    department_id: 3, // ME
    category_id: 5, // Events
    requested_amount: 150000.0,
    reason: 'Additional travel grant for students qualifying for SAE BAJA International in Pune.',
    supporting_document: '/docs/requests/me_travel_baja.pdf',
    status: 'REJECTED',
    reviewed_by: 1,
    review_comment: 'Please fund through student sponsorship drive and alumni chapter contributions.',
    requested_by: 4
  }
];

const alerts = [
  {
    id: 1,
    college_id: 1,
    department_id: 4, // Civil
    type: 'OVERSPENT',
    severity: 'CRITICAL',
    title: '🔴 BUDGET OVERSPENT: Civil Engineering',
    message: 'Department has exceeded 100% of its allocated budget (Utilisation: 103.0%). Immediate expenditure freeze recommended.',
    metric_data: JSON.stringify({
      allocated: 3000000,
      spent: 3090000,
      overspent: 90000,
      percentage: 103.0
    }),
    is_resolved: 0
  },
  {
    id: 2,
    college_id: 1,
    department_id: 2, // ECE
    type: 'WARNING',
    severity: 'HIGH',
    title: '🟠 BUDGET WARNING: Electronics & Communication',
    message: '94.0% of the allocated budget has been utilised (₹37,60,000 spent of ₹40,00,000). Remaining buffer is critically low.',
    metric_data: JSON.stringify({
      allocated: 4000000,
      spent: 3760000,
      remaining: 240000,
      percentage: 94.0
    }),
    is_resolved: 0
  },
  {
    id: 3,
    college_id: 1,
    department_id: 1, // CSE
    type: 'ATTENTION',
    severity: 'MEDIUM',
    title: '🟡 BUDGET ATTENTION: Computer Science & Engineering',
    message: '78.0% of allocated budget has been utilised (₹39,00,000 spent). Monitor planned expenses closely.',
    metric_data: JSON.stringify({
      allocated: 5000000,
      spent: 3900000,
      remaining: 1100000,
      percentage: 78.0
    }),
    is_resolved: 0
  },
  {
    id: 4,
    college_id: 1,
    department_id: 2, // ECE
    type: 'HIGH_SPENDING_RATE',
    severity: 'MEDIUM',
    title: '⚠️ Unusual Spending Spike in Equipment',
    message: 'Equipment expenditure accelerated significantly over the last two months. Review vendor agreements.',
    metric_data: JSON.stringify({
      category: 'Equipment',
      variance_percentage: 26.5
    }),
    is_resolved: 0
  },
  {
    id: 5,
    college_id: 1,
    department_id: 5, // AI&DS
    type: 'UNUSED_BUDGET',
    severity: 'LOW',
    title: '💡 Large Unutilised Budget: AI & Data Science',
    message: '55.0% (₹19,25,000) remains unutilised. Plan necessary lab acquisitions before financial year end.',
    metric_data: JSON.stringify({
      allocated: 3500000,
      spent: 1575000,
      remaining: 1925000,
      percentage: 45.0
    }),
    is_resolved: 0
  }
];

const auditLogs = [
  {
    id: 1,
    user_id: 1,
    workspace_role: 'COLLEGE ADMIN',
    college_id: 1,
    department_id: 1,
    action: 'Allocated ₹50,00,000 annual budget to CSE Department',
    module: 'BUDGET',
    record_id: '1',
    ip_address: '192.168.1.10',
    details: JSON.stringify({ amount: 5000000, financial_year: '2026-2027' })
  },
  {
    id: 2,
    user_id: 1,
    workspace_role: 'COLLEGE ADMIN',
    college_id: 1,
    department_id: 2,
    action: 'Allocated ₹40,00,000 annual budget to ECE Department',
    module: 'BUDGET',
    record_id: '2',
    ip_address: '192.168.1.10',
    details: JSON.stringify({ amount: 4000000, financial_year: '2026-2027' })
  },
  {
    id: 3,
    user_id: 2,
    workspace_role: 'CSE DEPARTMENT',
    college_id: 1,
    department_id: 1,
    action: 'Recorded expense: ₹14,50,000 for 25 Dell Desktop PCs (Equipment)',
    module: 'EXPENSE',
    record_id: '1',
    ip_address: '192.168.1.42',
    details: JSON.stringify({ amount: 1450000, vendor: 'Dell India Direct Corp' })
  },
  {
    id: 4,
    user_id: 3,
    workspace_role: 'ECE DEPARTMENT',
    college_id: 1,
    department_id: 2,
    action: 'Recorded expense: ₹15,20,000 for Keysight Oscilloscopes (Equipment)',
    module: 'EXPENSE',
    record_id: '6',
    ip_address: '192.168.1.55',
    details: JSON.stringify({ amount: 1520000, vendor: 'Keysight Technologies' })
  },
  {
    id: 5,
    user_id: 3,
    workspace_role: 'ECE DEPARTMENT',
    college_id: 1,
    department_id: 2,
    action: 'Submitted budget request of ₹4,00,000 for VLSI Design Tool licenses',
    module: 'BUDGET_REQUEST',
    record_id: '2',
    ip_address: '192.168.1.55',
    details: JSON.stringify({ requested_amount: 400000, reason: 'VLSI license expansion' })
  },
  {
    id: 6,
    user_id: 1,
    workspace_role: 'COLLEGE ADMIN',
    college_id: 1,
    department_id: 2,
    action: 'Approved ECE budget request #2 for ₹4,00,000',
    module: 'BUDGET_REQUEST',
    record_id: '2',
    ip_address: '192.168.1.10',
    details: JSON.stringify({ status: 'APPROVED', comment: 'Approved for AICTE compliance' })
  },
  {
    id: 7,
    user_id: 5,
    workspace_role: 'CIVIL DEPARTMENT',
    college_id: 1,
    department_id: 4,
    action: 'Recorded expense: ₹12,50,000 for Concrete Testing Machine',
    module: 'EXPENSE',
    record_id: '14',
    ip_address: '192.168.1.88',
    details: JSON.stringify({ amount: 1250000, vendor: 'Aimil Ltd' })
  },
  {
    id: 8,
    user_id: 5,
    workspace_role: 'CIVIL DEPARTMENT',
    college_id: 1,
    department_id: 4,
    action: 'Submitted budget request of ₹3,50,000 for Flume repairs',
    module: 'BUDGET_REQUEST',
    record_id: '3',
    ip_address: '192.168.1.88',
    details: JSON.stringify({ requested_amount: 350000 })
  }
];

module.exports = {
  colleges,
  departments,
  categories,
  users,
  budgets,
  expenses,
  budgetRequests,
  alerts,
  auditLogs
};
