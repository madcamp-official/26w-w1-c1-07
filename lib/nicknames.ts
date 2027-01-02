import { randomInt } from "node:crypto";

// 다른 사용자에게 실명 대신 보이는 익명 이름
const FIRST = ["고요한", "느긋한", "다정한", "단단한", "맑은", "배부른", "부지런한", "포근한"];
const SECOND = ["나무꾼", "산책자", "정원사", "여행자", "기록가", "관찰자", "이야기꾼", "숲지기"];

export const createNickname = () =>
  FIRST[randomInt(FIRST.length)] + SECOND[randomInt(SECOND.length)];
