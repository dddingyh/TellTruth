// 校验题库是否符合出题规则：node check.js
const CASES = require('./cases.js');
const RANDOM_GUESS = 1 / 4, MAX_LEN_GAP = 0.3;
let bad = 0;
const must = (ok, c, msg) => { if (!ok) { bad++; console.error(`✗ ${c.id}: ${msg}`); } };
const slots = new Set();

for (const c of CASES) {
  const ids = c.people.map(p => p.id), real = ids.filter(i => i !== c.fake);
  must(ids.length === 4 && new Set(ids).size === 4 && real.length === 3, c, '必须是 4 个人，其中 1 个假的');
  must(c.rounds.length === 3 && c.rounds.every(r => r.length === 2), c, '必须是 3 轮，每轮 2 题');
  const qs = c.rounds.flat();
  for (const x of qs) {
    must(ids.every(i => x.a[i]) && Object.keys(x.a).length === 4, c, `「${x.q}」缺回答`);
    if (x.flaw) must(new Set(x.flaw.by).size >= 2 && x.flaw.by.every(i => real.includes(i)) && x.flaw.why, c, `「${x.q}」的破绽要有至少 2 个真人印证`);
    if (x.decoy) must(real.includes(x.decoy.who) && x.decoy.why, c, `「${x.q}」的干扰项必须在真人身上`);
  }
  const perRound = c.rounds.map(r => r.filter(x => x.flaw).length);
  must([...perRound].sort().join() === '0,1,2', c, `三轮的破绽数应为 0、1、2 各一轮，现在是 ${perRound}`);
  slots.add(perRound.indexOf(2));
  must(qs.filter(x => x.decoy).length >= 2, c, '至少 2 个干扰项');

  // 枚举玩家的 8 种选题路径
  const paths = c.rounds.reduce((ps, r) => ps.flatMap(p => r.map(x => [...p, x])), [[]]);
  const hits = paths.map(p => p.filter(x => x.flaw).length);
  must(Math.min(...hits) >= 1, c, '存在一条碰不到破绽的路径');
  must(Math.max(...hits) < 3, c, '存在一条每题都有破绽的路径');

  // 假的那个人不能靠回答长短被认出来
  const len = i => qs.reduce((s, x) => s + x.a[i].length, 0) / qs.length;
  const avg = real.reduce((s, i) => s + len(i), 0) / 3, gap = len(c.fake) / avg - 1;
  must(Math.abs(gap) <= MAX_LEN_GAP, c, `假的人回答长度偏差 ${(gap * 100).toFixed(0)}%`);
  console.log(`${c.title} 每轮破绽 ${perRound.join('/')}，${paths.length} 条路径碰到的破绽数 ${hits.join(' ')}，假人回答长度偏差 ${(gap * 100).toFixed(0)}%`);
}
must(slots.size > 1, { id: '全部' }, '保底轮总在同一个位置，会被玩家摸出规律');
console.log(bad ? `${bad} 处不合格` : `全部合格（瞎猜命中率 ${RANDOM_GUESS * 100}%）`);
process.exit(bad ? 1 : 0);
