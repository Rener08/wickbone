// 《残灯 WICKBONE》全部原创设定、文本与数值。
export const W = 1280;
export const H = 720;
export const ARENA = { x: 98, y: 92, w: 1084, h: 550 };
export const CX = ARENA.x + ARENA.w / 2;
export const CY = ARENA.y + ARENA.h / 2;
export const DOOR_HALF = 38;
export const DIRS = ['n', 'e', 's', 'w'];
export const DELTA = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
export const OPP = { n: 's', s: 'n', e: 'w', w: 'e' };

export const ACTS = [
  {
    no: '第一夜', roman: 'I', name: '潮灯井', en: 'THE TIDEMILL',
    epigraph: '井水咸得像有人一直在里面哭。',
    wall: '#0c1c1a', wallHi: '#1d3631', wallLo: '#071311',
    floor: '#38564f', floorHi: '#47665d', floorLo: '#2c4741', line: '#52766c',
    ink: '#07110f', accent: '#f0b860', sub: '#8ec9b6', enemy: '#ff8965',
    bg: '#122724', paper: '#e8dcc2',
  },
  {
    no: '第二夜', roman: 'II', name: '锈帷花房', en: 'THE RUST CONSERVATORY',
    epigraph: '每一朵花，都记得一个被缝错的名字。',
    wall: '#211315', wallHi: '#40262a', wallLo: '#120a0b',
    floor: '#5d4037', floorHi: '#735044', floorLo: '#4c342e', line: '#8b6253',
    ink: '#130909', accent: '#f0b35e', sub: '#d18a7b', enemy: '#ff9b64',
    bg: '#2e1d1d', paper: '#ead9bb',
  },
  {
    no: '第三夜', roman: 'III', name: '燃尽之厅', en: 'THE HALL OF BURNT NAMES',
    epigraph: '在最深的黑里，灯只不过是另一种伤口。',
    wall: '#13111f', wallHi: '#2a2541', wallLo: '#0b0913',
    floor: '#322c49', floorHi: '#403958', floorLo: '#27223a', line: '#5a507b',
    ink: '#080711', accent: '#f0bd65', sub: '#b87586', enemy: '#ff886e',
    bg: '#1b172c', paper: '#e8dcc6',
  },
];

// 玩家基础属性；所有残物只修改这些属性或触发通用“特殊”效果。
export const BASE_STATS = {
  damage: 12, fireRate: 2.15, projSpeed: 500, range: 490,
  shotCount: 1, spreadDeg: 4.5, shotSize: 7, pierce: 0, homing: 0,
  moveSpeed: 245, dashCooldown: 0.9, maxHp: 3, shield: 0, orbits: 0,
  oilBonus: 0, lifesteal: 0, lowHpRage: 0,
};

// mods 的数值除 shotCount / pierce / maxHp / shield / orbits 外，均为基础值的百分比增减。
export const ITEMS = [
  {
    id: 'forked_wick', name: '三岔灯芯', en: 'FORKED WICK', rarity: 'common', icon: 'wick3',
    mods: { shotCount: 2, damage: -0.12, spreadDeg: 5.5 },
    effect: '光屑 +2，三岔散射；伤害 -12%',
    flavor: '点一根也是亮，点三根就有点吵。',
  },
  {
    id: 'moon_shard', name: '碎月镜', en: 'CRACKED MOON', rarity: 'rare', icon: 'moon',
    mods: { shotSize: 0.35, pierce: 1, projSpeed: -0.08 },
    effect: '光屑体积 +35%，可穿透 1 个敌人；飞行速度 -8%',
    flavor: '月亮碎掉那晚，所有人都看见了两个自己。',
  },
  {
    id: 'long_oil', name: '长明油', en: 'LONG OIL', rarity: 'common', icon: 'oil',
    mods: { fireRate: 0.22, projSpeed: 0.10 },
    effect: '射击速度 +22%，光屑飞行速度 +10%',
    flavor: '省着用。上一任灯芯也这么想。',
  },
  {
    id: 'steeple_needle', name: '尖顶帽针', en: 'STEEPLE NEEDLE', rarity: 'common', icon: 'needle',
    mods: { damage: 0.38, shotSize: -0.15 },
    effect: '伤害 +38%；光屑体积 -15%',
    flavor: '绣娘用它别住帽檐，也用它别住尖叫。',
  },
  {
    id: 'husk_cicada', name: '风干蝉', en: 'HUSK CICADA', rarity: 'common', icon: 'cicada',
    mods: { projSpeed: 0.28, range: 0.20 },
    effect: '光屑飞行速度 +28%，射程 +20%',
    flavor: '它还在叫。只是声音被风落下了。',
  },
  {
    id: 'echo_bell', name: '回音铃', en: 'ECHO BELL', rarity: 'common', icon: 'bell',
    mods: { shotCount: 1, spreadDeg: 8, damage: -0.08 },
    effect: '光屑 +1，散布增大；伤害 -8%',
    flavor: '摇一下，听见两下。另一声是从墙里面传来的。',
  },
  {
    id: 'wayfinding_moth', name: '引路蛾', en: 'WAYFINDING MOTH', rarity: 'rare', icon: 'moth',
    mods: { homing: 0.82, projSpeed: 0.08 },
    effect: '光屑会自动拐向附近的敌人',
    flavor: '它也不知道路，但它记得哪盏灯没关。',
  },
  {
    id: 'palm_brazier', name: '暖手炉', en: 'PALM BRAZIER', rarity: 'common', icon: 'brazier',
    mods: { maxHp: 1, fireRate: 0.10 },
    effect: '灯焰上限 +1 并回复 1；射击速度 +10%',
    flavor: '握住它，就像握住某个还没走远的人。',
  },
  {
    id: 'zoetrope_core', name: '走马灯芯', en: 'ZOETROPE CORE', rarity: 'common', icon: 'zoetrope',
    mods: { fireRate: 0.32, damage: -0.10 },
    effect: '射击速度 +32%；伤害 -10%',
    flavor: '转得越快，夜就越短。',
  },
  {
    id: 'iron_sole', name: '铁鞋掌', en: 'IRON SOLE', rarity: 'common', icon: 'sole',
    mods: { moveSpeed: 0.15, dashCooldown: -0.30 },
    effect: '移动速度 +15%，闪避冷却 -30%',
    flavor: '走夜路的人，鞋底都藏着半座钟。',
  },
  {
    id: 'firefly_net', name: '捕萤网', en: 'FIREFLY NET', rarity: 'common', icon: 'net',
    mods: { range: 0.30, shotSize: 0.25, projSpeed: -0.05 },
    effect: '射程 +30%，光屑体积 +25%；飞行速度 -5%',
    flavor: '网眼里漏掉的那只，后来成了守夜人。',
  },
  {
    id: 'porcelain_heart', name: '碎瓷心', en: 'PORCELAIN HEART', rarity: 'rare', icon: 'porcelain',
    mods: { maxHp: 1, lowHpRage: 0.35 },
    effect: '灯焰上限 +1 并回复 1；仅剩 1 灯焰时伤害 +35%',
    flavor: '完整的时候，它只是只杯子。',
  },
  {
    id: 'crooked_coin', name: '歪孔钱', en: 'CROOKED COIN', rarity: 'common', icon: 'coin',
    mods: { oilBonus: 1, damage: 0.12 },
    effect: '每清空一间房额外获得 1 灯油；伤害 +12%',
    flavor: '正面是灯，反面也是灯。所以它买不到回家的路。',
  },
  {
    id: 'warden_tooth', name: '守夜人的牙', en: "WARDEN'S TOOTH", rarity: 'rare', icon: 'tooth',
    mods: { damage: 0.22, lifesteal: 0.10 },
    effect: '伤害 +22%；击杀敌人时有 10% 概率回复 1 灯焰',
    flavor: '他笑起来的时候，所有蜡烛都矮了一截。',
  },
  {
    id: 'wax_guard', name: '融蜡护符', en: 'WAX TALISMAN', rarity: 'rare', icon: 'wax',
    mods: { shield: 1 },
    effect: '每间房可抵挡第一次伤害',
    flavor: '替你挡住一次。只有一次，因为它也在害怕。',
  },
  {
    id: 'hedgehog_yarn', name: '刺猬毛线', en: 'HEDGEHOG YARN', rarity: 'rare', icon: 'yarn',
    mods: { orbits: 1, moveSpeed: 0.05 },
    effect: '一枚刺线球环绕身侧，撞击敌人造成伤害；移速 +5%',
    flavor: '它绕着灯转圈，像在找一个肯收留它的口袋。',
  },
  {
    id: 'blank_tag', name: '无字名签', en: 'BLANK NAME-TAG', rarity: 'rare', icon: 'tag',
    mods: { shotCount: 1, damage: 0.12, fireRate: -0.12 },
    effect: '光屑 +1，伤害 +12%；射击速度 -12%',
    flavor: '没有名字的人，连黑暗都叫不住他。',
  },
];

export const ITEM_BY_ID = Object.fromEntries(ITEMS.map(i => [i.id, i]));

export function pickItemIds(owned, count, rng) {
  const pool = ITEMS.filter(i => !owned.has(i.id));
  const out = [];
  while (out.length < count && pool.length) {
    let total = 0;
    for (const it of pool) total += it.rarity === 'rare' ? 0.7 : 1.15;
    let roll = rng.next() * total;
    let idx = 0;
    for (let i = 0; i < pool.length; i++) {
      roll -= pool[i].rarity === 'rare' ? 0.7 : 1.15;
      if (roll <= 0) { idx = i; break; }
      idx = i;
    }
    out.push(pool[idx].id);
    pool.splice(idx, 1);
  }
  return out;
}

export const ENEMIES = {
  inkling:  { name: '墨团',     hp: 23, speed: 108, r: 17 },
  moth:     { name: '纸蛾',     hp: 15, speed: 138, r: 15 },
  candle:   { name: '烛眼',     hp: 28, speed: 88,  r: 17 },
  roller:   { name: '针线球',   hp: 30, speed: 198, r: 18 },
  glove:    { name: '空手套',   hp: 26, speed: 128, r: 17 },
  bloom:    { name: '笑面花',   hp: 46, speed: 0,   r: 22 },
  wax:      { name: '蜡泪',     hp: 31, speed: 94,  r: 17 },
  shade:    { name: '熄影',     hp: 24, speed: 118, r: 16 },
  bell:     { name: '哑铃',     hp: 40, speed: 82,  r: 19 },
};

export const ACT_POOLS = [
  [['inkling', 4], ['moth', 3], ['candle', 2]],
  [['roller', 3], ['glove', 3], ['bloom', 2.5], ['candle', 1.2], ['inkling', 1]],
  [['wax', 3], ['shade', 3], ['bell', 2.2], ['bloom', 1.2], ['roller', 1]],
];

export const BOSSES = [
  {
    id: 'bellman', name: '长脚更夫', title: '打更人 · 梆子', hp: 225, r: 40,
    intro: '“天干物燥——小心火烛——”',
    defeat: '梆子滚进水里。今夜，没有人报时。',
  },
  {
    id: 'stitcher', name: '锈帷绣娘', title: '倒悬花房的裁缝', hp: 315, r: 43,
    intro: '“别动，线头又歪了。”',
    defeat: '最后一根线崩断。花房里的名字，一下子全安静了。',
  },
  {
    id: 'lamplighter', name: '无面守夜人', title: '第一位续芯', hp: 430, r: 46,
    intro: '“你终于来了……上一个，第几个来着？”',
    defeat: '它摸了摸自己的脸。那里什么也没有，却像是在笑。',
  },
];

export const LORE = [
  {
    id: 'lore_0', title: '残页 · 井壁上的粉笔字', source: '潮灯井 · 排水道',
    body: '“第一百三十七条守夜须知：灯焰变绿，说明它在想家。给灯讲个笑话，别讲太长的，它耐心不好。\n\n又及：如果听见井底有人叫你的小名，不要答应。先看看那个人有没有影子。很遗憾，我们这里的人大多没有。”',
    note: '粉笔字歪歪扭扭，末尾画着一个笑脸。笑脸被水晕开了，像在往下滴。',
  },
  {
    id: 'lore_1', title: '残页 · 绣娘的账本', source: '锈帷花房 · 花瓣背面',
    body: '“王阿满，七岁，缝在北边第三朵灯笼花里。\n陈小满，八岁，缝在南边第一朵。\n小烬——线不够了。先空着。\n\n每个名字都要绣得工整。绣歪了，夜里会从花里爬出来，很吵。我把他们养得很好。花开了，他们就不用再害怕被忘记。”',
    note: '纸页上有一截生锈的针脚，把“小烬”两个字圈了起来。圈得很紧。',
  },
  {
    id: 'lore_2', title: '残页 · 没有署名的信', source: '燃尽之厅 · 灰烬里',
    body: '“给第二百三十八任续芯：\n\n对不起。他们都说，只要灯还亮着，镇上的人就不会走散。可是没有人问过被留在灯里的那一个，会不会冷。\n\n我忘了自己叫什么了。你要是走到这里，能不能替我想一个？随便什么都行。‘阿灯’也行。\n\n——第一位续芯，也是最后一位自愿的。”',
    note: '信纸边缘被烧掉了，落款处只有一个按得很深的指印。',
  },
];

export const STORY = {
  opening: [
    {
      kicker: '序 · 记名夜', title: '长明灯又饿了',
      body: '晦港的灯每七年要吃掉一个名字。今年，记名官念到“小烬”时，整条街的人忽然都不认识这个孩子了。\n\n只有雨披上的补丁还记得。',
      mark: '一',
    },
    {
      kicker: '于是，小烬提起了灯', title: '从塔基的排水井滑下去',
      body: '地底没有海，只有一座倒着生长的灯城。\n\n灯泡是别人的眼睛，门后是被划掉的名字。它们有的在哭，有的在磨牙，还有的，只是很久没有人陪它玩了。',
      mark: '二',
    },
    {
      kicker: '守夜手记 · 第一条', title: '灯要亮着，名字才算活着',
      body: '用光屑赶走那些“残响”，找到通往燃尽之厅的路。\n\n别信所有会说话的花，尤其别信那些说“只吃一口”的。\n\n——以及，如果灯开始变绿，记得给它讲个笑话。',
      mark: '三',
    },
  ],
  floors: {
    1: [
      {
        kicker: '第二夜 · 锈帷花房', title: '被缝住的名字会开花',
        body: '打更人倒下后，井壁裂开一道向下的门。门后没有风，只有一股晒过头的棉花味。\n\n这里的花都很懂礼貌。它们会叫出你的乳名，会夸你的灯好看，还会问你——能不能再留下来坐一会儿。',
        mark: 'II',
      },
    ],
    2: [
      {
        kicker: '第三夜 · 燃尽之厅', title: '在灯芯尽头，有个人没有脸',
        body: '整座花房在你身后合上了。向下的阶梯是一排排烧焦的名字，踩上去会发出很轻的“对不起”。\n\n最深处亮着一盏比房子还大的灯。灯前站着一个人，兜帽里什么也没有。\n\n“你终于来了。”它说，“上一个……第几个来着？”',
        mark: 'III',
      },
    ],
  },
  ending: [
    {
      kicker: '终 · 灯下无面人', title: '“你叫什么名字？”',
      body: '无面守夜人挡在最后的长明灯前。\n\n它记得每一届续芯的身高、鞋码和哭声，唯独不记得自己的名字。\n\n“吹灭它，”它说，“我就可以下班了。”',
      mark: '终',
    },
    {
      kicker: '小烬举起了灯', title: '然后，吹了一口气。',
      body: '长明灯晃了晃，像一个终于被允许打完哈欠的老人，灭了。\n\n黑暗里没有怪物。\n\n黑暗里，全是被叫错太久的名字。',
      mark: '呼',
    },
    {
      kicker: '天亮', title: '这一次，换整座城守夜',
      body: '那天之后，晦港的人夜里依然点灯。\n\n不是为了驱赶黑暗，而是为了看清彼此的脸。\n\n小烬把半截残灯挂回塔基的墙上——灯油早已烧尽，灯罩里只剩一只睡得四脚朝天的引路蛾。',
      mark: '晓',
    },
    {
      kicker: '尾声', title: '请记住：小烬',
      body: '第二天清早，镇上的记名官翻开名册，发现最后一页多了一行歪歪扭扭的字：\n\n“小烬，仍在。”\n\n名册旁搁着三页残纸，和一个还没熄的小问题——如果灯可以不靠孩子亮着，那它一开始，为什么非要吃人呢？',
      mark: '烬',
    },
  ],
};

export const DEATH_LINES = [
  '灯灭了。但这一次，不是你的错。',
  '井底多了一盏小小的、还没凉透的灯。',
  '名字掉进土里。春天也许会发芽——别让园丁听见。',
  '你听见有人在很远的地方喊你。这次，可以先不答应。',
  '黑暗中，有谁替你盖好了雨披。',
  '长夜还长。先把灯重新点上。',
];

export const TIPS = [
  '闪避（空格）穿过弹幕时不会受伤。别省着用。',
  '受伤后有短暂的无敌时间——趁现在拉开距离。',
  '房间清空后，四扇门才会重新打开。',
  '宝箱房的两个残物只能选一个。选你真正会用的。',
  '商店的铜锁匣需要 1 把铜钥；灯油可以买下其余三件残物。',
  '残页不会提升战力，但会告诉你这盏灯为什么亮着。',
  '剩 1 盏灯焰时，碎瓷心会让你打得更疼。',
  '火柴会炸伤自己。放下之后，记得跑远一点。',
  '击败每层守夜人后，会打开通往下一夜的阶梯。',
  '长脚更夫冲撞前会露出发亮的路。往旁边让一步就行。',
  '绣娘的针线只在细红线亮起时才有杀伤力。',
  '无面守夜人的灯束旋转前，先找好两根灯束之间的空当。',
];
