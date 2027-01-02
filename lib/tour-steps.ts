import type { FairyPose } from "@/app/components/fairy";
import type { RoomObject } from "@/app/components/home-room";

// 숲의 요정이 들려주는 안내. 대사를 고치거나 순서를 바꾸려면 이 파일만 고친다.
export const FAIRY = "초롱";

export type TourStep = {
  place: string;
  // 요정의 말
  says: string;
  // 요정의 모습. 없으면 처음 날아온 모습이다.
  pose?: FairyPose;
  // 이 차례에 받는 것. join은 가입과 로그인, profile은 내 정보이다.
  ask?: "join" | "profile";
  // 방에서 비출 물건. 없으면 방 전체를 보여 준다.
  object?: RoomObject;
  // 그 물건에서 할 수 있는 일을 보여 주는 쪽지. icon은 app/paper/app.css의 cutIcon이다.
  note?: { icon: string; title: string; lines: string[] };
};

export const TOUR: TourStep[] = [
  {
    place: "숲의 입구",
    says: `안녕! 나는 이 숲을 돌보는 요정, ${FAIRY}이야. 네가 하루를 적으면 숲이 깨어나. 같이 둘러볼래?`,
  },
  {
    place: "일기장",
    pose: "write",
    says: "여기는 일기장이야. 잘 쓰지 않아도 괜찮아. 오늘 한 일을 네 말투로 편하게 들려줘.",
    object: "diary",
    note: {
      icon: "journal",
      title: "이렇게 써도 충분해요",
      lines: ["축제 부스 회의를 내가 진행했다. 장단점을 표로 정리했더니 금방 정해졌다. 은근 뿌듯."],
    },
  },
  {
    place: "활동 수집",
    pose: "magnifier",
    says: "일기 속에서 경험을 찾으면 잎사귀로 건네줄게. 맞는지 확인하고 담는 건 네 몫이야.",
    object: "diary",
    note: {
      icon: "leaf",
      title: "일기에서 찾은 활동",
      lines: ["활동: 동아리 축제 부스 기획", "역할: 회의 진행", "결과: 장단점 비교표, 안건 결정"],
    },
  },
  {
    place: "파일",
    pose: "glasses",
    says: "상장이나 수료증이 있어? 여기에 올리면 그 안의 활동도 찾아볼게.",
    note: {
      icon: "upload",
      title: "올릴 수 있는 파일",
      lines: ["상장, 수료증, 어학 성적표", "전에 쓴 이력서, 포트폴리오", "내용을 읽은 뒤 원본은 지워요"],
    },
  },
  {
    place: "책장",
    pose: "read",
    says: "네가 쓴 일기는 달마다 책이 돼. 언제든 다시 펼쳐 볼 수 있어.",
    object: "shelf",
  },
  {
    place: "모은 활동",
    pose: "leaf",
    says: "수집한 경험은 나무의 잎이 돼. 잎을 눌러 내용을 보고 고칠 수 있어.",
    object: "tree",
    note: {
      icon: "leaf",
      title: "잎이 달리는 가지",
      lines: ["대회·공모전, 프로젝트", "인턴·아르바이트", "동아리·봉사, 배움·기타"],
    },
  },
  {
    place: "나의 나무",
    pose: "branch",
    says: "일기를 쓴 날마다 나무가 2cm 자라. 씨앗이 어떤 나무가 될지 궁금하지?",
    object: "tree",
    note: { icon: "tree", title: "나무가 자라는 순서", lines: ["씨앗 → 새싹 → 묘목 → 나무 → 거목"] },
  },
  {
    place: "서가",
    pose: "stump",
    says: "모은 잎으로 이력서, 포트폴리오, 자기소개서 초안을 만들어 줄게. 제출 전에 꼭 한 번 읽어 봐.",
    object: "folder",
  },
  {
    place: "친구 숲",
    pose: "telescope",
    // 그룹에서는 오늘 기록했는지도 보이므로, 친구에게 보이는 것만 말한다.
    says: "친구 숲에도 놀러 갈 수 있어. 친구에게는 일기 대신 나무와 별명만 보이니 안심해.",
    object: "window",
  },
  {
    // 이미 로그인한 사람에게는 보이지 않는다.
    place: "가입과 로그인",
    pose: "walk",
    says: "이제 네 숲을 만들 차례야. 가입하거나 로그인하면 네 기록을 잘 간직해 둘게.",
    ask: "join",
  },
  {
    place: "내 정보",
    pose: "hat",
    says: "이름, 학력, 희망 직무를 알려 줘. 문서를 만들 때 쓸게.",
    ask: "profile",
  },
  {
    place: "첫 일기",
    pose: "dandelion",
    says: "구경 끝! 첫 씨앗을 심어 볼까? 오늘 있었던 일, 한 줄이면 충분해.",
    object: "diary",
  },
];
