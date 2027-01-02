// 브라우저에서 서버의 API를 부르는 함수 모음. 화면 코드는 fetch를 직접 쓰지 않고 이 함수만 쓴다.
// 성공하면 null, 실패하면 사용자에게 보여 줄 오류 문구를 돌려준다.
import type { Category, FieldName } from "@/lib/activity-rules";
import type { DocType, Language } from "@/lib/document-rules";
import type { CheerKind } from "@/lib/forest-rules";
import type { ExportFormat } from "@/lib/export/blocks";
import type { ApplicationInput, PlanKind } from "@/lib/plan-rules";
import type { Contact, Profile } from "@/lib/profile-rules";
import type { DecorationId } from "@/lib/tree-rules";

type Method = "POST" | "PUT" | "PATCH" | "DELETE";

async function request(method: Method, url: string, body?: unknown) {
  try {
    const response = await fetch(url, {
      method,
      // 파일을 보낼 때는 브라우저가 알맞은 형식을 스스로 정한다.
      ...(body instanceof FormData
        ? { body }
        : {
            headers: { "Content-Type": "application/json" },
            body: body === undefined ? undefined : JSON.stringify(body),
          }),
    });
    const data = await response.json().catch(() => null);
    if (response.ok) return { error: null, data };
    return { error: typeof data?.error === "string" ? data.error : "처리하지 못했습니다.", data };
  } catch {
    return { error: "서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.", data: null };
  }
}

const send = async (method: Method, url: string, body?: unknown): Promise<string | null> =>
  (await request(method, url, body)).error;

export type ActivityInput = {
  title: string;
  periodStart: string | null;
  periodEnd: string | null;
  ongoing: boolean;
  skills: string[];
  fields: { field: FieldName; value: string }[];
};

export type ActivityEdit = Omit<ActivityInput, "fields"> & {
  category: Category | null;
  fields: { id: string | null; field: FieldName; value: string }[];
  removedFieldIds: string[];
};

export type DocRequest = {
  type: DocType;
  language: Language;
  targetJob: string;
  company: string | null;
  posting: string | null;
};
export type CompanyRequest = { company: string; targetJob: string; posting: string | null };

function fileForm(file: File, values: Record<string, string> = {}) {
  const form = new FormData();
  for (const [name, value] of Object.entries(values)) form.set(name, value);
  form.set("file", file);
  return form;
}

export const api = {
  // 일기를 저장한다. 저장하면 서버가 분석도 시작한다.
  createDiary: async (content: string): Promise<{ error: string } | { error: null; id: string }> => {
    const { error, data } = await request("POST", "/api/diaries", { content });
    return error === null ? { error, id: String(data?.diary?.id ?? "") } : { error };
  },
  updateDiary: (id: string, content: string) => send("PATCH", `/api/diaries/${id}`, { content }),
  deleteDiary: (id: string) => send("DELETE", `/api/diaries/${id}`),
  // 분석에 실패했거나 일기를 고친 뒤 다시 분석한다.
  analyzeDiary: (id: string) => send("POST", `/api/diaries/${id}/analysis`),
  collectActivity: (proposalId: string, activity: ActivityInput) =>
    send("POST", `/api/proposals/${proposalId}`, activity),
  collectStory: (proposalId: string, value: string) =>
    send("POST", `/api/proposals/${proposalId}`, { value }),
  dismissProposal: (proposalId: string) => send("DELETE", `/api/proposals/${proposalId}`),

  // 올린 파일에서 찾은 인적 사항을 내 정보에 더한다.
  collectProfile: (proposalId: string) => send("POST", `/api/proposals/${proposalId}`),

  // 활동을 찾을 파일을 올린다.
  uploadFile: (file: File) => send("POST", "/api/uploads", fileForm(file)),
  retryUpload: (id: string) => send("POST", `/api/uploads/${id}`),
  deleteUpload: (id: string) => send("DELETE", `/api/uploads/${id}`),
  addAttachment: (diaryId: string, file: File) =>
    send("POST", `/api/diaries/${diaryId}/attachments`, fileForm(file)),
  deleteAttachment: (id: string) => send("DELETE", `/api/attachments/${id}`),
  // 특성을 정하지 못한 활동을 다시 정한다.
  refreshTraits: () => send("POST", "/api/traits"),

  // 문서를 만들기 시작한다. 회사를 정하지 않았으면 company는 null이다.
  createDoc: async (doc: DocRequest): Promise<{ error: string } | { error: null; id: string }> => {
    const { error, data } = await request("POST", "/api/documents", doc);
    return error === null ? { error, id: data.id } : { error };
  },
  // 여러 기업의 문서를 한꺼번에 만든다.
  createDocs: (type: DocType, language: Language, companies: CompanyRequest[]) =>
    send("POST", "/api/documents/batch", { type, language, companies }),
  // 고친 활동에 맞춰 새 글을 쓰고, 항목마다 반영하거나 그대로 둔다.
  syncDoc: (id: string) => send("POST", `/api/documents/${id}/sync`),
  applyDraft: (itemId: string) => send("POST", `/api/document-items/${itemId}/draft`),
  dismissDraft: (itemId: string) => send("DELETE", `/api/document-items/${itemId}/draft`),
  setKeywords: (id: string, keywords: string[]) =>
    send("PATCH", `/api/documents/${id}`, { keywords }),
  // 답변을 보내고 글쓰기를 시작한다. 빈 답은 건너뛴 질문이다.
  answerDoc: (id: string, answers: { id: string; answer: string }[]) =>
    send("POST", `/api/documents/${id}/answers`, { answers }),
  retryDoc: (id: string) => send("POST", `/api/documents/${id}/retry`),
  deleteDoc: (id: string) => send("DELETE", `/api/documents/${id}`),
  // 항목의 글을 직접 고친다. null이면 AI가 쓴 글로 되돌린다.
  updateDocItem: (itemId: string, content: string | null) =>
    send("PATCH", `/api/document-items/${itemId}`, { content }),
  // 항목 하나를 다시 쓴다. activityId를 보내면 대표 활동을 그 활동으로 바꾼다.
  rewriteDocItem: (itemId: string, activityId: string | null) =>
    send("POST", `/api/document-items/${itemId}/rewrite`, { activityId }),

  // 가지고 있는 지원서 양식을 올려 내용을 채운다.
  createForm: (file: File, targetJob: string, company: string) =>
    send("POST", "/api/forms", fileForm(file, { targetJob, company })),
  retryForm: (id: string) => send("POST", `/api/forms/${id}/retry`),
  saveForm: (id: string, fields: { id: string; value: string }[]) =>
    send("PATCH", `/api/forms/${id}`, { fields }),
  deleteForm: (id: string) => send("DELETE", `/api/forms/${id}`),

  // 활동을 직접 추가하고, 고치고, 지운다.
  createActivity: (activity: ActivityEdit) => send("POST", "/api/activities", activity),
  updateActivity: (id: string, activity: ActivityEdit) =>
    send("PATCH", `/api/activities/${id}`, activity),
  deleteActivity: (id: string) => send("DELETE", `/api/activities/${id}`),

  // 친구와 그룹
  addFriend: (code: string) => send("POST", "/api/friends", { code }),
  removeFriend: (id: string) => send("DELETE", `/api/friends/${id}`),
  // 빈 별칭을 보내면 별칭을 지운다.
  setAlias: (id: string, alias: string) => send("PUT", `/api/trees/${id}/alias`, { alias }),
  cheer: (id: string, kind: CheerKind) => send("POST", `/api/trees/${id}/cheers`, { kind }),
  createGroup: (name: string) => send("POST", "/api/groups", { name }),
  joinGroup: (code: string) => send("POST", "/api/groups/join", { code }),
  leaveGroup: (id: string) => send("DELETE", `/api/groups/${id}`),
  addGroupGoal: (groupId: string, title: string, date: string | null) =>
    send("POST", `/api/groups/${groupId}/goals`, { title, date }),
  deleteGroupGoal: (id: string) => send("DELETE", `/api/group-goals/${id}`),
  saveSettings: (settings: {
    shapePrivate?: boolean;
    treeCount?: number;
    decorations?: DecorationId[];
  }) => send("PATCH", "/api/settings", settings),

  // 계획, 지원 관리, 추천
  addPlan: (kind: PlanKind, title: string, date: string) =>
    send("POST", "/api/plans", { kind, title, date }),
  setPlanDone: (id: string, done: boolean) => send("PATCH", `/api/plans/${id}`, { done }),
  deletePlan: (id: string) => send("DELETE", `/api/plans/${id}`),
  addApplication: (application: ApplicationInput) =>
    send("POST", "/api/applications", application),
  updateApplication: (id: string, application: ApplicationInput) =>
    send("PUT", `/api/applications/${id}`, application),
  deleteApplication: (id: string) => send("DELETE", `/api/applications/${id}`),
  recommend: (prompt: string) => send("POST", "/api/recommendations", { prompt }),

  // 전화번호 인증을 마친 뒤 로그인한다. 성공하면 next에 다음 화면의 주소가 있다.
  loginWithPhone: async (idToken: string): Promise<{ error: string | null; next: string }> => {
    const { error, data } = await request("POST", "/api/auth/phone", { idToken });
    return { error, next: typeof data?.next === "string" ? data.next : "/" };
  },
  loginWithPassword: (id: string, password: string) =>
    send("POST", "/api/auth/password", { id, password }),
  // 아이디와 비밀번호를 정한다. 성공하면 next에 다음 화면의 주소가 있다.
  registerPassword: async (id: string, password: string): Promise<{ error: string | null; next: string }> => {
    const { error, data } = await request("POST", "/api/auth/password/signup", { id, password });
    return { error, next: typeof data?.next === "string" ? data.next : "/" };
  },
  loginForDev: () => send("POST", "/api/auth/dev"),
  startAsGuest: () => send("POST", "/api/auth/guest", { agreed: true }),
  // 예시 이름과 연락처를 함께 돌려준다.
  startAsDemo: async (): Promise<{ error: string | null; contact: Contact | null }> => {
    const { error, data } = await request("POST", "/api/auth/demo", { agreed: true });
    return { error, contact: data?.contact ?? null };
  },
  signUp: () => send("POST", "/api/auth/signup", { agreed: true }),
  logout: () => send("POST", "/api/auth/logout"),
  deleteAccount: () => send("DELETE", "/api/auth/account"),

  // 내 정보 전체를 보낸 내용으로 바꾼다.
  saveProfile: (profile: Profile) => send("PUT", "/api/profile", profile),
};

// 이름과 연락처를 담아 파일을 요청하고, 받은 파일을 저장한다.
export async function downloadFile(url: string, contact: Contact): Promise<string | null> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(contact),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      return typeof data?.error === "string" ? data.error : "파일을 만들지 못했습니다.";
    }
    const name = /filename\*=UTF-8''([^;]+)/i.exec(response.headers.get("Content-Disposition") ?? "");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await response.blob());
    link.download = name ? decodeURIComponent(name[1]) : "초록";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    return null;
  } catch {
    return "서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.";
  }
}

// 파일의 주소
export const docFileUrl = (id: string, format: ExportFormat) =>
  `/api/documents/${id}/file?format=${format}`;
export const exportUrl = (format: ExportFormat) => `/api/export?format=${format}`;
