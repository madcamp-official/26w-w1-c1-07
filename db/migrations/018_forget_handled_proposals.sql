-- 수집했거나 넘긴 제안의 내용을 지운다. 일기에서 지운 문장이 여기에 남지 않게 한다.
-- 같은 제안을 다시 보여 주지 않도록 제목과 근거 문장을 바꾼 값(SHA-256)만 남긴다(lib/proposal-marks.ts).
UPDATE proposals p SET data = jsonb_build_object('marks', COALESCE((
  SELECT jsonb_agg(DISTINCT encode(sha256(convert_to(text, 'UTF8')), 'hex'))
    FROM (
      SELECT 'title:' || (p.data ->> 'title') AS text
      UNION ALL SELECT 'quote:' || NULLIF(p.data ->> 'quote', '')
      UNION ALL SELECT 'quote:' || NULLIF(field ->> 'quote', '')
        FROM jsonb_array_elements(COALESCE(p.data -> 'fields', '[]')) AS field
    ) AS texts
   WHERE text IS NOT NULL
), '[]')) WHERE status <> 'pending';
