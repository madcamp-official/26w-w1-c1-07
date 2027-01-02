// 숲 구경을 하다가 가입하러 갔는지. 가입 화면과 카카오를 거쳐도 이 탭에 남아 있다.
const KEY = "choroc_tour";

// 가입을 마치고 돌아올 자리. 내 정보를 적는 차례이다.
export const TOUR_RESUME = "/tour?step=profile";

export function setTouring(on: boolean) {
  try {
    if (on) sessionStorage.setItem(KEY, "1");
    else sessionStorage.removeItem(KEY);
  } catch {
    // 저장소를 막아 두었으면 가입한 뒤 처음부터 구경한다.
  }
}

export function isTouring() {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
