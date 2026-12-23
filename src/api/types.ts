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
  data?: unknown;
}

// ============================================================
// Exploration Hub, Geography, Higher Education, Careers & Plans
// ============================================================

export type RegionType = 'STATE' | 'UNION_TERRITORY';
export type GenderType = 'BOYS' | 'GIRLS' | 'CO_ED' | 'UNKNOWN';
export type InstitutionEducationLevel =
  | 'MIDDLE'
  | 'SECONDARY'
  | 'SENIOR_SECONDARY'
  | 'DIPLOMA'
  | 'UNDERGRADUATE'
  | 'VOCATIONAL'
  | 'UNKNOWN';
export type StreamDataStatus = 'CONFIRMED' | 'UNKNOWN';
export type MembershipTier = 'FREE' | 'SILVER' | 'GOLD' | 'DIAMOND';
export type BillingInterval = 'NONE' | 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'ONE_TIME';
export type BookmarkEntityType = 'PROGRAM' | 'INSTITUTION' | 'CAREER_NODE' | 'CAREER_ROLE' | 'EXAM';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ExplorationPillar {
  code: 'HIGHER_EDUCATION' | 'CAREER_OPTIONS' | 'PERSONAL_ROADMAP' | string;
  title: string;
  subtitle: string;
  isPaid: boolean;
  minPlanTier: MembershipTier | null;
  isLocked: boolean;
  sortOrder: number;
  metadata: Record<string, unknown> | null;
}

export interface ExploreHomeData {
  stageCode: string | null;
  classLevel: number | null;
  activeTier: MembershipTier;
  pillars: ExplorationPillar[];
}

export interface RegionItem {
  id: string;
  code: string;
  slug: string;
  name: string;
  regionType: RegionType;
}

export interface DistrictItem {
  id: string;
  regionId: string;
  slug: string;
  name: string;
}

export interface EducationProgramItem {
  id: string;
  parentId: string | null;
  slug: string;
  name: string;
  nodeType: 'CATEGORY' | 'COURSE' | 'STREAM' | 'TRADE';
  entryStageCodes: string[];
  durationLabel: string | null;
  durationMinMonths: number | null;
  durationMaxMonths: number | null;
  description: string | null;
  sortOrder: number;
  hasChildren: boolean;
  childCount: number;
  hasInstitutions: boolean;
  institutionCount: number;
  streamDataVerified: boolean;
}

export interface ProgramChildrenResponse {
  parent: { id: string; slug: string; name: string };
  children: EducationProgramItem[];
}

export interface HigherEdFilters {
  streams: { code: string; label: string }[];
  genders: { code: GenderType; label: string }[];
  boards: {
    id: string;
    code: string;
    name: string;
    shortName: string;
    institutionCount: number;
    seniorSecondaryCount: number;
  }[];
  educationLevels: { code: InstitutionEducationLevel | 'ALL'; label: string }[];
}

export interface InstitutionSummary {
  id: string;
  institutionType: string;
  boardCode: string;
  boardName: string;
  externalId: string;
  schoolCode: string | null;
  name: string;
  educationLevel: InstitutionEducationLevel;
  genderType: GenderType;
  streamDataStatus: StreamDataStatus;
  regionId: string;
  regionName: string;
  districtId: string | null;
  districtName: string | null;
  rawDistrictName: string | null;
  websiteUrl: string | null;
}

export interface InstitutionDetail extends InstitutionSummary {
  address: string | null;
  principalName: string | null;
  sourceUrl: string | null;
  programs: { id: string; slug: string; name: string; isVerified: boolean }[];
  metadata: Record<string, unknown> | null;
}

export interface PaginatedInstitutions {
  items: InstitutionSummary[];
  pagination: PaginationMeta;
  appliedFilters: {
    level: InstitutionEducationLevel | 'ALL';
    boardCode: string | null;
    programId: string | null;
    gender: GenderType | null;
    regionId: string | null;
    districtId: string | null;
    q: string | null;
    includeUnknownStream: boolean;
    includeUnknownGender: boolean;
  };
}

export interface StageGuidance {
  stageCode: string;
  summaryOverride: string | null;
  nextStepHint: string | null;
  recommendedProgramIds: string[];
  isHighlighted: boolean;
}

export interface CareerNodeSummary {
  id: string;
  parentId: string | null;
  slug: string;
  name: string;
  depth: number;
  nodeType: 'SECTOR' | 'TRACK' | 'SUB_TRACK' | 'SPECIALIZATION';
  description: string | null;
  sortOrder: number;
  hasChildren: boolean;
  childCount: number;
  roleCount: number;
  hasDetails: boolean;
  stageGuidance: StageGuidance | null;
}

export interface CareerBreadcrumb {
  id: string;
  slug: string;
  name: string;
  depth: number;
}

export interface CareerBranchGuide {
  type: string;
  branch: string;
  items: string;
}

export interface CareerNodeDetail extends CareerNodeSummary {
  breadcrumbs: CareerBreadcrumb[];
  children: CareerNodeSummary[];
  branchGuides: CareerBranchGuide[];
}

export interface CompetitiveExamItem {
  id: string;
  slug: string;
  name: string;
  shortName: string | null;
  conductingBody: string;
  minEntryStageCode: string | null;
  postsSummary: string | null;
  indicativeBasicPayInr: number | null;
  payDisplayText: string | null;
  eligibleBranches: string[];
  eligibilitySummary: string | null;
}

export interface CareerRoleSummary {
  id: string;
  slug: string;
  title: string;
  shortCode: string | null;
  sectorType: string;
  serviceGroup: string | null;
  minQualificationStageCode: string | null;
  summary: string | null;
  typicalQualification: string | null;
  researchDomain: string | null;
  engineeringBranches: string[];
  recruitingOrg: string | null;
  groupLabel: string | null;
  exams: { id: string; slug: string; name: string; shortName: string | null }[];
}

export interface CareerRoleDetail extends Omit<CareerRoleSummary, 'groupLabel'> {
  relatedNodes: { id: string; slug: string; name: string; groupLabel: string | null }[];
  exams: CompetitiveExamItem[];
}

export interface CareerNodeDetailsResponse {
  node: { id: string; slug: string; name: string };
  groups: { label: string; roles: CareerRoleSummary[] }[];
  exams: CompetitiveExamItem[];
  totalRoles: number;
}

export interface PlanFeatureItem {
  featureKey: string;
  label: string;
  isIncluded: boolean;
  limitValue: number | null;
}

export interface MembershipPlanItem {
  id: string;
  tier: MembershipTier;
  name: string;
  tagline: string;
  priceInrPaise: number;
  priceInr: number;
  currency: string;
  billingInterval: BillingInterval;
  unlocksPersonalRoadmap: boolean;
  isRecommended: boolean;
  pricingFinalized: boolean;
  isCurrentPlan: boolean;
  features: PlanFeatureItem[];
}

export interface ActiveMembershipData {
  tier: MembershipTier;
  planName: string;
  status: string;
  unlocksPersonalRoadmap: boolean;
  startsAt: string | null;
  expiresAt: string | null;
}

export interface RoadmapUpgradePayload {
  currentTier: MembershipTier;
  requiredTier: MembershipTier;
  plansUrl: string;
  plans: MembershipPlanItem[];
}

export interface RoadmapWorkspaceData {
  unlocked: true;
  tier: MembershipTier;
  stageCode: string | null;
  status: 'COMING_SOON';
  message: string;
}

export interface StudentBookmarkItem {
  id: string;
  entityType: BookmarkEntityType;
  entityId: string;
  note: string | null;
  createdAt: string;
}

export interface ExplorationProgressItem {
  id: string;
  stageCode: string;
  pillarCode: string;
  selectedPath: Record<string, unknown>;
  lastStep: string | null;
  updatedAt: string;
}
