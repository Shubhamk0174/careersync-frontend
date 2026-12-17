import { apiClient } from './client';
import type {
  CreateStudentProfilePayload,
  OnboardingStatusData,
  StudentProfile,
  UpdateStudentProfilePayload,
} from './types';

export const studentsApi = {
  async getOnboardingStatus(): Promise<OnboardingStatusData> {
    const res = await apiClient.request<OnboardingStatusData>('/students/onboarding-status', {
      method: 'GET',
    });
    return res.data;
  },

  async createProfile(payload: CreateStudentProfilePayload): Promise<StudentProfile> {
    const res = await apiClient.request<StudentProfile>('/students/profile', {
      method: 'POST',
      body: payload,
    });
    return res.data;
  },

  async getProfile(): Promise<StudentProfile> {
    const res = await apiClient.request<StudentProfile>('/students/profile', {
      method: 'GET',
    });
    return res.data;
  },

  async updateProfile(payload: UpdateStudentProfilePayload): Promise<StudentProfile> {
    const res = await apiClient.request<StudentProfile>('/students/profile', {
      method: 'PATCH',
      body: payload,
    });
    return res.data;
  },
};
