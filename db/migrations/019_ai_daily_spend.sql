-- 하루 동안 AI에 쓴 금액의 합계. 서비스 전체의 하루 한도를 지키는 데 쓴다.
-- ai_runs는 탈퇴하거나 게스트가 나가면 함께 지워지므로, 누가 썼는지 남기지 않고 합계만 따로 둔다.
CREATE TABLE ai_daily_spend (
  day      date NOT NULL,
  guest    boolean NOT NULL,
  dollars  numeric(12, 6) NOT NULL DEFAULT 0,
  PRIMARY KEY (day, guest)
);
