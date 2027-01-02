// 페이지를 새로 연다. 로그인한 사람이 바뀔 때 이전 사용자의 화면이 브라우저에 남지 않게 한다.
export function openPage(url: string) {
  window.location.assign(url);
}
