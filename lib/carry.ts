// 내 방에서 서류첩을 들고 서가로 가는 중인지. 서가가 이어지는 움직임을 보여 줄지 정한다.
// 주소를 직접 열거나 메뉴로 들어오면 움직임 없이 바로 보여 준다.
const LIMIT = 10_000;
let since = 0;

export const pickUp = () => void (since = Date.now());
export const putDown = () => void (since = 0);
export const isCarrying = () => Date.now() - since < LIMIT;
