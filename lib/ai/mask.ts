// AI에게 보내기 전에 연락처와 주민등록번호를 가린다. 일기, 파일, 채용 공고의 글에 모두 쓴다.
const RULES: [RegExp, string][] = [
  [/(?<!\d)\d{6}-[1-8]\d{6}(?!\d)/g, "[주민등록번호]"],
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[이메일]"],
  [/(?<!\d)(?:\+82[-. ]?|0)1[016789][-. ]?\d{3,4}[-. ]?\d{4}(?!\d)/g, "[전화번호]"],
  [/(?<!\d)0\d{1,2}-\d{3,4}-\d{4}(?!\d)/g, "[전화번호]"],
];

export const maskPersonal = (text: string) =>
  RULES.reduce((masked, [pattern, label]) => masked.replace(pattern, label), text);
