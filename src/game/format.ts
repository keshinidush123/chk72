const GU_DIGITS = ['૦', '૧', '૨', '૩', '૪', '૫', '૬', '૭', '૮', '૯'];

export function toGuNum(value: number | string): string {
  return String(value)
    .split('')
    .map((ch) => (ch >= '0' && ch <= '9' ? GU_DIGITS[Number(ch)] : ch))
    .join('');
}

export function formatGuTime(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${toGuNum(mins)}:${toGuNum(String(secs).padStart(2, '0'))}`;
}
