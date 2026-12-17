export interface SanitizedUser {
  id: string;
  email: string | null;
  phone: string | null;
  role: 'STUDENT' | string;
  isActive: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  googleLinked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer' | string;
  expiresIn: string;
}

export interface AuthResponseData {
  user: SanitizedUser;
  tokens: TokenPair;
  isNewUser: boolean;
}

export interface SendOtpResponseData {
  channel: 'EMAIL' | 'PHONE';
  target: string;
  expiresInSeconds: number;
  resendAfterSeconds: number;
}

export type RequiredStudentField = 'fullName' | 'dateOfBirth' | 'classLevel' | 'schoolName';

export interface OnboardingStatusData {
  onboardingCompleted: boolean;
  profileExists: boolean;
  missingRequiredFields: RequiredStudentField[];
}

export interface StudentProfile {
  id: string;
  userId: string;
  fullName: string;
  dateOfBirth: string;
  age: number;
  classLevel: number;
  schoolName: string;
  board: string | null;
  schoolCity: string | null;
  schoolState: string | null;
  preferredLanguage: string | null;
  profileImageUrl: string | null;
  academicInterests: string[];
  careerInterests: string[];
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStudentProfilePayload {
  fullName: string;
  dateOfBirth: string;
  classLevel: number;
  schoolName: string;
  board?: string | null;
  schoolCity?: string | null;
  schoolState?: string | null;
  preferredLanguage?: string | null;
  profileImageUrl?: string | null;
  academicInterests?: string[];
  careerInterests?: string[];
}

export type UpdateStudentProfilePayload = Partial<CreateStudentProfilePayload>;

export interface ApiSuccessEnvelope<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}
