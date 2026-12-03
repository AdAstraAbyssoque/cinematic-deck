// One entry per beat id. en = what the speaker says, zh = 中文理解, cue = stage direction / evidence scope.
export const NOTES = {
  'intro.title': {
    en: 'Every dot you will see is a person. Wait for the number to finish forming before you speak.',
    zh: '你接下来看到的每一个点都是一个人。等数字成形之后再开口。',
    cue: '等粒子组成数字再开口。',
  },
  'intro.grid': {
    en: 'The same particles now become ten thousand people. One in eight of them is highlighted.',
    zh: '同一批粒子变成一万个人，其中八分之一被高亮。',
    cue: '先指点阵，再读大数字。示例数据，请替换为真实来源。',
  },
  'evidence.pools': {
    en: 'Two pools compete for the same 120 places. Pool A has three times as many candidates.',
    zh: '两个竞争池争夺同样的 120 个名额，A 池的人数是 B 池的三倍。',
    cue: '等金点落定，再说三倍。',
  },
  'evidence.chain': {
    en: 'Resources shape preparation, preparation shapes performance, and performance shapes the outcome.',
    zh: '资源影响准备，准备影响表现，表现影响结果。',
    cue: '跟着连线从左到右讲。',
  },
  'evidence.verdict': {
    en: 'Close the section on the criteria you set at the start.',
    zh: '用开头确立的标准为这一部分收尾。',
    cue: '三个圆环依次出现，逐个读。',
  },
  'close.end': {
    en: 'Make the audience feel the data. Then let them read it. Thank you.',
    zh: '先让观众感受到数据，再让他们读懂它。谢谢大家。',
    cue: '讲完停在此页进入问答。按 R 打开参考文献。',
  },
};
