import type { AssistRequest, Appointment, AuditLog, DoctorApplication, Donor, Provider, Rating, Task, User, VolunteerProfile } from './types'

// All data below is FICTIONAL SAMPLE DATA for a hackathon demo.
export const AREAS = ['Kothrud', 'Baner', 'Hinjewadi', 'Shivajinagar', 'Hadapsar', 'Viman Nagar', 'Wakad', 'Camp']
export const SPECIALTIES = ['General Medicine', 'Cardiology', 'Paediatrics', 'Dermatology', 'Orthopaedics', 'Gynaecology', 'ENT']
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

const slots = (a: string[]) => a
const S1 = slots(['09:00', '09:30', '10:00', '11:30', '15:00', '16:30'])
const S2 = slots(['10:00', '10:30', '12:00', '14:00', '17:00'])
const S3 = slots(['08:30', '09:00', '13:00', '13:30', '18:00'])

export const seedProviders: Provider[] = [
  { id: 'd1', kind: 'doctor', name: 'Dr. Asha Verma (Sample)', specialty: 'General Medicine', area: 'Kothrud', modes: ['online', 'offline'], rating: 4.7, experience: 12, verified: true, about: 'Sample profile for demo. Handles routine consultations and follow-ups.', slots: S1 },
  { id: 'd2', kind: 'doctor', name: 'Dr. Rohan Kulkarni (Sample)', specialty: 'Cardiology', area: 'Baner', modes: ['offline'], rating: 4.5, experience: 15, verified: true, about: 'Sample profile for demo. Heart health consultations.', slots: S2 },
  { id: 'd3', kind: 'doctor', name: 'Dr. Meera Joshi (Sample)', specialty: 'Paediatrics', area: 'Viman Nagar', modes: ['online', 'offline'], rating: 4.9, experience: 9, verified: true, about: 'Sample profile for demo. Child health and vaccination guidance.', slots: S3 },
  { id: 'd4', kind: 'doctor', name: 'Dr. Imran Shaikh (Sample)', specialty: 'Dermatology', area: 'Camp', modes: ['online'], rating: 4.3, experience: 7, verified: true, about: 'Sample profile for demo. Skin and hair consultations.', slots: S2 },
  { id: 'd5', kind: 'doctor', name: 'Dr. Neha Patil (Sample)', specialty: 'Orthopaedics', area: 'Hinjewadi', modes: ['offline', 'online'], rating: 4.6, experience: 11, verified: true, about: 'Sample profile for demo. Bone and joint care.', slots: S1 },
  { id: 'd6', kind: 'doctor', name: 'Dr. Sanjay Deshmukh (Sample)', specialty: 'ENT', area: 'Shivajinagar', modes: ['offline'], rating: 4.2, experience: 20, verified: true, about: 'Sample profile for demo. Ear, nose and throat.', slots: S3 },
  { id: 'h1', kind: 'hospital', name: 'Sample City General Hospital', area: 'Shivajinagar', modes: ['offline'], rating: 4.4, verified: true, emergency: true, about: 'Fictional multi-speciality hospital for demo. Emergency desk listed as sample.', slots: [] },
  { id: 'h2', kind: 'hospital', name: 'Sample Riverside Medical Centre', area: 'Hadapsar', modes: ['offline'], rating: 4.1, verified: true, emergency: true, about: 'Fictional hospital for demo.', slots: [] },
  { id: 'c1', kind: 'clinic', name: 'Sample Wellness Clinic', area: 'Baner', modes: ['offline', 'online'], rating: 4.5, verified: true, about: 'Fictional neighbourhood clinic for demo.', slots: [] },
  { id: 'c2', kind: 'clinic', name: 'Sample Family Care Clinic', area: 'Wakad', modes: ['offline'], rating: 4.0, verified: true, about: 'Fictional family clinic for demo.', slots: [] },
  { id: 'p1', kind: 'pharmacy', name: 'Sample Health Pharmacy', area: 'Kothrud', modes: ['offline'], rating: 4.2, verified: true, about: 'Fictional pharmacy. Prescription medicines require valid prescription and pharmacist checks.', slots: [] },
  { id: 'l1', kind: 'lab', name: 'Sample Diagnostics Lab', area: 'Camp', modes: ['offline'], rating: 4.3, verified: true, about: 'Fictional diagnostic laboratory for demo.', slots: [] },
  { id: 'b1', kind: 'bloodbank', name: 'Sample Community Blood Bank', area: 'Shivajinagar', modes: ['offline'], rating: 4.6, verified: true, emergency: true, about: 'Fictional blood bank. Compatibility must be confirmed by professionals.', slots: [] },
]

export const seedVolunteers: VolunteerProfile[] = [
  { id: 'u-vol', name: 'Arjun Rao (Demo Volunteer)', area: 'Baner', about: 'Available for hospital transport and community errands.', rating: 4.8, reviewCount: 12, available: true },
  { id: 'vol2', name: 'Maya Desai (Sample Volunteer)', area: 'Kothrud', about: 'Helps with errands, supplies and check-in visits.', rating: 4.6, reviewCount: 8, available: true },
  { id: 'vol3', name: 'Ishaan Shah (Sample Volunteer)', area: 'Viman Nagar', about: 'Available for transport and pharmacy pickups.', rating: 4.9, reviewCount: 6, available: true },
]
export const seedRatings: Rating[] = []

export const seedUsers: User[] = [
  { id: 'u-patient', name: 'Priya Sharma (Demo)', email: 'patient@carebridge.demo', password: 'demo1234', role: 'patient', area: 'Kothrud' },
  { id: 'u-doctor', name: 'Dr. Asha Verma (Sample)', email: 'doctor@carebridge.demo', password: 'demo1234', role: 'doctor', area: 'Kothrud', providerId: 'd1' },
  { id: 'u-vol', name: 'Arjun Rao (Demo Volunteer)', email: 'volunteer@carebridge.demo', password: 'demo1234', role: 'volunteer', area: 'Baner' },
  { id: 'u-admin', name: 'MedBridge Admin (Demo)', email: 'admin@carebridge.demo', password: 'admin1234', role: 'admin' },
]

export const seedDonors: Donor[] = [
  { id: 'dn1', alias: 'Donor #1042', group: 'O+', area: 'Kothrud', available: true, consent: true, verificationStatus: 'Approved', bloodBankName: 'Sample Community Blood Bank' },
  { id: 'dn2', alias: 'Donor #1043', group: 'O+', area: 'Baner', available: true, consent: true, verificationStatus: 'Approved', bloodBankName: 'Sample Community Blood Bank' },
  { id: 'dn3', alias: 'Donor #1044', group: 'A+', area: 'Hadapsar', available: true, consent: true, verificationStatus: 'Approved', bloodBankName: 'Sample Community Blood Bank' },
  { id: 'dn4', alias: 'Donor #1045', group: 'B+', area: 'Wakad', available: false, consent: true, verificationStatus: 'Approved', bloodBankName: 'Sample Community Blood Bank' },
  { id: 'dn5', alias: 'Donor #1046', group: 'AB+', area: 'Camp', available: true, consent: true, verificationStatus: 'Approved', bloodBankName: 'Sample Community Blood Bank' },
  { id: 'dn6', alias: 'Donor #1047', group: 'O-', area: 'Viman Nagar', available: true, consent: true, verificationStatus: 'Approved', bloodBankName: 'Sample Community Blood Bank' },
  { id: 'dn7', alias: 'Donor #1048', group: 'A-', area: 'Shivajinagar', available: true, consent: false, verificationStatus: 'Approved', bloodBankName: 'Sample Community Blood Bank' },
  { id: 'dn8', alias: 'Donor #1049', group: 'B-', area: 'Hinjewadi', available: true, consent: true, verificationStatus: 'Approved', bloodBankName: 'Sample Community Blood Bank' },
  { id: 'dn9', alias: 'Donor #1050', group: 'A+', area: 'Kothrud', available: true, consent: true, verificationStatus: 'Approved', bloodBankName: 'Sample Community Blood Bank' },
  { id: 'dn10', alias: 'Donor #1051', group: 'B+', area: 'Baner', available: true, consent: true, verificationStatus: 'Approved', bloodBankName: 'Sample Community Blood Bank' },
  { id: 'dn-pending', alias: 'Sample applicant #1052', group: 'A-', area: 'Baner', available: false, consent: true, ownerUid: 'sample-pending-donor', verificationStatus: 'Pending review', bloodBankName: 'Sample City Blood Centre', bloodBankRegistration: 'DEMO-BB-1042', bloodBankPhone: '+91 90000 00000', proofFileName: 'sample-blood-group-certificate.pdf', submittedAt: new Date().toISOString() },
]

const now = () => new Date().toISOString()
const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10) }
const pastDay = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString() }

export const seedAppointments: Appointment[] = [
  { id: 'a1', patientId: 'u-patient', patientName: 'Priya Sharma (Demo)', providerId: 'd1', providerName: 'Dr. Asha Verma (Sample)', mode: 'online', date: day(1), slot: '10:00', status: 'Requested', reason: 'Follow-up consultation', createdAt: now() },
]

export const seedAssist: AssistRequest[] = [
  { id: 'r-blood-1', patientId: 'u-patient', patientName: 'Priya Sharma (Demo)', type: 'blood', status: 'Matching', area: 'Kothrud', urgency: 'Urgent', details: 'Sample blood request for response dashboard.', contact: 'In-app message', group: 'O+', units: 1, hospital: 'Sample City General Hospital', matches: ['dn1', 'dn2'], createdAt: now() },
  { id: 'r-med-1', patientId: 'x-sample', patientName: 'Sample Patient B', type: 'medicine', status: 'Received', area: 'Baner', urgency: 'Routine', details: 'Sample request for prescribed medicine pickup.', contact: 'In-app message', medicine: 'Prescribed medicine (sample)', quantity: '1 pack', createdAt: now() },
]

export const seedTasks: Task[] = [
  { id: 't1', patientId: 'u-patient', patientName: 'Priya Sharma (Demo)', category: 'Hospital transport', area: 'Kothrud', details: 'Need a ride to a hospital check-up and back. Can walk with support.', status: 'Available', createdAt: now(), updatedAt: now() },
  { id: 't2', patientId: 'x1', patientName: 'Sample Patient B', category: 'Medical supplies', area: 'Baner', details: 'Pick up already-prescribed supplies from a pharmacy and deliver to home.', status: 'Available', createdAt: now(), updatedAt: now() },
  { id: 't3', patientId: 'x2', patientName: 'Sample Patient C', category: 'Elderly care', area: 'Baner', details: 'Companionship and light help for an elderly relative for two hours.', status: 'Available', createdAt: now(), updatedAt: now() },
  { id: 't-done-1', patientId: 'u-patient', patientName: 'Priya Sharma (Demo)', category: 'Medical supplies', area: 'Baner', details: 'Completed sample pharmacy pickup.', status: 'Completed', volunteerId: 'u-vol', volunteerName: 'Arjun Rao (Demo Volunteer)', progressNote: 'Supplies delivered to the family.', createdAt: pastDay(8), updatedAt: pastDay(7) },
  { id: 't-done-2', patientId: 'x4', patientName: 'Sample Patient E', category: 'Hospital transport', area: 'Baner', details: 'Completed sample ride to a follow-up visit.', status: 'Completed', volunteerId: 'u-vol', volunteerName: 'Arjun Rao (Demo Volunteer)', progressNote: 'Patient reached the clinic safely.', createdAt: pastDay(6), updatedAt: pastDay(6) },
  { id: 't-done-3', patientId: 'x5', patientName: 'Sample Patient F', category: 'Elderly care', area: 'Baner', details: 'Completed sample check-in visit.', status: 'Completed', volunteerId: 'u-vol', volunteerName: 'Arjun Rao (Demo Volunteer)', progressNote: 'Visit completed with the family.', createdAt: pastDay(4), updatedAt: pastDay(4) },
  { id: 't-done-4', patientId: 'x6', patientName: 'Sample Patient G', category: 'Medical supplies', area: 'Kothrud', details: 'Completed sample supplies delivery.', status: 'Completed', volunteerId: 'vol2', volunteerName: 'Maya Desai (Sample Volunteer)', progressNote: 'Delivery confirmed.', createdAt: pastDay(5), updatedAt: pastDay(5) },
  { id: 't-done-5', patientId: 'x7', patientName: 'Sample Patient H', category: 'Hospital transport', area: 'Kothrud', details: 'Completed sample hospital ride.', status: 'Completed', volunteerId: 'vol2', volunteerName: 'Maya Desai (Sample Volunteer)', progressNote: 'Ride completed.', createdAt: pastDay(2), updatedAt: pastDay(2) },
  { id: 't-done-6', patientId: 'x8', patientName: 'Sample Patient I', category: 'Elderly care', area: 'Viman Nagar', details: 'Completed sample companionship visit.', status: 'Completed', volunteerId: 'vol3', volunteerName: 'Ishaan Shah (Sample Volunteer)', progressNote: 'Visit completed.', createdAt: pastDay(3), updatedAt: pastDay(3) },
]

export const seedApplications: DoctorApplication[] = [
  { id: 'app1', name: 'Dr. Kavita Nair (Sample Applicant)', specialty: 'Gynaecology', regNo: 'SAMPLE-REG-0001', area: 'Wakad', experience: 8, status: 'Pending review', createdAt: now() },
]

export const seedAudit: AuditLog[] = [
  { id: 'l1', actor: 'system', action: 'Demo data seeded', target: 'all collections', at: now() },
]
