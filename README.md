# 26w-w1-c1-07

## 공통과제 I : 웹 기반 프로젝트 (2인 1팀)

**목적:** 공통 과제를 함께 수행하며 웹 개발의 전체 흐름을 빠르게 익히고 협업에 적응하기

**결과물:** 기획부터 배포까지 완료된 웹 서비스와 관련 문서 일체

---

## 팀원

| 구분 | 이름 | 학교 | GitHub | 역할 |
|:---:|:---:|:---:|:---:|:---:|
| 팀원 1 | 윤시연 | 숙명여자대학교 | [ysy23-ai](https://github.com/ysy23-ai) | 기획 및 문서, QA |
| 팀원 2 | 지유진 | 성균관대학교 | [yugh27194](https://github.com/yugh27194) | 아이디어 제안, 서비스 개발 |

### 팀원별 역할

| 이름 | 역할 |
|:---:|---|
| 윤시연 | 주제 구체화, 문서 작성, 화면 설계도 작성, 피드백 및 QA, 유지보수, 일정 관리, 테스트용 예시 데이터 작성, 시연 자료 준비 |
| 지유진 | 아이디어 제안, 서비스 개발, 환경 구축, 프로토타입 제작, DB 및 API 설계, AI 기능 연동, 배포 |

---

## 기획안

- **서비스 이름:** 초록(영문명 choroc). 나무의 초록과, 필요한 내용을 뽑아 적는다는 뜻의 초록(抄錄)을 함께 담은 이름
- **주제:** 짧은 일기가 포트폴리오가 되는 AI 활용 기록 서비스
- **문제:** 지원서를 쓸 때마다 흩어진 경험을 다시 떠올리고 정리해야 한다.
- **목적:**
  - 하루 일기에서 활동을 찾아 차곡차곡 저장
  - 저장된 활동으로 문서를 자동 생성하여, 기업에 지원할 때마다 흩어진 경험을 다시 떠올리는 번거로움 해소
  - 여러 기업에 지원할 때도 기업별 맞춤 문서를 클릭만으로 완성 (선택 기능)
- **핵심 기능:**
  - **일기 작성:** 자유로운 문체로 쓴 일기를 AI가 분석해 활동 목록에 추가
  - **포트폴리오 자동 생성:** 쌓인 활동을 이력서/포트폴리오 템플릿에 맞춰 문서로 작성
- **예상 사용자:** 기업에 지원하는 취업 준비생
- **팀원별 역할:** [팀원별 역할](#팀원별-역할) 참고

### 용어

| 용어 | 뜻 |
|:---:|---|
| 일기 | 사용자가 자유롭게 쓴 하루 기록 |
| 활동 | 일기나 활동 인증에서 뽑아 사용자가 승인한 경험 |
| 수집 | AI가 찾은 활동을 사용자가 확인하고 승인하는 일 |
| 활동 목록 | 승인한 활동을 모은 목록이며 포트폴리오의 재료. `활동 모아보기` 화면에서 확인 |
| 활동 인증 | 파일 업로드나 직접 입력으로 활동을 추가하는 일 |
| 특성 | 활동에서 드러난 역량을 6가지 지표로 나눈 것 |

### 개발 일정

| 날짜 | 목표 |
|:---:|---|
| Day 1 | 기획안과 기능 명세서 작성 |
| Day 2 | 화면 설계도와 와이어프레임 구체화 |
| Day 3 | 핵심 시스템 구현 및 프로토타입 테스트 |
| Day 4 | 포트폴리오 작성 기능 개발 |
| Day 5 | 사용자 피드백 및 첨삭 |
| Day 6 | 서비스 최종본 제출 |
| Day 7 | 프로젝트 정리 및 회고 |

---

## 기능 명세서

> **서비스 흐름:** 로그인 → 활동 기록(일기 · 활동 인증 남기기) → AI 분석 → 사용자 확인 및 수집(승인) → 활동 모아보기에 저장 → 포트폴리오 자동 생성 → 파일로 내보내기

### 기능 목록

번호는 사용자가 서비스를 이용하는 순서이다.

| 번호 | 기능 | 설명 | 우선순위 |
|:---:|---|---|:---:|
| 1 | 로그인 | 휴대폰 인증 회원가입, 비밀번호 찾기, 약관 동의, 희망 직무 설정, 로그인, 로그아웃, 회원 탈퇴 | 필수 |
| 2 | 일기 작성 | 일기를 AI가 분석하고, 사용자가 승인하면 활동 목록에 추가 | **필수 (핵심)** |
| 3 | 활동 인증: 파일 업로드 | 상장, 수료증, 어학 성적, 기존 이력서 등을 자동 인식하고, 사용자가 승인하면 추가 | 필수 |
| 4 | 활동 인증: 직접 입력 | 일기를 거치지 않고 활동 정보를 바로 입력 | 필수 |
| 5 | AI 오류 및 무결성 체크 | 저장 전 사용자 승인으로 잘못된 정보가 저장되는 것을 방지 | 필수 |
| 6 | 활동 모아보기 | 전체 활동을 나무의 잎사귀로 표시하고, 저장된 활동을 수정 | 필수 |
| 7 | 기록 요약 | 일간/주간/월간 요약을 나무 메뉴의 전용 화면에서 조회 | 필수 |
| 8 | 나무 기르기 | 일기를 쓴 날마다 나무가 자라고, 길이와 달성 현황 표시 | 필수 |
| 9 | 특성 레이더 | 활동에서 드러난 역량을 육각형과 진단 화면으로 표시하고, 가장 높은 특성에 따라 나무 형태 변화 | 필수 |
| 10 | 포트폴리오 자동 생성 | 저장된 활동을 기본 템플릿에 맞춰 문서로 작성해 파일로 저장하고, 활동이 수정되면 동기화 | **필수 (핵심)** |
| 11 | 나무 성장 단계 | 길이에 따라 씨앗부터 거목까지 단계 상승 | 선택 |
| 12 | 기업 맞춤 추천 | 채용 공고에 어울리는 활동을 우선 배치하고, 여러 기업의 맞춤 문서를 한꺼번에 작성 | 선택 |
| 13 | 친구 및 그룹 | 친구 코드로 나무를 추가하고, 그룹 코드로 그룹에 참여해 나무 구경과 응원 | 선택 |
| 14 | 친구/그룹 비교 | 내 나무와 다른 사람의 나무를 비교하고, 그룹 숲을 가까이에서 한눈에 보기 | 선택 |
| 15 | 기록 내보내기/가져오기 | 전체 기록을 파일로 내보내고, 워드, 한글, PDF 등의 파일에 있는 기록을 서비스로 가져오기 | 선택 |
| 16 | 활동 맞춤 추천 | 사용자 설정에 맞는 활동을 외부 웹사이트에서 찾아 추천 | 선택 |
| 17 | 지원 관리 | 추천받은 활동의 지원 여부와 결과를 기록하고 관리 | 선택 |
| 18 | 달력 및 목표 관리 | 예정일과 목표를 등록하고 `D-90`과 같은 D-day로 확인 | 선택 |
| 19 | 기록 알림 | 한동안 기록이 없으면 일기 작성을 알림 | 선택 |
| 20 | 활동 검색 및 분류 | 기술 스택, 활동 종류, 기간으로 활동 찾기 | 선택 |
| 21 | 나무 꾸미기 | 활동량에 따라 나무나 숲을 꾸미는 요소 제공 | 선택 |
| 22 | 그룹 공동 목표 | 그룹 목표를 세우고 구성원의 "오늘 기록함" 여부만 확인 | 선택 (후순위) |
| 23 | AI 에이전트 웹사이트 연동 | AI 에이전트가 외부 웹사이트와 바로 연동 | 선택 (후순위) |

> **개발 순서(안):** 로그인(1) → 일기 작성(2) → AI 오류 및 무결성 체크(5) → 포트폴리오 자동 생성(10)을 먼저 완성한 뒤 나머지를 확장한다.

### 1. 계정

#### 로그인

- 회원가입, 로그인, 로그아웃을 제공한다.
- **희망 직무:** 희망 직무를 설정하고 언제든 수정할 수 있다. 특성 레이더의 직무 적합성을 계산하는 데 사용한다.
- **휴대폰 인증:** 가입할 때 휴대폰 번호로 문자 인증번호를 받아 본인의 번호인지 확인한다.
- **가입 제한:** 휴대폰 번호 1개당 계정을 하나만 만들 수 있으며, 계정마다 나무 한 그루를 키운다.
- **비밀번호 찾기:** 가입한 휴대폰 번호로 인증한 뒤 새 비밀번호를 설정한다.
- **번호 보호:** 휴대폰 번호는 인증과 중복 가입 확인에만 사용하고, 다른 사용자에게 공개하지 않는다.
- **약관 동의:** 서비스 이용약관, 개인정보 수집과 이용, 일기와 파일의 AI 분석에 대한 동의를 가입할 때 한 번만 받는다.
- **회원 탈퇴:** 일기, 활동, 문서, 파일, 사용자 정보, 환경 설정 등 저장된 내용을 모두 삭제한다.

### 2. 활동 기록

#### 일기 작성 (핵심)

- 사용자가 자신의 문체로 활동 내용을 자유롭게 작성한다.
- 서비스 내부 AI 모델이 내용을 분석해 활동 정보를 추출한다.
- **작성 힌트:** 일기창에 `오늘 한 일`, `내 역할`, `사용한 도구`, `결과나 느낀 점`을 보여 준다.
- **되묻기:** 정보가 부족하면 최대 2개까지만 질문한다. 답하지 않은 항목은 AI가 지어내지 않고 빈칸으로 둔다.
- **첨부:** 사진과 파일은 원할 때만 첨부한다.
- 다 쓴 일기는 바로 책장에 꽂힌다. 활동을 찾으면 책에서 활동이 튀어나오고, 사용자가 확인해 수집(승인)하면 활동 목록에 추가한다.
- **나중에 수집:** 바로 수집하지 않은 활동은 수집 바구니에 잎사귀로 담아 두고, 언제든 꺼내 확인할 수 있다. 바구니는 일기 쓰기 화면과 책장 구석에 둔다.
- **활동이 없는 일기:** 승인 과정 없이 보관하며, 월별 일기에서만 볼 수 있다.
- **지난 일기 보기:** 책장에서 달을 고른 뒤 달력의 날짜를 누르면 그날 쓴 일기를 볼 수 있다.
- **일기 수정:** AI가 찾은 내용이 달라졌을 때만 연결된 활동을 빼고 다시 수집하게 한다. 오타만 고친 경우에는 활동을 그대로 둔다.
- **일기 삭제:** 연결된 활동도 함께 뺀다.
- **중복 활동:** 합치지 않고 모두 목록에 남긴다.

##### 활동 인정 기준

사용자는 주관과 사실을 나눠 쓸 필요가 없다. AI가 일기에서 사실만 추출해 다음과 같이 분류한다.

| 분류 | 기준 | 처리 |
|:---:|---|---|
| 활동 후보 | 내가 한 행동이 있고, 결과나 지속 기간이 있음 | 추출 결과를 보여 주고 승인 요청 |
| 보류 | 활동인지 판단하기 애매함 | 사용자에게 확인 |
| 일상 | 활동으로 볼 내용이 없음 | 일기로만 저장 |

- 포트폴리오에 넣을지는 항상 사용자가 최종 결정한다.

##### 일기 예시

아래 예시는 모두 가상의 내용이다.

**기본 형식**

> 오늘은 파이썬 모델링 대회 ㅇㅇ에 참가해서 우수상을 받았다. 기술 스택 ㅇㅇ를 사용해서 팀원들 간에 ㅇㅇ 역할을 맡았고, ㅇㅇ를 다뤄서 ㅇㅇ를 만들었다. 이를 통해 ㅇㅇ 능력과 역량을 취득할 수 있었다.

| 추출 항목 | 추출 결과 |
|---|---|
| 활동 | 파이썬 모델링 대회 ㅇㅇ 참가 |
| 수상 경력 | 우수상 |
| 기술 스택 | ㅇㅇ |
| 역할 | ㅇㅇ |
| 결과물 | ㅇㅇ |
| 취득 역량 | ㅇㅇ |

**① 대회**

> 드디어 파이썬 모델링 대회 끝! 나는 데이터 전처리를 맡았는데 결측치 때문에 밤까지 붙잡았다. pandas로 정리하고 모델을 바꿨더니 우수상까지 받았다. 포기 안 하길 잘했다.

| 추출 항목 | 추출 결과 |
|---|---|
| 활동 | 파이썬 모델링 대회 참가 |
| 역할 | 데이터 전처리 |
| 기술 스택 | Python, pandas |
| 수상 경력 | 우수상 |
| 취득 역량 | 문제 해결 |

**② 동아리**

> 축제 부스 회의를 내가 진행했다. 의견이 갈려서 투표 전에 장단점을 표로 정리했더니 금방 정해졌다. 은근 뿌듯.

| 추출 항목 | 추출 결과 |
|---|---|
| 활동 | 동아리 축제 부스 기획 |
| 역할 | 회의 진행 |
| 결과물 | 장단점 비교표, 안건 결정 |
| 취득 역량 | 의사소통, 협업·리더십 |

**③ 아르바이트**

> 3년 동안 한 카페 알바로 이번 학기 등록금을 냈다. 힘들었지만 내 힘으로 해냈다.

| 추출 항목 | 추출 결과 |
|---|---|
| 활동 | 카페 아르바이트 |
| 기간 | 3년 |
| 결과 | 등록금 자체 마련 |
| 역할 | (빈칸, 사용자에게 질문) |
| 취득 역량 | 자기주도성 |

**④ 일상**

> 점심에 마라탕 먹고 낮잠 잤다. 행복.

활동으로 추출하지 않고 일기로만 저장한다. 나무가 자라는 날에는 포함한다.

#### 활동 인증 남기기

`파일 업로드`와 `직접 입력` 중 하나를 선택해 활동을 추가한다.

##### 파일 업로드

- 토익 성적표, 대회 상장, 프로그램 수료증 등을 파일로 제출한다.
- 파일 내용을 자동으로 인식해 활동 정보를 추출한다.
- 일기와 마찬가지로 사용자가 확인하고 승인하면 활동 목록에 추가한다.
- **지원 형식:** 워드, 한글(HWP, HWPX), PDF, JPG 등의 사진 파일
- **원본 처리:** 활동 정보를 인식한 뒤 원본 파일은 삭제한다. 내용을 채울 지원서 양식은 예외로 한다.

##### 기존 이력서/포트폴리오 등록

- 가지고 있는 이력서나 포트폴리오를 등록할지는 사용자가 선택한다.
- **자료가 하나 이상 있는 경우:** 등록한 모든 자료를 식별해 활동 목록에 추가한다.
- **자료가 없는 경우:** 이후 작성하는 일기 내용을 바탕으로 활동 목록을 계속 채워 나간다.

##### 활동 직접 입력

- 일기를 쓰지 않고 활동 정보를 직접 입력해 추가한다.
- 활동 모아보기의 `+ 직접 입력` 버튼을 누르면 활동명, 기간, 역할, 수상, 기술을 입력할 수 있다.

#### AI 오류 및 무결성 체크

- AI가 분석하는 과정에서 잘못된 정보가 활동 목록과 포트폴리오에 들어가는 것을 막는다.
- **승인 전:** AI 분석 결과를 저장하기 전에 확인 화면을 보여 준다. 사용자는 내용을 확인하고 잘못된 부분을 고친 뒤 승인한다.
- **승인 후:** 승인한 활동도 활동 모아보기 화면에서 다시 수정할 수 있다.
- 승인하지 않은 결과는 수집 바구니에 보관하며, 활동 목록과 포트폴리오에 반영하지 않는다.
- **분석 실패:** AI 분석에 실패한 기록은 수집 바구니에 표시하고, 눌러서 다시 분석할 수 있게 한다.

### 3. 활동 조회

#### 활동 모아보기

- 지금까지 한 모든 활동을 나무의 잎사귀로 보여 준다. 수상 여부와 관계없이 모양을 통일한다.
- 잎사귀를 선택해 활동의 상세 내용을 확인하고 수정할 수 있다.
- 수정한 내용은 활동 동기화를 통해 이미 생성된 포트폴리오 문서에 반영한다.

#### 기록 요약

- 사용자가 한 활동을 일간/주간/월간 단위로 모아서 보여 준다.
- 메인 화면의 나무를 누르면 나오는 `기록 요약` 버튼으로 들어가며, 지난 기간의 요약도 볼 수 있다.
- 일간과 주간은 나무 기르기와 같이 오후 9시에 마감하며, 마감 이후의 기록은 다음 요약에 포함한다.
- 월간은 책장의 월별 일기와 맞도록 매월 1일부터 말일까지로 고정한다.

| 구분 | 마감 기준 | 집계 구간 |
|:---:|---|---|
| 일간 | 매일 오후 9시 | 전날 오후 9시 ~ 당일 오후 9시 |
| 주간 | 매주 일요일 오후 9시 | 지난주 일요일 오후 9시 ~ 이번 주 일요일 오후 9시 |
| 월간 | 매월 말일 | 매월 1일 ~ 말일 |

### 4. 나무와 특성

#### 나무 기르기

- 일기를 쓴 날마다 나무가 자라며, 늘어나는 길이로 기록하는 재미를 준다.
- **하루의 기준:** 오후 9시에 하루를 마감한다. 전날 오후 9시부터 당일 오후 9시까지를 하루로 보고, 오후 9시 이후에 쓴 일기는 다음 날의 성장에 반영한다.

##### 길이 변화

| 상황 | 변화 |
|---|---|
| 일기를 쓴 날 | +2cm (하루에 여러 편을 써도 한 번만 적용) |
| 일기를 3일 이상 쉴 때 | 3일째부터 하루 -1cm |
| 일기를 15일 이상 쉴 때 | 15일째부터 하루 -3cm |

- 길이는 0cm 아래로 줄어들지 않는다.
- 쉰 기간은 접속 여부가 아니라 일기를 쓰지 않은 날로 계산한다.
- 일기를 삭제해도 길이는 그대로 유지한다.

##### 달성 현황

- 나무 메뉴에서 현재 길이와 누적 작성 일수를 보여 준다.
- **성장 단계를 사용할 때:** 현재 단계, 다음 단계까지 남은 길이와 일수를 진행 막대로 보여 주고, 단계별 목표 길이와 일수를 함께 표시한다.

##### 성장 단계 (선택)

- 길이에 따라 `씨앗 → 새싹 → 묘목 → 나무 → 거목` 순으로 성장한다.

| 단계 | 이름 | 시작 길이 (최소 유지 길이) | 쉬지 않고 썼을 때 |
|:---:|:---:|:---:|---|
| 1단계 | 씨앗 | 0cm | 가입 직후 |
| 2단계 | 새싹 | 5cm | 3일째 |
| 3단계 | 묘목 | 20cm | 10일째 |
| 4단계 | 나무 | 42cm | 21일째 |
| 5단계 | 거목 | 미정 | 특별한 성취를 이루었을 때 (조건 미정) |

> **5단계 이후 후보안:** 누적 35일에 꽃(5단계), 49일에 열매(6단계)를 맺고, 이후 14일마다 꽃이나 열매 중 하나를 보상으로 고른다. 거목의 조건과 함께 나중에 정한다.

- **거목의 모습:** 사과꽃이 활짝 핀 큰 나무로 표현한다.
- 길이가 줄어도 성장 단계는 내려가지 않으며, 현재 단계의 최소 유지 길이에서 멈춘다.

> **예시:** 25cm까지 자란 묘목은 오래 쉬면 조금씩 줄어들다가 20cm에서 멈추고, 묘목 단계를 유지한다.

#### 특성 레이더

- 여러 특성을 기준으로 두고, 기록한 활동과 성과에 따라 능력치를 할당한다.
- 기록에 나타난 **활동 분포**를 보여 주는 기능이며, 사용자의 능력을 평가하지 않는다.
- **할당 기준:** AI가 활동마다 크게 두드러지는 특성을 1~3가지 골라 포인트를 부여한다.
- 특성별 능력치를 레이더 차트로 보여 준다.
- **보는 방법:** 나무 메뉴가 열린 상태에서 나무를 한 번 더 누르면, 나무가 투명해지면서 그 자리에 레이더 차트가 나타난다. 육각형 바깥을 누르면 원래 나무로 돌아온다.
- 20cm(묘목 단계) 이상으로 자란 나무는 가장 높은 특성에 따라 특수한 형태로 변한다.
- **공개 범위:** 특성에 따라 변한 나무 형태는 다른 사용자에게 공개하는 것을 기본값으로 한다.

> **예시:** 리더십 관련 성과를 달성하면 `협업·리더십` 능력치가 올라간다. 이 특성이 가장 높아지면 나무가 위쪽으로 뻗는 형태로 자란다.

##### 지표 (6개, 나머지 지표는 검토 중)

| 지표 | 판단 근거 예시 |
|:---:|---|
| 직무 적합성 | 희망 직무와 관련된 활동과 기술 |
| 문제 해결 | 문제를 발견하고 해결한 과정 |
| 의사소통 | 발표, 문서 작성, 의견 조율 |
| 협업·리더십 | 팀 활동, 역할 분담, 진행 |
| 자기주도성 | 스스로 시작하거나 꾸준히 한 활동 |
| 디지털·AI 활용 | 도구와 기술을 사용한 활동 |

- **직무 적합성**은 희망 직무를 설정해야 계산한다. 설정하지 않으면 "직무를 설정해 주세요"를 표시하고, 직무를 바꾸면 다시 계산한다.
- **추가 후보:** 기획력
- 지표와 판단 기준은 [NCS 직업공통능력 개편](https://www.moel.go.kr/news/enews/report/enewsView.do?news_seq=19314) 등을 참고해 확정한다.

##### 화면 구성

1. **육각형 화면:** 역량이 많은 방향일수록 잎과 벚꽃을 빽빽하게 표시한다.
2. **진단 화면:** 육각형을 누르면 열리며, 지금까지의 **누적** 결과를 역량별 나무 키로 비교한다.

### 5. 포트폴리오

#### 포트폴리오 자동 생성 (핵심)

- 저장된 활동을 바탕으로 문서를 자동으로 작성한다.
- 이력서/포트폴리오 템플릿별 양식에 맞춰 내용을 채운다.
- **중복 안내:** 비슷한 활동이 여러 개 있으면 문서를 만들 때 알려 준다.

##### 기본 템플릿 (3종)

| 템플릿 | 언어 | 비고 |
|---|:---:|---|
| 국문 포트폴리오 | 국문 | - |
| 영문 포트폴리오 | 영문 | 한국어 고유 명사는 그대로 표시 |
| 기업 제출용 이력서 | 국문 | 양식 1종, 가능하면 영문까지 지원 |

##### 생성 순서

활동을 다듬는 일은 처음 한 번만 하고, 문서마다 하는 일은 최소로 줄인다.

| 순서 | 단계 | 하는 일 | 횟수 |
|:---:|---|---|:---:|
| 1 | 활동 다듬기 | 활동을 수집할 때 빠진 내용이 있으면 AI가 한두 가지만 질문하고, 답변을 활동에 저장 | 활동마다 한 번 |
| 2 | 양식 고르기 | 기본 템플릿 3종 중 선택 | 만들 때마다 |
| 3 | 만들기 | 희망 직무와 활동 내용을 기준으로 AI가 활동을 골라 문서 작성 | 클릭 한 번 |
| 4 | 확인하기 | `확인 필요`로 표시된 부분만 보고 수정 | 문서마다 |
| 5 | 저장하기 | 워드, 한글, PDF로 저장 | 문서마다 |

- AI가 고른 활동은 문서 확인 화면에서 다른 활동으로 바꿀 수 있다.
- 질문에 답하지 않아도 활동을 수집할 수 있다.

##### 포트폴리오 문서 구성

| 항목 | 만드는 방법 | 기업별 변화 (기업 맞춤 추천 사용 시) |
|---|---|---|
| 한 줄 소개 | AI가 활동을 바탕으로 작성 | 바뀜 |
| 핵심 역량 3개 | 희망 직무와 맞는 역량을 AI가 선택 (공고가 있으면 공고 기준) | 바뀜 |
| 대표 활동 3개 | 희망 직무와 맞는 활동을 `상황 → 역할 → 행동 → 결과` 순으로 작성 (공고가 있으면 공고 기준) | 선택과 강조점이 바뀜 |
| 수상, 자격, 기술 | 저장된 활동과 내 정보에서 코드로 나열 | 순서만 바뀜 |
| 인적 사항, 학력 | 내 정보에서 가져옴 | 그대로 |
| 지원 동기 | 사용자가 직접 작성하도록 `확인 필요`로 표시 | 사용자가 작성 |

- 활동이 3개보다 적으면 있는 활동만 사용한다.
- 이력서는 더 많은 활동을 한 줄씩 사실 위주로 정리한다.

##### 사실 확인 규칙

- AI에게는 승인된 활동, 내 정보, 채용 공고(입력한 경우)만 전달하며, 활동에 없는 내용은 쓰지 않게 한다.
- 채용 공고는 활동을 고르고 강조할 부분을 정하는 데만 사용하고, 공고의 요구 조건을 사용자의 경험처럼 쓰지 않는다.
- 문장마다 근거가 된 활동을 함께 저장해, 문서에서 원래 기록을 확인할 수 있게 한다.
- 숫자, 날짜, 수상명이 저장된 활동과 다르면 `확인 필요`로 표시한다.

##### 역량 키워드 반영

- 특성 레이더의 상위 2~3개 역량을 이력서 키워드로 제안하고, 사용자가 승인하면 넣는다.
- 키워드마다 근거가 되는 활동을 함께 보여 준다.
- 역량 점수와 그래프는 이력서에 넣지 않는다.

##### 내 정보 (이력서용)

- 이름, 연락처, 학력, 경력, 자격, 어학 등 일기에 잘 나오지 않는 정보를 환경 설정에서 입력한다.
- 기존 이력서를 등록하면 자동으로 채운다.
- 희망 직무도 이 화면에서 설정하고 수정한다.
- 이 정보는 문서를 만들 때만 사용하며, 다른 사용자에게 공개하지 않는다. 희망 직무는 특성 레이더의 직무 적합성 계산에도 사용한다.

##### 가져온 양식 채우기

- 사용자가 기업 지원서 등 외부 양식을 업로드하면, 저장된 활동으로 빈칸을 채워 문서를 작성한다.
- **진행 순서:** 양식 업로드 → AI가 빈칸과 항목 식별 → 항목에 어울리는 활동 연결 → 사용자 확인 및 수정 → 원본 양식에 채워 저장
- AI는 어느 칸에 어떤 내용을 넣을지 정하고, 파일 수정은 코드로 처리해 원본의 글꼴과 표 모양을 최대한 유지한다.
- 업로드한 양식은 내용을 채우는 데 필요하므로, 사용자가 삭제할 때까지 보관한다.
- 기본 템플릿 3종의 자동 생성을 먼저 완성한 뒤, 같은 채우기 기능을 확장해 개발한다.

| 양식 형식 | 지원 방식 |
|---|---|
| HWPX, 워드 | 원본 양식에 내용을 채워 저장 |
| HWP | 한글에서 HWPX로 다시 저장해 업로드하도록 안내 |
| PDF, 사진 | 양식 채우기는 지원하지 않고, 활동 정보 추출에만 사용 |

##### 영문 문서 작성 방식

- 활동 내용을 풀어서 설명하는 문장과 항목은 영문으로 바꿔 작성한다.
- 대회명, 기관명, 수상명 등 한국어로 된 고유 명사는 번역하지 않고 그대로 남긴다.
- 남겨 둔 한국어 명사를 표시해 사용자가 공식 영문 명칭으로 직접 수정하도록 유도한다.

##### 활동 동기화

- 활동을 수정하면 서비스에서 이미 생성한 모든 포트폴리오 문서에도 반영한다.
- 수정은 활동 모아보기에서 먼저 하고, 문서에는 사용자가 활동 동기화를 실행할 때 반영한다.
- 수정이 필요한 문서를 표시해 사용자가 동기화를 실행하도록 유도한다.
- **미리 보기:** 바로 덮어쓰지 않고 바뀌기 전과 후를 비교해 보여 준다. 사용자가 `반영하기`와 `그대로 두기` 중에서 고른다.
- 사용자가 직접 고친 문장은 유지하고, 바뀐 내용만 반영한다.

##### 문서 저장

- 완성한 문서를 워드, 한글(HWPX), PDF 파일로 저장한다. 한글 파일은 HWPX 템플릿에 내용을 채우는 방식으로 만든다.

#### 기업 맞춤 추천 (선택)

- 채용 공고에 어울리는 활동을 골라 문서에 우선 배치한다.
- **목표:** 기업 10여 곳에 지원할 때도 저장된 활동을 바탕으로 기업별 맞춤 문서를 클릭만으로 완성한다.
- 기본 생성 순서에서 양식을 고른 뒤 아래 단계를 더한다.

| 추가 단계 | 하는 일 | 횟수 |
|---|---|:---:|
| 기업 입력 | 기업명, 직무, 채용 공고를 입력하고 필요한 만큼 기업 추가 | 기업마다 |
| 한꺼번에 만들기 | 공고에 맞는 활동을 AI가 골라 기업별 문서 작성 | 클릭 한 번 |

- 문서 확인과 저장은 기업마다 한다.
- 문서는 기업별로 따로 처리한다. 하나가 실패해도 나머지는 완성되며, 실패한 문서만 다시 만들 수 있다.

> **예시:** 같은 모델링 대회라도 데이터 분석 직무에는 분석 과정을, 서비스 기획 직무에는 팀을 이끈 과정을 앞세운다. 사실은 바꾸지 않고 강조하는 부분만 바꾼다.

#### 기록 내보내기/가져오기 (선택)

- **내보내기:** 전체 기록을 워드, 한글(HWPX), PDF 등의 파일로 추출한다. 한글 파일은 HWPX 템플릿에 내용을 채워 만든다.
- **가져오기:** 외부 파일의 기록을 서비스로 불러온다. 지원 형식은 파일 업로드와 같다.
- 가져온 기록도 사용자가 확인하고 승인한 뒤 활동 목록에 추가한다.

### 6. 친구와 그룹 (선택)

#### 친구 및 그룹 (선택)

친구와 그룹은 서로 다른 방식으로 관리한다.

| 구분 | 친구 | 그룹 |
|---|---|---|
| 사용하는 코드 | 상대방의 친구 코드 | 그룹을 만든 사람이 가진 그룹 코드 |
| 추가 방법 | 코드를 입력하면 수락 없이 내 둘러보기에 추가 | 참여할 사람이 직접 코드를 입력해 가입 |
| 볼 수 있는 사람 | 추가한 사람만 | 그룹 구성원 모두 |
| 그만두기 | 둘러보기에서 빼기 | 그룹 탈퇴 |

- **친구 코드:** 가입할 때 계정마다 하나만 부여하며 바꿀 수 없다.
- **익명 이름:** 가입할 때 `배부른나무꾼`과 같은 이름을 자동으로 부여한다. 다른 사용자에게는 실명 대신 이 이름만 보인다.
- **별칭:** 둘러보기에 추가한 나무에 별칭을 붙일 수 있다. 별칭은 붙인 사람에게만 보이고, 없으면 익명 이름을 표시한다.
- **그룹을 만든 사람의 탈퇴:** 가장 먼저 참여한 사람에게 그룹을 넘긴다. 남은 사람이 없으면 그룹을 삭제한다.
- **공개 범위:** 다른 사용자에게는 익명 이름과 나무의 성장 정도, 형태만 보인다. 일기, 활동 내용, 포트폴리오 등 개인적인 기록은 공개하지 않는다.
- **형태 비공개:** 환경 설정에서 나무 형태를 비공개로 하면 기본 모양으로 표시한다. 성장 단계를 사용하면 단계별 기본 모양으로 표시한다.
- **응원:** 친구 나무에 물이나 비료를 주며 응원한다. 응원은 나무의 성장에 영향을 주지 않는다.

##### 둘러보기 (친구 숲)

- 내 나무를 가운데 두고 친구 나무들이 원형으로 둘러싸며, 별도의 창 없이 느리게 회전한다.
- 내 나무와 비슷한 나무는 가깝고 선명하게, 나머지는 멀고 흐리게 보여 준다.
- 그룹의 나무는 조금 떨어진 곳에 무리 지어 하나의 숲으로 보여 준다.
- **그룹 숲 가까이 보기:** 멀리 있는 그룹 숲을 누르면 화면이 확대되면서 그룹 구성원의 나무와 내 나무를 한눈에 보여 준다.
- **친구 추가와 그룹 참여:** 화면 위쪽의 하늘을 누르면 친구 코드나 그룹 코드를 입력하는 창이 열린다. 하늘을 누르는 기능은 둘러보기 화면에만 둔다.
- 스크롤하면 빠르게 회전하고, 끌면 다른 각도에서 볼 수 있다.
- 화면에 보이는 나무 수는 환경 설정에서 조정하며, 친구가 없으면 내 나무만 보여 준다.

#### 친구/그룹 비교 (선택)

- 둘러보기나 그룹 숲에서 나무를 고르면 내 나무 바로 옆에 띄워 크기와 형태를 비교한다.
- 비교 화면에서 나무의 별칭을 붙이거나 수정할 수 있다.
- **공개 범위:** 다른 사람이 이룬 성과 등 개인정보는 철저히 숨긴다.

### 7. 추천과 목표 관리 (선택)

#### 활동 맞춤 추천

- 사용자가 미리 작성한 설정 문구를 바탕으로 어울리는 활동의 종류를 판단한다.
- 외부 웹사이트에서 해당하는 활동을 조사해 추천 목록으로 보여 준다.
- **정보 출처:** 공개적으로 정보를 수집하고 활용할 수 있는 웹사이트를 우선적으로 찾는다.

#### 지원 관리

- 추천받은 활동에 지원한 내역을 등록한다.
- 지원 후 결과를 기록하고 관리한다.

#### 달력 및 목표 관리

- 달력에 예정일과 목표를 등록한다.
- 남은 기간을 `D-90`과 같이 표시해 플래너처럼 사용할 수 있다.

#### 그 외 선택 기능

- **기록 알림:** 한동안 기록이 없으면 일기 작성을 알린다.
- **활동 검색 및 분류:** 기술 스택, 활동 종류, 기간으로 활동을 찾는다.
- **나무 꾸미기:** 활동량에 따라 나무나 숲을 꾸미는 요소를 제공한다.
- **그룹 공동 목표:** 그룹 목표를 세우고, 구성원이 오늘 기록했는지만 확인한다. 기록 내용은 공개하지 않는다.

#### AI 에이전트 웹사이트 연동

- AI 에이전트를 통해 외부 웹사이트와 바로 연동한다.
- 우선 보류하며, 에이전트가 수행할 작업의 범위는 추후 정한다.

### 추가 논의 사항

- [ ] 한 번에 만들 수 있는 기업 수 (AI 비용과 처리 시간을 시험한 뒤 결정)
- [ ] 웹 서버 배포 방법, 로그인 라이브러리, AI 모델
- [ ] 문자 인증에 사용할 서비스와 발송 비용
- [ ] 휴대폰 번호가 바뀌었을 때 계정을 옮기는 방법
- [ ] 거목(5단계)의 달성 조건과 시작 길이, 꽃/열매 후보안과 추가 보상
- [ ] 오후 9시 이후에 쓴 일기를 책장에서 어느 날짜로 표시할지
- [ ] 특성 레이더의 지표 6개와 판단 기준
- [ ] 벚꽃을 수상과 자격 활동에만 표시할지 여부
- [ ] 특성에 따른 나무 형태 변화를 필수로 둘지 선택으로 둘지 여부
- [ ] 활동 추천에 사용할 웹사이트 목록

---

## IA 및 화면 설계서

### 서비스 구조 (IA)

괄호 안의 숫자는 아래 화면 설계의 번호이며, `선택`은 선택 기능에 해당하는 화면이다.

```text
시작 (1)
└─ 사용자 선택 (2)
   ├─ 신규: 회원가입 (3) → 약관 동의 (24) → 기존 이력서 등록 (4) → 메인
   └─ 기존: 로그인 (5) → 메인
      └─ 비밀번호 찾기 (29)

메인 (6)
├─ 일기장: 일기 쓰기 (7) → 책장에 보관 → 활동 수집 (9)
│  └─ 구석의 바구니: 수집 바구니 (23) → 활동 수집 (9)
├─ 벽의 책장: 책장 가까이 보기 (10)
│  ├─ 월별 책: 월별 일기 (11)
│  └─ 구석의 바구니: 수집 바구니 (23)
├─ 파일: 파일 업로드 (8) → 활동 수집 (9)
├─ 포트폴리오: 포트폴리오 만들기 (12)
│  ├─ 기본 양식: 문서 확인 및 수정 (14)
│  ├─ 기업 맞춤 추천 (선택): 지원할 기업 입력 (30) → 기업별 문서 목록 (31) → 문서 확인 및 수정 (14)
│  ├─ 내 양식: 내 양식 빈칸 확인 (13) → 문서 확인 및 수정 (14)
│  └─ 공통: 문서 확인 및 수정 (14) → 파일로 내보내기 (15)
└─ 나무: 나무 메뉴 (16)
   ├─ 나무를 한 번 더 누름: 특성 레이더 (34) → 진단 (35)
   ├─ 포트폴리오 만들기 (12)
   ├─ 기록 요약 (33)
   ├─ 활동 모아보기 (17)
   │  ├─ 활동 상세 및 수정 (18) → 동기화 미리 보기 (25)
   │  └─ 활동 직접 입력 (28)
   ├─ 둘러보기 (19, 선택)
   │  ├─ 하늘: 친구/그룹 추가 (22)
   │  ├─ 그룹 숲: 그룹 숲 가까이 보기 (32) → 나무 비교 (20)
   │  └─ 친구 나무: 나무 비교 (20)
   └─ 환경 설정 (21)
      ├─ 내 정보 (26)
      └─ 친구와 그룹 관리 (27, 선택)
```

### 화면 개요도

주황색 테두리는 누르는 곳, 화살표는 이동하는 화면을 나타낸다. 이미지를 누르면 크게 볼 수 있다.

##### 시작과 기록

![시작과 기록 화면 개요도](docs/screen-flow-1.png)

##### 문서 만들기와 나무

![문서 만들기와 나무 화면 개요도](docs/screen-flow-2.png)

[전체 개요도 한 장으로 보기](docs/screen-flow-all.png)

### 페이지별 화면 설계

| 번호 | 페이지 | 주요 UI 요소 | 사용자 행동 | 비고 |
|:---:|---|---|---|---|
| 1 | 시작 | 새싹, 서비스 문구 | 새싹을 눌러 시작 | |
| 2 | 사용자 선택 | 신규/기존 사용자 버튼 | 회원가입 또는 로그인 선택 | |
| 3 | 회원가입 | 이름, 이메일, 비밀번호, 휴대폰 번호, 인증번호 | 휴대폰 인증 후 가입하기 | 번호 1개당 계정 1개, 익명 이름과 친구 코드 부여 |
| 4 | 기존 이력서 등록 | 파일 놓는 곳, 넘어가기, 등록하기 | 자료 등록 또는 건너뛰기 | 여러 개 등록 가능 |
| 5 | 로그인 | 이메일, 비밀번호, 비밀번호 찾기 | 로그인 | |
| 6 | 메인 | 벽의 책장, 말풍선으로 인사하는 나무, 일기장, 포트폴리오, 파일 | 책장이나 물건을 눌러 각 화면으로 이동 | 책장은 배경처럼 벽에 배치 |
| 7 | 일기 쓰기 | 공책, 질문 문구와 작성 힌트, 첨부 버튼, 임시 저장, 구석의 바구니 | 일기 작성 완료 | 다 쓰면 책장에 보관 |
| 8 | 파일 업로드 | 파일 놓는 곳, 인식 상태 | 파일을 올리고 결과 확인 | 인식 후 원본 삭제 |
| 9 | 활동 수집 | 책에서 튀어나온 잎사귀(활동), 추출 항목, 빠진 내용 질문 | 내용을 고치거나 질문에 답한 뒤 수집하거나 바구니에 담기 | AI 결과 확인 및 승인 |
| 10 | 책장 | 연도, 월별 책, 구석의 바구니 | 달을 골라 일기 보기 | 메인의 책장을 누르면 확대되며 열림 |
| 11 | 월별 일기 | 달력, 작성한 일기 | 날짜를 눌러 일기 조회, 수정, 삭제 | 일기를 쓴 날짜만 색으로 표시 |
| 12 | 포트폴리오 만들기 | 기본 양식 3종, 내 양식, 내 문서 | 양식을 골라 다음 단계로 이동 | 비슷한 활동이 있으면 알림 |
| 13 | 내 양식 빈칸 확인 | 양식 미리 보기, 연결된 활동 | 연결을 확인하고 채우기 | |
| 14 | 문서 확인 및 수정 | 문서, 문장별 근거, 확인 필요 목록, 활동 바꾸기, 동기화, 내보내기 | 표시된 부분 확인, 문장 수정 | 영문 문서는 한국어 명사 표시 |
| 15 | 파일로 내보내기 | 워드, 한글, PDF | 형식을 골라 저장 | |
| 16 | 나무 메뉴 | 확대된 나무, 길이, 단계와 진행 막대(선택), 메뉴 5개 | 메뉴 선택, 달성 현황 확인, 나무를 한 번 더 눌러 특성 보기 | |
| 17 | 활동 모아보기 | 잎사귀(활동), 직접 입력 버튼 | 활동을 눌러 상세 보기, 직접 입력 | |
| 18 | 활동 상세 및 수정 | 기간, 역할, 수상, 기술 | 수정, 삭제, 저장 | |
| 19 | 둘러보기 | 내 나무, 친구 나무, 그룹 숲, 위쪽 하늘 | 회전, 각도 변경, 나무나 그룹 숲 선택, 하늘 누르기 | 선택 기능. 친구가 없으면 내 나무만 표시 |
| 20 | 나무 비교 | 나란히 놓인 두 나무, 별칭 수정 | 크기와 형태 비교 | 선택 기능. 활동 내용은 비공개 |
| 21 | 환경 설정 | 내 정보, 친구와 그룹, 나무 수, 공개 여부, 기록 가져오기 | 설정 변경, 로그아웃, 탈퇴 | |
| 22 | 친구/그룹 추가 | 친구 코드, 그룹 코드, 새 그룹 만들기 | 코드 입력 또는 그룹 생성 | 선택 기능. 둘러보기의 하늘을 누르면 열림 |
| 23 | 수집 바구니 | 수집하지 않은 잎사귀 | 눌러서 확인하고 수집 | 분석 실패 시 다시 분석 |
| 24 | 약관 동의 | 필수 약관 3개 | 동의하고 시작하기 | 가입할 때 한 번 |
| 25 | 동기화 미리 보기 | 변경 전과 후 문장 | 반영하기 또는 그대로 두기 | |
| 26 | 내 정보 | 이름, 연락처, 희망 직무, 학력, 경력, 자격, 어학 | 입력하고 저장 | 이력서용, 비공개 |
| 27 | 친구와 그룹 관리 | 그룹 목록, 친구 목록 | 그룹 코드 복사, 그룹 탈퇴, 친구 빼기 | 선택 기능 |
| 28 | 활동 직접 입력 | 활동명, 기간, 역할, 수상, 기술 | 입력하고 저장 | 활동 모아보기에 추가 |
| 29 | 비밀번호 찾기 | 휴대폰 번호, 인증번호, 새 비밀번호 | 인증 후 비밀번호 변경 | |
| 30 | 지원할 기업 입력 | 기업명, 직무, 채용 공고, 기업 추가 | 여러 기업을 입력하고 한꺼번에 만들기 | 선택 기능 |
| 31 | 기업별 문서 목록 | 기업별 문서와 상태(완성, 확인 필요, 만드는 중) | 문서를 골라 확인 | 선택 기능. 실패한 문서는 다시 만들기 |
| 32 | 그룹 숲 | 그룹 이름과 인원, 구성원 나무, 내 나무 | 한눈에 비교, 나무 선택 | 선택 기능. 둘러보기의 그룹 숲을 누르면 확대되며 열림 |
| 33 | 기록 요약 | 일간/주간/월간 선택, 기간, 일기와 활동 수, 목록 | 기간을 골라 요약 확인 | 나무 메뉴에서 이동 |
| 34 | 특성 레이더 | 투명해진 나무, 육각형 레이더 차트, 잎과 벚꽃, 가장 높은 특성 | 육각형을 눌러 진단 열기, 바깥을 눌러 닫기 | 나무 메뉴 위에 겹쳐 표시 |
| 35 | 진단 | 역량별 누적 나무 | 역량별 나무 키 비교 | 특성 레이더의 육각형을 누르면 열림 |

**아직 그리지 않은 화면:** 기록 가져오기 결과 확인, 진단

---

## DB 스키마

### 테이블 목록

| 테이블명 | 설명 |
|---|---|
| users | 계정, 희망 직무 |
| phone_verifications | 문자 인증번호 |
| user_consents | 약관 동의 |
| profile_items | 내 정보의 학력·경력 |
| trees | 나무 길이와 누적 작성 일수 |
| diaries | 일기 |
| uploads | 업로드한 인증 파일 |
| activities | 수집 바구니와 활동 목록 |
| activity_skills | 활동별 기술 |
| activity_traits | 활동별 특성 점수 |
| activity_questions | AI 되묻기와 답변 |
| documents | 생성한 포트폴리오·이력서 |
| document_sentences | 문서의 문장 |
| sentence_sources | 문장별 근거 활동 |

### ERD

```mermaid
erDiagram
  users ||--o{ user_consents : agrees
  users ||--o{ profile_items : has
  users ||--o| trees : grows
  users ||--o{ diaries : writes
  users ||--o{ uploads : uploads
  users ||--o{ activities : owns
  users ||--o{ documents : creates
  diaries |o--o{ activities : yields
  uploads |o--o{ activities : yields
  activities ||--o{ activity_skills : uses
  activities ||--o{ activity_traits : scores
  activities ||--o{ activity_questions : asks
  documents ||--o{ document_sentences : contains
  document_sentences ||--o{ sentence_sources : cites
  activities ||--o{ sentence_sources : supports
  users {
    bigint id PK
    varchar name
    varchar email UK
    text password_hash
    varchar phone UK
    varchar anonymous_name
    varchar friend_code UK
    varchar desired_job
    timestamptz created_at
  }
  phone_verifications {
    bigint id PK
    varchar phone
    text code_hash
    varchar purpose
    timestamptz expires_at
    timestamptz verified_at
  }
  user_consents {
    bigint user_id PK, FK
    varchar type PK
    timestamptz agreed_at
  }
  profile_items {
    bigint id PK
    bigint user_id FK
    varchar type
    varchar title
    varchar organization
    date start_date
    date end_date
  }
  trees {
    bigint user_id PK, FK
    int length_cm
    int written_days
    date last_diary_date
  }
  diaries {
    bigint id PK
    bigint user_id FK
    text content
    date diary_date
    boolean is_draft
    varchar analysis_status
    timestamptz created_at
    timestamptz updated_at
  }
  uploads {
    bigint id PK
    bigint user_id FK
    varchar file_name
    varchar analysis_status
    text file_path
    timestamptz created_at
  }
  activities {
    bigint id PK
    bigint user_id FK
    bigint diary_id FK
    bigint upload_id FK
    varchar source
    varchar category
    varchar title
    date start_date
    date end_date
    text role
    text action
    text result
    varchar award
    varchar status
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at
  }
  activity_skills {
    bigint activity_id PK, FK
    varchar skill PK
  }
  activity_traits {
    bigint activity_id PK, FK
    varchar trait PK
    int points
  }
  activity_questions {
    bigint activity_id PK, FK
    int position PK
    text question
    text answer
  }
  documents {
    bigint id PK
    bigint user_id FK
    varchar template
    varchar title
    timestamptz created_at
    timestamptz updated_at
  }
  document_sentences {
    bigint id PK
    bigint document_id FK
    varchar section
    int position
    text content
    boolean is_user_edited
    boolean needs_check
  }
  sentence_sources {
    bigint sentence_id PK, FK
    bigint activity_id PK, FK
    timestamptz synced_at
  }
```

### 설계 메모

- 수집 바구니는 `activities.status = 'pending'`, 활동 목록은 `approved`이며 `deleted_at IS NULL`인 행입니다.
- 분석에 실패한 기록은 `diaries`·`uploads`의 `analysis_status = 'failed'`로 찾습니다.
- 일기를 삭제할 때는 먼저 연결된 활동에 `deleted_at`을 넣은 뒤 일기를 지웁니다.
- `activities.updated_at > sentence_sources.synced_at`이면 동기화가 필요한 문서입니다.
- 특성 레이더는 `activity_traits.points` 합계, 기록 요약은 날짜 조회로 계산해 별도 테이블이 없습니다.
- `phone_verifications`는 가입 전에도 쓰므로 `users`와 연결하지 않습니다.
- 선택 기능(친구·그룹, 기업 맞춤, 목표 관리, 내 양식 등) 테이블은 제외했습니다.

### 주요 테이블 스키마

```sql
-- 1. 계정
CREATE TABLE users (
  id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name           VARCHAR(50)  NOT NULL,
  email          VARCHAR(255) NOT NULL UNIQUE,
  password_hash  TEXT         NOT NULL,
  phone          VARCHAR(20)  NOT NULL UNIQUE,
  anonymous_name VARCHAR(50)  NOT NULL,
  friend_code    VARCHAR(12)  NOT NULL UNIQUE,
  desired_job    VARCHAR(100),
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE phone_verifications (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  phone       VARCHAR(20) NOT NULL,
  code_hash   TEXT        NOT NULL,
  purpose     VARCHAR(20) NOT NULL CHECK (purpose IN ('signup','reset_password')),
  expires_at  TIMESTAMPTZ NOT NULL,
  verified_at TIMESTAMPTZ
);

CREATE TABLE user_consents (
  user_id   BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type      VARCHAR(20) NOT NULL CHECK (type IN ('terms','privacy','ai_analysis')),
  agreed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, type)
);

CREATE TABLE profile_items (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id      BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type         VARCHAR(20) NOT NULL CHECK (type IN ('education','career')),
  title        VARCHAR(100) NOT NULL,
  organization VARCHAR(100),
  start_date   DATE,
  end_date     DATE
);

CREATE TABLE trees (
  user_id         BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  length_cm       INT  NOT NULL DEFAULT 0 CHECK (length_cm >= 0),
  written_days    INT  NOT NULL DEFAULT 0 CHECK (written_days >= 0),
  last_diary_date DATE
);

-- 2. 활동 기록
CREATE TABLE diaries (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content         TEXT   NOT NULL,
  diary_date      DATE   NOT NULL,  -- 오후 9시 마감 기준 날짜
  is_draft        BOOLEAN NOT NULL DEFAULT false,
  analysis_status VARCHAR(10) NOT NULL DEFAULT 'pending'
                  CHECK (analysis_status IN ('pending','done','failed')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_diaries_user_date ON diaries (user_id, diary_date);

CREATE TABLE uploads (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  file_name       VARCHAR(255) NOT NULL,
  analysis_status VARCHAR(10) NOT NULL DEFAULT 'pending'
                  CHECK (analysis_status IN ('pending','done','failed')),
  file_path       TEXT,  -- 인식 후 원본 삭제하면 NULL
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE activities (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  diary_id    BIGINT REFERENCES diaries(id) ON DELETE SET NULL,
  upload_id   BIGINT REFERENCES uploads(id) ON DELETE SET NULL,
  source      VARCHAR(10) NOT NULL CHECK (source IN ('diary','file','manual')),
  category    VARCHAR(20) NOT NULL CHECK (category IN
              ('project','activity','award','certificate','language','parttime')),
  title       VARCHAR(200) NOT NULL,
  start_date  DATE,
  end_date    DATE,
  role        TEXT,
  action      TEXT,
  result      TEXT,
  award       VARCHAR(100),
  status      VARCHAR(10) NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending','approved')),  -- pending = 수집 바구니
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at  TIMESTAMPTZ
);
CREATE INDEX idx_activities_user_status ON activities (user_id, status);

CREATE TABLE activity_skills (
  activity_id BIGINT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  skill       VARCHAR(50) NOT NULL,
  PRIMARY KEY (activity_id, skill)
);

CREATE TABLE activity_traits (
  activity_id BIGINT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  trait       VARCHAR(20) NOT NULL CHECK (trait IN
              ('job_fit','problem_solving','communication',
               'leadership','self_direction','digital_ai')),
  points      INT NOT NULL CHECK (points > 0),
  PRIMARY KEY (activity_id, trait)
);

CREATE TABLE activity_questions (
  activity_id BIGINT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  position    INT NOT NULL CHECK (position IN (1,2)),  -- 되묻기 최대 2개
  question    TEXT NOT NULL,
  answer      TEXT,
  PRIMARY KEY (activity_id, position)
);

-- 3. 포트폴리오
CREATE TABLE documents (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  template   VARCHAR(20) NOT NULL CHECK (template IN
             ('portfolio_ko','portfolio_en','resume')),
  title      VARCHAR(200) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE document_sentences (
  id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  document_id    BIGINT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  section        VARCHAR(30) NOT NULL,
  position       INT  NOT NULL,
  content        TEXT NOT NULL,
  is_user_edited BOOLEAN NOT NULL DEFAULT false,
  needs_check    BOOLEAN NOT NULL DEFAULT false,
  UNIQUE (document_id, section, position)
);

CREATE TABLE sentence_sources (
  sentence_id BIGINT NOT NULL REFERENCES document_sentences(id) ON DELETE CASCADE,
  activity_id BIGINT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  synced_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (sentence_id, activity_id)
);
```

---

## API 문서

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|:---:|---|---|---|---|:---:|
| GET | | | | | |
| POST | | | | | |
| PUT | | | | | |
| DELETE | | | | | |

---

## 배포 결과물

- **서비스 URL:**
- **시연 영상:** (선택)

### 실행 방법

```bash
# 환경 설정
cp .env.example .env

# 의존성 설치
npm install

# 실행
npm run dev
```

### 기술 스택

| 분류 | 사용 기술 |
|---|---|
| Frontend | Next.js |
| Backend | Next.js (API) |
| Database | PostgreSQL (개발: Docker, 배포: Neon), SQL 직접 작성 |
| Deployment | 웹 서버는 미정 |
| 기타 | 로그인 라이브러리 (추후 선정) |

---

## 회고 문서

> [KPT 방법론 참고](https://velog.io/@habwa/%EB%8B%A8%EA%B8%B0-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%ED%9A%8C%EA%B3%A0-KPT-%EB%B0%A9%EB%B2%95%EB%A1%A0)

### Keep — 잘 된 점, 다음에도 유지할 것

-
-
-

### Problem — 아쉬웠던 점, 개선이 필요한 것

-
-
-

### Try — 다음번에 시도해볼 것

-
-
-

### 팀원별 소감

**윤시연:**

>

**지유진:**

>

---

## 참고 자료

- [SDD(스펙 주도 개발) 이해하기](https://news.hada.io/topic?id=21338)
- [Software Design Document Best Practices](https://www.atlassian.com/work-management/project-management/design-document)
- [IA 정보구조도 작성 방법](https://brunch.co.kr/@nyonyo/7)
- [기획자 화면설계서 작성법](https://brunch.co.kr/@soup/10)
- [Figma 와이어프레임 가이드](https://www.figma.com/ko-kr/resource-library/what-is-wireframing/)
- [무료 Figma 와이어프레임 키트](https://www.figma.com/ko-kr/templates/wireframe-kits/)
- [와이어프레임 실전](https://www.elancer.co.kr/blog/view?seq=164)
- [ERD/DB 설계 총정리](https://inpa.tistory.com/entry/DB-%F0%9F%93%9A-%EB%8D%B0%EC%9D%B4%ED%84%B0-%EB%AA%A8%EB%8D%B8%EB%A7%81-%EA%B0%9C%EB%85%90-ERD-%EB%8B%A4%EC%9D%B4%EC%96%B4%EA%B7%B8%EB%9E%A8)
- [API 명세서 작성 가이드라인](https://velog.io/@sebinChu/BackEnd-API-%EB%AA%85%EC%84%B8%EC%84%9C-%EC%9E%91%EC%84%B1-%EA%B0%80%EC%9D%B4%EB%93%9C-%EB%9D%BC%EC%9D%B8)
- [좋은 README 작성하는 방법](https://velog.io/@sabo/good-readme)
- [단기 프로젝트 회고 KPT 방법론](https://velog.io/@habwa/%EB%8B%A8%EA%B8%B0-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%ED%9A%8C%EA%B3%A0-KPT-%EB%B0%A9%EB%B2%95%EB%A1%A0)
