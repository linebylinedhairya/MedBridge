export type Role = 'patient' | 'doctor' | 'volunteer' | 'admin'
export type ProviderKind = 'doctor' | 'hospital' | 'clinic' | 'pharmacy' | 'lab' | 'bloodbank'
export type Mode = 'online' | 'offline'

export interface User {
  id: string
  name: string
  email: string
  password?: string // Demo mode only. Firebase Auth passwords are never stored here.
  role: Role
  area?: string
  providerId?: string // linked doctor listing once approved
  about?: string
  photoURL?: string
  rating?: number
  reviewCount?: number
}

export interface Provider {
  id: string
  ownerUid?: string
  kind: ProviderKind
  name: string
  specialty?: string
  area: string
  modes: Mode[]
  rating: number
  reviewCount?: number
  experience?: number
  verified: boolean
  suspended?: boolean
  suspensionReason?: string
  available?: boolean
  emergency?: boolean
  about: string
  photoURL?: string
  slots: string[]
  availableDays?: number[] // JavaScript weekdays, 0 = Sunday
}

export interface DoctorChat {
  id: string
  participantIds: string[]
  patientId: string
  patientName: string
  doctorId: string
  doctorName: string
  providerId: string
  providerName: string
  createdAt: string
  updatedAt: string
}

export interface DoctorChatMessage {
  id: string
  senderId: string
  senderName: string
  body: string
  createdAt: string
}

export type ApptStatus = 'Requested' | 'Confirmed' | 'Rescheduled' | 'Disrupted' | 'Cancelled' | 'Completed' | 'No-show'
export interface Appointment {
  id: string
  patientId: string
  patientName: string
  providerId: string
  providerName: string
  mode: Mode
  date: string
  slot: string
  status: ApptStatus
  reason: string
  createdAt: string
  disruptedFromProviderId?: string
  disruptedFromProviderName?: string
  disruptionReason?: string
}

export interface VolunteerProfile {
  id: string
  name: string
  area: string
  about: string
  rating: number
  reviewCount: number
  available: boolean
}

export interface Rating {
  id: string
  targetType: 'doctor' | 'volunteer'
  targetId: string
  appointmentId?: string
  taskId?: string
  patientId: string
  reviewerName: string
  rating: number
  comment: string
  createdAt: string
}

export type DoctorComplaintStatus = 'Pending review' | 'Under review' | 'Resolved' | 'Dismissed'
export interface DoctorComplaint {
  id: string
  patientId: string
  patientName: string
  providerId: string
  providerName: string
  appointmentId?: string
  category: string
  details: string
  status: DoctorComplaintStatus
  createdAt: string
  adminNote?: string
}

export interface Donor {
  id: string
  alias: string
  group: string
  area: string
  available: boolean
  consent: boolean
  ownerUid?: string
  verificationStatus: 'Pending review' | 'Approved' | 'Rejected'
  bloodBankName?: string
  bloodBankRegistration?: string
  bloodBankPhone?: string
  proofPath?: string
  proofFileName?: string
  reviewNote?: string
  submittedAt?: string
}

export type AssistStatus = 'Received' | 'Matching' | 'Assistance arranged' | 'Completed' | 'Cancelled'
export interface AssistRequest {
  id: string
  patientId: string
  patientName: string
  type: 'blood' | 'medicine' | 'other'
  status: AssistStatus
  area: string
  urgency: 'Routine' | 'Urgent' | 'Critical'
  details: string
  contact: 'In-app message' | 'Phone call via coordinator'
  // blood
  group?: string
  units?: number
  hospital?: string
  matches?: string[]
  // medicine
  medicine?: string
  quantity?: string
  rxNote?: string
  createdAt: string
}

export type TaskStatus = 'Available' | 'Assigned' | 'In progress' | 'Completed' | 'Cancelled'
export type TaskCategory = 'Hospital transport' | 'Medical supplies' | 'Elderly care' | 'Other support'
export interface Task {
  id: string
  patientId: string
  patientName: string
  category: TaskCategory
  area: string
  details: string
  status: TaskStatus
  volunteerId?: string
  volunteerName?: string
  progressNote?: string
  createdAt: string
  updatedAt: string
}

export interface TransportRequest {
  id: string
  patientId: string
  patientName: string
  kind: 'ambulance' | 'hospital vehicle'
  hospitalId: string
  hospitalName: string
  pickupArea: string
  destination: string
  requestedAt: string
  details: string
  status: 'Requested' | 'Confirmed' | 'Vehicle dispatched' | 'Completed' | 'Cancelled'
  createdAt: string
}

export type VerifStatus = 'Submitted' | 'Pending review' | 'Under review' | 'Approved' | 'Rejected' | 'Suspended' | 'Correction requested'
export interface DoctorApplication {
  id: string
  userId?: string
  name: string
  specialty: string
  regNo: string
  area: string
  experience: number
  status: VerifStatus
  adminNote?: string
  createdAt: string
  licensePath?: string
  licenseFileName?: string
}

export interface AuditLog {
  id: string
  actor: string
  action: string
  target: string
  at: string
}

export interface Notice {
  id: string
  userId: string
  text: string
  at: string
  read: boolean
  relatedType?: 'appointment' | 'task' | 'donor' | 'application' | 'request' | 'doctorComplaint'
  relatedId?: string
}
