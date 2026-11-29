/* 智能调酒师 · 数据层（内容唯一来源，只在此处改内容）
 * UMD：浏览器挂在 window.SB.DATA；Node 直接 require。
 * 新增一款酒 = 加一条 cocktails 记录（素材必须是 ingredients 里的 id）。
 */
(function (root, factory) {
  var mod = factory();
  if (typeof module === 'object' && module.exports) module.exports = mod;
  else { root.SB = root.SB || {}; root.SB.DATA = mod; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var METHODS = {
    shake:  { zh: '摇荡', en: 'Shake' },
    stir:   { zh: '搅拌', en: 'Stir' },
    build:  { zh: '直调', en: 'Build' },
    muddle: { zh: '捣压', en: 'Muddle' },
    blend:  { zh: '搅打', en: 'Blend' }
  };

  var GLASSES = {
    rocks:     { zh: '古典杯', en: 'Rocks' },
    coupe:     { zh: '鸡尾酒杯', en: 'Coupe' },
    martini:   { zh: '马天尼杯', en: 'Martini' },
    collins:   { zh: '柯林斯杯', en: 'Collins' },
    highball:  { zh: '高球杯', en: 'Highball' },
    hurricane: { zh: '飓风杯', en: 'Hurricane' },
    flute:     { zh: '香槟杯', en: 'Flute' },
    wine:      { zh: '葡萄酒杯', en: 'Wine' },
    mug:       { zh: '铜杯', en: 'Copper Mug' },
    julep:     { zh: '朱莉普杯', en: 'Julep' }
  };

  var TAGS = ['经典', '苦', '甜', '酸', '清爽', '浓郁', '餐前', '餐后', '无酒精'];

  /* 素材库：u 支持 ml / dash(滴) / pc(个) / leaf(片) / spoon(茶匙) / cube(块) */
  var ingredients = {
    // ── 基酒 ──
    gin:             { zh: '金酒', en: 'Gin', kind: 'spirit', abv: 40 },
    vodka:           { zh: '伏特加', en: 'Vodka', kind: 'spirit', abv: 40 },
    white_rum:       { zh: '白朗姆酒', en: 'White Rum', kind: 'spirit', abv: 40 },
    dark_rum:        { zh: '黑朗姆酒', en: 'Dark Rum', kind: 'spirit', abv: 40 },
    bourbon:         { zh: '波本威士忌', en: 'Bourbon', kind: 'spirit', abv: 40 },
    rye:             { zh: '黑麦威士忌', en: 'Rye Whiskey', kind: 'spirit', abv: 40 },
    tequila:         { zh: '龙舌兰', en: 'Tequila', kind: 'spirit', abv: 40 },
    cachaca:         { zh: '卡莎萨', en: 'Cachaça', kind: 'spirit', abv: 40 },
    cognac:          { zh: '干邑', en: 'Cognac', kind: 'spirit', abv: 40 },
    prosecco:        { zh: '普洛赛克起泡酒', en: 'Prosecco', kind: 'spirit', abv: 11 },
    champagne:       { zh: '香槟', en: 'Champagne', kind: 'spirit', abv: 12 },
    // ── 利口酒 ──
    campari:         { zh: '金巴利', en: 'Campari', kind: 'liqueur', abv: 25 },
    sweet_vermouth:  { zh: '甜味美思', en: 'Sweet Vermouth', kind: 'liqueur', abv: 16 },
    dry_vermouth:    { zh: '干味美思', en: 'Dry Vermouth', kind: 'liqueur', abv: 18 },
    cointreau:       { zh: '橙皮利口酒', en: 'Cointreau', kind: 'liqueur', abv: 40 },
    coffee_liqueur:  { zh: '咖啡利口酒', en: 'Coffee Liqueur', kind: 'liqueur', abv: 20 },
    maraschino:      { zh: '黑樱桃利口酒', en: 'Maraschino', kind: 'liqueur', abv: 32 },
    green_chartreuse:{ zh: '绿查特酒', en: 'Green Chartreuse', kind: 'liqueur', abv: 55 },
    creme_de_violette:{ zh: '紫罗兰利口酒', en: 'Crème de Violette', kind: 'liqueur', abv: 20 },
    aperol:          { zh: '阿佩罗', en: 'Aperol', kind: 'liqueur', abv: 11 },
    // ── 果汁 ──
    lime_juice:      { zh: '青柠汁', en: 'Lime Juice', kind: 'juice', abv: 0 },
    lemon_juice:     { zh: '柠檬汁', en: 'Lemon Juice', kind: 'juice', abv: 0 },
    cranberry_juice: { zh: '蔓越莓汁', en: 'Cranberry Juice', kind: 'juice', abv: 0 },
    pineapple_juice: { zh: '菠萝汁', en: 'Pineapple Juice', kind: 'juice', abv: 0 },
    tomato_juice:    { zh: '番茄汁', en: 'Tomato Juice', kind: 'juice', abv: 0 },
    // ── 糖浆 ──
    sugar_syrup:     { zh: '糖浆', en: 'Simple Syrup', kind: 'syrup', abv: 0 },
    raspberry_syrup: { zh: '覆盆子糖浆', en: 'Raspberry Syrup', kind: 'syrup', abv: 0 },
    grenadine:       { zh: '红石榴糖浆', en: 'Grenadine', kind: 'syrup', abv: 0 },
    orgeat:          { zh: '杏仁糖浆', en: 'Orgeat', kind: 'syrup', abv: 0 },
    coconut_cream:   { zh: '椰浆奶油', en: 'Cream of Coconut', kind: 'syrup', abv: 0 },
    // ── 软饮 ──
    tonic_water:     { zh: '汤力水', en: 'Tonic Water', kind: 'soft', abv: 0 },
    ginger_beer:     { zh: '姜汁汽水', en: 'Ginger Beer', kind: 'soft', abv: 0 },
    soda_water:      { zh: '苏打水', en: 'Soda Water', kind: 'soft', abv: 0 },
    grapefruit_soda: { zh: '西柚苏打', en: 'Grapefruit Soda', kind: 'soft', abv: 0 },
    lemon_lime_soda: { zh: '柠檬汽水', en: 'Lemon-Lime Soda', kind: 'soft', abv: 0 },
    // ── 其他 ──
    angostura_bitters:{ zh: '安哥斯图拉苦精', en: 'Angostura Bitters', kind: 'other', abv: 44.7 },
    worcestershire:  { zh: '伍斯特酱', en: 'Worcestershire Sauce', kind: 'other', abv: 0 },
    tabasco:         { zh: '塔巴斯科辣酱', en: 'Tabasco', kind: 'other', abv: 0 },
    mint:            { zh: '薄荷叶', en: 'Mint', kind: 'other', abv: 0 },
    lime:            { zh: '青柠（整果）', en: 'Lime', kind: 'other', abv: 0 },
    egg_white:       { zh: '蛋清', en: 'Egg White', kind: 'other', abv: 0 },
    cream:           { zh: '奶油', en: 'Cream', kind: 'other', abv: 0 },
    espresso:        { zh: '浓缩咖啡', en: 'Espresso', kind: 'other', abv: 0 },
    sugar:           { zh: '白砂糖', en: 'Sugar', kind: 'other', abv: 0 }
  };

  var KINDS = {
    spirit: { zh: '基酒' }, liqueur: { zh: '利口酒' }, juice: { zh: '果汁' },
    syrup:  { zh: '糖浆' }, soft: { zh: '软饮' }, other: { zh: '其他' }
  };

  var cocktails = [
    {
      id: 'negroni', name: { zh: '尼格罗尼', en: 'Negroni' },
      method: 'stir', glass: 'rocks', tags: ['经典', '苦', '餐前'],
      blurb: '苦甜平衡的意式经典，调酒师最爱。',
      garnish: { zh: '橙皮', en: 'Orange peel' },
      ingredients: [
        { id: 'gin', v: 30, u: 'ml' },
        { id: 'campari', v: 30, u: 'ml' },
        { id: 'sweet_vermouth', v: 30, u: 'ml' }
      ],
      steps: [
        { t: '古典杯中加入大冰块' },
        { t: '依次倒入金酒、金巴利、甜味美思', time: 0, action: 'pour' },
        { t: '搅拌至冰凉', time: 30, action: 'stir' },
        { t: '橙皮拧香装饰', action: 'garnish' }
      ]
    },
    {
      id: 'old_fashioned', name: { zh: '古典', en: 'Old Fashioned' },
      method: 'build', glass: 'rocks', tags: ['经典', '浓郁', '餐后'],
      blurb: '威士忌与苦精的纯粹表达，鸡尾酒鼻祖。',
      garnish: { zh: '橙皮', en: 'Orange peel' },
      ingredients: [
        { id: 'bourbon', v: 60, u: 'ml' },
        { id: 'sugar', v: 1, u: 'cube', note: '方糖' },
        { id: 'angostura_bitters', v: 2, u: 'dash' }
      ],
      steps: [
        { t: '杯中放入方糖，滴上苦精' },
        { t: '加少许苏打水，捣化方糖', time: 0, action: 'muddle' },
        { t: '加入波本威士忌与冰块', action: 'pour' },
        { t: '搅拌约 20 秒', time: 20, action: 'stir' },
        { t: '橙皮拧香装饰', action: 'garnish' }
      ]
    },
    {
      id: 'dry_martini', name: { zh: '干马天尼', en: 'Dry Martini' },
      method: 'stir', glass: 'martini', tags: ['经典', '浓郁', '餐前'],
      blurb: '金酒与干味美思的极简美学，詹姆斯·邦德之选。',
      garnish: { zh: '柠檬皮或橄榄', en: 'Lemon twist or olive' },
      ingredients: [
        { id: 'gin', v: 60, u: 'ml' },
        { id: 'dry_vermouth', v: 10, u: 'ml' }
      ],
      steps: [
        { t: '冰镇马天尼杯' },
        { t: '调酒杯中加入金酒与干味美思' },
        { t: '搅拌至冰凉', time: 30, action: 'stir' },
        { t: '滤入冰杯', action: 'pour' },
        { t: '柠檬皮拧香或放橄榄', action: 'garnish' }
      ]
    },
    {
      id: 'manhattan', name: { zh: '曼哈顿', en: 'Manhattan' },
      method: 'stir', glass: 'coupe', tags: ['经典', '浓郁', '餐前'],
      blurb: '黑麦威士忌的醇厚遇上甜味美思的圆润。',
      garnish: { zh: '樱桃', en: 'Cherry' },
      ingredients: [
        { id: 'rye', v: 60, u: 'ml' },
        { id: 'sweet_vermouth', v: 30, u: 'ml' },
        { id: 'angostura_bitters', v: 2, u: 'dash' }
      ],
      steps: [
        { t: '冰镇鸡尾酒杯' },
        { t: '调酒杯中加入全部材料', action: 'pour' },
        { t: '搅拌至冰凉', time: 30, action: 'stir' },
        { t: '滤入冰杯，樱桃装饰', action: 'garnish' }
      ]
    },
    {
      id: 'daiquiri', name: { zh: '得其利', en: 'Daiquiri' },
      method: 'shake', glass: 'coupe', tags: ['经典', '酸', '清爽'],
      blurb: '朗姆、青柠、糖，三种原料的完美比例。',
      garnish: { zh: '青柠片', en: 'Lime wheel' },
      ingredients: [
        { id: 'white_rum', v: 45, u: 'ml' },
        { id: 'lime_juice', v: 25, u: 'ml' },
        { id: 'sugar_syrup', v: 15, u: 'ml' }
      ],
      steps: [
        { t: '冰镇鸡尾酒杯' },
        { t: '摇壶加冰，倒入全部材料' },
        { t: '用力摇荡', time: 12, action: 'shake' },
        { t: '双重滤入冰杯', action: 'pour' },
        { t: '青柠片装饰', action: 'garnish' }
      ]
    },
    {
      id: 'whiskey_sour', name: { zh: '威士忌酸', en: 'Whiskey Sour' },
      method: 'shake', glass: 'rocks', tags: ['经典', '酸'],
      blurb: '波本的厚重被柠檬点亮，加蛋清更绵密。',
      garnish: { zh: '樱桃或橙片', en: 'Cherry or orange slice' },
      ingredients: [
        { id: 'bourbon', v: 45, u: 'ml' },
        { id: 'lemon_juice', v: 30, u: 'ml' },
        { id: 'sugar_syrup', v: 15, u: 'ml' },
        { id: 'egg_white', v: 15, u: 'ml', optional: true, note: '可选' }
      ],
      steps: [
        { t: '摇壶中倒入波本、柠檬汁、糖浆' },
        { t: '（可选）加入蛋清，先干摇 5 秒' },
        { t: '加冰用力摇荡', time: 12, action: 'shake' },
        { t: '滤入加冰的古典杯', action: 'pour' },
        { t: '樱桃或橙片装饰', action: 'garnish' }
      ]
    },
    {
      id: 'margarita', name: { zh: '玛格丽特', en: 'Margarita' },
      method: 'shake', glass: 'coupe', tags: ['经典', '酸', '清爽'],
      blurb: '龙舌兰加青柠，杯口一圈盐是灵魂。',
      garnish: { zh: '盐边 + 青柠角', en: 'Salt rim + lime wedge' },
      ingredients: [
        { id: 'tequila', v: 35, u: 'ml' },
        { id: 'cointreau', v: 20, u: 'ml' },
        { id: 'lime_juice', v: 15, u: 'ml' }
      ],
      steps: [
        { t: '青柠角擦杯口，沾一圈盐' },
        { t: '摇壶加冰，倒入全部材料' },
        { t: '用力摇荡', time: 12, action: 'shake' },
        { t: '滤入冰镇杯', action: 'pour' },
        { t: '青柠角装饰', action: 'garnish' }
      ]
    },
    {
      id: 'mojito', name: { zh: '莫吉托', en: 'Mojito' },
      method: 'muddle', glass: 'collins', tags: ['经典', '清爽'],
      blurb: '薄荷与青柠的清凉，古巴的夏天。',
      garnish: { zh: '薄荷枝', en: 'Mint sprig' },
      ingredients: [
        { id: 'white_rum', v: 45, u: 'ml' },
        { id: 'mint', v: 8, u: 'leaf' },
        { id: 'lime', v: 1, u: 'pc', note: '切角' },
        { id: 'sugar', v: 2, u: 'spoon' },
        { id: 'soda_water', v: 60, u: 'ml', note: '补满' }
      ],
      steps: [
        { t: '杯中放薄荷叶与糖，轻捣出香', action: 'muddle' },
        { t: '加入青柠角，再轻捣几下' },
        { t: '加碎冰，倒入朗姆酒' },
        { t: '苏打水补满，轻提薄荷' },
        { t: '薄荷枝装饰', action: 'garnish' }
      ]
    },
    {
      id: 'gin_fizz', name: { zh: '金菲士', en: 'Gin Fizz' },
      method: 'shake', glass: 'collins', tags: ['经典', '酸', '清爽'],
      blurb: '会唱歌的酸酒，气泡在杯中跳舞。',
      garnish: { zh: '柠檬片', en: 'Lemon slice' },
      ingredients: [
        { id: 'gin', v: 45, u: 'ml' },
        { id: 'lemon_juice', v: 30, u: 'ml' },
        { id: 'sugar_syrup', v: 15, u: 'ml' },
        { id: 'soda_water', v: 60, u: 'ml', note: '补满' }
      ],
      steps: [
        { t: '摇壶加冰，倒入金酒、柠檬汁、糖浆' },
        { t: '用力摇荡', time: 12, action: 'shake' },
        { t: '滤入加冰的柯林斯杯', action: 'pour' },
        { t: '苏打水补满' },
        { t: '柠檬片装饰', action: 'garnish' }
      ]
    },
    {
      id: 'moscow_mule', name: { zh: '莫斯科骡子', en: 'Moscow Mule' },
      method: 'build', glass: 'mug', tags: ['经典', '清爽'],
      blurb: '伏特加与姜汁汽水，铜杯里冒汗。',
      garnish: { zh: '青柠角', en: 'Lime wedge' },
      ingredients: [
        { id: 'vodka', v: 45, u: 'ml' },
        { id: 'ginger_beer', v: 120, u: 'ml', note: '补满' },
        { id: 'lime_juice', v: 15, u: 'ml' }
      ],
      steps: [
        { t: '铜杯加满冰' },
        { t: '倒入伏特加与青柠汁' },
        { t: '姜汁汽水补满，轻轻搅匀', time: 0, action: 'pour' },
        { t: '青柠角装饰', action: 'garnish' }
      ]
    },
    {
      id: 'cosmopolitan', name: { zh: '大都会', en: 'Cosmopolitan' },
      method: 'shake', glass: 'coupe', tags: ['酸', '甜'],
      blurb: '蔓越莓的绯红，都市夜晚的经典。',
      garnish: { zh: '青柠片', en: 'Lime wheel' },
      ingredients: [
        { id: 'vodka', v: 40, u: 'ml' },
        { id: 'cointreau', v: 15, u: 'ml' },
        { id: 'cranberry_juice', v: 30, u: 'ml' },
        { id: 'lime_juice', v: 15, u: 'ml' }
      ],
      steps: [
        { t: '摇壶加冰，倒入全部材料' },
        { t: '用力摇荡', time: 12, action: 'shake' },
        { t: '滤入冰镇杯', action: 'pour' },
        { t: '青柠片装饰', action: 'garnish' }
      ]
    },
    {
      id: 'espresso_martini', name: { zh: '浓缩咖啡马天尼', en: 'Espresso Martini' },
      method: 'shake', glass: 'coupe', tags: ['浓郁', '甜', '餐后'],
      blurb: '咖啡因加伏特加，餐后提神一杯。',
      garnish: { zh: '咖啡豆三颗', en: 'Three coffee beans' },
      ingredients: [
        { id: 'vodka', v: 50, u: 'ml' },
        { id: 'coffee_liqueur', v: 30, u: 'ml' },
        { id: 'espresso', v: 30, u: 'ml', note: '现萃' }
      ],
      steps: [
        { t: '萃取 30ml 浓缩咖啡，放凉' },
        { t: '摇壶加冰，倒入伏特加、咖啡利口酒、浓缩' },
        { t: '猛力摇荡出泡沫', time: 15, action: 'shake' },
        { t: '滤入冰镇杯', action: 'pour' },
        { t: '三颗咖啡豆点缀', action: 'garnish' }
      ]
    },
    {
      id: 'pina_colada', name: { zh: '椰林飘香', en: 'Piña Colada' },
      method: 'blend', glass: 'hurricane', tags: ['甜', '清爽'],
      blurb: '朗姆、椰浆、菠萝，一秒到海边。',
      garnish: { zh: '菠萝角', en: 'Pineapple wedge' },
      ingredients: [
        { id: 'white_rum', v: 50, u: 'ml' },
        { id: 'coconut_cream', v: 30, u: 'ml' },
        { id: 'pineapple_juice', v: 50, u: 'ml' }
      ],
      steps: [
        { t: '搅拌机中加入冰块与全部材料' },
        { t: '搅打至冰沙状', time: 15, action: 'blend' },
        { t: '倒入飓风杯', action: 'pour' },
        { t: '菠萝角装饰', action: 'garnish' }
      ]
    },
    {
      id: 'aperol_spritz', name: { zh: '阿佩罗橙光', en: 'Aperol Spritz' },
      method: 'build', glass: 'wine', tags: ['苦', '清爽', '餐前'],
      blurb: '橙色气泡与微苦回甘，日落时分。',
      garnish: { zh: '橙片', en: 'Orange slice' },
      ingredients: [
        { id: 'prosecco', v: 60, u: 'ml' },
        { id: 'aperol', v: 40, u: 'ml' },
        { id: 'soda_water', v: 30, u: 'ml' }
      ],
      steps: [
        { t: '葡萄酒杯加满冰' },
        { t: '倒入普洛赛克、阿佩罗、苏打水', action: 'pour' },
        { t: '轻搅一圈' },
        { t: '橙片装饰', action: 'garnish' }
      ]
    },
    {
      id: 'bloody_mary', name: { zh: '血腥玛丽', en: 'Bloody Mary' },
      method: 'build', glass: 'highball', tags: ['经典', '餐前'],
      blurb: '番茄与伏特加的咸鲜，解酒早餐。',
      garnish: { zh: '芹菜杆', en: 'Celery stalk' },
      ingredients: [
        { id: 'vodka', v: 45, u: 'ml' },
        { id: 'tomato_juice', v: 120, u: 'ml' },
        { id: 'lemon_juice', v: 15, u: 'ml' },
        { id: 'worcestershire', v: 3, u: 'dash' },
        { id: 'tabasco', v: 2, u: 'dash' }
      ],
      steps: [
        { t: '杯中加冰，倒入伏特加、番茄汁、柠檬汁' },
        { t: '加入伍斯特酱与塔巴斯科', action: 'pour' },
        { t: '轻轻搅拌均匀' },
        { t: '芹菜杆装饰', action: 'garnish' }
      ]
    },
    {
      id: 'caipirinha', name: { zh: '卡琵利亚', en: 'Caipirinha' },
      method: 'muddle', glass: 'rocks', tags: ['经典', '酸', '清爽'],
      blurb: '巴西国饮，青柠捣出的原始风味。',
      garnish: { zh: '青柠角', en: 'Lime wedge' },
      ingredients: [
        { id: 'cachaca', v: 60, u: 'ml' },
        { id: 'lime', v: 1, u: 'pc', note: '切角' },
        { id: 'sugar', v: 2, u: 'spoon' }
      ],
      steps: [
        { t: '杯中放青柠角与糖，捣出汁', action: 'muddle' },
        { t: '加满碎冰' },
        { t: '倒入卡莎萨，搅匀', action: 'pour' }
      ]
    },
    {
      id: 'tom_collins', name: { zh: '汤姆柯林斯', en: 'Tom Collins' },
      method: 'shake', glass: 'collins', tags: ['经典', '酸', '清爽'],
      blurb: '加了苏打的金菲士，长饮更解渴。',
      garnish: { zh: '柠檬片', en: 'Lemon slice' },
      ingredients: [
        { id: 'gin', v: 45, u: 'ml' },
        { id: 'lemon_juice', v: 30, u: 'ml' },
        { id: 'sugar_syrup', v: 15, u: 'ml' },
        { id: 'soda_water', v: 60, u: 'ml', note: '补满' }
      ],
      steps: [
        { t: '摇壶加冰，倒入金酒、柠檬汁、糖浆' },
        { t: '用力摇荡', time: 12, action: 'shake' },
        { t: '滤入加冰柯林斯杯', action: 'pour' },
        { t: '苏打水补满，柠檬片装饰' }
      ]
    },
    {
      id: 'french_75', name: { zh: '法兰西75', en: 'French 75' },
      method: 'shake', glass: 'flute', tags: ['经典', '酸', '清爽'],
      blurb: '金酒与香槟，一战名炮的优雅。',
      garnish: { zh: '柠檬皮', en: 'Lemon twist' },
      ingredients: [
        { id: 'gin', v: 30, u: 'ml' },
        { id: 'lemon_juice', v: 15, u: 'ml' },
        { id: 'sugar_syrup', v: 10, u: 'ml' },
        { id: 'champagne', v: 60, u: 'ml', note: '补满' }
      ],
      steps: [
        { t: '摇壶加冰，倒入金酒、柠檬汁、糖浆' },
        { t: '用力摇荡', time: 10, action: 'shake' },
        { t: '滤入香槟杯', action: 'pour' },
        { t: '香槟补满，柠檬皮拧香' }
      ]
    },
    {
      id: 'sidecar', name: { zh: '边车', en: 'Sidecar' },
      method: 'shake', glass: 'coupe', tags: ['经典', '酸', '浓郁'],
      blurb: '干邑的华贵，一战军官的发明。',
      garnish: { zh: '糖边 + 柠檬皮', en: 'Sugar rim + lemon twist' },
      ingredients: [
        { id: 'cognac', v: 45, u: 'ml' },
        { id: 'cointreau', v: 20, u: 'ml' },
        { id: 'lemon_juice', v: 20, u: 'ml' }
      ],
      steps: [
        { t: '杯口沾一圈糖' },
        { t: '摇壶加冰，倒入全部材料' },
        { t: '用力摇荡', time: 12, action: 'shake' },
        { t: '滤入冰镇杯', action: 'pour' },
        { t: '柠檬皮拧香', action: 'garnish' }
      ]
    },
    {
      id: 'white_russian', name: { zh: '白俄', en: 'White Russian' },
      method: 'build', glass: 'rocks', tags: ['甜', '浓郁', '餐后'],
      blurb: '奶油与咖啡利口酒，丝滑如甜品。',
      garnish: { zh: '无', en: 'None' },
      ingredients: [
        { id: 'vodka', v: 45, u: 'ml' },
        { id: 'coffee_liqueur', v: 30, u: 'ml' },
        { id: 'cream', v: 30, u: 'ml', note: '轻浮上层' }
      ],
      steps: [
        { t: '古典杯加冰' },
        { t: '倒入伏特加与咖啡利口酒' },
        { t: '奶油沿勺背轻浮上层', action: 'pour' },
        { t: '饮用前搅匀' }
      ]
    },
    {
      id: 'paloma', name: { zh: '帕洛玛', en: 'Paloma' },
      method: 'build', glass: 'highball', tags: ['清爽', '苦'],
      blurb: '西柚苏打与龙舌兰，墨西哥国民调酒。',
      garnish: { zh: '青柠角', en: 'Lime wedge' },
      ingredients: [
        { id: 'tequila', v: 45, u: 'ml' },
        { id: 'grapefruit_soda', v: 120, u: 'ml', note: '补满' },
        { id: 'lime_juice', v: 15, u: 'ml' }
      ],
      steps: [
        { t: '高球杯加满冰' },
        { t: '倒入龙舌兰与青柠汁' },
        { t: '西柚苏打补满，轻搅', action: 'pour' },
        { t: '青柠角装饰', action: 'garnish' }
      ]
    },
    {
      id: 'boulevardier', name: { zh: '花花公子', en: 'Boulevardier' },
      method: 'stir', glass: 'rocks', tags: ['苦', '浓郁', '餐前'],
      blurb: '把尼格罗尼的金酒换成波本，更浑厚。',
      garnish: { zh: '橙皮', en: 'Orange peel' },
      ingredients: [
        { id: 'bourbon', v: 45, u: 'ml' },
        { id: 'campari', v: 30, u: 'ml' },
        { id: 'sweet_vermouth', v: 30, u: 'ml' }
      ],
      steps: [
        { t: '调酒杯加冰，倒入全部材料' },
        { t: '搅拌至冰凉', time: 30, action: 'stir' },
        { t: '滤入加冰古典杯', action: 'pour' },
        { t: '橙皮拧香', action: 'garnish' }
      ]
    },
    {
      id: 'mai_tai', name: { zh: '迈泰', en: 'Mai Tai' },
      method: 'shake', glass: 'rocks', tags: ['经典', '甜', '清爽'],
      blurb: '两种朗姆加杏仁糖浆，热带经典。',
      garnish: { zh: '薄荷枝', en: 'Mint sprig' },
      ingredients: [
        { id: 'white_rum', v: 30, u: 'ml' },
        { id: 'dark_rum', v: 20, u: 'ml' },
        { id: 'cointreau', v: 15, u: 'ml' },
        { id: 'lime_juice', v: 15, u: 'ml' },
        { id: 'orgeat', v: 15, u: 'ml' }
      ],
      steps: [
        { t: '摇壶加冰，倒入全部材料' },
        { t: '用力摇荡', time: 12, action: 'shake' },
        { t: '滤入加碎冰古典杯', action: 'pour' },
        { t: '薄荷枝装饰', action: 'garnish' }
      ]
    },
    {
      id: 'mint_julep', name: { zh: '薄荷朱莉普', en: 'Mint Julep' },
      method: 'muddle', glass: 'julep', tags: ['经典', '浓郁'],
      blurb: '碎冰上的薄荷与波本，赛马日传统。',
      garnish: { zh: '薄荷枝', en: 'Mint sprig' },
      ingredients: [
        { id: 'bourbon', v: 60, u: 'ml' },
        { id: 'mint', v: 8, u: 'leaf' },
        { id: 'sugar', v: 2, u: 'spoon' }
      ],
      steps: [
        { t: '杯中放薄荷与糖，轻捣出香', action: 'muddle' },
        { t: '加满碎冰' },
        { t: '倒入波本，搅至杯壁挂霜', action: 'pour' },
        { t: '薄荷枝装饰', action: 'garnish' }
      ]
    },
    {
      id: 'gin_tonic', name: { zh: '金汤力', en: 'Gin & Tonic' },
      method: 'build', glass: 'highball', tags: ['经典', '苦', '清爽'],
      blurb: '简单的两味原料，永恒的经典。',
      garnish: { zh: '青柠角', en: 'Lime wedge' },
      ingredients: [
        { id: 'gin', v: 45, u: 'ml' },
        { id: 'tonic_water', v: 120, u: 'ml', note: '补满' },
        { id: 'lime_juice', v: 15, u: 'ml' }
      ],
      steps: [
        { t: '高球杯加满冰' },
        { t: '倒入金酒，挤入青柠角' },
        { t: '汤力水沿杯壁倒入，轻提一次', action: 'pour' },
        { t: '青柠角装饰', action: 'garnish' }
      ]
    },
    {
      id: 'dark_stormy', name: { zh: '黑暗风暴', en: 'Dark & Stormy' },
      method: 'build', glass: 'highball', tags: ['清爽', '苦'],
      blurb: '黑朗姆沉底，姜汁汽水翻涌。',
      garnish: { zh: '青柠角', en: 'Lime wedge' },
      ingredients: [
        { id: 'dark_rum', v: 60, u: 'ml' },
        { id: 'ginger_beer', v: 120, u: 'ml', note: '补满' },
        { id: 'lime_juice', v: 15, u: 'ml' }
      ],
      steps: [
        { t: '高球杯加满冰' },
        { t: '倒入黑朗姆，挤入青柠汁' },
        { t: '姜汁汽水补满，轻搅', action: 'pour' },
        { t: '青柠角装饰', action: 'garnish' }
      ]
    },
    {
      id: 'americano', name: { zh: '美国佬', en: 'Americano' },
      method: 'build', glass: 'rocks', tags: ['苦', '清爽', '餐前'],
      blurb: '尼格罗尼的祖先，苏打水稀释的苦甜。',
      garnish: { zh: '橙片', en: 'Orange slice' },
      ingredients: [
        { id: 'campari', v: 30, u: 'ml' },
        { id: 'sweet_vermouth', v: 30, u: 'ml' },
        { id: 'soda_water', v: 60, u: 'ml', note: '补满' }
      ],
      steps: [
        { t: '古典杯加冰' },
        { t: '倒入金巴利与甜味美思' },
        { t: '苏打水补满，轻搅', action: 'pour' },
        { t: '橙片装饰', action: 'garnish' }
      ]
    },
    {
      id: 'last_word', name: { zh: '最后的话', en: 'Last Word' },
      method: 'shake', glass: 'coupe', tags: ['酸', '苦', '浓郁'],
      blurb: '四种等分烈酒的禁酒令遗珠。',
      garnish: { zh: '樱桃', en: 'Cherry' },
      ingredients: [
        { id: 'gin', v: 20, u: 'ml' },
        { id: 'green_chartreuse', v: 20, u: 'ml' },
        { id: 'maraschino', v: 20, u: 'ml' },
        { id: 'lime_juice', v: 20, u: 'ml' }
      ],
      steps: [
        { t: '摇壶加冰，倒入四种材料' },
        { t: '用力摇荡', time: 12, action: 'shake' },
        { t: '滤入冰镇杯', action: 'pour' },
        { t: '樱桃装饰', action: 'garnish' }
      ]
    },
    {
      id: 'clover_club', name: { zh: '三叶草俱乐部', en: 'Clover Club' },
      method: 'shake', glass: 'coupe', tags: ['甜', '酸'],
      blurb: '覆盆子的粉色泡沫，老派绅士俱乐部。',
      garnish: { zh: '覆盆子', en: 'Raspberry' },
      ingredients: [
        { id: 'gin', v: 45, u: 'ml' },
        { id: 'raspberry_syrup', v: 15, u: 'ml' },
        { id: 'lemon_juice', v: 15, u: 'ml' },
        { id: 'egg_white', v: 15, u: 'ml', optional: true, note: '可选' }
      ],
      steps: [
        { t: '摇壶中倒入金酒、覆盆子糖浆、柠檬汁' },
        { t: '（可选）加蛋清干摇 5 秒' },
        { t: '加冰用力摇荡', time: 12, action: 'shake' },
        { t: '滤入冰镇杯', action: 'pour' },
        { t: '覆盆子点缀', action: 'garnish' }
      ]
    },
    {
      id: 'aviation', name: { zh: '飞行', en: 'Aviation' },
      method: 'shake', glass: 'coupe', tags: ['酸', '经典'],
      blurb: '紫罗兰利口酒染出天空的颜色。',
      garnish: { zh: '樱桃', en: 'Cherry' },
      ingredients: [
        { id: 'gin', v: 45, u: 'ml' },
        { id: 'maraschino', v: 15, u: 'ml' },
        { id: 'lemon_juice', v: 15, u: 'ml' },
        { id: 'creme_de_violette', v: 5, u: 'ml' }
      ],
      steps: [
        { t: '摇壶加冰，倒入全部材料' },
        { t: '用力摇荡', time: 12, action: 'shake' },
        { t: '滤入冰镇杯', action: 'pour' },
        { t: '樱桃装饰', action: 'garnish' }
      ]
    },
    {
      id: 'shirley_temple', name: { zh: '秀兰·邓波儿', en: 'Shirley Temple' },
      method: 'build', glass: 'highball', tags: ['甜', '无酒精', '清爽'],
      blurb: '石榴红气泡，献给不喝酒的人。',
      garnish: { zh: '樱桃', en: 'Cherry' },
      ingredients: [
        { id: 'grenadine', v: 15, u: 'ml' },
        { id: 'lemon_lime_soda', v: 120, u: 'ml', note: '补满' },
        { id: 'lime_juice', v: 15, u: 'ml', optional: true }
      ],
      steps: [
        { t: '高球杯加满冰' },
        { t: '倒入红石榴糖浆' },
        { t: '柠檬汽水补满，轻搅', action: 'pour' },
        { t: '樱桃装饰', action: 'garnish' }
      ]
    },
    {
      id: 'virgin_mojito', name: { zh: '无酒精莫吉托', en: 'Virgin Mojito' },
      method: 'muddle', glass: 'collins', tags: ['清爽', '无酒精'],
      blurb: '薄荷青柠苏打水，无酒精版古巴。',
      garnish: { zh: '薄荷枝', en: 'Mint sprig' },
      ingredients: [
        { id: 'mint', v: 8, u: 'leaf' },
        { id: 'lime', v: 1, u: 'pc', note: '切角' },
        { id: 'sugar', v: 2, u: 'spoon' },
        { id: 'soda_water', v: 120, u: 'ml', note: '补满' }
      ],
      steps: [
        { t: '杯中放薄荷与糖，轻捣出香', action: 'muddle' },
        { t: '加入青柠角，轻捣几下' },
        { t: '加满碎冰' },
        { t: '苏打水补满，轻提薄荷', action: 'pour' },
        { t: '薄荷枝装饰', action: 'garnish' }
      ]
    }
  ];

  /* 稀释系数：摇/搅会化冰 ~25%，直调/捣压 ~15%，搅打 ~30% */
  var DILUTION = { shake: 1.25, stir: 1.25, build: 1.15, muddle: 1.15, blend: 1.30 };

  return {
    METHODS: METHODS,
    GLASSES: GLASSES,
    TAGS: TAGS,
    KINDS: KINDS,
    DILUTION: DILUTION,
    ingredients: ingredients,
    cocktails: cocktails
  };
});
