// 蓬溪中学 · 时光影集 v33「童年奇遇」：八位被选召的孩子与八只初代数码宝贝伙伴 3D 雕塑工厂
// 严格 0 新增 WebGL 纹理：全部复用 childhood-mascots.js 的 vertexColors 共享材质与 loft/loftZ/loftBone 雕塑合批工具
// 造型比例与色彩严格参照初代第一季官方 TV 设定，统一面向 +Z、脚底精准落于 y=0。
import * as T from 'three';
import {
  buildAgumonSculpt,
  loft,
  loftZ,
  loftBone,
  SculptBatch,
  makeSoftFootShadow,
} from './childhood-mascots.js?v=45';

export const DIGIMON_PAIRS = [
  {
    id: 'pair_tai',
    kidId: 'tai',
    monId: 'agumon',
    kidName: '八神太一',
    monName: '亚古兽',
    crest: '勇气',
    kidHeight: 1.42,
    monHeight: 1.02,
    lines: [
      '「哇，蓬中的 400 米标准大操场和文昌大楼两段大石梯也太带劲了！要不要一起冲上去踢场球？」',
      '「亚古兽刚才顺着阶梯爬到沁馨苑，又往街对面零食有鸣张望了半天，闻到香味都走不动道啦！」',
      '「只要有伙伴在身边，不管四级台地有多高，一步一步跑上去都会变成难忘的夏天！」',
    ],
    followLine: '太一和亚古兽兴冲冲地跟在你身后，一起逛一截蓬溪中学～',
    photoQuote: '那年夏天在凤凰山下学苑路 289 号，好像真遇见了太一和亚古兽。',
  },
  {
    id: 'pair_matt',
    kidId: 'matt',
    monId: 'gabumon',
    kidName: '石田大和',
    monName: '加布兽',
    crest: '友情',
    kidHeight: 1.46,
    monHeight: 1.05,
    lines: [
      '「傍晚吹过怀昔园和凤凰山麓的风很安静，特别适合站在状元桥边吹一会儿口琴。」',
      '「加布兽有点害羞，不过它很喜欢晚自习时文昌大楼亮起一排排暖灯的样子。」',
      '「好朋友不用天天挂在嘴边，哪怕毕业各奔东西，只要回头看，彼此都在就够了。」',
    ],
    followLine: '阿和把口琴揣回兜里，和加布兽安安静静陪你走一段路～',
    photoQuote: '晚风吹过怀昔园状元桥，像阿和在夏天傍晚吹起的那段口琴。',
  },
  {
    id: 'pair_sora',
    kidId: 'sora',
    monId: 'biyomon',
    kidName: '武之内素娜',
    monName: '比丘兽',
    crest: '爱心',
    kidHeight: 1.43,
    monHeight: 0.86,
    lines: [
      '「学苑路正门德才广场和书案路的树荫真舒服！比丘兽一路都在盯着凤凰山上盘旋的小鸟看呢。」',
      '「下课铃一响，大家结伴顺着长石梯往沁馨苑赶饭的样子，真的好有烟火气呀。」',
      '「走累了就放慢脚步看看风景，我们会一直在旁边陪着你。」',
    ],
    followLine: '素娜笑着点点头，和扑腾着粉翅膀的比丘兽一起跟上来啦～',
    photoQuote: '阳光洒在文昌大楼大石梯前，素娜和比丘兽笑着朝镜头挥手。',
  },
  {
    id: 'pair_izzy',
    kidId: 'izzy',
    monId: 'tentomon',
    kidName: '泉光子郎',
    monName: '甲虫兽',
    crest: '知识',
    kidHeight: 1.34,
    monHeight: 0.78,
    lines: [
      '「有意思！从 1014 年跪象山学宫、1924 年西街创办中学到 2006 年迁入凤凰山下，这座校园简直像一部立体校史！」',
      '「甲虫兽说勤政楼西侧的银白穹顶天象馆和明谦文杰实验楼特别酷，正好方便我打开电脑记录数据。」',
      '「读活书、立大志、保持好奇心去探索每一条校道，总会发现意想不到的惊喜！」',
    ],
    followLine: '光子郎背好电脑包，带着嗡嗡转触角的甲虫兽兴致勃勃跟着你～',
    photoQuote: '在蓬中天象馆与实验楼之间，遇见了背着电脑包的光子郎和甲虫兽。',
  },
  {
    id: 'pair_mimi',
    kidId: 'mimi',
    monId: 'palmon',
    kidName: '太刀川美美',
    monName: '巴鲁兽',
    crest: '纯真',
    kidHeight: 1.43,
    monHeight: 0.90,
    lines: [
      '「呀！你们学校怀昔园的红砖老校门和跪象池锦鲤倒影也太浪漫了吧，拍照超级出片！」',
      '「巴鲁兽一看到班级小菜园里的向日葵就开心得头顶小花直晃，它最喜欢绿意满满的凤凰山啦！」',
      '「一定要把最灿烂的笑容留在学苑路 289 号的纪念明信片里哦～」',
    ],
    followLine: '美美扶了扶粉红牛仔帽，拉着蹦蹦跳跳的巴鲁兽陪你逛校园～',
    photoQuote: '粉红牛仔帽配盛夏晴空，美美和巴鲁兽把蓬中的阳光都装进了合影里。',
  },
  {
    id: 'pair_joe',
    kidId: 'joe',
    monId: 'gomamon',
    kidName: '城户丈',
    monName: '哥玛兽',
    crest: '诚实',
    kidHeight: 1.56,
    monHeight: 0.82,
    lines: [
      '「咳咳，在文昌大石梯和沁馨苑长梯上跑动要注意安全啊——喂，哥玛兽你别一看到跪象池和游泳池就想跳进去！」',
      '「不过话说回来，在这么依山逐级展开的校园里念书，一定留下了很多踏实的回忆吧。」',
      '「不管遇到什么难题还是陡坡，一步一步认真往上走就一定没问题！」',
    ],
    followLine: '阿丈扶了扶眼镜叮嘱两句，和兴高采烈的哥玛兽一块跟了过来～',
    photoQuote: '严谨又温柔的阿丈和爱玩水的哥玛兽，在蓬中阳光下留下一张笑脸。',
  },
  {
    id: 'pair_tk',
    kidId: 'tk',
    monId: 'patamon',
    kidName: '高石武',
    monName: '巴达兽',
    crest: '希望',
    kidHeight: 1.16,
    monHeight: 0.58,
    lines: [
      '「哇，巴达兽飞高一点的时候，能同时看到马鞍波浪体育馆、400 米大操场和整座凤凰山呢！」',
      '「大哥哥大姐姐，你们周五放月假的时候，是不是最期待在正门德才广场坐上回家专车？」',
      '「只要心里还留着希望，那个夏天就永远不会真正结束！」',
    ],
    followLine: '阿武开心地小跑跟上，巴达兽扇着大耳朵在旁边一浮一沉地飞着～',
    photoQuote: '巴达兽扇动大耳朵停在半空，阿武笑着把蓬中的夏天留了下来。',
  },
  {
    id: 'pair_kari',
    kidId: 'kari',
    monId: 'gatomon',
    kidName: '八神嘉儿',
    monName: '迪路兽',
    crest: '光明',
    kidHeight: 1.14,
    monHeight: 0.74,
    lines: [
      '「黄昏的霞光洒在德才广场和文昌大楼走廊上的时候，总觉得这里藏着好多温柔的回忆。」',
      '「迪路兽刚刚在石阶边晒了一会儿太阳，说凤凰山下的微风让人觉得很安心呢。」',
      '「谢谢你带我们一起重走蓬中，愿你以后一直被温柔的光照着。」',
    ],
    followLine: '嘉儿轻握着胸前的小口哨，和优雅迈步的迪路兽一起陪你慢慢走～',
    photoQuote: '台地光影清澈，嘉儿和迪路兽静静守候着那段闪亮的青春时光。',
  },
];

// ============================================================================
// 一、其余 7 只初代数码宝贝精雕（亚古兽直接复用 v58.3 buildAgumonSculpt）
// ============================================================================

// 2. 加布兽（Gabumon，约 1.05m）：金黄肚皮带粉红蓝波纹 + 蓝紫条纹加鲁鲁白毛皮 + 紫纹金独角 + 玫红爪
export function buildGabumonSculpt() {
  const root = new T.Group();
  root.name = 'digimon_gabumon';

  const YELLOW = 0xF4CA38;
  const YELLOW_SH = 0xDCAD22;
  const FUR_WHITE = 0xEEF2FA;
  const FUR_SH = 0xD7DFEE;
  const STRIPE = 0x4E42A8;
  const BELLY_BLUE = 0x73CEEB;
  const BELLY_PINK = 0xE6648C;
  const CLAW_PINK = 0xC83A72;
  const EYE_RED = 0xD42E2E;
  const INK = 0x1A1820;
  const WHITE = 0xFFFFFF;

  root.add(makeSoftFootShadow(0.42));
  const bodyRig = new T.Group();
  root.add(bodyRig);

  const b = new SculptBatch();

  // 金黄圆润蜥蜴躯干（胸腹裸露、肩背披毛皮）
  b.addGrad(
    loft([
      [0.140, 0.175, 0.165, 0, -0.015],
      [0.240, 0.228, 0.215, 0,  0.004],
      [0.360, 0.236, 0.220, 0,  0.016],
      [0.480, 0.214, 0.198, 0,  0.012],
      [0.580, 0.178, 0.168, 0,  0.004],
      [0.640, 0.145, 0.138, 0,  0.000],
    ], 24, 0.88),
    YELLOW_SH, YELLOW, 0.14, 0.64
  );

  // 肚皮标志性浅蓝+粉红波浪纹饰（多层立体浮雕，正面一眼识别！）
  b.oval(BELLY_PINK, 0, 0.365, 0.206, 0.128, 0.155, 0.032, 0, 0, 0, 18);
  b.oval(BELLY_BLUE, 0, 0.365, 0.215, 0.106, 0.134, 0.028, 0, 0, 0, 18);
  // 肚皮中央粉红对称云纹弧线
  b.tube(BELLY_PINK, [
    [-0.072, 0.388, 0.232],
    [-0.035, 0.415, 0.242],
    [ 0.000, 0.392, 0.244],
    [ 0.035, 0.415, 0.242],
    [ 0.072, 0.388, 0.232],
  ], 0.013, 6, 14);
  b.tube(BELLY_PINK, [
    [-0.068, 0.320, 0.234],
    [-0.032, 0.348, 0.244],
    [ 0.000, 0.322, 0.245],
    [ 0.032, 0.348, 0.244],
    [ 0.068, 0.320, 0.234],
  ], 0.013, 6, 14);

  // 背部与肩侧垂落的加鲁鲁兽雪白毛皮披风（带醒目紫蓝横条纹）
  b.addGrad(
    loft([
      [0.180, 0.238, 0.165, 0, -0.088],
      [0.320, 0.268, 0.185, 0, -0.072],
      [0.480, 0.258, 0.180, 0, -0.056],
      [0.610, 0.215, 0.165, 0, -0.042],
    ], 22, 0.82),
    FUR_SH, FUR_WHITE, 0.18, 0.61
  );
  // 披风背面 4 道标志紫蓝毛皮条纹
  for (const [sy, sw, sz] of [
    [0.53, 0.215, -0.215],
    [0.43, 0.235, -0.240],
    [0.33, 0.238, -0.244],
    [0.24, 0.210, -0.228],
  ]) {
    b.tube(STRIPE, [
      [-sw, sy, sz + 0.085],
      [-sw * 0.52, sy + 0.012, sz + 0.012],
      [0, sy + 0.018, sz - 0.006],
      [sw * 0.52, sy + 0.012, sz + 0.012],
      [sw, sy, sz + 0.085],
    ], 0.022, 7, 16);
  }

  // 双腿与金黄带玫红大爪脚丫（脚底严落 y=0）
  for (const s of [-1, 1]) {
    const lx = s * 0.145;
    b.oval(YELLOW, lx, 0.18, 0.015, 0.092, 0.108, 0.098, 0, 0, 0, 14);
    b.add(
      loft([
        [0.000, 0.092, 0.135, lx, 0.042],
        [0.032, 0.096, 0.140, lx, 0.045],
        [0.072, 0.084, 0.112, lx, 0.024],
        [0.115, 0.068, 0.078, lx, 0.002],
      ], 16, 0.80),
      YELLOW
    );
    // 3 根玫红大脚爪
    for (const [ox, oz] of [[-0.055 * s, 0.168], [0, 0.186], [0.055 * s, 0.162]]) {
      b.cone(CLAW_PINK, lx + ox, 0.028, oz, 0.022, 0.074, Math.PI * 0.52, ox * 1.4, 0, 8);
    }
  }

  // 粗壮垂肩雪白加鲁鲁兽长毛皮臂（带紫蓝横纹 + 3 根玫红利爪）
  const leftArm = new T.Group();
  const rightArm = new T.Group();
  for (const s of [-1, 1]) {
    const piv = s > 0 ? leftArm : rightArm;
    piv.position.set(s * 0.215, 0.555, 0.012);
    bodyRig.add(piv);
    const ba = new SculptBatch();
    ba.add(
      loftBone([
        [-s * 0.02,  0.02, -0.01, 0.086, 0.082],
        [ s * 0.04, -0.08,  0.01, 0.088, 0.082],
        [ s * 0.07, -0.20,  0.04, 0.092, 0.084],
        [ s * 0.08, -0.34,  0.07, 0.096, 0.086],
        [ s * 0.07, -0.44,  0.09, 0.088, 0.076],
      ], 16),
      FUR_WHITE
    );
    // 手臂 3 道标志紫蓝条纹环
    for (const [ay, az] of [[-0.12, 0.022], [-0.23, 0.048], [-0.34, 0.072]]) {
      ba.oval(STRIPE, s * 0.072, ay, az, 0.098, 0.022, 0.092, 0, 0, s * 0.08, 14);
    }
    // 末端 3 根玫红大狼爪
    for (let k = -1; k <= 1; k++) {
      ba.cone(CLAW_PINK, s * 0.07 + k * 0.040, -0.475, 0.122 - Math.abs(k) * 0.012, 0.020, 0.082, Math.PI * 0.72, 0, k * -0.18, 8);
    }
    ba.mount(piv);
  }

  b.mount(bodyRig);

  // 金黄小尾巴（带紫蓝小条纹，自毛皮下探出上翘）
  const tailPivot = new T.Group();
  tailPivot.position.set(0, 0.21, -0.15);
  bodyRig.add(tailPivot);
  {
    const bt = new SculptBatch();
    bt.add(
      loftBone([
        [0,  0.00,  0.02, 0.072, 0.072],
        [0,  0.05, -0.10, 0.056, 0.056],
        [0,  0.14, -0.22, 0.036, 0.036],
        [0,  0.24, -0.30, 0.012, 0.012],
      ], 12),
      YELLOW
    );
    bt.oval(STRIPE, 0, 0.09, -0.15, 0.050, 0.018, 0.050, 0.6, 0, 0, 10);
    bt.oval(STRIPE, 0, 0.17, -0.24, 0.034, 0.015, 0.034, 0.6, 0, 0, 10);
    bt.mount(tailPivot);
  }

  // 头部（加鲁鲁兽狼头套 + 金黄下颚小尖牙 + 头顶标志紫纹金独角 + 双长尖毛耳）
  const headPivot = new T.Group();
  headPivot.position.set(0, 0.61, 0.01);
  bodyRig.add(headPivot);
  {
    const bh = new SculptBatch();
    // 狼毛皮大圆头套（Z向一体成型，吻部微探）
    bh.addGrad(
      loftZ([
        [-0.20, 0.060, 0.060, 0, 0.165, 0.88],
        [-0.14, 0.185, 0.175, 0, 0.175, 0.82],
        [-0.03, 0.215, 0.195, 0, 0.178, 0.78],
        [ 0.09, 0.196, 0.170, 0, 0.158, 0.76],
        [ 0.20, 0.145, 0.115, 0, 0.125, 0.74],
        [ 0.28, 0.096, 0.072, 0, 0.105, 0.78],
        [ 0.31, 0.044, 0.034, 0, 0.098, 0.85],
      ], 26, 0.80),
      FUR_SH, FUR_WHITE, 0.0, 0.38
    );
    // 额前与双颊紫蓝条纹（狼头套灵魂特征）
    for (const s of [-1, 1]) {
      bh.oval(STRIPE, s * 0.075, 0.295, 0.115, 0.055, 0.020, 0.072, 0.28, s * 0.25, s * -0.42, 10);
      bh.oval(STRIPE, s * 0.172, 0.155, 0.072, 0.048, 0.020, 0.088, 0, s * 0.45, 0, 10);
      // 狼头套两侧长尖斜展毛耳（耳尖紫蓝）
      bh.add(
        loftBone([
          [s * 0.155, 0.265, -0.02, 0.045, 0.032],
          [s * 0.275, 0.305, -0.04, 0.036, 0.024],
          [s * 0.385, 0.322, -0.05, 0.012, 0.010],
        ], 10),
        FUR_WHITE
      );
      bh.cone(STRIPE, s * 0.385, 0.324, -0.05, 0.020, 0.075, 0, 0, s * -1.42, 8);
    }
    // 金黄下颌（露出毛皮下缘 + 一排雪白小尖牙）
    bh.oval(YELLOW, 0, 0.036, 0.125, 0.135, 0.055, 0.140, 0, 0, 0, 16);
    for (const sx of [-0.095, -0.052, 0.052, 0.095]) {
      bh.cone(WHITE, sx, 0.068, 0.242 - Math.abs(sx) * 0.55, 0.014, 0.036, Math.PI, 0, 0, 6);
    }
    // 小黑狼鼻头
    bh.oval(INK, 0, 0.126, 0.308, 0.032, 0.020, 0.018, 0, 0, 0, 10);

    // 标志性头顶金黄紫纹尖长独角（总高拉到约 1.05m！）
    bh.add(
      loft([
        [0.320, 0.052, 0.052, 0, 0.090],
        [0.420, 0.038, 0.038, 0, 0.100],
        [0.520, 0.022, 0.022, 0, 0.110],
        [0.600, 0.005, 0.005, 0, 0.118],
      ], 16, 0.94),
      YELLOW
    );
    // 独角 4 道标志深紫纹环
    for (const [hy, hr, hz] of [
      [0.375, 0.047, 0.095],
      [0.440, 0.037, 0.102],
      [0.502, 0.026, 0.108],
      [0.555, 0.016, 0.114],
    ]) {
      bh.oval(STRIPE, 0, hy, hz, hr, 0.010, hr, 0.16, 0, 0.18, 12);
    }

    // 锐利深红大眼 + 白色高光
    for (const s of [-1, 1]) {
      const ex = s * 0.118, ey = 0.192, ez = 0.175, yaw = s * 0.42;
      bh.oval(INK, ex, ey, ez, 0.048, 0.056, 0.016, -0.06, yaw, s * -0.18, 14);
      bh.oval(WHITE, ex + s * 0.004, ey, ez + 0.005, 0.040, 0.048, 0.015, -0.06, yaw, s * -0.18, 14);
      bh.oval(EYE_RED, ex + s * 0.008, ey - 0.002, ez + 0.009, 0.030, 0.038, 0.013, -0.06, yaw, 0, 12);
      bh.oval(INK, ex + s * 0.010, ey - 0.002, ez + 0.012, 0.015, 0.022, 0.010, -0.06, yaw, 0, 10);
      bh.oval(WHITE, ex + s * 0.002, ey + 0.014, ez + 0.016, 0.011, 0.012, 0.006, 0, yaw, 0, 8);
    }
    bh.mount(headPivot);
  }

  // 整体微调至约 1.05m（头顶角尖 0.61+0.60=1.21 -> scale 0.88 约 1.06m，头肩与亚古兽绝配）
  bodyRig.scale.setScalar(0.88);

  return {
    root,
    parts: { bodyRig, headPivot, tailPivot, leftArm, rightArm },
    update(t) {
      const br = Math.sin(t * 2.1);
      bodyRig.position.y = Math.max(0, br * 0.010);
      headPivot.rotation.y = Math.sin(t * 0.9) * 0.11;
      headPivot.rotation.x = Math.sin(t * 1.5) * 0.04;
      leftArm.rotation.z = Math.sin(t * 2.3) * 0.08;
      rightArm.rotation.z = -Math.sin(t * 2.3) * 0.08;
      tailPivot.rotation.y = Math.sin(t * 3.2) * 0.18;
    },
  };
}

// 3. 比丘兽（Biyomon，约 0.86m）：樱粉羽毛 + 天蓝尖头冠/翅尾尖 + 卷曲条纹呆毛 + 橙红大喙 + 金属脚环
export function buildBiyomonSculpt() {
  const root = new T.Group();
  root.name = 'digimon_biyomon';

  const PINK = 0xF08CC2;
  const PINK_HI = 0xF9ACD5;
  const PINK_SH = 0xD66EA8;
  const BLUE_TIP = 0x1D7AC4;
  const BEAK = 0xE65C3A;
  const CLAW_RED = 0xD63E38;
  const FOOT_YEL = 0xF2C632;
  const RING_SILV = 0xB8C2CC;
  const EYE_BLUE = 0x359EE6;
  const INK = 0x1B1820;
  const WHITE = 0xFFFFFF;

  root.add(makeSoftFootShadow(0.32));
  const bodyRig = new T.Group();
  root.add(bodyRig);

  const b = new SculptBatch();
  // 圆润可爱小鸟躯干
  b.addGrad(
    loft([
      [0.145, 0.115, 0.125, 0, -0.012],
      [0.240, 0.155, 0.165, 0,  0.000],
      [0.340, 0.142, 0.150, 0,  0.008],
      [0.420, 0.108, 0.112, 0,  0.008],
      [0.480, 0.086, 0.088, 0,  0.006],
    ], 22, 0.92),
    PINK_SH, PINK_HI, 0.145, 0.48
  );
  // 蓬松胸羽小尖簇
  for (let i = -2; i <= 2; i++) {
    b.cone(PINK_HI, i * 0.044, 0.405, 0.115 - Math.abs(i) * 0.018, 0.028, 0.068, Math.PI * 0.85, i * 0.15, 0, 7);
  }
  // 翘起的小鸟尾羽（粉红底座 + 天蓝羽尖）
  for (const [ox, rz, sc] of [[-0.045, 0.25, 0.88], [0, 0, 1.05], [0.045, -0.25, 0.88]]) {
    b.add(
      loftBone([
        [ox * 0.5, 0.20, -0.12, 0.036 * sc, 0.022 * sc],
        [ox,       0.28, -0.22, 0.042 * sc, 0.020 * sc],
        [ox * 1.2, 0.35, -0.29, 0.024 * sc, 0.014 * sc],
      ], 10),
      PINK
    );
    b.cone(BLUE_TIP, ox * 1.25, 0.38, -0.32, 0.026 * sc, 0.085 * sc, -0.82, 0, rz, 7);
  }

  // 明黄细鸟腿与三趾大鸟脚（脚底严落 y=0）+ 左脚踝标志银色金属环！
  for (const s of [-1, 1]) {
    const lx = s * 0.082;
    b.add(
      loft([
        [0.035, 0.024, 0.024, lx, -0.005],
        [0.140, 0.028, 0.028, lx, -0.008],
        [0.175, 0.042, 0.042, lx, -0.006],
      ], 12),
      FOOT_YEL
    );
    // 左腿（s = 1）标志性银灰色金属脚环
    if (s === 1) {
      b.add(
        loft([
          [0.068, 0.040, 0.040, lx, -0.005],
          [0.106, 0.040, 0.040, lx, -0.005],
        ], 14),
        RING_SILV
      );
    }
    // 3 根明黄前趾 + 1 根后趾，贴地 y=0
    for (const [ang, len] of [[-0.45, 0.115], [0, 0.135], [0.45, 0.115]]) {
      const tx = lx + Math.sin(ang) * len;
      const tz = 0.005 + Math.cos(ang) * len;
      b.add(
        loftBone([
          [lx, 0.024, 0.005, 0.020, 0.018],
          [tx * 0.55 + lx * 0.45, 0.020, tz * 0.55, 0.018, 0.016],
          [tx, 0.014, tz, 0.010, 0.010],
        ], 8),
        FOOT_YEL
      );
      b.cone(CLAW_RED, tx + Math.sin(ang) * 0.016, 0.012, tz + Math.cos(ang) * 0.016, 0.011, 0.036, Math.PI * 0.5, ang, 0, 6);
    }
    b.cone(FOOT_YEL, lx, 0.016, -0.055, 0.016, 0.055, -Math.PI * 0.5, 0, 0, 6);
  }
  b.mount(bodyRig);

  // 粉红宽大翼臂（末端带 3 根鲜红翼爪）
  const leftWing = new T.Group();
  const rightWing = new T.Group();
  for (const s of [-1, 1]) {
    const piv = s > 0 ? leftWing : rightWing;
    piv.position.set(s * 0.135, 0.365, 0.005);
    bodyRig.add(piv);
    const bw = new SculptBatch();
    bw.add(
      loftBone([
        [-s * 0.01,  0.00,  0.00, 0.048, 0.038],
        [ s * 0.05, -0.07,  0.01, 0.056, 0.032],
        [ s * 0.08, -0.17,  0.02, 0.054, 0.026],
        [ s * 0.06, -0.25,  0.03, 0.038, 0.020],
      ], 12),
      PINK
    );
    // 翼尖 3 根鲜红长羽爪
    for (let k = -1; k <= 1; k++) {
      bw.cone(CLAW_RED, s * 0.062 + k * 0.020, -0.295, 0.032 + k * 0.015, 0.014, 0.075, Math.PI * 0.94, 0, s * -0.12, 6);
    }
    bw.mount(piv);
  }

  // 头部（大粉圆头 + 左右天蓝羽尖大头冠 + 卷曲条纹呆毛 + 鲜橙红圆钝大鸟喙 + 蓝眼）
  const headPivot = new T.Group();
  headPivot.position.set(0, 0.465, 0.010);
  bodyRig.add(headPivot);
  {
    const bh = new SculptBatch();
    bh.addGrad(
      loft([
        [0.00, 0.098, 0.105, 0, 0],
        [0.08, 0.156, 0.158, 0, 0.005],
        [0.17, 0.162, 0.160, 0, 0.002],
        [0.25, 0.126, 0.126, 0, -0.004],
        [0.30, 0.058, 0.058, 0, -0.008],
      ], 24, 0.94),
      PINK_SH, PINK_HI, 0.0, 0.30
    );
    // 左右招牌粉红大羽冠 + 天蓝尖端！
    for (const s of [-1, 1]) {
      bh.add(
        loftBone([
          [s * 0.095, 0.21, -0.01, 0.058, 0.032],
          [s * 0.155, 0.30, -0.02, 0.048, 0.024],
          [s * 0.205, 0.36, -0.03, 0.024, 0.014],
        ], 10),
        PINK_HI
      );
      bh.cone(BLUE_TIP, s * 0.220, 0.390, -0.032, 0.032, 0.092, 0, 0, s * -0.52, 8);
      // 脑后小羽簇
      bh.cone(PINK, s * 0.12, 0.13, -0.10, 0.032, 0.082, -1.1, 0, s * -0.6, 7);
    }
    // 头顶灵魂螺旋卷曲条纹呆毛（蓝粉交替！）
    const curlPts = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      const ang = -Math.PI * 0.5 + u * Math.PI * 1.95;
      const r = 0.068 * (1 - u * 0.42);
      const cx = Math.cos(ang) * r + 0.012;
      const cy = 0.365 + Math.sin(ang) * r + u * 0.045;
      const cz = 0.02 + Math.sin(u * 3) * 0.01;
      curlPts.push([cx, cy, cz]);
    }
    bh.tube(PINK_HI, curlPts, 0.014, 8, 22);
    for (let k = 2; k < curlPts.length - 1; k += 3) {
      const p = curlPts[k];
      bh.oval(k % 2 === 0 ? BLUE_TIP : CLAW_RED, p[0], p[1], p[2], 0.016, 0.016, 0.016, 0, 0, 0, 8);
    }
    // 鲜橙红圆钝大鸟喙（饱满立体、可爱不尖锐）
    bh.add(
      loftZ([
        [0.125, 0.068, 0.058, 0, 0.128, 0.80],
        [0.185, 0.064, 0.052, 0, 0.122, 0.78],
        [0.245, 0.048, 0.042, 0, 0.108, 0.80],
        [0.282, 0.020, 0.022, 0, 0.095, 0.88],
      ], 18, 0.82),
      BEAK
    );
    // 水灵天蓝大眼
    for (const s of [-1, 1]) {
      const ex = s * 0.098, ey = 0.176, ez = 0.128, yaw = s * 0.56;
      bh.oval(INK, ex, ey, ez, 0.036, 0.044, 0.014, 0, yaw, 0, 14);
      bh.oval(WHITE, ex + s * 0.004, ey, ez + 0.004, 0.030, 0.038, 0.013, 0, yaw, 0, 12);
      bh.oval(EYE_BLUE, ex + s * 0.008, ey - 0.002, ez + 0.007, 0.023, 0.030, 0.011, 0, yaw, 0, 12);
      bh.oval(INK, ex + s * 0.010, ey - 0.002, ez + 0.010, 0.012, 0.018, 0.009, 0, yaw, 0, 10);
      bh.oval(WHITE, ex + s * 0.004, ey + 0.011, ez + 0.013, 0.009, 0.010, 0.006, 0, yaw, 0, 8);
    }
    bh.mount(headPivot);
  }

  return {
    root,
    parts: { bodyRig, headPivot, leftWing, rightWing },
    update(t) {
      bodyRig.position.y = Math.abs(Math.sin(t * 2.6)) * 0.016;
      headPivot.rotation.y = Math.sin(t * 1.1) * 0.14;
      headPivot.rotation.z = Math.sin(t * 1.7) * 0.05;
      const flap = Math.sin(t * 4.2) * 0.16;
      leftWing.rotation.z = 0.18 + flap;
      rightWing.rotation.z = -0.18 - flap;
    },
  };
}

// 4. 甲虫兽（Tentomon，约 0.78m）：鲜红六点瓢虫背甲 + 金褐分节虫腹 + 亮绿大复眼 + 波浪橙触角 + 六机械肢
export function buildTentomonSculpt() {
  const root = new T.Group();
  root.name = 'digimon_tentomon';

  const SHELL_RED = 0xE23B4D;
  const SHELL_SH = 0xB82738;
  const SPOT_GRAY = 0x6D747E;
  const BELLY_BRN = 0xB8934A;
  const BELLY_DARK = 0x6B542C;
  const EYE_GREEN = 0xA8E828;
  const ANTENNA = 0xF58E1E;
  const CLAW_GRAY = 0x7A828C;
  const INK = 0x1E1B20;

  root.add(makeSoftFootShadow(0.38));
  const bodyRig = new T.Group();
  root.add(bodyRig);

  const b = new SculptBatch();

  // 标志性圆隆鲜红六点瓢虫大背甲（饱满椭圆弧壳）
  b.addGrad(
    loftZ([
      [-0.27, 0.08, 0.08, 0, 0.34, 0.88],
      [-0.20, 0.21, 0.20, 0, 0.38, 0.84],
      [-0.08, 0.26, 0.24, 0, 0.40, 0.82],
      [ 0.06, 0.25, 0.22, 0, 0.39, 0.82],
      [ 0.17, 0.19, 0.16, 0, 0.36, 0.84],
      [ 0.23, 0.10, 0.09, 0, 0.33, 0.90],
    ], 26, 0.84),
    SHELL_SH, SHELL_RED, 0.16, 0.64
  );
  // 背甲正中一条深灰分隔脊 + 6 个醒目深灰圆凸点（左右各 3 颗）
  b.tube(SPOT_GRAY, [
    [0, 0.45, -0.25],
    [0, 0.62, -0.09],
    [0, 0.61,  0.07],
    [0, 0.50,  0.20],
  ], 0.016, 6, 14);
  // 顶背中央小灰三角脊
  b.cone(SPOT_GRAY, 0, 0.645, -0.02, 0.056, 0.065, 0, 0, 0, 6);
  for (const s of [-1, 1]) {
    b.oval(SPOT_GRAY, s * 0.165, 0.520,  0.080, 0.054, 0.052, 0.054, 0, 0, 0, 12);
    b.oval(SPOT_GRAY, s * 0.205, 0.485, -0.065, 0.062, 0.058, 0.062, 0, 0, 0, 12);
    b.oval(SPOT_GRAY, s * 0.145, 0.440, -0.190, 0.050, 0.048, 0.050, 0, 0, 0, 12);
  }

  // 暖金褐色分节机械感虫胸腹（带深色节缝）
  b.add(
    loft([
      [0.140, 0.125, 0.115, 0, 0.06],
      [0.210, 0.155, 0.142, 0, 0.07],
      [0.295, 0.160, 0.148, 0, 0.08],
      [0.370, 0.140, 0.132, 0, 0.08],
    ], 18, 0.78),
    BELLY_BRN
  );
  for (const fy of [0.205, 0.268, 0.330]) {
    b.oval(BELLY_DARK, 0, fy, 0.085, 0.158, 0.012, 0.146, 0, 0, 0, 14);
  }

  // 4 条底部分节红虫腿 + 深灰机械大爪（稳稳贴地 y=0）
  for (const s of [-1, 1]) {
    for (const [zOff, fwd] of [[0.09, 0.16], [-0.11, -0.14]]) {
      const fx = s * 0.245;
      const fz = zOff + fwd;
      b.add(
        loftBone([
          [s * 0.14, 0.21, zOff, 0.042, 0.042],
          [s * 0.22, 0.16, zOff + fwd * 0.45, 0.048, 0.044],
          [fx,       0.06, fz, 0.052, 0.046],
          [fx,       0.015, fz + 0.02, 0.046, 0.036],
        ], 10),
        SHELL_RED
      );
      b.oval(CLAW_GRAY, fx, 0.026, fz + 0.055, 0.058, 0.026, 0.068, 0, s * 0.3, 0, 10);
    }
  }

  // 头部（鲜红圆头甲 + 两只超大亮黄绿椭圆复眼 + 额中灰杠）
  b.oval(SHELL_RED, 0, 0.425, 0.195, 0.162, 0.132, 0.138, 0.12, 0, 0, 18);
  b.oval(INK, 0, 0.445, 0.312, 0.042, 0.012, 0.015, 0, 0, 0, 8);
  b.oval(INK, 0, 0.415, 0.316, 0.042, 0.012, 0.015, 0, 0, 0, 8);
  for (const s of [-1, 1]) {
    b.oval(INK, s * 0.092, 0.445, 0.268, 0.062, 0.072, 0.036, 0.06, s * 0.38, s * -0.10, 14);
    b.oval(EYE_GREEN, s * 0.094, 0.445, 0.275, 0.054, 0.064, 0.034, 0.06, s * 0.38, s * -0.10, 14);
    // 复眼高光
    b.oval(0xE8FFA8, s * 0.082, 0.470, 0.302, 0.018, 0.020, 0.010, 0, s * 0.38, 0, 8);
  }
  b.mount(bodyRig);

  // 两根独立动画波浪鲜橙长触角（头顶灵魂特征！）
  const antPivot = new T.Group();
  antPivot.position.set(0, 0.515, 0.22);
  bodyRig.add(antPivot);
  {
    const ba = new SculptBatch();
    for (const s of [-1, 1]) {
      ba.tube(ANTENNA, [
        [s * 0.055, 0.00,  0.00],
        [s * 0.115, 0.075, 0.04],
        [s * 0.170, 0.055, 0.08],
        [s * 0.225, 0.145, 0.11],
        [s * 0.275, 0.135, 0.13],
        [s * 0.315, 0.210, 0.15],
      ], 0.015, 8, 20);
    }
    ba.mount(antPivot);
  }

  // 2 条前机械大钳臂（微抬灵动摆动）
  const frontArms = new T.Group();
  frontArms.position.set(0, 0.29, 0.14);
  bodyRig.add(frontArms);
  {
    const bf = new SculptBatch();
    for (const s of [-1, 1]) {
      bf.add(
        loftBone([
          [s * 0.12,  0.00, 0.00, 0.036, 0.036],
          [s * 0.24, -0.04, 0.10, 0.042, 0.040],
          [s * 0.32, -0.09, 0.20, 0.038, 0.034],
        ], 10),
        SHELL_RED
      );
      bf.cone(CLAW_GRAY, s * 0.365, -0.115, 0.245, 0.032, 0.105, Math.PI * 0.56, s * 0.45, 0, 8);
    }
    bf.mount(frontArms);
  }

  return {
    root,
    parts: { bodyRig, antPivot, frontArms },
    update(t) {
      bodyRig.position.y = Math.sin(t * 3.0) * 0.008;
      antPivot.rotation.x = Math.sin(t * 5.2) * 0.12;
      antPivot.rotation.z = Math.sin(t * 3.4) * 0.08;
      frontArms.rotation.x = Math.sin(t * 3.8) * 0.10;
    },
  };
}

// 5. 巴鲁兽（Palmon，约 0.90m）：嫩黄绿植物躯干 + 头顶五瓣鲜桃红盛开热带花冠与橙红卷蕊 + 紫尖绿叶双臂 + 根须脚
export function buildPalmonSculpt() {
  const root = new T.Group();
  root.name = 'digimon_palmon';

  const GREEN = 0xC8DE4E;
  const GREEN_HI = 0xDAF06A;
  const GREEN_SH = 0x9CB832;
  const FLOWER_PINK = 0xE2468E;
  const FLOWER_HI = 0xF574B0;
  const FLOWER_YEL = 0xF7D83B;
  const STAMEN_ORG = 0xF25624;
  const CLAW_PURP = 0x9B56B8;
  const EYE_DARK = 0x206820;
  const INK = 0x1A2416;
  const WHITE = 0xFFFFFF;

  root.add(makeSoftFootShadow(0.36));
  const bodyRig = new T.Group();
  root.add(bodyRig);

  const b = new SculptBatch();
  // 嫩绿植物身躯（从底部根茎向上渐收接圆头）
  b.addGrad(
    loft([
      [0.095, 0.145, 0.135, 0, -0.008],
      [0.185, 0.165, 0.155, 0,  0.000],
      [0.290, 0.148, 0.140, 0,  0.006],
      [0.375, 0.116, 0.112, 0,  0.008],
      [0.420, 0.098, 0.096, 0,  0.008],
    ], 22, 0.90),
    GREEN_SH, GREEN_HI, 0.095, 0.42
  );
  // 背部 3 颗可爱绿小圆瘤 + 短叶小尾
  for (const [sy, sz] of [[0.33, -0.125], [0.27, -0.142], [0.21, -0.146]]) {
    b.oval(GREEN_SH, 0, sy, sz, 0.022, 0.022, 0.016, 0, 0, 0, 8);
  }
  b.cone(GREEN, 0, 0.165, -0.18, 0.042, 0.14, -1.15, 0, 0, 8);

  // 根须双脚（各 3 条延展植物根须贴地 y=0，带紫红根尖）
  for (const s of [-1, 1]) {
    const lx = s * 0.095;
    b.add(
      loft([
        [0.020, 0.056, 0.056, lx, 0.00],
        [0.110, 0.064, 0.062, lx, 0.00],
      ], 14),
      GREEN
    );
    for (const [ang, len] of [[-0.50, 0.115], [0, 0.132], [0.50, 0.115]]) {
      const tx = lx + Math.sin(ang) * len;
      const tz = Math.cos(ang) * len;
      b.add(
        loftBone([
          [lx, 0.032, 0.01, 0.026, 0.020],
          [(lx + tx) * 0.5, 0.022, tz * 0.5, 0.022, 0.016],
          [tx, 0.012, tz, 0.010, 0.010],
        ], 8),
        GREEN
      );
      b.cone(CLAW_PURP, tx + Math.sin(ang) * 0.015, 0.010, tz + Math.cos(ang) * 0.015, 0.012, 0.038, Math.PI * 0.5, ang, 0, 6);
    }
  }
  b.mount(bodyRig);

  // 双宽大垂叶臂（末端 3 根鲜紫红长叶爪）
  const leftLeaf = new T.Group();
  const rightLeaf = new T.Group();
  for (const s of [-1, 1]) {
    const piv = s > 0 ? leftLeaf : rightLeaf;
    piv.position.set(s * 0.132, 0.360, 0.006);
    bodyRig.add(piv);
    const bl = new SculptBatch();
    bl.add(
      loftBone([
        [-s * 0.01,  0.00, 0.00, 0.044, 0.032],
        [ s * 0.07, -0.09, 0.01, 0.068, 0.024],
        [ s * 0.14, -0.20, 0.02, 0.078, 0.020],
        [ s * 0.18, -0.28, 0.02, 0.056, 0.016],
      ], 12),
      GREEN_HI
    );
    for (let k = -1; k <= 1; k++) {
      bl.cone(CLAW_PURP, s * 0.195 + k * 0.022, -0.325, 0.02 + k * 0.028, 0.018, 0.088, Math.PI * 0.92, 0, s * 0.42, 6);
    }
    bl.mount(piv);
  }

  // 头部（超大圆润嫩绿洋葱头 + 头顶五瓣盛开大桃红热带花冠 + 中央卷曲橙红花蕊！）
  const headPivot = new T.Group();
  headPivot.position.set(0, 0.405, 0.010);
  bodyRig.add(headPivot);
  {
    const bh = new SculptBatch();
    bh.addGrad(
      loft([
        [0.00, 0.118, 0.115, 0, 0],
        [0.08, 0.196, 0.188, 0, 0.006],
        [0.18, 0.214, 0.202, 0, 0.004],
        [0.27, 0.182, 0.174, 0, -0.002],
        [0.32, 0.112, 0.108, 0, -0.004],
      ], 26, 0.94),
      GREEN_SH, GREEN_HI, 0.0, 0.32
    );

    // 亮翠绿水灵大圆眼 + 元气大笑小尖牙
    for (const s of [-1, 1]) {
      const ex = s * 0.098, ey = 0.165, ez = 0.178, yaw = s * 0.36;
      bh.oval(EYE_DARK, ex, ey, ez, 0.044, 0.048, 0.018, 0, yaw, 0, 14);
      bh.oval(INK, ex + s * 0.004, ey - 0.002, ez + 0.006, 0.026, 0.030, 0.014, 0, yaw, 0, 12);
      bh.oval(WHITE, ex - s * 0.006, ey + 0.015, ez + 0.015, 0.014, 0.015, 0.008, 0, yaw, 0, 10);
    }
    bh.tube(EYE_DARK, [
      [-0.105, 0.112, 0.174],
      [-0.052, 0.086, 0.202],
      [ 0.000, 0.080, 0.210],
      [ 0.052, 0.086, 0.202],
      [ 0.105, 0.112, 0.174],
    ], 0.006, 6, 16);
    for (const sx of [-0.064, 0.064]) {
      bh.cone(WHITE, sx, 0.082, 0.198, 0.012, 0.026, Math.PI, 0, 0, 6);
    }

    // 灵魂：头顶盛开 5 瓣超大桃红热带花冠！
    bh.oval(FLOWER_YEL, 0, 0.335, 0, 0.085, 0.035, 0.085, 0, 0, 0, 14);
    for (let k = 0; k < 5; k++) {
      const ang = (k * Math.PI * 2) / 5 + 0.32;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      // 每一片厚实舒展弧形花瓣向外垂卷
      bh.add(
        loftBone([
          [ca * 0.03, 0.338, sa * 0.03, 0.052, 0.022],
          [ca * 0.13, 0.365, sa * 0.13, 0.082, 0.022],
          [ca * 0.23, 0.338, sa * 0.23, 0.068, 0.018],
          [ca * 0.29, 0.275, sa * 0.29, 0.024, 0.012],
        ], 10),
        k % 2 === 0 ? FLOWER_PINK : FLOWER_HI
      );
      // 花心黄筋线
      bh.tube(FLOWER_YEL, [
        [ca * 0.02, 0.354, sa * 0.02],
        [ca * 0.12, 0.382, sa * 0.12],
        [ca * 0.18, 0.368, sa * 0.18],
      ], 0.010, 6, 8);
    }
    // 中央螺旋高高卷起的鲜橙红花蕊卷须（一眼锁定巴鲁兽！）
    const stPts = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      const ang = -Math.PI * 0.5 + u * Math.PI * 2.1;
      const r = 0.052 * (1 - u * 0.45);
      stPts.push([Math.cos(ang) * r * (u > 0.35 ? 1 : u / 0.35), 0.350 + u * 0.155 + Math.sin(ang) * r * 0.55, 0.01]);
    }
    bh.tube(STAMEN_ORG, stPts, 0.013, 7, 20);

    bh.mount(headPivot);
  }

  return {
    root,
    parts: { bodyRig, headPivot, leftLeaf, rightLeaf },
    update(t) {
      bodyRig.position.y = Math.max(0, Math.sin(t * 2.5) * 0.012);
      headPivot.rotation.z = Math.sin(t * 2.2) * 0.07;
      headPivot.rotation.y = Math.sin(t * 1.0) * 0.10;
      leftLeaf.rotation.z = Math.sin(t * 3.0) * 0.12;
      rightLeaf.rotation.z = -Math.sin(t * 3.0) * 0.12;
    },
  };
}

// 6. 哥玛兽（Gomamon，约 0.82m）：雪白海豹坐姿 + 鲜橘红莫西干毛冠 + 紫斑与紫月牙腮纹 + 翠绿眼 + 黑爪前鳍
export function buildGomamonSculpt() {
  const root = new T.Group();
  root.name = 'digimon_gomamon';

  const WHITE_FUR = 0xF5F7FC;
  const FUR_SH = 0xDCE3F0;
  const MOHAWK_RED = 0xEF5C24;
  const MOHAWK_HI = 0xFF7B38;
  const SPOT_PURP = 0x8C5EB8;
  const EYE_GREEN = 0x62C932;
  const MOUTH_PINK = 0xE66478;
  const CLAW_BLK = 0x262830;
  const INK = 0x1A1B22;
  const WHITE = 0xFFFFFF;

  root.add(makeSoftFootShadow(0.42));
  const bodyRig = new T.Group();
  root.add(bodyRig);

  const b = new SculptBatch();
  // 海豹状坐姿圆润雪白身躯（臀部饱满贴地 y=0、前胸昂起）
  b.addGrad(
    loft([
      [0.000, 0.195, 0.245, 0, -0.055],
      [0.065, 0.235, 0.275, 0, -0.042],
      [0.165, 0.228, 0.248, 0, -0.012],
      [0.285, 0.198, 0.205, 0,  0.025],
      [0.395, 0.172, 0.175, 0,  0.048],
      [0.470, 0.148, 0.148, 0,  0.055],
    ], 26, 0.90),
    FUR_SH, WHITE_FUR, 0.0, 0.47
  );
  // 背臀薰衣草紫斑点（背面极有辨识度！）
  for (const [px, py, pz, r] of [
    [ 0.00, 0.20, -0.235, 0.042],
    [-0.10, 0.15, -0.220, 0.036],
    [ 0.10, 0.16, -0.215, 0.038],
    [-0.07, 0.26, -0.190, 0.030],
    [ 0.08, 0.28, -0.180, 0.032],
    [ 0.00, 0.11, -0.258, 0.034],
  ]) {
    b.oval(SPOT_PURP, px, py, pz, r, r * 0.85, r * 0.45, 0, 0, 0, 10);
  }
  // 底部一对小后鳍贴地
  for (const s of [-1, 1]) {
    b.oval(WHITE_FUR, s * 0.165, 0.034, -0.145, 0.078, 0.034, 0.115, 0, s * -0.45, 0, 12);
  }
  // 宽大雪白前鳍（带紫腕纹 + 3 根深黑海豹利爪）
  const leftFin = new T.Group();
  const rightFin = new T.Group();
  for (const s of [-1, 1]) {
    const piv = s > 0 ? leftFin : rightFin;
    piv.position.set(s * 0.175, 0.225, 0.08);
    bodyRig.add(piv);
    const bf = new SculptBatch();
    bf.add(
      loftBone([
        [-s * 0.02,  0.00,  0.00, 0.068, 0.056],
        [ s * 0.08, -0.09,  0.07, 0.074, 0.044],
        [ s * 0.15, -0.18,  0.14, 0.084, 0.032],
        [ s * 0.18, -0.20,  0.18, 0.062, 0.024],
      ], 12),
      WHITE_FUR
    );
    bf.oval(SPOT_PURP, s * 0.115, -0.13, 0.105, 0.068, 0.026, 0.052, 0, s * 0.4, 0, 10);
    for (let k = -1; k <= 1; k++) {
      bf.cone(CLAW_BLK, s * 0.185 + k * 0.038, -0.202, 0.232 - Math.abs(k) * 0.018, 0.018, 0.074, Math.PI * 0.54, s * 0.35 + k * 0.2, 0, 7);
    }
    bf.mount(piv);
  }
  b.mount(bodyRig);

  // 俏皮翘起的小白海豹尾
  const tailPivot = new T.Group();
  tailPivot.position.set(0, 0.11, -0.24);
  bodyRig.add(tailPivot);
  {
    const bt = new SculptBatch();
    bt.add(
      loftBone([
        [0, 0.00,  0.02, 0.058, 0.052],
        [0, 0.06, -0.11, 0.042, 0.036],
        [0, 0.18, -0.21, 0.024, 0.018],
        [0, 0.26, -0.25, 0.008, 0.008],
      ], 10),
      WHITE_FUR
    );
    bt.mount(tailPivot);
  }

  // 头部（雪白圆脸 + 鲜橘红竖立莫西干毛冠 + 紫尖垂耳 + 紫月牙颊纹 + 翠绿大眼 + 粉红微笑小嘴）
  const headPivot = new T.Group();
  headPivot.position.set(0, 0.445, 0.055);
  bodyRig.add(headPivot);
  {
    const bh = new SculptBatch();
    bh.addGrad(
      loftZ([
        [-0.175, 0.06, 0.06, 0, 0.155, 0.88],
        [-0.115, 0.172, 0.165, 0, 0.165, 0.84],
        [ 0.000, 0.194, 0.176, 0, 0.165, 0.82],
        [ 0.115, 0.172, 0.148, 0, 0.148, 0.80],
        [ 0.205, 0.112, 0.095, 0, 0.118, 0.82],
        [ 0.240, 0.052, 0.046, 0, 0.105, 0.88],
      ], 26, 0.84),
      FUR_SH, WHITE_FUR, 0.0, 0.36
    );
    // 灵魂：头顶至后颈一排鲜橘红锯齿竖立莫西干毛冠！
    const mohawkSpikes = [
      [0, 0.355,  0.115, 0.042, 0.115,  0.42],
      [0, 0.375,  0.048, 0.048, 0.132,  0.16],
      [0, 0.372, -0.028, 0.050, 0.136, -0.14],
      [0, 0.340, -0.105, 0.048, 0.128, -0.52],
      [0, 0.268, -0.168, 0.044, 0.118, -1.02],
      [0, 0.175, -0.192, 0.040, 0.105, -1.42],
      [0, 0.088, -0.186, 0.036, 0.092, -1.68],
    ];
    for (const [mx, my, mz, mr, mh, mrx] of mohawkSpikes) {
      bh.cone(MOHAWK_RED, mx, my, mz, mr, mh, mrx, 0, 0, 7);
      bh.cone(MOHAWK_HI, mx - 0.024, my - 0.012, mz, mr * 0.65, mh * 0.82, mrx, 0, 0.28, 6);
      bh.cone(MOHAWK_HI, mx + 0.024, my - 0.012, mz, mr * 0.65, mh * 0.82, mrx, 0, -0.28, 6);
    }
    // 双侧向后斜垂的雪白毛耳 + 紫尖耳梢
    for (const s of [-1, 1]) {
      bh.add(
        loftBone([
          [s * 0.138, 0.230, -0.01, 0.042, 0.028],
          [s * 0.215, 0.215, -0.10, 0.036, 0.024],
          [s * 0.268, 0.182, -0.18, 0.018, 0.014],
        ], 10),
        WHITE_FUR
      );
      bh.cone(SPOT_PURP, s * 0.282, 0.172, -0.205, 0.024, 0.070, -1.25, s * 0.45, 0, 7);
      // 额前与双颊紫色月牙纹
      bh.oval(SPOT_PURP, s * 0.148, 0.135, 0.112, 0.048, 0.018, 0.042, 0.12, s * 0.55, s * -0.25, 10);
      bh.oval(SPOT_PURP, s * 0.088, 0.256, 0.148, 0.040, 0.016, 0.032, -0.2, s * 0.25, s * 0.35, 10);
      // 翠绿明亮大眼
      const ex = s * 0.096, ey = 0.188, ez = 0.168, yaw = s * 0.38;
      bh.oval(INK, ex, ey, ez, 0.042, 0.048, 0.015, 0, yaw, 0, 14);
      bh.oval(WHITE, ex + s * 0.004, ey, ez + 0.005, 0.035, 0.042, 0.014, 0, yaw, 0, 12);
      bh.oval(EYE_GREEN, ex + s * 0.007, ey - 0.002, ez + 0.008, 0.026, 0.032, 0.012, 0, yaw, 0, 12);
      bh.oval(INK, ex + s * 0.009, ey - 0.002, ez + 0.011, 0.013, 0.019, 0.010, 0, yaw, 0, 10);
      bh.oval(WHITE, ex + s * 0.002, ey + 0.013, ez + 0.014, 0.010, 0.011, 0.006, 0, yaw, 0, 8);
    }
    // 小黑鼻头 + 浅粉开心大笑小嘴
    bh.oval(INK, 0, 0.132, 0.236, 0.024, 0.016, 0.015, 0, 0, 0, 10);
    bh.oval(MOUTH_PINK, 0, 0.086, 0.218, 0.048, 0.036, 0.024, 0.15, 0, 0, 12);

    bh.mount(headPivot);
  }

  return {
    root,
    parts: { bodyRig, headPivot, tailPivot, leftFin, rightFin },
    update(t) {
      bodyRig.position.y = Math.max(0, Math.sin(t * 2.4) * 0.008);
      headPivot.rotation.x = Math.sin(t * 2.2) * 0.06;
      headPivot.rotation.y = Math.sin(t * 1.0) * 0.12;
      leftFin.rotation.z = Math.sin(t * 3.0) * 0.10;
      rightFin.rotation.z = -Math.sin(t * 3.0) * 0.10;
      tailPivot.rotation.y = Math.sin(t * 3.8) * 0.22;
    },
  };
}

// 7. 巴达兽（Patamon，约 0.58m 悬浮于地面 0.34m 处，含大耳翼顶部约 0.96m）：橙黄背+奶白腹+超大蝙蝠双耳翼
export function buildPatamonSculpt() {
  const root = new T.Group();
  root.name = 'digimon_patamon';

  const ORANGE = 0xEF9620;
  const ORANGE_HI = 0xFFB23C;
  const CREAM = 0xFAF6DF;
  const CREAM_SH = 0xE6DFC0;
  const EYE_BLUE = 0x2A94DC;
  const INK = 0x1A1B20;
  const WHITE = 0xFFFFFF;
  const TOE_BRN = 0x5A3A1E;

  const shadow = makeSoftFootShadow(0.28);
  root.add(shadow);

  const floatRig = new T.Group();
  floatRig.position.y = 0.28; // 轻盈悬停在阿武身旁！
  root.add(floatRig);

  const b = new SculptBatch();
  // 圆滚滚小豚鼠身躯：上半暖橘黄、下半奶油白（沿 Y 方向切半双层平滑融合）
  b.addGrad(
    loftZ([
      [-0.225, 0.060, 0.055, 0, 0.205, 0.92],
      [-0.175, 0.145, 0.132, 0, 0.210, 0.90],
      [-0.075, 0.172, 0.152, 0, 0.215, 0.90],
      [ 0.055, 0.172, 0.152, 0, 0.215, 0.90],
      [ 0.165, 0.148, 0.134, 0, 0.205, 0.90],
      [ 0.225, 0.095, 0.088, 0, 0.195, 0.92],
      [ 0.252, 0.036, 0.034, 0, 0.188, 0.94],
    ], 26, 0.90),
    ORANGE, ORANGE_HI, 0.12, 0.37
  );
  // 奶油白圆润下半腹与脸颊下缘（略微突出包裹下腹，精确还原双色分界！）
  b.addGrad(
    loftZ([
      [-0.195, 0.118, 0.075, 0, 0.125, 0.90],
      [-0.080, 0.166, 0.095, 0, 0.128, 0.90],
      [ 0.060, 0.168, 0.096, 0, 0.128, 0.90],
      [ 0.175, 0.142, 0.082, 0, 0.128, 0.90],
      [ 0.236, 0.086, 0.056, 0, 0.134, 0.92],
      [ 0.256, 0.032, 0.024, 0, 0.142, 0.94],
    ], 24, 0.90),
    CREAM_SH, CREAM, 0.04, 0.22
  );

  // 4 只萌萌小奶白肉爪 + 浅棕小爪尖
  for (const s of [-1, 1]) {
    for (const pz of [0.115, -0.105]) {
      b.add(
        loft([
          [0.010, 0.024, 0.028, s * 0.105, pz],
          [0.055, 0.038, 0.042, s * 0.110, pz],
          [0.095, 0.044, 0.046, s * 0.112, pz],
        ], 12),
        CREAM
      );
      b.oval(TOE_BRN, s * 0.105, 0.010, pz + 0.014, 0.022, 0.010, 0.018, 0, 0, 0, 8);
    }
  }
  // 小短橘黄上翘圆尾
  b.cone(ORANGE_HI, 0, 0.285, -0.225, 0.032, 0.075, -0.58, 0, 0, 8);

  // 水灵天蓝大眼 + 萌萌微笑小嘴
  for (const s of [-1, 1]) {
    const ex = s * 0.088, ey = 0.195, ez = 0.224, yaw = s * 0.34;
    b.oval(INK, ex, ey, ez, 0.038, 0.044, 0.016, 0, yaw, 0, 14);
    b.oval(WHITE, ex + s * 0.003, ey, ez + 0.004, 0.032, 0.038, 0.015, 0, yaw, 0, 12);
    b.oval(EYE_BLUE, ex + s * 0.006, ey - 0.002, ez + 0.007, 0.025, 0.030, 0.013, 0, yaw, 0, 12);
    b.oval(INK, ex + s * 0.008, ey - 0.002, ez + 0.010, 0.014, 0.018, 0.010, 0, yaw, 0, 10);
    b.oval(WHITE, ex - s * 0.004, ey + 0.013, ez + 0.014, 0.011, 0.012, 0.006, 0, yaw, 0, 8);
  }
  b.tube(TOE_BRN, [
    [-0.036, 0.148, 0.244],
    [ 0.000, 0.142, 0.254],
    [ 0.036, 0.148, 0.244],
  ], 0.0055, 6, 12);
  b.mount(floatRig);

  // 一对超大蝙蝠翼状橘黄双耳翼（带锯齿折角翼膜 + 独立扑闪枢轴！）
  const buildEarWing = (side) => {
    const piv = new T.Group();
    piv.position.set(side * 0.095, 0.315, 0.095);
    floatRig.add(piv);

    // 灵魂：宽厚饱满的蝙蝠翼状橘黄双耳翼（翼根宽厚、翼膜柔弧折角，萌感拉满！）
    const shp = new T.Shape();
    shp.moveTo(-0.02, -0.02);
    shp.lineTo(0.055, 0.065);
    shp.lineTo(0.220, 0.255);
    shp.lineTo(0.375, 0.365); // 高挑圆润大翼尖
    shp.lineTo(0.335, 0.235);
    shp.lineTo(0.275, 0.170);
    shp.lineTo(0.290, 0.125);
    shp.lineTo(0.215, 0.075);
    shp.lineTo(0.222, 0.032);
    shp.lineTo(0.132, -0.006);
    shp.lineTo(0.035, -0.042);
    shp.closePath();

    const geo = new T.ExtrudeGeometry(shp, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -0.011);
    if (side < 0) {
      geo.scale(-1, 1, 1);
      // 镜像负缩放翻转绕序，重算法线保证打光正确
      const idx = geo.index;
      if (idx) {
        for (let i = 0; i < idx.count; i += 3) {
          const tmp = idx.getX(i + 1);
          idx.setX(i + 1, idx.getX(i + 2));
          idx.setX(i + 2, tmp);
        }
      } else {
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i += 3) {
          const x1 = pos.getX(i + 1), y1 = pos.getY(i + 1), z1 = pos.getZ(i + 1);
          pos.setXYZ(i + 1, pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));
          pos.setXYZ(i + 2, x1, y1, z1);
        }
      }
      geo.computeVertexNormals();
    }
    const bw = new SculptBatch();
    bw.add(geo, ORANGE_HI, 0, 0, 0, -0.18, side * -0.22, 0);
    bw.mount(piv);
    return piv;
  };
  const leftEar = buildEarWing(1);
  const rightEar = buildEarWing(-1);

  return {
    root,
    parts: { floatRig, leftEar, rightEar, shadow },
    update(t) {
      const bob = Math.sin(t * 3.4);
      floatRig.position.y = 0.28 + bob * 0.055;
      floatRig.rotation.x = Math.sin(t * 1.8) * 0.06;
      const flap = Math.sin(t * 6.8) * 0.28;
      leftEar.rotation.z = flap;
      rightEar.rotation.z = -flap;
      const sc = 1 - bob * 0.10;
      shadow.scale.set(sc, sc, 1);
    },
  };
}

// 8. 迪路兽（Gatomon，约 0.74m）：优雅雪白猫体 + 紫条纹尖耳 + 碧蓝猫眼 + 超大金黄虎纹爪套 + 金色神圣尾环长尾
export function buildGatomonSculpt() {
  const root = new T.Group();
  root.name = 'digimon_gatomon';

  const WHITE_CAT = 0xF7F9FC;
  const CAT_SH = 0xDDE2EE;
  const PURPLE = 0x6A4E9C;
  const EAR_PINK = 0xEFAAC0;
  const GLOVE_YEL = 0xEED032;
  const GLOVE_STRIPE = 0xC85828;
  const CLAW_NAVY = 0x222638;
  const RING_GOLD = 0xF5C438;
  const EYE_BLUE = 0x2C96E8;
  const INK = 0x1A1B24;
  const WHITE = 0xFFFFFF;

  root.add(makeSoftFootShadow(0.30));
  const bodyRig = new T.Group();
  root.add(bodyRig);

  const b = new SculptBatch();
  // 纤细优雅雪白直立小猫躯干
  b.addGrad(
    loft([
      [0.125, 0.088, 0.085, 0, -0.006],
      [0.215, 0.112, 0.106, 0,  0.000],
      [0.310, 0.098, 0.092, 0,  0.004],
      [0.390, 0.084, 0.080, 0,  0.006],
      [0.445, 0.064, 0.062, 0,  0.005],
    ], 22, 0.92),
    CAT_SH, WHITE_CAT, 0.125, 0.445
  );
  // 洁白猫腿与大脚丫（脚底严落 y=0，脚尖带小黑蓝猫爪点）
  for (const s of [-1, 1]) {
    const lx = s * 0.072;
    b.add(
      loft([
        [0.000, 0.056, 0.088, lx, 0.025],
        [0.030, 0.058, 0.090, lx, 0.025],
        [0.075, 0.048, 0.062, lx, 0.005],
        [0.155, 0.056, 0.058, lx, 0.000],
      ], 16, 0.86),
      WHITE_CAT
    );
    for (const ox of [-0.024, 0, 0.024]) {
      b.cone(CLAW_NAVY, lx + ox, 0.014, 0.115 - Math.abs(ox) * 0.4, 0.009, 0.028, Math.PI * 0.5, 0, 0, 6);
    }
  }
  b.mount(bodyRig);

  // 标志性超大金黄虎纹爪套双臂（带红棕横虎纹 + 3 根深蓝黑长猫爪）
  const leftArm = new T.Group();
  const rightArm = new T.Group();
  for (const s of [-1, 1]) {
    const piv = s > 0 ? leftArm : rightArm;
    piv.position.set(s * 0.092, 0.375, 0.010);
    bodyRig.add(piv);
    const ba = new SculptBatch();
    // 洁白纤细上臂
    ba.add(
      loftBone([
        [-s * 0.01,  0.00, 0.00, 0.032, 0.030],
        [ s * 0.03, -0.07, 0.02, 0.030, 0.028],
      ], 10),
      WHITE_CAT
    );
    // 超大金黄虎纹猫爪手套！
    ba.add(
      loft([
        [-0.215, 0.062, 0.060, s * 0.045, 0.048],
        [-0.165, 0.074, 0.070, s * 0.044, 0.042],
        [-0.105, 0.066, 0.064, s * 0.038, 0.032],
        [-0.072, 0.056, 0.054, s * 0.034, 0.024],
      ], 16, 0.84),
      GLOVE_YEL
    );
    // 手套 2 道标志红棕虎纹
    for (const gy of [-0.125, -0.170]) {
      ba.oval(GLOVE_STRIPE, s * 0.042, gy, 0.040, 0.074, 0.011, 0.070, 0, 0, 0, 12);
    }
    // 3 根超醒目深蓝黑尖利猫爪
    for (let k = -1; k <= 1; k++) {
      ba.cone(CLAW_NAVY, s * 0.045 + k * 0.028, -0.248, 0.062 - Math.abs(k) * 0.010, 0.014, 0.068, Math.PI * 0.86, 0, k * -0.16, 7);
    }
    ba.mount(piv);
  }

  // 优雅 S 形高翘长猫尾（白紫条纹 + 末端紫三叉毛簇 + 灵魂金色神圣尾环！）
  const tailPivot = new T.Group();
  tailPivot.position.set(0, 0.175, -0.088);
  bodyRig.add(tailPivot);
  {
    const bt = new SculptBatch();
    const tPts = [
      [0.00, 0.00,  0.00],
      [0.00, 0.04, -0.11],
      [0.02, 0.16, -0.22],
      [0.04, 0.34, -0.26],
      [0.02, 0.50, -0.20],
      [0.00, 0.58, -0.10],
      [-0.02, 0.52, -0.02],
    ];
    bt.tube(WHITE_CAT, tPts, 0.022, 10, 24);
    // 尾身紫色条纹环
    for (const idx of [2, 3, 5]) {
      const p = tPts[idx];
      bt.oval(PURPLE, p[0], p[1], p[2], 0.026, 0.018, 0.026, 0, 0, 0, 10);
    }
    // 灵魂：闪亮金色神圣尾环（立体 Torus 套在尾尖上端！）
    const holyRing = new T.TorusGeometry(0.056, 0.014, 10, 20);
    bt.add(holyRing, RING_GOLD, 0.015, 0.555, -0.155, 0.45, 0.35, 0.25);
    // 尾端紫毛簇（3 根）
    for (const [ox, oz, rz] of [[-0.022, 0.01, 0.45], [0, 0.025, 0], [0.022, 0.01, -0.45]]) {
      bt.cone(PURPLE, -0.02 + ox, 0.475, -0.01 + oz, 0.020, 0.088, Math.PI * 0.85, 0, rz, 7);
    }
    bt.mount(tailPivot);
  }

  // 大圆猫头 + 紫尖大猫耳 + 碧蓝灵动猫眼 + 小巧猫鼻微笑嘴
  const headPivot = new T.Group();
  headPivot.position.set(0, 0.435, 0.008);
  bodyRig.add(headPivot);
  {
    const bh = new SculptBatch();
    bh.addGrad(
      loft([
        [0.00, 0.092, 0.090, 0, 0],
        [0.06, 0.168, 0.152, 0, 0.006],
        [0.14, 0.172, 0.156, 0, 0.004],
        [0.22, 0.146, 0.136, 0, 0.000],
        [0.27, 0.072, 0.068, 0, -0.004],
      ], 26, 0.94),
      CAT_SH, WHITE_CAT, 0.0, 0.27
    );
    // 大尖猫耳 + 粉红内耳 + 耳尖三簇深紫红毛尖！
    for (const s of [-1, 1]) {
      bh.add(
        loftBone([
          [s * 0.105, 0.205, -0.008, 0.056, 0.032],
          [s * 0.195, 0.295, -0.012, 0.044, 0.024],
          [s * 0.265, 0.360, -0.016, 0.022, 0.014],
        ], 10),
        WHITE_CAT
      );
      bh.oval(EAR_PINK, s * 0.175, 0.275, 0.010, 0.030, 0.055, 0.010, 0, s * 0.15, s * -0.68, 10);
      // 耳尖三叉紫毛簇
      bh.cone(PURPLE, s * 0.285, 0.382, -0.016, 0.022, 0.082, 0, 0, s * -0.78, 7);
      bh.cone(PURPLE, s * 0.258, 0.398, -0.014, 0.016, 0.068, 0, 0, s * -0.50, 6);
      bh.cone(PURPLE, s * 0.302, 0.348, -0.018, 0.016, 0.066, 0, 0, s * -1.08, 6);

      // 碧蓝灵动大猫眼
      const ex = s * 0.078, ey = 0.138, ez = 0.144, yaw = s * 0.32;
      bh.oval(INK, ex, ey, ez, 0.038, 0.042, 0.015, 0, yaw, s * -0.10, 14);
      bh.oval(WHITE, ex + s * 0.003, ey, ez + 0.004, 0.032, 0.036, 0.014, 0, yaw, s * -0.10, 12);
      bh.oval(EYE_BLUE, ex + s * 0.006, ey - 0.002, ez + 0.008, 0.025, 0.029, 0.012, 0, yaw, 0, 12);
      bh.oval(INK, ex + s * 0.008, ey - 0.002, ez + 0.011, 0.012, 0.020, 0.010, 0, yaw, 0, 10);
      bh.oval(WHITE, ex - s * 0.004, ey + 0.012, ez + 0.014, 0.010, 0.011, 0.006, 0, yaw, 0, 8);
    }
    // 小黑猫鼻 + W 形微笑猫嘴
    bh.oval(INK, 0, 0.112, 0.160, 0.013, 0.009, 0.010, 0, 0, 0, 8);
    bh.tube(INK, [
      [-0.032, 0.088, 0.155],
      [-0.014, 0.080, 0.162],
      [ 0.000, 0.092, 0.164],
      [ 0.014, 0.080, 0.162],
      [ 0.032, 0.088, 0.155],
    ], 0.0045, 6, 12);

    bh.mount(headPivot);
  }

  return {
    root,
    parts: { bodyRig, headPivot, tailPivot, leftArm, rightArm },
    update(t) {
      bodyRig.position.y = Math.max(0, Math.sin(t * 2.2) * 0.008);
      headPivot.rotation.y = Math.sin(t * 0.95) * 0.10;
      headPivot.rotation.z = Math.sin(t * 1.4) * 0.05;
      tailPivot.rotation.y = Math.sin(t * 2.6) * 0.24;
      leftArm.rotation.z = Math.sin(t * 2.2) * 0.06;
      rightArm.rotation.z = -Math.sin(t * 2.2) * 0.06;
    },
  };
}

// ============================================================================
// 二、八位被选召的孩子精雕工厂（按 D01 身高阶梯 + 桌面官方立绘精准配色与标志发型/帽子/配件）
// ============================================================================

// 基础动漫比例雕塑人形骨架（基线身高约 1.44m，最终通过 scale = targetHeight / 1.44 精准定高）
function buildChosenKidSculpt(id, cfg) {
  const root = new T.Group();
  root.name = `kid_${id}`;

  const SKIN = cfg.skin || 0xF7D7BC;
  const SKIN_SH = cfg.skinSh || 0xE6BD9E;
  const INK = 0x1D1A20;
  const WHITE = 0xFFFFFF;
  const BLUSH = 0xF4A2A0;
  const EYE_COL = cfg.eyeColor || 0x3C2A20;

  const scale = cfg.height / 1.44;
  root.add(makeSoftFootShadow(0.32 * Math.max(0.85, scale)));

  const rig = new T.Group();
  rig.scale.setScalar(scale);
  root.add(rig);

  // --- 1. 躯干（颈部 + 上衣/背心/连衣裙 + 腰带/短裤下摆）---
  const torsoPivot = new T.Group();
  torsoPivot.position.set(0, 0.70, 0);
  rig.add(torsoPivot);
  {
    const bt = new SculptBatch();
    if (cfg.isDress) {
      // A 字连衣裙（美美鲜红流苏长裙 / 嘉儿淡鹅黄无袖 A 字裙）
      const hemY = cfg.dressHemY; // 相对 torsoPivot y=0.70
      bt.addGrad(
        loft([
          [hemY,  cfg.dressHemW, cfg.dressHemD, 0, 0],
          [hemY + (0.04 - hemY) * 0.55, cfg.dressHemW * 0.82, cfg.dressHemD * 0.82, 0, 0],
          [0.04,  0.118, 0.095, 0, 0],
          [0.14,  0.125, 0.098, 0, 0.002],
          [0.24,  0.148, 0.104, 0, 0.002],
          [0.32,  0.128, 0.094, 0, 0.000],
          [0.36,  0.072, 0.068, 0, 0.000],
        ], 24, 0.88),
        cfg.topSh || cfg.top, cfg.top, hemY, 0.36
      );
      // 美美：宽棕色腰带 + 金方扣 + 胸前小红领结 + 下摆流苏条
      if (id === 'mimi') {
        bt.add(
          loft([
            [0.025, 0.126, 0.102],
            [0.090, 0.126, 0.102],
          ], 20, 0.86),
          0x7A4824
        );
        bt.oval(0xE8BC38, 0, 0.058, 0.104, 0.032, 0.032, 0.012, 0, 0, 0, 10);
        // 胸前精致红小蝴蝶结
        bt.oval(0xC62626, -0.036, 0.275, 0.105, 0.032, 0.022, 0.014, 0, 0, 0.2, 8);
        bt.oval(0xC62626,  0.036, 0.275, 0.105, 0.032, 0.022, 0.014, 0, 0, -0.2, 8);
        bt.oval(0xE03A3A, 0, 0.275, 0.110, 0.018, 0.018, 0.014, 0, 0, 0, 8);
        // 裙底细流苏一圈
        for (let k = 0; k < 16; k++) {
          const a = (k * Math.PI * 2) / 16;
          bt.cone(0xB82222, Math.sin(a) * (cfg.dressHemW - 0.01), hemY - 0.028, Math.cos(a) * (cfg.dressHemD - 0.01), 0.014, 0.055, Math.PI, 0, 0, 5);
        }
      }
      // 嘉儿：标志粉红蝴蝶结颈巾 + 胸前白色小口哨挂绳！
      if (id === 'kari') {
        bt.add(
          loft([
            [0.335, 0.076, 0.074, 0, 0.002],
            [0.382, 0.072, 0.070, 0, 0.002],
          ], 18),
          0xF29EC4
        );
        // 颈后飘起的小粉巾角
        bt.cone(0xF29EC4, -0.035, 0.355, -0.095, 0.028, 0.095, -1.25, 0, 0.35, 6);
        bt.cone(0xF29EC4,  0.035, 0.355, -0.095, 0.028, 0.095, -1.25, 0, -0.35, 6);
        // 胸前细挂绳 + 白色小口哨（嘉儿灵魂道具！）
        bt.tube(0x8892A2, [
          [-0.042, 0.34, 0.068],
          [ 0.000, 0.21, 0.114],
          [ 0.042, 0.34, 0.068],
        ], 0.0055, 6, 12);
        bt.oval(WHITE, 0, 0.195, 0.116, 0.024, 0.018, 0.014, 0, 0, 0, 10);
      }
    } else {
      // 常规上衣躯干
      bt.addGrad(
        loft([
          [-0.02, 0.128, 0.096],
          [ 0.08, 0.132, 0.100],
          [ 0.20, 0.146, 0.106],
          [ 0.31, 0.138, 0.100],
          [ 0.36, 0.074, 0.070],
        ], 22, 0.86),
        cfg.topSh || cfg.top, cfg.top, -0.02, 0.36
      );
      // 领口/高领/翻领/V领细节
      if (cfg.highCollar) {
        bt.add(
          loft([
            [0.335, 0.074, 0.072],
            [0.405, 0.066, 0.064],
          ], 18),
          cfg.collarColor || cfg.top
        );
      }
      // 素娜：上衣下摆白色滚边
      if (id === 'sora') {
        bt.add(loft([[-0.015, 0.132, 0.100], [0.025, 0.133, 0.101]], 20), WHITE);
      }
      // 光子郎：橙衬衫大翻领 + 背后标志绿色方正笔记本电脑包（带浅绿圆徽）！
      if (id === 'izzy') {
        for (const s of [-1, 1]) {
          bt.cone(0xF59638, s * 0.065, 0.325, 0.088, 0.044, 0.082, 0.45, 0, s * -0.45, 5);
        }
        // 背后标志绿灰方正电脑包
        bt.add(new T.BoxGeometry(0.24, 0.27, 0.105), 0x56645A, 0, 0.18, -0.155);
        bt.add(new T.BoxGeometry(0.21, 0.23, 0.022), 0x35B856, 0, 0.18, -0.205);
        bt.oval(0xD8F5DC, 0, 0.18, -0.218, 0.052, 0.052, 0.012, 0, 0, 0, 14);
        // 双肩带
        for (const s of [-1, 1]) {
          bt.tube(0x3D4742, [
            [s * 0.10, 0.31, -0.10],
            [s * 0.11, 0.33,  0.04],
            [s * 0.12, 0.16,  0.10],
            [s * 0.11, 0.04, -0.10],
          ], 0.014, 6, 12);
        }
      }
      // 阿丈：奶米白 V 领背心下露淡灰紫衬衫翻领 + 胸口 V 领阴影
      if (id === 'joe') {
        bt.add(loft([[0.32, 0.078, 0.074], [0.37, 0.068, 0.066]], 16), 0xD2D6E6);
        bt.cone(0xD2D6E6, 0, 0.295, 0.104, 0.056, 0.095, Math.PI, 0, 0, 4);
      }
      // 阿武：翠绿卫衣底边深绿收口 + 背后天蓝小双肩背包！
      if (id === 'tk') {
        bt.add(loft([[-0.03, 0.136, 0.104], [0.02, 0.138, 0.106]], 20), 0x267A34);
        bt.add(new T.BoxGeometry(0.22, 0.25, 0.115), 0x4CAAD6, 0, 0.17, -0.155);
        bt.add(new T.BoxGeometry(0.18, 0.11, 0.045), 0x378DB8, 0, 0.11, -0.220);
      }
      // 骨盆/裤腰连接段
      bt.add(
        loft([
          [-0.08, 0.130, 0.096],
          [ 0.00, 0.132, 0.098],
        ], 20, 0.86),
        cfg.pants
      );
    }
    // 颈部（肤色过渡自然接头部）
    bt.add(
      loft([
        [0.34, 0.044, 0.044],
        [0.44, 0.042, 0.042],
      ], 14),
      SKIN
    );
    bt.mount(torsoPivot);
  }

  // --- 2. 双腿（短裤露小腿 / 长裤卷边 / 嘉儿粉红五分裤 + 堆堆袜/长袜 + 专属配色运动鞋或短靴，脚底严落 y=0！）---
  const leftLeg = new T.Group();
  const rightLeg = new T.Group();
  for (const s of [-1, 1]) {
    const piv = s > 0 ? leftLeg : rightLeg;
    piv.position.set(s * 0.072, 0.66, 0);
    rig.add(piv);
    const bl = new SculptBatch();

    if (cfg.longPants) {
      // 长裤（阿和深蓝牛仔长裤 / 素娜蓝绿牛仔长裤，带浅色卷边裤脚！）
      bl.add(
        loft([
          [-0.54, 0.052, 0.054],
          [-0.30, 0.058, 0.060],
          [-0.04, 0.068, 0.068],
          [ 0.03, 0.066, 0.066],
        ], 16, 0.88),
        cfg.pants
      );
      bl.add(
        loft([
          [-0.56, 0.058, 0.060],
          [-0.49, 0.058, 0.060],
        ], 16, 0.88),
        cfg.cuffColor || 0xAEC6E4
      );
    } else {
      // 短裤或五分裤 + 露出的小腿 + 袜子
      const shortBot = cfg.shortsBottom ?? -0.26;
      bl.add(
        loft([
          [shortBot, 0.064, 0.064],
          [-0.04,    0.072, 0.070],
          [ 0.03,    0.066, 0.066],
        ], 16, 0.84),
        cfg.pants
      );
      // 裸露小腿（肤色）
      const sockTop = cfg.sockTop ?? -0.49;
      bl.add(
        loft([
          [sockTop,   0.038, 0.040],
          [shortBot + 0.02, 0.044, 0.046],
        ], 14),
        SKIN
      );
      // 袜子（太一标志白色堆堆袜、阿丈深蓝长袜等）
      if (cfg.sockColor) {
        bl.add(
          loft([
            [-0.57, 0.044, 0.046],
            [sockTop - 0.01, cfg.slouchSock ? 0.056 : 0.044, cfg.slouchSock ? 0.058 : 0.046],
            [sockTop + 0.02, cfg.slouchSock ? 0.052 : 0.042, cfg.slouchSock ? 0.054 : 0.044],
          ], 14),
          cfg.sockColor
        );
      }
    }

    // 鞋子（脚底严格位于 y_local = -0.66，即世界 y = 0！）
    const shoeY0 = -0.66;
    bl.add(
      loft([
        [shoeY0,        0.054, 0.098, 0, 0.028],
        [shoeY0 + 0.025, 0.058, 0.104, 0, 0.030],
      ], 16, 0.78),
      cfg.soleColor || 0xF5F4F0
    );
    bl.add(
      loft([
        [shoeY0 + 0.024, 0.056, 0.100, 0, 0.028],
        [shoeY0 + 0.078, 0.052, 0.082, 0, 0.016],
        [shoeY0 + 0.120, 0.048, 0.056, 0, 0.002],
      ], 16, 0.80),
      cfg.shoeColor
    );
    if (cfg.shoeAccent) {
      bl.oval(cfg.shoeAccent, 0, shoeY0 + 0.058, 0.082, 0.048, 0.024, 0.045, 0, 0, 0, 10);
    }
    bl.mount(piv);
  }

  // --- 3. 双臂（短袖/长袖/无袖 + 标志手套 + 专属手持小道具如口琴）---
  const leftArm = new T.Group();
  const rightArm = new T.Group();
  for (const s of [-1, 1]) {
    const piv = s > 0 ? leftArm : rightArm;
    piv.position.set(s * 0.158, 0.985, 0.004);
    rig.add(piv);
    const ba = new SculptBatch();

    if (cfg.sleeveType === 'short') {
      // 短袖（太一蓝短袖带橙黄星 / 阿丈淡灰紫短袖）
      ba.add(
        loft([
          [-0.14, 0.048, 0.048, s * 0.022, 0],
          [ 0.00, 0.052, 0.050, s * 0.005, 0],
          [ 0.04, 0.044, 0.044, -s * 0.008, 0],
        ], 14),
        cfg.sleeveColor || cfg.top
      );
      if (id === 'tai') {
        // 太一袖口标志橙黄小星点！
        ba.oval(0xF5B428, s * 0.068, -0.082, 0.012, 0.016, 0.022, 0.022, 0, 0, 0, 8);
      }
      // 裸露前臂
      ba.add(
        loft([
          [-0.31, 0.032, 0.032, s * 0.042, 0.012],
          [-0.13, 0.036, 0.036, s * 0.024, 0.004],
        ], 12),
        SKIN
      );
    } else if (cfg.sleeveType === 'long') {
      // 长袖/卷袖（光子郎鲜橙卷袖 / 阿武翠绿长袖）
      ba.add(
        loft([
          [-0.29, 0.042, 0.042, s * 0.042, 0.010],
          [-0.12, 0.046, 0.046, s * 0.024, 0.004],
          [ 0.02, 0.048, 0.046, s * 0.002, 0.000],
        ], 14),
        cfg.sleeveColor || cfg.top
      );
    } else {
      // 无袖（阿和、素娜、美美、嘉儿）
      ba.add(
        loft([
          [-0.31, 0.031, 0.031, s * 0.042, 0.012],
          [-0.15, 0.035, 0.035, s * 0.024, 0.004],
          [ 0.02, 0.038, 0.038, s * 0.004, 0.000],
        ], 12),
        SKIN
      );
    }

    // 腕带或标志手套！
    if (cfg.gloveColor) {
      const glTop = cfg.longGlove ? -0.22 : -0.27;
      if (cfg.wristColor) {
        ba.add(loft([[glTop, 0.040, 0.040, s * 0.040, 0.012], [glTop + 0.04, 0.040, 0.040, s * 0.036, 0.010]], 12), cfg.wristColor);
      }
      ba.add(
        loft([
          [-0.385, 0.038, 0.034, s * 0.048, 0.018],
          [-0.320, 0.044, 0.040, s * 0.045, 0.015],
          [glTop,  0.044, 0.042, s * 0.040, 0.012],
        ], 14),
        cfg.gloveColor
      );
    } else {
      // 裸手（阿丈配双色腕表、嘉儿自然小手）
      if (id === 'joe') {
        ba.add(loft([[-0.31, 0.038, 0.038, s * 0.042, 0.012], [-0.28, 0.038, 0.038, s * 0.040, 0.012]], 10), s > 0 ? 0x2E8C58 : 0xF0C838);
      }
      ba.oval(SKIN, s * 0.048, -0.355, 0.016, 0.034, 0.044, 0.030, 0, 0, 0, 10);
    }
    // 阿和右手持银色小口琴！
    if (id === 'matt' && s === -1) {
      ba.add(new T.BoxGeometry(0.088, 0.024, 0.026), 0xCFD8E2, -0.055, -0.365, 0.055, 0, 0.3, 0.2);
    }

    ba.mount(piv);
  }

  // --- 4. 头部（统一清澈二次元动漫脸型 + 8 位角色灵魂级发型与帽饰/眼镜/护目镜）---
  const headPivot = new T.Group();
  headPivot.position.set(0, 1.095, 0.004);
  headPivot.scale.setScalar(1.06);
  rig.add(headPivot);
  {
    const bh = new SculptBatch();
    // 动漫柔和圆润小脸
    bh.addGrad(
      loft([
        [0.00, 0.056, 0.054, 0, 0.008],
        [0.05, 0.118, 0.116, 0, 0.008],
        [0.13, 0.140, 0.136, 0, 0.004],
        [0.21, 0.138, 0.135, 0, 0.000],
        [0.28, 0.114, 0.112, 0, -0.004],
        [0.32, 0.058, 0.056, 0, -0.006],
      ], 26, 0.94),
      SKIN_SH, SKIN, 0.0, 0.32
    );
    // 左右小耳朵
    for (const s of [-1, 1]) {
      bh.oval(SKIN, s * 0.138, 0.130, -0.005, 0.024, 0.035, 0.018, 0, 0, 0, 10);
    }
    // 动漫元气五官（大眼 + 眼白 + 虹膜 + 高光 + 眉毛 + 小鼻 + 微笑嘴 + 淡腮红）
    for (const s of [-1, 1]) {
      const ex = s * 0.056, ey = 0.132, ez = 0.128, yaw = s * 0.22;
      bh.oval(INK, ex, ey, ez, 0.029, 0.035, 0.012, 0, yaw, 0, 12);
      bh.oval(WHITE, ex + s * 0.002, ey - 0.002, ez + 0.004, 0.025, 0.030, 0.011, 0, yaw, 0, 12);
      bh.oval(EYE_COL, ex + s * 0.003, ey - 0.003, ez + 0.007, 0.020, 0.025, 0.010, 0, yaw, 0, 10);
      bh.oval(INK, ex + s * 0.004, ey - 0.003, ez + 0.010, 0.010, 0.014, 0.008, 0, yaw, 0, 8);
      bh.oval(WHITE, ex - s * 0.005, ey + 0.010, ez + 0.012, 0.0085, 0.0095, 0.005, 0, yaw, 0, 8);
      // 眉毛与淡腮红
      bh.oval(cfg.hair, ex, ey + 0.044, ez + 0.004, 0.026, 0.0065, 0.008, 0, yaw, s * -0.08, 8);
      bh.oval(BLUSH, s * 0.082, 0.094, 0.112, 0.022, 0.011, 0.008, 0, s * 0.42, 0, 8);
    }
    bh.oval(SKIN_SH, 0, 0.102, 0.142, 0.009, 0.011, 0.009, 0, 0, 0, 8);
    bh.tube(0xB85C54, [
      [-0.028, 0.068, 0.128],
      [ 0.000, 0.060, 0.136],
      [ 0.028, 0.068, 0.128],
    ], 0.0048, 6, 10);

    // ---- 8 位角色专属标志发型与头饰（柔和贴额弧形发罩 + 立体标志轮廓，零倒三角生硬感！）----
    const H = cfg.hair;
    // 通用饱满底发壳包裹后脑与头顶
    bh.oval(H, 0, 0.205, -0.018, 0.152, 0.144, 0.150, 0, 0, 0, 22);
    // 辅助：柔和贴额弯刘海束（告别生硬倒锥！）
    const addBangsBand = (col, yTop = 0.245, yBot = 0.195, spread = 0.105, count = 5) => {
      bh.oval(col, 0, yTop + 0.015, 0.065, 0.135, 0.058, 0.092, 0.18, 0, 0, 16);
      for (let i = 0; i < count; i++) {
        const u = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
        const ang = u * 0.72;
        const bx = Math.sin(ang) * spread;
        const bz = 0.118 + Math.cos(ang) * 0.026;
        bh.oval(col, bx, (yTop + yBot) * 0.5, bz, 0.032, (yTop - yBot) * 0.72, 0.018, 0.16, ang * 0.6, u * -0.15, 10);
      }
    };

    if (id === 'tai') {
      // 太一：超大炸裂放射栗棕刺猬发（宽厚饱满发束！）+ 额前白框天蓝镜片护目镜！
      addBangsBand(H, 0.238, 0.192, 0.105, 5);
      const spikes = [
        [-0.175, 0.255,  0.01, 0.078, 0.21,  0.08, 0,  1.12],
        [ 0.175, 0.255,  0.01, 0.078, 0.21,  0.08, 0, -1.12],
        [-0.195, 0.185, -0.04, 0.072, 0.20, -0.15, 0,  1.42],
        [ 0.195, 0.185, -0.04, 0.072, 0.20, -0.15, 0, -1.42],
        [-0.115, 0.335, -0.01, 0.074, 0.20, -0.05, 0,  0.62],
        [ 0.115, 0.335, -0.01, 0.074, 0.20, -0.05, 0, -0.62],
        [ 0.000, 0.365, -0.02, 0.078, 0.19, -0.16, 0,  0.00],
        [-0.110, 0.280, -0.12, 0.072, 0.21, -0.85, 0,  0.48],
        [ 0.110, 0.280, -0.12, 0.072, 0.21, -0.85, 0, -0.48],
        [ 0.000, 0.220, -0.16, 0.078, 0.19, -1.35, 0,  0.00],
        [ 0.000, 0.125, -0.15, 0.066, 0.14, -1.70, 0,  0.00],
      ];
      for (const [x, y, z, r, h, rx, ry, rz] of spikes) bh.cone(H, x, y, z, r, h, rx, ry, rz, 8);
      // 灵魂：额前白框+天蓝镜片护目镜 + 深蓝绕头带！
      bh.oval(0x2D5AB8, 0, 0.232, -0.005, 0.158, 0.026, 0.154, 0.16, 0, 0, 18);
      for (const s of [-1, 1]) {
        bh.oval(WHITE, s * 0.064, 0.252, 0.142, 0.056, 0.044, 0.032, -0.22, s * 0.22, 0, 14);
        bh.oval(0x52B6F2, s * 0.064, 0.252, 0.157, 0.044, 0.032, 0.022, -0.22, s * 0.22, 0, 14);
        bh.oval(WHITE, s * 0.052, 0.262, 0.174, 0.014, 0.009, 0.006, -0.22, s * 0.22, 0, 8);
      }
      bh.add(new T.BoxGeometry(0.038, 0.022, 0.024), WHITE, 0, 0.252, 0.152);
    } else if (id === 'matt') {
      // 阿和：金黄色上扬酷帅尖刺短发 + 自然饱满金发额檐！
      addBangsBand(H, 0.242, 0.190, 0.100, 4);
      const spikes = [
        [-0.135, 0.305,  0.01, 0.064, 0.20,  0.04, 0,  0.68],
        [ 0.145, 0.325,  0.00, 0.068, 0.22,  0.04, 0, -0.58],
        [ 0.020, 0.365, -0.01, 0.072, 0.23, -0.06, 0, -0.16],
        [-0.155, 0.225, -0.04, 0.060, 0.18, -0.22, 0,  1.18],
        [ 0.165, 0.235, -0.04, 0.062, 0.19, -0.22, 0, -1.14],
        [-0.080, 0.285, -0.13, 0.066, 0.20, -0.92, 0,  0.34],
        [ 0.080, 0.285, -0.13, 0.066, 0.20, -0.92, 0, -0.34],
        [ 0.000, 0.165, -0.15, 0.062, 0.15, -1.52, 0,  0.00],
      ];
      for (const [x, y, z, r, h, rx, ry, rz] of spikes) bh.cone(H, x, y, z, r, h, rx, ry, rz, 8);
    } else if (id === 'sora') {
      // 素娜：棕红俏皮短翘发 + 浅天蓝白边针织圆顶帽（双白垂带！）
      addBangsBand(H, 0.215, 0.178, 0.098, 4);
      for (const s of [-1, 1]) {
        bh.cone(H, s * 0.148, 0.120, 0.022, 0.044, 0.115, 0.18, 0, s * -0.92, 7);
        bh.cone(H, s * 0.128, 0.108, -0.075, 0.046, 0.110, -0.45, 0, s * -0.82, 7);
      }
      // 浅天蓝饱满针织圆顶帽
      bh.addGrad(
        loft([
          [0.198, 0.166, 0.166, 0, -0.008],
          [0.268, 0.178, 0.178, 0, -0.010],
          [0.348, 0.164, 0.164, 0, -0.012],
          [0.408, 0.118, 0.120, 0, -0.012],
          [0.438, 0.052, 0.054, 0, -0.012],
        ], 24, 0.92),
        0x6692CC, 0x89B4EB, 0.198, 0.438
      );
      bh.oval(WHITE, 0, 0.206, -0.004, 0.172, 0.026, 0.172, 0.12, 0, 0, 22);
      for (const s of [-1, 1]) {
        bh.cone(WHITE, s * 0.164, 0.122, 0.036, 0.024, 0.140, Math.PI, 0, s * 0.22, 7);
      }
    } else if (id === 'izzy') {
      // 光子郎：橘红棕饱满放射短发 + 柔和自然橘红额发（告别锯齿小尖锥！）
      addBangsBand(H, 0.242, 0.188, 0.104, 5);
      const spikes = [
        [-0.140, 0.265,  0.02, 0.062, 0.16,  0.12, 0,  1.00],
        [ 0.140, 0.265,  0.02, 0.062, 0.16,  0.12, 0, -1.00],
        [-0.110, 0.335, -0.01, 0.062, 0.16, -0.05, 0,  0.52],
        [ 0.110, 0.335, -0.01, 0.062, 0.16, -0.05, 0, -0.52],
        [ 0.000, 0.355, -0.01, 0.066, 0.16,  0.00, 0,  0.00],
        [-0.120, 0.245, -0.12, 0.062, 0.16, -0.88, 0,  0.52],
        [ 0.120, 0.245, -0.12, 0.062, 0.16, -0.88, 0, -0.52],
        [ 0.000, 0.205, -0.16, 0.066, 0.15, -1.35, 0,  0.00],
      ];
      for (const [x, y, z, r, h, rx, ry, rz] of spikes) bh.cone(H, x, y, z, r, h, rx, ry, rz, 8);
    } else if (id === 'mimi') {
      // 美美：柔顺栗色中分中长发 + 超大粉红卷边西部牛仔宽檐帽（帽绳自然垂至颈前！）
      bh.add(
        loft([
          [-0.08, 0.152, 0.128, 0, -0.042],
          [ 0.04, 0.156, 0.134, 0, -0.036],
          [ 0.18, 0.152, 0.140, 0, -0.022],
        ], 20, 0.90),
        H
      );
      for (const s of [-1, 1]) {
        bh.oval(H, s * 0.125, 0.065, 0.044, 0.036, 0.120, 0.038, 0, 0, s * -0.08, 10);
        bh.oval(H, s * 0.068, 0.215, 0.118, 0.056, 0.034, 0.024, 0.14, s * 0.35, s * -0.25, 10);
      }
      const PINK_HAT = 0xF59FBE;
      const PINK_HAT_SH = 0xDF7DA2;
      bh.addGrad(
        loft([
          [0.215, 0.148, 0.158, 0, -0.015],
          [0.310, 0.132, 0.146, 0, -0.018],
          [0.385, 0.102, 0.122, 0, -0.018],
          [0.415, 0.062, 0.088, 0, -0.018],
        ], 22, 0.88),
        PINK_HAT_SH, PINK_HAT, 0.215, 0.415
      );
      bh.add(
        loft([
          [0.220, 0.140, 0.160, 0, -0.015],
          [0.228, 0.285, 0.245, 0, -0.015],
          [0.258, 0.300, 0.255, 0, -0.015],
        ], 28, 0.92, (c, s, j) => (j >= 1 ? Math.pow(Math.abs(s), 1.6) * 0.22 - Math.abs(c) * 0.035 : 0)),
        PINK_HAT
      );
      // 帽绳贴两侧垂至下巴下方颈侧，不横穿下巴！
      bh.tube(0xE87BA4, [
        [-0.132, 0.19, 0.03],
        [-0.088, 0.02, 0.08],
        [ 0.000, -0.085, 0.105],
        [ 0.088, 0.02, 0.08],
        [ 0.132, 0.19, 0.03],
      ], 0.0065, 6, 14);
    } else if (id === 'joe') {
      // 阿丈：厚实饱满深藏蓝偏分短发（完整包裹额顶、自然斜分刘海！）+ 灵魂黑框椭圆眼镜！
      bh.oval(H, 0, 0.238, 0.025, 0.148, 0.095, 0.138, 0.12, 0, 0, 20);
      addBangsBand(H, 0.242, 0.192, 0.096, 4);
      bh.cone(H, -0.08, 0.305,  0.02, 0.068, 0.14,  0.12, 0,  0.65, 8);
      bh.cone(H,  0.08, 0.305,  0.00, 0.068, 0.14,  0.08, 0, -0.68, 8);
      bh.cone(H,  0.00, 0.320, -0.05, 0.078, 0.13, -0.35, 0,  0.00, 8);
      // 标志黑框椭圆眼镜
      for (const s of [-1, 1]) {
        const frame = new T.TorusGeometry(0.038, 0.0065, 8, 18);
        bh.add(frame, INK, s * 0.058, 0.132, 0.146, 0, s * 0.16, 0);
        bh.tube(INK, [
          [s * 0.096, 0.138, 0.138],
          [s * 0.142, 0.142, 0.020],
        ], 0.005, 5, 6);
      }
      bh.add(new T.BoxGeometry(0.036, 0.008, 0.008), INK, 0, 0.138, 0.150);
    } else if (id === 'tk') {
      // 阿武：柔和浅金短刘海 + 灵魂翠绿黄纹大耳翼雷锋帽（正面深蓝大圆徽！）
      addBangsBand(H, 0.215, 0.180, 0.095, 4);
      const HAT_G = 0x2F8F40;
      const HAT_G_SH = 0x216C2E;
      const HAT_YEL = 0xEED438;
      bh.addGrad(
        loft([
          [0.195, 0.168, 0.168, 0, -0.008],
          [0.275, 0.178, 0.178, 0, -0.010],
          [0.355, 0.162, 0.162, 0, -0.010],
          [0.405, 0.105, 0.105, 0, -0.010],
        ], 24, 0.88),
        HAT_G_SH, HAT_G, 0.195, 0.405
      );
      for (const s of [-1, 1]) {
        bh.add(new T.BoxGeometry(0.044, 0.205, 0.155), HAT_G, s * 0.172, 0.145, -0.005, 0, 0, s * -0.14);
        bh.tube(HAT_YEL, [
          [s * 0.115, 0.39, -0.01],
          [s * 0.165, 0.31,  0.07],
          [s * 0.185, 0.18,  0.072],
          [s * 0.195, 0.05,  0.068],
        ], 0.012, 6, 12);
      }
      bh.oval(HAT_YEL, 0, 0.295, 0.166, 0.048, 0.052, 0.016, -0.22, 0, 0, 14);
      bh.oval(0x284C9E, 0, 0.295, 0.174, 0.036, 0.040, 0.014, -0.22, 0, 0, 14);
    } else if (id === 'kari') {
      // 嘉儿：柔顺浅褐齐耳短波波头 + 温婉自然齐斜刘海！
      bh.add(
        loft([
          [0.04, 0.152, 0.146, 0, -0.018],
          [0.12, 0.158, 0.152, 0, -0.015],
          [0.21, 0.156, 0.152, 0, -0.010],
          [0.29, 0.126, 0.124, 0, -0.008],
        ], 24, 0.92),
        H
      );
      addBangsBand(H, 0.240, 0.188, 0.098, 4);
      for (const s of [-1, 1]) {
        bh.oval(H, s * 0.132, 0.105, 0.046, 0.034, 0.098, 0.040, 0, 0, s * -0.08, 10);
      }
    }

    bh.mount(headPivot);
  }

  return {
    root,
    parts: { rig, torsoPivot, headPivot, leftArm, rightArm, leftLeg, rightLeg },
    update(t, mode = 'idle') {
      if (mode === 'walk') {
        const sw = Math.sin(t * 7.2);
        leftLeg.rotation.x = sw * 0.52;
        rightLeg.rotation.x = -sw * 0.52;
        leftArm.rotation.x = -sw * 0.45;
        rightArm.rotation.x = sw * 0.45;
        leftArm.rotation.z = 0.06;
        rightArm.rotation.z = -0.06;
        rig.position.y = Math.abs(Math.cos(t * 7.2)) * 0.028;
        headPivot.rotation.y = Math.sin(t * 2.0) * 0.05;
        headPivot.rotation.z = 0;
      } else if (mode === 'photo') {
        // 欢快合影姿势：一只手高高举起朝镜头挥手，另一只手轻松自然
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        rig.position.y = Math.max(0, Math.sin(t * 2.4) * 0.008);
        leftArm.rotation.x = -0.18;
        leftArm.rotation.z = 2.45 + Math.sin(t * 4.4) * 0.16;
        rightArm.rotation.x = 0.08;
        rightArm.rotation.z = -0.18;
        headPivot.rotation.y = Math.sin(t * 1.2) * 0.06;
        headPivot.rotation.z = Math.sin(t * 2.0) * 0.04;
      } else {
        // 校园偶遇自然站姿：轻微呼吸、轻轻张望、偶尔柔和抬手
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        rig.position.y = Math.max(0, Math.sin(t * 2.0) * 0.008);
        leftArm.rotation.x = Math.sin(t * 1.6) * 0.06;
        rightArm.rotation.x = -Math.sin(t * 1.6) * 0.06;
        leftArm.rotation.z = 0.10 + Math.sin(t * 2.4) * 0.04;
        rightArm.rotation.z = -0.10 - Math.sin(t * 2.4) * 0.04;
        headPivot.rotation.y = Math.sin(t * 0.85) * 0.12;
        headPivot.rotation.z = Math.sin(t * 1.3) * 0.03;
      }
    },
  };
}

// 8 位孩子严格对照桌面官方立绘的配色与参数档案
const KID_CONFIGS = {
  tai: {
    height: 1.42,
    hair: 0x5E3420,
    eyeColor: 0x5A3622,
    top: 0x2662D6,
    topSh: 0x1B48A8,
    highCollar: true,
    sleeveType: 'short',
    pants: 0x6E3B2B,
    shortsBottom: -0.24,
    wristColor: 0x222632,
    gloveColor: 0xF5F6FA,
    sockColor: 0xF4F6FA,
    sockTop: -0.44,
    slouchSock: true,
    shoeColor: 0x2B59C8,
    shoeAccent: 0xF2CE3A,
  },
  matt: {
    height: 1.46,
    hair: 0xE6B948,
    eyeColor: 0x2F78C8,
    top: 0x5B8C3E,
    topSh: 0x456D2E,
    highCollar: true,
    sleeveType: 'none',
    longPants: true,
    pants: 0x2E3F6E,
    cuffColor: 0x9CB4DC,
    gloveColor: 0x9C7E62,
    shoeColor: 0x6A3E2A,
    soleColor: 0xEAE4DC,
  },
  sora: {
    height: 1.43,
    hair: 0xB85A34,
    eyeColor: 0x6E4226,
    top: 0xF2CA30,
    topSh: 0xD8AE1E,
    highCollar: true,
    sleeveType: 'none',
    longPants: true,
    pants: 0x357E9C,
    cuffColor: 0x9CC4DE,
    gloveColor: 0xD6323C,
    longGlove: true,
    shoeColor: 0x7A7E86,
    shoeAccent: 0xD2363E,
  },
  izzy: {
    height: 1.34,
    hair: 0xA83E26,
    eyeColor: 0x4E3224,
    top: 0xEC7A24,
    topSh: 0xCC5E16,
    sleeveType: 'long',
    pants: 0x8A8842,
    shortsBottom: -0.25,
    gloveColor: 0xF2C830,
    sockColor: 0xF4F2EC,
    sockTop: -0.51,
    shoeColor: 0x4C4654,
    shoeAccent: 0xB83284,
  },
  mimi: {
    height: 1.43,
    hair: 0x9A6648,
    eyeColor: 0x6E4632,
    isDress: true,
    dressHemY: -0.36,
    dressHemW: 0.215,
    dressHemD: 0.165,
    top: 0xDE3D3B,
    topSh: 0xB82828,
    sleeveType: 'none',
    pants: 0xF5EFE8,
    shortsBottom: -0.22,
    gloveColor: 0xEC9228,
    sockColor: 0xF5EFE8,
    sockTop: -0.49,
    shoeColor: 0x784428,
    shoeAccent: 0xF4EFE6,
  },
  joe: {
    height: 1.56,
    hair: 0x28466E,
    eyeColor: 0x2E384C,
    top: 0xEDE5BE,
    topSh: 0xD6CCA0,
    sleeveType: 'short',
    sleeveColor: 0xD4D8E8,
    pants: 0x9C927A,
    shortsBottom: -0.24,
    sockColor: 0x3E4682,
    sockTop: -0.42,
    shoeColor: 0xE65624,
    shoeAccent: 0xFFFFFF,
  },
  tk: {
    height: 1.16,
    hair: 0xE8BE52,
    eyeColor: 0x3888C8,
    top: 0x44AC46,
    topSh: 0x2E8A34,
    sleeveType: 'long',
    sleeveColor: 0x54BE52,
    pants: 0xA89268,
    shortsBottom: -0.24,
    sockColor: 0xF5F6FA,
    sockTop: -0.50,
    shoeColor: 0x2E8A5C,
    shoeAccent: 0xFFFFFF,
  },
  kari: {
    height: 1.14,
    hair: 0x9A764E,
    eyeColor: 0x624432,
    isDress: true,
    dressHemY: -0.14,
    dressHemW: 0.195,
    dressHemD: 0.145,
    top: 0xF5EE8E,
    topSh: 0xDFD66C,
    sleeveType: 'none',
    pants: 0xE86CA8,
    shortsBottom: -0.32,
    sockColor: 0xFFFFFF,
    sockTop: -0.50,
    shoeColor: 0xEA6438,
    shoeAccent: 0xFFFFFF,
  },
};

export function buildChosenKid(kidId) {
  const cfg = KID_CONFIGS[kidId];
  if (!cfg) throw new Error(`Unknown kidId: ${kidId}`);
  return buildChosenKidSculpt(kidId, cfg);
}

export function buildDigimonPartner(monId) {
  switch (monId) {
    case 'agumon':   return buildAgumonSculpt();
    case 'gabumon':  return buildGabumonSculpt();
    case 'biyomon':  return buildBiyomonSculpt();
    case 'tentomon': return buildTentomonSculpt();
    case 'palmon':   return buildPalmonSculpt();
    case 'gomamon':  return buildGomamonSculpt();
    case 'patamon':  return buildPatamonSculpt();
    case 'gatomon':  return buildGatomonSculpt();
    default: throw new Error(`Unknown monId: ${monId}`);
  }
}

// 统一按需构建一对搭档（孩子 + 数码宝贝伙伴），带轻微肩并肩偏置
export function buildDigimonPair(pairId) {
  const meta = DIGIMON_PAIRS.find((p) => p.id === pairId) || DIGIMON_PAIRS[0];
  const group = new T.Group();
  group.name = `cast_${meta.id}`;
  const kid = buildChosenKid(meta.kidId);
  const mon = buildDigimonPartner(meta.monId);
  kid.root.position.set(-0.42, 0, 0);
  mon.root.position.set(0.46, 0, 0.08);
  group.add(kid.root, mon.root);
  return {
    meta,
    group,
    kid,
    mon,
    update(t, kidMode = 'idle') {
      kid.update(t, kidMode);
      mon.update(t + 0.5);
    },
  };
}
