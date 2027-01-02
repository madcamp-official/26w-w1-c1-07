import { countChars } from "@/lib/document-rules";

// AI보다 코드가 정확한 검사. AI를 부르지 않는다.
type Sentence = { text: string; evidence: string[] };

// "1,200명"과 "1200명", "05"와 "5"를 같은 숫자로 본다.
const numbersIn = (text: string) =>
  (text.replace(/(?<=\d),(?=\d{3})/g, "").match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
const wordsIn = (text: string) =>
  (text.match(/[A-Za-z][A-Za-z0-9+#.]*/g) ?? []).map((word) => word.toLowerCase().replace(/\.$/, ""));

export function checkByCode(
  sentences: Sentence[],
  charLimit: number,
  // 희망 직무와 회사 이름에 들어 있는 숫자와 영어는 근거가 없어도 된다.
  targetText: string,
  // 영문 문서는 모든 낱말이 영어이므로 낱말을 비교하지 않는다.
  english = false,
) {
  const problems: { index: number | null; reason: string }[] = [];

  sentences.forEach((sentence, index) => {
    const { evidence } = sentence;
    if (evidence.length === 0) {
      problems.push({ index, reason: "근거가 된 기록이 없습니다." });
      return;
    }
    const allowed = [...evidence, targetText].join("\n");
    const knownNumbers = new Set(numbersIn(allowed));
    const number = numbersIn(sentence.text).find((value) => !knownNumbers.has(value));
    if (number !== undefined) {
      problems.push({ index, reason: `숫자 ${number}이(가) 근거가 된 기록에 없습니다.` });
    }
    // 영어 낱말은 프로그램이나 기술의 이름인 경우가 많다.
    const knownWords = new Set(wordsIn(allowed));
    const word = english ? undefined : wordsIn(sentence.text).find((value) => !knownWords.has(value));
    if (word !== undefined) {
      problems.push({ index, reason: `'${word}'이(가) 근거가 된 기록에 없습니다.` });
    }
  });

  const length = countChars(sentences.map((sentence) => sentence.text).join(" "));
  if (length > charLimit) {
    problems.push({
      index: null,
      reason: `공백 포함 ${length}자로 제한 ${charLimit}자를 넘었습니다. 덜 중요한 내용을 빼서 줄이세요.`,
    });
  }
  return problems;
}
