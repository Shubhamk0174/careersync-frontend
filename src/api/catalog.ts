import { apiClient } from './client';
import type {
  ActiveMembershipData,
  BookmarkEntityType,
  CareerNodeDetail,
  CareerNodeDetailsResponse,
  CareerNodeSummary,
  CareerRoleDetail,
  CompetitiveExamItem,
  DistrictItem,
  EducationProgramItem,
  ExplorationProgressItem,
  ExploreHomeData,
  GenderType,
  HigherEdFilters,
  InstitutionDetail,
  InstitutionEducationLevel,
  MembershipPlanItem,
  PaginatedInstitutions,
  ProgramChildrenResponse,
  RegionItem,
  RegionType,
  RoadmapWorkspaceData,
  StudentBookmarkItem,
} from './types';

function toQueryString(params: Record<string, string | number | boolean | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      sp.append(key, String(value));
    }
  }
  const str = sp.toString();
  return str ? `?${str}` : '';
}

export const exploreApi = {
  async getHome(): Promise<ExploreHomeData> {
    const res = await apiClient.request<ExploreHomeData>('/explore/home');
    return res.data;
  },

  async listBookmarks(entityType?: BookmarkEntityType): Promise<StudentBookmarkItem[]> {
    const res = await apiClient.request<StudentBookmarkItem[]>(
      `/students/bookmarks${toQueryString({ entityType })}`
    );
    return res.data;
  },

  async saveBookmark(payload: {
    entityType: BookmarkEntityType;
    entityId: string;
    note?: string | null;
  }): Promise<StudentBookmarkItem> {
    const res = await apiClient.request<StudentBookmarkItem>('/students/bookmarks', {
      method: 'POST',
      body: payload,
    });
    return res.data;
  },

  async removeBookmark(bookmarkId: string): Promise<void> {
    await apiClient.request(`/students/bookmarks/${bookmarkId}`, {
      method: 'DELETE',
    });
  },

  async getExplorationState(filter?: {
    stage?: string;
    pillarCode?: string;
  }): Promise<ExplorationProgressItem[]> {
    const res = await apiClient.request<ExplorationProgressItem[]>(
      `/students/exploration-state${toQueryString({
        stage: filter?.stage,
        pillarCode: filter?.pillarCode,
      })}`
    );
    return res.data;
  },

  async saveExplorationState(payload: {
    stageCode?: string;
    pillarCode: string;
    selectedPath: Record<string, unknown>;
    lastStep?: string | null;
  }): Promise<ExplorationProgressItem> {
    const res = await apiClient.request<ExplorationProgressItem>('/students/exploration-state', {
      method: 'PUT',
      body: payload,
    });
    return res.data;
  },
};

export const geoApi = {
  async listRegions(type?: RegionType): Promise<RegionItem[]> {
    const res = await apiClient.request<RegionItem[]>(`/geo/regions${toQueryString({ type })}`);
    return res.data;
  },

  async listDistricts(regionId: string): Promise<DistrictItem[]> {
    const res = await apiClient.request<DistrictItem[]>(`/geo/regions/${regionId}/districts`);
    return res.data;
  },
};

export interface InstitutionSearchParams {
  programId?: string;
  board?: string;
  gender?: GenderType;
  regionId?: string;
  districtId?: string;
  level?: InstitutionEducationLevel | 'ALL';
  q?: string;
  includeUnknownStream?: boolean;
  includeUnknownGender?: boolean;
  page?: number;
  limit?: number;
}

export const higherEdApi = {
  async getFilters(): Promise<HigherEdFilters> {
    const res = await apiClient.request<HigherEdFilters>('/higher-education/filters');
    return res.data;
  },

  async listPrograms(stage?: string): Promise<EducationProgramItem[]> {
    const res = await apiClient.request<EducationProgramItem[]>(
      `/higher-education/programs${toQueryString({ stage })}`
    );
    return res.data;
  },

  async listProgramChildren(programId: string, stage?: string): Promise<ProgramChildrenResponse> {
    const res = await apiClient.request<ProgramChildrenResponse>(
      `/higher-education/programs/${programId}/children${toQueryString({ stage })}`
    );
    return res.data;
  },

  async listInstitutions(params: InstitutionSearchParams): Promise<PaginatedInstitutions> {
    const res = await apiClient.request<PaginatedInstitutions>(
      `/higher-education/institutions${toQueryString({
        programId: params.programId,
        board: params.board,
        gender: params.gender,
        regionId: params.regionId,
        districtId: params.districtId,
        level: params.level,
        q: params.q,
        includeUnknownStream: params.includeUnknownStream,
        includeUnknownGender: params.includeUnknownGender,
        page: params.page ?? 1,
        limit: params.limit ?? 20,
      })}`
    );
    return res.data;
  },

  async getInstitutionById(id: string): Promise<InstitutionDetail> {
    const res = await apiClient.request<InstitutionDetail>(`/higher-education/institutions/${id}`);
    return res.data;
  },
};

export const careersApi = {
  async listRootNodes(stage?: string): Promise<CareerNodeSummary[]> {
    const res = await apiClient.request<CareerNodeSummary[]>(
      `/careers/nodes${toQueryString({ stage })}`
    );
    return res.data;
  },

  async getNodeBySlug(slug: string, stage?: string): Promise<CareerNodeDetail> {
    const res = await apiClient.request<CareerNodeDetail>(
      `/careers/nodes/${encodeURIComponent(slug)}${toQueryString({ stage })}`
    );
    return res.data;
  },

  async getNodeDetails(slug: string, stage?: string): Promise<CareerNodeDetailsResponse> {
    const res = await apiClient.request<CareerNodeDetailsResponse>(
      `/careers/nodes/${encodeURIComponent(slug)}/details${toQueryString({ stage })}`
    );
    return res.data;
  },

  async getRoleBySlug(slug: string): Promise<CareerRoleDetail> {
    const res = await apiClient.request<CareerRoleDetail>(
      `/careers/roles/${encodeURIComponent(slug)}`
    );
    return res.data;
  },

  async listExams(params?: { q?: string; minEntryStage?: string }): Promise<CompetitiveExamItem[]> {
    const res = await apiClient.request<CompetitiveExamItem[]>(
      `/careers/exams${toQueryString({
        q: params?.q,
        minEntryStage: params?.minEntryStage,
      })}`
    );
    return res.data;
  },
};

export const membershipsApi = {
  async listPlans(stage?: string): Promise<MembershipPlanItem[]> {
    const res = await apiClient.request<MembershipPlanItem[]>(
      `/memberships/plans${toQueryString({ stage })}`
    );
    return res.data;
  },

  async getMyMembership(): Promise<ActiveMembershipData> {
    const res = await apiClient.request<ActiveMembershipData>('/memberships/me');
    return res.data;
  },

  async getMyRoadmap(): Promise<RoadmapWorkspaceData> {
    const res = await apiClient.request<RoadmapWorkspaceData>('/roadmaps/me');
    return res.data;
  },
};
