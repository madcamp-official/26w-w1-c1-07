# PostgreSQL 테이블과 제약 조건

[README의 관계도와 설계 메모](../README.md#db-스키마) · [마이그레이션](../db/migrations) · [적용 스크립트](../scripts/migrate.mjs)

PostgreSQL 마이그레이션 001부터 019까지를 기준으로 한 public 스키마다. 33개 테이블에 열 229개, 기본키 33개, 외래키 39개, 고유 제약 8개, CHECK 제약 44개가 있다. 제약이 자동 생성한 인덱스 외의 인덱스 17개도 기재했다.

**표 읽는 법**  필수는 NOT NULL, 선택은 NULL 허용이다. 기본값의 —는 명시한 기본식이 없다는 뜻이다. 복합키의 열 순서와 외래키 삭제 규칙은 각 표 아래에 표시했다. 시간 형식은 PostgreSQL 표기를 따른다.

- 계정과 프로필 · [users](#users) · [user_logins](#user_logins) · [pending_signups](#pending_signups) · [sessions](#sessions) · [profiles](#profiles) · [profile_entries](#profile_entries)
- 일기와 활동 수집 · [diaries](#diaries) · [record_days](#record_days) · [diary_attachments](#diary_attachments) · [analyses](#analyses) · [uploads](#uploads) · [proposals](#proposals) · [activities](#activities) · [activity_fields](#activity_fields) · [stories](#stories)
- 문서와 외부 양식 · [documents](#documents) · [document_items](#document_items) · [document_questions](#document_questions) · [document_sentences](#document_sentences) · [forms](#forms) · [form_fields](#form_fields)
- 친구와 그룹 · [friends](#friends) · [tree_aliases](#tree_aliases) · [groups](#groups) · [group_members](#group_members) · [group_goals](#group_goals) · [cheers](#cheers)
- 계획과 지원 · [plans](#plans) · [applications](#applications) · [recommendations](#recommendations)
- 운영 기록 · [ai_runs](#ai_runs) · [ai_daily_spend](#ai_daily_spend) · [schema_migrations](#schema_migrations)

## 계정과 프로필

### users

익명 이름, 동의 시각·버전, 친구 코드, 나무 설정과 게스트 사용량

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `nickname` | `text` | 필수 | — | — |
| `created_at` | `timestamp with time zone` | 필수 | `now()` | — |
| `agreed_at` | `timestamp with time zone` | 선택 | — | — |
| `terms_version` | `text` | 선택 | — | — |
| `friend_code` | `text` | 필수 | `new_code()` | UNIQUE |
| `shape_private` | `boolean` | 필수 | `false` | — |
| `tree_count` | `integer` | 필수 | `12` | — |
| `decorations` | `text[]` | 필수 | `'{}'::text[]` | — |
| `guest_others` | `integer` | 필수 | `0` | — |
| `guest_diaries` | `integer` | 필수 | `0` | — |
| `guest_documents` | `integer` | 필수 | `0` | — |

~~~sql
PRIMARY KEY (id)
UNIQUE (friend_code)
CHECK (((tree_count >= 1) AND (tree_count <= 30)))
~~~

### user_logins

계정별 로그인 수단과 식별값 해시. 동일 수단은 계정당 한 번만 연결

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `provider` | `text` | 필수 | — | PK, UNIQUE |
| `login_hash` | `text` | 필수 | — | PK |
| `user_id` | `bigint` | 필수 | — | FK, UNIQUE |
| `created_at` | `timestamp with time zone` | 필수 | `now()` | — |

~~~sql
PRIMARY KEY (provider, login_hash)
UNIQUE (user_id, provider)
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
CHECK ((login_hash ~ '^[0-9a-f]{64}$'::text))
CHECK ((provider = ANY (ARRAY['kakao'::text, 'phone'::text])))
~~~

### pending_signups

본인 확인 후 동의 대기 중인 가입 토큰과 만료 시각

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `token_hash` | `text` | 필수 | — | PK |
| `provider` | `text` | 필수 | — | — |
| `login_hash` | `text` | 필수 | — | — |
| `expires_at` | `timestamp with time zone` | 필수 | — | — |

~~~sql
PRIMARY KEY (token_hash)
CHECK ((login_hash ~ '^[0-9a-f]{64}$'::text))
~~~

### sessions

로그인 토큰 해시, 사용자, 만료 시각

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `token_hash` | `text` | 필수 | — | PK |
| `user_id` | `bigint` | 필수 | — | FK |
| `expires_at` | `timestamp with time zone` | 필수 | — | — |

~~~sql
PRIMARY KEY (token_hash)
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
CREATE INDEX sessions_user_id_idx ON public.sessions USING btree (user_id)
~~~

### profiles

사용자별 희망 직무

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `user_id` | `bigint` | 필수 | — | FK, PK |
| `target_job` | `text` | 필수 | `''::text` | — |
| `updated_at` | `timestamp with time zone` | 필수 | `now()` | — |

~~~sql
PRIMARY KEY (user_id)
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
~~~

### profile_entries

학력·경력·자격·어학·수상 항목과 표시 순서

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `user_id` | `bigint` | 필수 | — | FK, UNIQUE |
| `kind` | `text` | 필수 | — | — |
| `position` | `integer` | 필수 | — | UNIQUE |
| `title` | `text` | 필수 | — | — |
| `detail` | `text` | 필수 | `''::text` | — |
| `period_start` | `text` | 선택 | — | — |
| `period_end` | `text` | 선택 | — | — |

~~~sql
PRIMARY KEY (id)
UNIQUE (user_id, "position")
FOREIGN KEY (user_id) REFERENCES profiles(user_id) ON DELETE CASCADE
CHECK ((kind = ANY (ARRAY['education'::text, 'career'::text, 'certificate'::text, 'language'::text, 'award'::text])))
CHECK ((period_end ~ '^\d{4}(-\d{2}(-\d{2})?)?$'::text))
CHECK ((period_start ~ '^\d{4}(-\d{2}(-\d{2})?)?$'::text))
CHECK ((title ~ '\S'::text))
~~~

## 일기와 활동 수집

### diaries

일기 본문과 작성·수정 시각

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `user_id` | `bigint` | 필수 | — | FK |
| `content` | `text` | 필수 | — | — |
| `created_at` | `timestamp with time zone` | 필수 | `now()` | — |
| `updated_at` | `timestamp with time zone` | 필수 | `now()` | — |

~~~sql
PRIMARY KEY (id)
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
CHECK (((content ~ '\S'::text) AND (char_length(content) <= 10000)))
CREATE INDEX diaries_user_latest_idx ON public.diaries USING btree (user_id, created_at DESC, id DESC)
~~~

### record_days

성장 계산용 작성일. 사용자와 기준일이 같은 행은 한 번만 저장

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `user_id` | `bigint` | 필수 | — | FK, PK |
| `day` | `date` | 필수 | — | PK |

~~~sql
PRIMARY KEY (user_id, day)
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
~~~

### diary_attachments

일기별 첨부 이름·형식·원본 바이트

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `diary_id` | `bigint` | 필수 | — | FK |
| `name` | `text` | 필수 | — | — |
| `format` | `text` | 필수 | — | — |
| `data` | `bytea` | 필수 | — | — |
| `created_at` | `timestamp with time zone` | 필수 | `now()` | — |

~~~sql
PRIMARY KEY (id)
FOREIGN KEY (diary_id) REFERENCES diaries(id) ON DELETE CASCADE
CREATE INDEX diary_attachments_diary_idx ON public.diary_attachments USING btree (diary_id, id)
~~~

### analyses

일기별 분석 상태, 실행 식별자, 비교용 본문

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `diary_id` | `bigint` | 필수 | — | FK, PK |
| `status` | `text` | 필수 | — | — |
| `run_id` | `uuid` | 필수 | — | — |
| `started_at` | `timestamp with time zone` | 필수 | `now()` | — |
| `content` | `text` | 선택 | — | — |

~~~sql
PRIMARY KEY (diary_id)
FOREIGN KEY (diary_id) REFERENCES diaries(id) ON DELETE CASCADE
CHECK ((status = ANY (ARRAY['running'::text, 'done'::text, 'failed'::text, 'stale'::text])))
~~~

### uploads

파일 분석 상태와 분석 중 필요한 원본

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `user_id` | `bigint` | 필수 | — | FK |
| `name` | `text` | 필수 | — | — |
| `format` | `text` | 필수 | — | — |
| `data` | `bytea` | 선택 | — | — |
| `status` | `text` | 필수 | — | — |
| `message` | `text` | 선택 | — | — |
| `run_id` | `uuid` | 필수 | — | — |
| `started_at` | `timestamp with time zone` | 필수 | `now()` | — |
| `created_at` | `timestamp with time zone` | 필수 | `now()` | — |

~~~sql
PRIMARY KEY (id)
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
CHECK ((status = ANY (ARRAY['running'::text, 'done'::text, 'failed'::text])))
CREATE INDEX uploads_user_idx ON public.uploads USING btree (user_id, created_at DESC)
~~~

### proposals

일기 또는 파일에서 추출한 제안, 수집 상태, 연결된 활동·이야기

수집했거나 넘긴 제안은 `proposals.data`에서 원문을 지우고 제목과 근거 문장(항목별 근거 포함)의 SHA-256 값만 `marks` 배열에 남긴다. 같은 제안을 다시 표시하지 않기 위한 값이다. [018 마이그레이션](../db/migrations/018_forget_handled_proposals.sql) · [처리 규칙](../lib/proposal-marks.ts)

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `diary_id` | `bigint` | 선택 | — | FK |
| `kind` | `text` | 필수 | — | — |
| `data` | `jsonb` | 필수 | — | — |
| `status` | `text` | 필수 | `'pending'::text` | — |
| `created_at` | `timestamp with time zone` | 필수 | `now()` | — |
| `upload_id` | `bigint` | 선택 | — | FK |
| `activity_id` | `bigint` | 선택 | — | FK |
| `story_id` | `bigint` | 선택 | — | FK |

~~~sql
PRIMARY KEY (id)
FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE SET NULL
FOREIGN KEY (diary_id) REFERENCES diaries(id) ON DELETE CASCADE
FOREIGN KEY (story_id) REFERENCES stories(id) ON DELETE SET NULL
FOREIGN KEY (upload_id) REFERENCES uploads(id) ON DELETE CASCADE
CHECK ((num_nonnulls(diary_id, upload_id) = 1))
CHECK ((kind = ANY (ARRAY['activity'::text, 'story'::text, 'profile'::text])))
CHECK ((status = ANY (ARRAY['pending'::text, 'collected'::text, 'dismissed'::text])))
CREATE INDEX proposals_diary_idx ON public.proposals USING btree (diary_id, id)
CREATE INDEX proposals_upload_idx ON public.proposals USING btree (upload_id, id)
~~~

### activities

활동명·기간·기술·분류·특성·직무 적합성 및 철회 시각

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `user_id` | `bigint` | 필수 | — | FK |
| `diary_id` | `bigint` | 선택 | — | FK |
| `title` | `text` | 필수 | — | — |
| `period_start` | `text` | 선택 | — | — |
| `period_end` | `text` | 선택 | — | — |
| `ongoing` | `boolean` | 필수 | `false` | — |
| `skills` | `text[]` | 필수 | `'{}'::text[]` | — |
| `traits` | `text[]` | 필수 | `'{}'::text[]` | — |
| `created_at` | `timestamp with time zone` | 필수 | `now()` | — |
| `updated_at` | `timestamp with time zone` | 필수 | `now()` | — |
| `category` | `text` | 선택 | — | — |
| `job_fit` | `boolean` | 선택 | — | — |
| `job_fit_for` | `text` | 선택 | — | — |
| `traits_at` | `timestamp with time zone` | 선택 | — | — |
| `traits_run` | `timestamp with time zone` | 선택 | — | — |
| `withdrawn_at` | `timestamp with time zone` | 선택 | — | — |

~~~sql
PRIMARY KEY (id)
FOREIGN KEY (diary_id) REFERENCES diaries(id) ON DELETE CASCADE
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
CHECK ((period_end ~ '^\d{4}(-\d{2}(-\d{2})?)?$'::text))
CHECK ((period_start ~ '^\d{4}(-\d{2}(-\d{2})?)?$'::text))
CHECK ((title ~ '\S'::text))
CREATE INDEX activities_diary_idx ON public.activities USING btree (diary_id)
CREATE INDEX activities_user_idx ON public.activities USING btree (user_id, created_at DESC, id DESC)
~~~

### activity_fields

역할·상황·이유·한 일·어려움·결과·수상·배운 점과 출처

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `activity_id` | `bigint` | 필수 | — | FK, UNIQUE |
| `field` | `text` | 필수 | — | — |
| `position` | `integer` | 필수 | — | UNIQUE |
| `value` | `text` | 필수 | — | — |
| `quote` | `text` | 선택 | — | — |
| `source` | `text` | 필수 | — | — |

~~~sql
PRIMARY KEY (id)
UNIQUE (activity_id, "position")
FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE
CHECK ((field = ANY (ARRAY['role'::text, 'situation'::text, 'reason'::text, 'action'::text, 'difficulty'::text, 'result'::text, 'award'::text, 'learned'::text])))
CHECK ((source = ANY (ARRAY['diary'::text, 'file'::text, 'answer'::text, 'manual'::text])))
CHECK ((value ~ '\S'::text))
~~~

### stories

가치관·성격·계기·직무 관심에 해당하는 이야기와 인용 근거

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `user_id` | `bigint` | 필수 | — | FK |
| `diary_id` | `bigint` | 선택 | — | FK |
| `type` | `text` | 필수 | — | — |
| `value` | `text` | 필수 | — | — |
| `quote` | `text` | 선택 | — | — |
| `source` | `text` | 필수 | — | — |
| `created_at` | `timestamp with time zone` | 필수 | `now()` | — |

~~~sql
PRIMARY KEY (id)
FOREIGN KEY (diary_id) REFERENCES diaries(id) ON DELETE CASCADE
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
CHECK ((source = ANY (ARRAY['diary'::text, 'file'::text, 'answer'::text, 'manual'::text])))
CHECK ((type = ANY (ARRAY['가치관'::text, '성격'::text, '계기'::text, '직무 관심'::text])))
CHECK ((value ~ '\S'::text))
CREATE INDEX stories_diary_idx ON public.stories USING btree (diary_id)
CREATE INDEX stories_user_idx ON public.stories USING btree (user_id, created_at DESC, id DESC)
~~~

## 문서와 외부 양식

### documents

문서 유형, 언어, 대상 직무·기업, 작성 상태와 공고

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `user_id` | `bigint` | 필수 | — | FK |
| `target_job` | `text` | 필수 | — | — |
| `company` | `text` | 선택 | — | — |
| `status` | `text` | 필수 | — | — |
| `run_id` | `uuid` | 필수 | — | — |
| `started_at` | `timestamp with time zone` | 필수 | `now()` | — |
| `created_at` | `timestamp with time zone` | 필수 | `now()` | — |
| `type` | `text` | 필수 | — | — |
| `notice` | `text` | 선택 | — | — |
| `language` | `text` | 필수 | `'ko'::text` | — |
| `posting` | `text` | 선택 | — | — |
| `skip_questions` | `boolean` | 필수 | `false` | — |
| `keywords` | `text[]` | 필수 | `'{}'::text[]` | — |
| `translations` | `jsonb` | 필수 | `'{}'::jsonb` | — |

~~~sql
PRIMARY KEY (id)
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
CHECK ((language = ANY (ARRAY['ko'::text, 'en'::text])))
CHECK ((type = ANY (ARRAY['resume'::text, 'portfolio'::text, 'essay'::text])))
CHECK ((status = ANY (ARRAY['planning'::text, 'asking'::text, 'writing'::text, 'done'::text, 'failed'::text])))
CHECK ((target_job ~ '\S'::text))
CREATE INDEX documents_user_idx ON public.documents USING btree (user_id, created_at DESC, id DESC)
~~~

### document_items

문서 항목, 글자 수 제한, 근거, 본문, 작성 시각과 수정 초안

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `document_id` | `bigint` | 필수 | — | FK, UNIQUE |
| `position` | `integer` | 필수 | — | UNIQUE |
| `title` | `text` | 필수 | — | — |
| `guide` | `text` | 필수 | — | — |
| `char_limit` | `integer` | 필수 | — | — |
| `refs` | `text[]` | 선택 | — | — |
| `focus` | `text` | 선택 | — | — |
| `content` | `text` | 선택 | — | — |
| `kind` | `text` | 필수 | — | — |
| `activity_id` | `bigint` | 선택 | — | FK |
| `written_at` | `timestamp with time zone` | 선택 | — | — |
| `draft` | `jsonb` | 선택 | — | — |

~~~sql
PRIMARY KEY (id)
UNIQUE (document_id, "position")
FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE SET NULL
FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
CHECK ((kind = ANY (ARRAY['essay'::text, 'intro'::text, 'strength'::text, 'activity'::text, 'career'::text, 'experience'::text])))
CHECK ((char_limit > 0))
~~~

### document_questions

항목별 보충 질문, 답변과 활동 연결

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `document_item_id` | `bigint` | 필수 | — | FK |
| `position` | `integer` | 필수 | — | — |
| `question` | `text` | 필수 | — | — |
| `activity_id` | `bigint` | 선택 | — | FK |
| `field` | `text` | 선택 | — | — |
| `story_type` | `text` | 선택 | — | — |
| `answer` | `text` | 선택 | — | — |

~~~sql
PRIMARY KEY (id)
FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE SET NULL
FOREIGN KEY (document_item_id) REFERENCES document_items(id) ON DELETE CASCADE
CREATE INDEX document_questions_item_idx ON public.document_questions USING btree (document_item_id)
~~~

### document_sentences

문장 순서, 새 문단, 근거 목록과 확인 사항

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `document_item_id` | `bigint` | 필수 | — | FK, UNIQUE |
| `position` | `integer` | 필수 | — | UNIQUE |
| `text` | `text` | 필수 | — | — |
| `new_paragraph` | `boolean` | 필수 | `false` | — |
| `refs` | `text[]` | 필수 | `'{}'::text[]` | — |
| `problem` | `text` | 선택 | — | — |
| `label` | `text` | 선택 | — | — |

~~~sql
PRIMARY KEY (id)
UNIQUE (document_item_id, "position")
FOREIGN KEY (document_item_id) REFERENCES document_items(id) ON DELETE CASCADE
CHECK ((text ~ '\S'::text))
~~~

### forms

DOCX·HWPX 원본 양식, 읽기 상태와 지원 대상

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `user_id` | `bigint` | 필수 | — | FK |
| `name` | `text` | 필수 | — | — |
| `format` | `text` | 필수 | — | — |
| `data` | `bytea` | 필수 | — | — |
| `target_job` | `text` | 필수 | — | — |
| `company` | `text` | 선택 | — | — |
| `status` | `text` | 필수 | — | — |
| `message` | `text` | 선택 | — | — |
| `run_id` | `uuid` | 필수 | — | — |
| `started_at` | `timestamp with time zone` | 필수 | `now()` | — |
| `created_at` | `timestamp with time zone` | 필수 | `now()` | — |

~~~sql
PRIMARY KEY (id)
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
CHECK ((format = ANY (ARRAY['docx'::text, 'hwpx'::text])))
CHECK ((status = ANY (ARRAY['reading'::text, 'done'::text, 'failed'::text])))
CREATE INDEX forms_user_idx ON public.forms USING btree (user_id, created_at DESC)
~~~

### form_fields

양식의 위치, 라벨·입력값, 근거와 연락처 종류

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `form_id` | `bigint` | 필수 | — | FK, UNIQUE |
| `position` | `integer` | 필수 | — | UNIQUE |
| `slot` | `integer` | 필수 | — | — |
| `label` | `text` | 필수 | — | — |
| `value` | `text` | 필수 | — | — |
| `char_limit` | `integer` | 선택 | — | — |
| `refs` | `text[]` | 필수 | `'{}'::text[]` | — |
| `problem` | `text` | 선택 | — | — |
| `contact` | `text` | 선택 | — | — |

~~~sql
PRIMARY KEY (id)
UNIQUE (form_id, "position")
FOREIGN KEY (form_id) REFERENCES forms(id) ON DELETE CASCADE
CHECK ((contact = ANY (ARRAY['name'::text, 'email'::text, 'phone'::text, 'link'::text])))
~~~

## 친구와 그룹

### friends

사용자가 자기 숲에 추가한 단방향 친구 관계

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `user_id` | `bigint` | 필수 | — | FK, PK |
| `friend_id` | `bigint` | 필수 | — | FK, PK |
| `created_at` | `timestamp with time zone` | 필수 | `now()` | — |

~~~sql
PRIMARY KEY (user_id, friend_id)
FOREIGN KEY (friend_id) REFERENCES users(id) ON DELETE CASCADE
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
CHECK ((user_id <> friend_id))
~~~

### tree_aliases

나에게만 보이는 상대 나무의 별칭

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `user_id` | `bigint` | 필수 | — | FK, PK |
| `target_id` | `bigint` | 필수 | — | FK, PK |
| `alias` | `text` | 필수 | — | — |

~~~sql
PRIMARY KEY (user_id, target_id)
FOREIGN KEY (target_id) REFERENCES users(id) ON DELETE CASCADE
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
CHECK ((alias ~ '\S'::text))
~~~

### groups

그룹 이름과 고유 참여 코드

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `code` | `text` | 필수 | `new_code()` | UNIQUE |
| `name` | `text` | 필수 | — | — |
| `created_at` | `timestamp with time zone` | 필수 | `now()` | — |

~~~sql
PRIMARY KEY (id)
UNIQUE (code)
CHECK ((name ~ '\S'::text))
~~~

### group_members

그룹 구성원과 가입 시각

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `group_id` | `bigint` | 필수 | — | FK, PK |
| `user_id` | `bigint` | 필수 | — | FK, PK |
| `joined_at` | `timestamp with time zone` | 필수 | `clock_timestamp()` | — |

~~~sql
PRIMARY KEY (group_id, user_id)
FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
CREATE INDEX group_members_user_idx ON public.group_members USING btree (user_id)
~~~

행 삭제 후 `group_members_empty` 트리거가 `delete_empty_group()`을 호출한다. 남은 구성원이 없으면 그룹도 삭제한다. [012 마이그레이션](../db/migrations/012_friends_groups.sql)

### group_goals

그룹 공동 목표와 선택한 목표일

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `group_id` | `bigint` | 필수 | — | FK |
| `title` | `text` | 필수 | — | — |
| `target_date` | `date` | 선택 | — | — |
| `created_at` | `timestamp with time zone` | 필수 | `now()` | — |

~~~sql
PRIMARY KEY (id)
FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE
CHECK ((title ~ '\S'::text))
CREATE INDEX group_goals_group_idx ON public.group_goals USING btree (group_id)
~~~

### cheers

받는 사람·날짜·보내는 사람·응원 종류별 기록

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `from_id` | `bigint` | 필수 | — | FK, PK |
| `to_id` | `bigint` | 필수 | — | FK, PK |
| `kind` | `text` | 필수 | — | PK |
| `day` | `date` | 필수 | — | PK |
| `created_at` | `timestamp with time zone` | 필수 | `now()` | — |

~~~sql
PRIMARY KEY (to_id, day, from_id, kind)
FOREIGN KEY (from_id) REFERENCES users(id) ON DELETE CASCADE
FOREIGN KEY (to_id) REFERENCES users(id) ON DELETE CASCADE
CHECK ((kind = ANY (ARRAY['water'::text, 'fertilizer'::text])))
~~~

## 계획과 지원

### plans

예정일·목표의 날짜와 완료 여부

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `user_id` | `bigint` | 필수 | — | FK |
| `kind` | `text` | 필수 | — | — |
| `title` | `text` | 필수 | — | — |
| `date` | `date` | 필수 | — | — |
| `done` | `boolean` | 필수 | `false` | — |
| `created_at` | `timestamp with time zone` | 필수 | `now()` | — |

~~~sql
PRIMARY KEY (id)
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
CHECK ((kind = ANY (ARRAY['event'::text, 'goal'::text])))
CHECK ((title ~ '\S'::text))
CREATE INDEX plans_user_idx ON public.plans USING btree (user_id, date)
~~~

### applications

지원처, 공고 주소, 마감일, 지원 상태 및 메모

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `user_id` | `bigint` | 필수 | — | FK |
| `title` | `text` | 필수 | — | — |
| `organizer` | `text` | 필수 | `''::text` | — |
| `url` | `text` | 선택 | — | — |
| `deadline` | `date` | 선택 | — | — |
| `status` | `text` | 필수 | `'interested'::text` | — |
| `note` | `text` | 필수 | `''::text` | — |
| `created_at` | `timestamp with time zone` | 필수 | `now()` | — |

~~~sql
PRIMARY KEY (id)
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
CHECK ((status = ANY (ARRAY['interested'::text, 'applied'::text, 'accepted'::text, 'rejected'::text])))
CHECK ((title ~ '\S'::text))
CHECK ((url ~ '^https?://'::text))
CREATE INDEX applications_user_idx ON public.applications USING btree (user_id, created_at DESC)
~~~

### recommendations

사용자별 활동 추천 조건, 검색 상태와 결과

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `user_id` | `bigint` | 필수 | — | FK, PK |
| `prompt` | `text` | 필수 | — | — |
| `status` | `text` | 필수 | — | — |
| `run_id` | `uuid` | 필수 | — | — |
| `started_at` | `timestamp with time zone` | 필수 | `now()` | — |
| `results` | `jsonb` | 필수 | `'[]'::jsonb` | — |

~~~sql
PRIMARY KEY (user_id)
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
CHECK ((status = ANY (ARRAY['running'::text, 'done'::text, 'failed'::text])))
~~~

## 운영 기록

### ai_runs

AI 처리 단계·모델·성공 여부·토큰 수·소요 시간·오류

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `id` | `bigint` | 필수 | `GENERATED ALWAYS AS IDENTITY` | PK |
| `user_id` | `bigint` | 선택 | — | FK |
| `step` | `text` | 필수 | — | — |
| `model` | `text` | 필수 | — | — |
| `ok` | `boolean` | 필수 | — | — |
| `input_tokens` | `integer` | 선택 | — | — |
| `output_tokens` | `integer` | 선택 | — | — |
| `duration_ms` | `integer` | 필수 | — | — |
| `error` | `text` | 선택 | — | — |
| `created_at` | `timestamp with time zone` | 필수 | `now()` | — |

~~~sql
PRIMARY KEY (id)
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
~~~

### ai_daily_spend

하루 동안 AI에 쓴 금액의 합계. 누가 썼는지는 남기지 않음

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `day` | `date` | 필수 | — | PK |
| `guest` | `boolean` | 필수 | — | PK |
| `dollars` | `numeric(12,6)` | 필수 | `0` | — |

~~~sql
PRIMARY KEY (day, guest)
~~~

### schema_migrations

마이그레이션 실행기가 관리하는 적용 파일명과 시각

| 열 | 자료형 | 입력 | 기본값 또는 생성 방식 | 키 |
|---|---|---|---|---|
| `name` | `text` | 필수 | — | PK |
| `applied_at` | `timestamp with time zone` | 필수 | `now()` | — |

~~~sql
PRIMARY KEY (name)
~~~
