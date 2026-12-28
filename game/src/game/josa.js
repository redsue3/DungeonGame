// 받침에 따라 조사 고르기: j('슬라임', '을를') → '슬라임을'
export function j(word, pair) {
  const w = String(word); const ch = w.charCodeAt(w.length - 1);
  const has = ch >= 0xac00 && ch <= 0xd7a3 ? (ch - 0xac00) % 28 : 0; // 받침 번호 (0 = 없음, 8 = ㄹ)
  if (pair === '으로') return w + (has && has !== 8 ? '으로' : '로');
  return w + (has ? pair[0] : pair[1]);
}
