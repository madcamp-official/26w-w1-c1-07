const dateTime = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Asia/Seoul",
});
export const formatDateTime = (at: Date) => dateTime.format(at);
