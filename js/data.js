/* 智能调酒师 · 数据层（内容唯一来源，只在此处改内容）
 * UMD：浏览器挂在 window.SB.DATA；Node 直接 require。
 * 双语约定：所有可读内容均为 { zh, en } 双语文案（名称/blurb/装饰/步骤/备注/标签/分类词表）。
 * 新增一款酒 = 加一条 cocktails 记录（素材必须是 ingredients 里的 id），且必须 zh+en 齐全。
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

  /* 标签：id 为键，配方引用 id；文案按语言取 */
  var TAGS = {
    classic:      { zh: '经典', en: 'Classic' },
    bitter:       { zh: '苦', en: 'Bitter' },
    sweet:        { zh: '甜', en: 'Sweet' },
    sour:         { zh: '酸', en: 'Sour' },
    refreshing:   { zh: '清爽', en: 'Refreshing' },
    rich:         { zh: '浓郁', en: 'Rich' },
    aperitif:     { zh: '餐前', en: 'Aperitif' },
    after_dinner: { zh: '餐后', en: 'After Dinner' },
    non_alcoholic:{ zh: '无酒精', en: 'Non-alcoholic' }
  };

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
    absinthe:        { zh: '苦艾酒', en: 'Absinthe', kind: 'spirit', abv: 60 },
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
    pimms_no1:       { zh: '皮姆斯一号', en: "Pimm's No. 1", kind: 'liqueur', abv: 25 },
    amaro_nonino:    { zh: '诺尼诺阿玛罗', en: 'Amaro Nonino', kind: 'liqueur', abv: 35 },
    // ── 果汁 ──
    lime_juice:      { zh: '青柠汁', en: 'Lime Juice', kind: 'juice', abv: 0 },
    lemon_juice:     { zh: '柠檬汁', en: 'Lemon Juice', kind: 'juice', abv: 0 },
    cranberry_juice: { zh: '蔓越莓汁', en: 'Cranberry Juice', kind: 'juice', abv: 0 },
    pineapple_juice: { zh: '菠萝汁', en: 'Pineapple Juice', kind: 'juice', abv: 0 },
    tomato_juice:    { zh: '番茄汁', en: 'Tomato Juice', kind: 'juice', abv: 0 },
    peach_puree:     { zh: '桃子果泥', en: 'Peach Purée', kind: 'juice', abv: 0 },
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
    cola:            { zh: '可乐', en: 'Cola', kind: 'soft', abv: 0 },
    // ── 其他 ──
    angostura_bitters:{ zh: '安哥斯图拉苦精', en: 'Angostura Bitters', kind: 'other', abv: 44.7 },
    peychauds_bitters:{ zh: '佩绍苦精', en: "Peychaud's Bitters", kind: 'other', abv: 35 },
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
    spirit: { zh: '基酒', en: 'Spirits' }, liqueur: { zh: '利口酒', en: 'Liqueurs' },
    juice:  { zh: '果汁', en: 'Juice' },  syrup:   { zh: '糖浆', en: 'Syrups' },
    soft:   { zh: '软饮', en: 'Soft Drinks' }, other: { zh: '其他', en: 'Other' }
  };

  var cocktails = [
    {
      id: 'negroni', name: { zh: '尼格罗尼', en: 'Negroni' },
      method: 'stir', glass: 'rocks', tags: ['classic', 'bitter', 'aperitif'],
      blurb: { zh: '苦甜平衡的意式经典，调酒师最爱。', en: 'The bittersweet Italian classic bartenders swear by.' },
      garnish: { zh: '橙皮', en: 'Orange peel' },
      ingredients: [
        { id: 'gin', v: 30, u: 'ml' },
        { id: 'campari', v: 30, u: 'ml' },
        { id: 'sweet_vermouth', v: 30, u: 'ml' }
      ],
      steps: [
        { t: { zh: '古典杯中加入大冰块', en: 'Add a large ice cube to a rocks glass' } },
        { t: { zh: '依次倒入金酒、金巴利、甜味美思', en: 'Pour in gin, Campari and sweet vermouth' }, time: 0, action: 'pour' },
        { t: { zh: '搅拌至冰凉', en: 'Stir until well chilled' }, time: 30, action: 'stir' },
        { t: { zh: '橙皮拧香装饰', en: 'Express orange peel over the drink' }, action: 'garnish' }
      ]
    },
    {
      id: 'old_fashioned', name: { zh: '古典', en: 'Old Fashioned' },
      method: 'build', glass: 'rocks', tags: ['classic', 'rich', 'after_dinner'],
      blurb: { zh: '威士忌与苦精的纯粹表达，鸡尾酒鼻祖。', en: 'Whiskey, sugar and bitters — the original cocktail.' },
      garnish: { zh: '橙皮', en: 'Orange peel' },
      ingredients: [
        { id: 'bourbon', v: 60, u: 'ml' },
        { id: 'sugar', v: 1, u: 'cube', note: { zh: '方糖', en: 'sugar cube' } },
        { id: 'angostura_bitters', v: 2, u: 'dash' },
        { id: 'soda_water', v: 10, u: 'ml', optional: true, note: { zh: '少许', en: 'a splash' } }
      ],
      steps: [
        { t: { zh: '杯中放入方糖，滴上苦精', en: 'Put the sugar cube in the glass, dash on bitters' } },
        { t: { zh: '加少许苏打水，捣化方糖', en: 'Add a splash of soda, muddle the cube' }, time: 0, action: 'muddle' },
        { t: { zh: '加入波本威士忌与冰块', en: 'Add bourbon and ice' }, action: 'pour' },
        { t: { zh: '搅拌约 20 秒', en: 'Stir for about 20 seconds' }, time: 20, action: 'stir' },
        { t: { zh: '橙皮拧香装饰', en: 'Express orange peel over the drink' }, action: 'garnish' }
      ]
    },
    {
      id: 'sazerac', name: { zh: '萨泽拉克', en: 'Sazerac' },
      method: 'stir', glass: 'rocks', tags: ['classic', 'rich'],
      blurb: { zh: '黑麦、苦精与一缕苦艾，新奥尔良的官方鸡尾酒。', en: "Rye, bitters and a whisper of absinthe — New Orleans' official cocktail." },
      garnish: { zh: '柠檬皮', en: 'Lemon twist' },
      ingredients: [
        { id: 'rye', v: 60, u: 'ml' },
        { id: 'sugar', v: 1, u: 'cube', note: { zh: '方糖', en: 'sugar cube' } },
        { id: 'peychauds_bitters', v: 3, u: 'dash' },
        { id: 'absinthe', v: 5, u: 'ml', note: { zh: '冲洗杯壁', en: 'rinse, discard' } }
      ],
      steps: [
        { t: { zh: '苦艾酒冲洗冰镇古典杯，倒掉多余', en: 'Rinse a chilled rocks glass with absinthe, discard the excess' }, action: 'pour' },
        { t: { zh: '放入方糖，滴上佩绍苦精，捣化', en: "Muddle the sugar cube with Peychaud's bitters" }, action: 'muddle' },
        { t: { zh: '加入黑麦威士忌与冰块，搅拌至冰凉', en: 'Add rye whiskey and ice, stir until chilled' }, time: 30, action: 'stir' },
        { t: { zh: '柠檬皮拧香装饰', en: 'Express a lemon twist over the drink' }, action: 'garnish' }
      ]
    },
    {
      id: 'dry_martini', name: { zh: '干马天尼', en: 'Dry Martini' },
      method: 'stir', glass: 'martini', tags: ['classic', 'rich', 'aperitif'],
      blurb: { zh: '金酒与干味美思的极简美学，詹姆斯·邦德之选。', en: "Gin and dry vermouth, minimal and perfect — Bond's choice." },
      garnish: { zh: '柠檬皮或橄榄', en: 'Lemon twist or olive' },
      ingredients: [
        { id: 'gin', v: 60, u: 'ml' },
        { id: 'dry_vermouth', v: 10, u: 'ml' }
      ],
      steps: [
        { t: { zh: '冰镇马天尼杯', en: 'Chill a martini glass' } },
        { t: { zh: '调酒杯中加入金酒与干味美思', en: 'Add gin and dry vermouth to a mixing glass' } },
        { t: { zh: '搅拌至冰凉', en: 'Stir until well chilled' }, time: 30, action: 'stir' },
        { t: { zh: '滤入冰杯', en: 'Strain into the chilled glass' }, action: 'pour' },
        { t: { zh: '柠檬皮拧香或放橄榄', en: 'Garnish with a lemon twist or olive' }, action: 'garnish' }
      ]
    },
    {
      id: 'manhattan', name: { zh: '曼哈顿', en: 'Manhattan' },
      method: 'stir', glass: 'coupe', tags: ['classic', 'rich', 'aperitif'],
      blurb: { zh: '黑麦威士忌的醇厚遇上甜味美思的圆润。', en: 'Rye richness meets sweet vermouth roundness.' },
      garnish: { zh: '樱桃', en: 'Cherry' },
      ingredients: [
        { id: 'rye', v: 60, u: 'ml' },
        { id: 'sweet_vermouth', v: 30, u: 'ml' },
        { id: 'angostura_bitters', v: 2, u: 'dash' }
      ],
      steps: [
        { t: { zh: '冰镇鸡尾酒杯', en: 'Chill a coupe glass' } },
        { t: { zh: '调酒杯中加入全部材料', en: 'Add all ingredients to a mixing glass' }, action: 'pour' },
        { t: { zh: '搅拌至冰凉', en: 'Stir until well chilled' }, time: 30, action: 'stir' },
        { t: { zh: '滤入冰杯，樱桃装饰', en: 'Strain into the glass, garnish with a cherry' }, action: 'garnish' }
      ]
    },
    {
      id: 'daiquiri', name: { zh: '得其利', en: 'Daiquiri' },
      method: 'shake', glass: 'coupe', tags: ['classic', 'sour', 'refreshing'],
      blurb: { zh: '朗姆、青柠、糖，三种原料的完美比例。', en: 'Rum, lime and sugar in perfect balance.' },
      garnish: { zh: '青柠片', en: 'Lime wheel' },
      ingredients: [
        { id: 'white_rum', v: 45, u: 'ml' },
        { id: 'lime_juice', v: 25, u: 'ml' },
        { id: 'sugar_syrup', v: 15, u: 'ml' }
      ],
      steps: [
        { t: { zh: '冰镇鸡尾酒杯', en: 'Chill a coupe glass' } },
        { t: { zh: '摇壶加冰，倒入全部材料', en: 'Add ice and all ingredients to a shaker' } },
        { t: { zh: '用力摇荡', en: 'Shake hard' }, time: 12, action: 'shake' },
        { t: { zh: '双重滤入冰杯', en: 'Double-strain into the chilled glass' }, action: 'pour' },
        { t: { zh: '青柠片装饰', en: 'Garnish with a lime wheel' }, action: 'garnish' }
      ]
    },
    {
      id: 'whiskey_sour', name: { zh: '威士忌酸', en: 'Whiskey Sour' },
      method: 'shake', glass: 'rocks', tags: ['classic', 'sour'],
      blurb: { zh: '波本的厚重被柠檬点亮，加蛋清更绵密。', en: 'Bourbon brightened by lemon; the egg white adds silk.' },
      garnish: { zh: '樱桃或橙片', en: 'Cherry or orange slice' },
      ingredients: [
        { id: 'bourbon', v: 45, u: 'ml' },
        { id: 'lemon_juice', v: 30, u: 'ml' },
        { id: 'sugar_syrup', v: 15, u: 'ml' },
        { id: 'egg_white', v: 15, u: 'ml', optional: true, note: { zh: '可选', en: 'optional' } }
      ],
      steps: [
        { t: { zh: '摇壶中倒入波本、柠檬汁、糖浆', en: 'Pour bourbon, lemon juice and syrup into a shaker' } },
        { t: { zh: '（可选）加入蛋清，先干摇 5 秒', en: '(Optional) add egg white, dry-shake 5 seconds' } },
        { t: { zh: '加冰用力摇荡', en: 'Add ice and shake hard' }, time: 12, action: 'shake' },
        { t: { zh: '滤入加冰的古典杯', en: 'Strain into an ice-filled rocks glass' }, action: 'pour' },
        { t: { zh: '樱桃或橙片装饰', en: 'Garnish with a cherry or orange slice' }, action: 'garnish' }
      ]
    },
    {
      id: 'margarita', name: { zh: '玛格丽特', en: 'Margarita' },
      method: 'shake', glass: 'coupe', tags: ['classic', 'sour', 'refreshing'],
      blurb: { zh: '龙舌兰加青柠，杯口一圈盐是灵魂。', en: 'Tequila and lime — the salt rim is the soul.' },
      garnish: { zh: '盐边 + 青柠角', en: 'Salt rim + lime wedge' },
      ingredients: [
        { id: 'tequila', v: 35, u: 'ml' },
        { id: 'cointreau', v: 20, u: 'ml' },
        { id: 'lime_juice', v: 15, u: 'ml' }
      ],
      steps: [
        { t: { zh: '青柠角擦杯口，沾一圈盐', en: 'Run a lime wedge around the rim, dip in salt' } },
        { t: { zh: '摇壶加冰，倒入全部材料', en: 'Add ice and all ingredients to a shaker' } },
        { t: { zh: '用力摇荡', en: 'Shake hard' }, time: 12, action: 'shake' },
        { t: { zh: '滤入冰镇杯', en: 'Strain into the chilled glass' }, action: 'pour' },
        { t: { zh: '青柠角装饰', en: 'Garnish with a lime wedge' }, action: 'garnish' }
      ]
    },
    {
      id: 'mojito', name: { zh: '莫吉托', en: 'Mojito' },
      method: 'muddle', glass: 'collins', tags: ['classic', 'refreshing'],
      blurb: { zh: '薄荷与青柠的清凉，古巴的夏天。', en: 'Mint and lime coolness — summer in Cuba.' },
      garnish: { zh: '薄荷枝', en: 'Mint sprig' },
      ingredients: [
        { id: 'white_rum', v: 45, u: 'ml' },
        { id: 'mint', v: 8, u: 'leaf' },
        { id: 'lime', v: 1, u: 'pc', note: { zh: '切角', en: 'wedges' } },
        { id: 'sugar', v: 2, u: 'spoon' },
        { id: 'soda_water', v: 60, u: 'ml', note: { zh: '补满', en: 'to top' } }
      ],
      steps: [
        { t: { zh: '杯中放薄荷叶与糖，轻捣出香', en: 'Muddle mint and sugar gently to release the aroma' }, action: 'muddle' },
        { t: { zh: '加入青柠角，再轻捣几下', en: 'Add lime wedges, muddle lightly' } },
        { t: { zh: '加碎冰，倒入朗姆酒', en: 'Add crushed ice, pour in the rum' } },
        { t: { zh: '苏打水补满，轻提薄荷', en: 'Top with soda, lift the mint through the drink' } },
        { t: { zh: '薄荷枝装饰', en: 'Garnish with a mint sprig' }, action: 'garnish' }
      ]
    },
    {
      id: 'gin_fizz', name: { zh: '金菲士', en: 'Gin Fizz' },
      method: 'shake', glass: 'collins', tags: ['classic', 'sour', 'refreshing'],
      blurb: { zh: '会唱歌的酸酒，气泡在杯中跳舞。', en: 'The sour that sings — bubbles dancing in the glass.' },
      garnish: { zh: '柠檬片', en: 'Lemon slice' },
      ingredients: [
        { id: 'gin', v: 45, u: 'ml' },
        { id: 'lemon_juice', v: 30, u: 'ml' },
        { id: 'sugar_syrup', v: 15, u: 'ml' },
        { id: 'soda_water', v: 60, u: 'ml', note: { zh: '补满', en: 'to top' } }
      ],
      steps: [
        { t: { zh: '摇壶加冰，倒入金酒、柠檬汁、糖浆', en: 'Add ice, gin, lemon juice and syrup to a shaker' } },
        { t: { zh: '用力摇荡', en: 'Shake hard' }, time: 12, action: 'shake' },
        { t: { zh: '滤入加冰的柯林斯杯', en: 'Strain into an ice-filled Collins glass' }, action: 'pour' },
        { t: { zh: '苏打水补满', en: 'Top with soda water' } },
        { t: { zh: '柠檬片装饰', en: 'Garnish with a lemon slice' }, action: 'garnish' }
      ]
    },
    {
      id: 'moscow_mule', name: { zh: '莫斯科骡子', en: 'Moscow Mule' },
      method: 'build', glass: 'mug', tags: ['classic', 'refreshing'],
      blurb: { zh: '伏特加与姜汁汽水，铜杯里冒汗。', en: 'Vodka and ginger beer sweating in a copper mug.' },
      garnish: { zh: '青柠角', en: 'Lime wedge' },
      ingredients: [
        { id: 'vodka', v: 45, u: 'ml' },
        { id: 'ginger_beer', v: 120, u: 'ml', note: { zh: '补满', en: 'to top' } },
        { id: 'lime_juice', v: 15, u: 'ml' }
      ],
      steps: [
        { t: { zh: '铜杯加满冰', en: 'Fill a copper mug with ice' } },
        { t: { zh: '倒入伏特加与青柠汁', en: 'Pour in vodka and lime juice' } },
        { t: { zh: '姜汁汽水补满，轻轻搅匀', en: 'Top with ginger beer, stir gently' }, time: 0, action: 'pour' },
        { t: { zh: '青柠角装饰', en: 'Garnish with a lime wedge' }, action: 'garnish' }
      ]
    },
    {
      id: 'cosmopolitan', name: { zh: '大都会', en: 'Cosmopolitan' },
      method: 'shake', glass: 'coupe', tags: ['sour', 'sweet'],
      blurb: { zh: '蔓越莓的绯红，都市夜晚的经典。', en: 'Cranberry crimson — a city-night classic.' },
      garnish: { zh: '青柠片', en: 'Lime wheel' },
      ingredients: [
        { id: 'vodka', v: 40, u: 'ml' },
        { id: 'cointreau', v: 15, u: 'ml' },
        { id: 'cranberry_juice', v: 30, u: 'ml' },
        { id: 'lime_juice', v: 15, u: 'ml' }
      ],
      steps: [
        { t: { zh: '摇壶加冰，倒入全部材料', en: 'Add ice and all ingredients to a shaker' } },
        { t: { zh: '用力摇荡', en: 'Shake hard' }, time: 12, action: 'shake' },
        { t: { zh: '滤入冰镇杯', en: 'Strain into the chilled glass' }, action: 'pour' },
        { t: { zh: '青柠片装饰', en: 'Garnish with a lime wheel' }, action: 'garnish' }
      ]
    },
    {
      id: 'espresso_martini', name: { zh: '浓缩咖啡马天尼', en: 'Espresso Martini' },
      method: 'shake', glass: 'coupe', tags: ['rich', 'sweet', 'after_dinner'],
      blurb: { zh: '咖啡因加伏特加，餐后提神一杯。', en: 'Caffeine plus vodka — the after-dinner pick-me-up.' },
      garnish: { zh: '咖啡豆三颗', en: 'Three coffee beans' },
      ingredients: [
        { id: 'vodka', v: 50, u: 'ml' },
        { id: 'coffee_liqueur', v: 30, u: 'ml' },
        { id: 'espresso', v: 30, u: 'ml', note: { zh: '现萃', en: 'fresh' } }
      ],
      steps: [
        { t: { zh: '萃取 30ml 浓缩咖啡，放凉', en: 'Pull a 30 ml espresso shot, let it cool' } },
        { t: { zh: '摇壶加冰，倒入伏特加、咖啡利口酒、浓缩', en: 'Add ice, vodka, coffee liqueur and espresso to a shaker' } },
        { t: { zh: '猛力摇荡出泡沫', en: 'Shake furiously to build the foam' }, time: 15, action: 'shake' },
        { t: { zh: '滤入冰镇杯', en: 'Strain into the chilled glass' }, action: 'pour' },
        { t: { zh: '三颗咖啡豆点缀', en: 'Float three coffee beans on top' }, action: 'garnish' }
      ]
    },
    {
      id: 'pina_colada', name: { zh: '椰林飘香', en: 'Piña Colada' },
      method: 'blend', glass: 'hurricane', tags: ['sweet', 'refreshing'],
      blurb: { zh: '朗姆、椰浆、菠萝，一秒到海边。', en: 'Rum, coconut and pineapple — instant beach.' },
      garnish: { zh: '菠萝角', en: 'Pineapple wedge' },
      ingredients: [
        { id: 'white_rum', v: 50, u: 'ml' },
        { id: 'coconut_cream', v: 30, u: 'ml' },
        { id: 'pineapple_juice', v: 50, u: 'ml' }
      ],
      steps: [
        { t: { zh: '搅拌机中加入冰块与全部材料', en: 'Add ice and all ingredients to a blender' } },
        { t: { zh: '搅打至冰沙状', en: 'Blend until slushy' }, time: 15, action: 'blend' },
        { t: { zh: '倒入飓风杯', en: 'Pour into a hurricane glass' }, action: 'pour' },
        { t: { zh: '菠萝角装饰', en: 'Garnish with a pineapple wedge' }, action: 'garnish' }
      ]
    },
    {
      id: 'aperol_spritz', name: { zh: '阿佩罗橙光', en: 'Aperol Spritz' },
      method: 'build', glass: 'wine', tags: ['bitter', 'refreshing', 'aperitif'],
      blurb: { zh: '橙色气泡与微苦回甘，日落时分。', en: 'Orange fizz with a bitter finish — aperitivo hour.' },
      garnish: { zh: '橙片', en: 'Orange slice' },
      ingredients: [
        { id: 'prosecco', v: 60, u: 'ml' },
        { id: 'aperol', v: 40, u: 'ml' },
        { id: 'soda_water', v: 30, u: 'ml' }
      ],
      steps: [
        { t: { zh: '葡萄酒杯加满冰', en: 'Fill a wine glass with ice' } },
        { t: { zh: '倒入普洛赛克、阿佩罗、苏打水', en: 'Pour in Prosecco, Aperol and soda' }, action: 'pour' },
        { t: { zh: '轻搅一圈', en: 'Stir gently once' } },
        { t: { zh: '橙片装饰', en: 'Garnish with an orange slice' }, action: 'garnish' }
      ]
    },
    {
      id: 'bellini', name: { zh: '贝里尼', en: 'Bellini' },
      method: 'build', glass: 'flute', tags: ['refreshing', 'aperitif'],
      blurb: { zh: '桃子与普洛赛克，威尼斯哈里酒吧的发明。', en: "Peach purée and Prosecco — invented at Harry's Bar, Venice." },
      garnish: { zh: '无', en: 'None' },
      ingredients: [
        { id: 'peach_puree', v: 60, u: 'ml' },
        { id: 'prosecco', v: 90, u: 'ml', note: { zh: '补满', en: 'to top' } }
      ],
      steps: [
        { t: { zh: '冰镇香槟杯', en: 'Chill a flute' } },
        { t: { zh: '桃子果泥倒入杯底', en: 'Pour peach purée into the glass' } },
        { t: { zh: '普洛赛克补满，轻搅一圈', en: 'Top with Prosecco, stir gently' }, action: 'pour' }
      ]
    },
    {
      id: 'bloody_mary', name: { zh: '血腥玛丽', en: 'Bloody Mary' },
      method: 'build', glass: 'highball', tags: ['classic', 'aperitif'],
      blurb: { zh: '番茄与伏特加的咸鲜，解酒早餐。', en: 'Tomato and vodka umami — the hair-of-the-dog breakfast.' },
      garnish: { zh: '芹菜杆', en: 'Celery stalk' },
      ingredients: [
        { id: 'vodka', v: 45, u: 'ml' },
        { id: 'tomato_juice', v: 120, u: 'ml' },
        { id: 'lemon_juice', v: 15, u: 'ml' },
        { id: 'worcestershire', v: 3, u: 'dash' },
        { id: 'tabasco', v: 2, u: 'dash' }
      ],
      steps: [
        { t: { zh: '杯中加冰，倒入伏特加、番茄汁、柠檬汁', en: 'Add ice, vodka, tomato and lemon juice to the glass' } },
        { t: { zh: '加入伍斯特酱与塔巴斯科', en: 'Add Worcestershire sauce and Tabasco' }, action: 'pour' },
        { t: { zh: '轻轻搅拌均匀', en: 'Stir gently to combine' } },
        { t: { zh: '芹菜杆装饰', en: 'Garnish with a celery stalk' }, action: 'garnish' }
      ]
    },
    {
      id: 'caipirinha', name: { zh: '卡琵利亚', en: 'Caipirinha' },
      method: 'muddle', glass: 'rocks', tags: ['classic', 'sour', 'refreshing'],
      blurb: { zh: '巴西国饮，青柠捣出的原始风味。', en: "Brazil's national drink — lime crushed raw." },
      garnish: { zh: '青柠角', en: 'Lime wedge' },
      ingredients: [
        { id: 'cachaca', v: 60, u: 'ml' },
        { id: 'lime', v: 1, u: 'pc', note: { zh: '切角', en: 'wedges' } },
        { id: 'sugar', v: 2, u: 'spoon' }
      ],
      steps: [
        { t: { zh: '杯中放青柠角与糖，捣出汁', en: 'Muddle lime wedges and sugar to release the juice' }, action: 'muddle' },
        { t: { zh: '加满碎冰', en: 'Fill with crushed ice' } },
        { t: { zh: '倒入卡莎萨，搅匀', en: 'Pour in cachaça and stir' }, action: 'pour' }
      ]
    },
    {
      id: 'tom_collins', name: { zh: '汤姆柯林斯', en: 'Tom Collins' },
      method: 'shake', glass: 'collins', tags: ['classic', 'sour', 'refreshing'],
      blurb: { zh: '加了苏打的金菲士，长饮更解渴。', en: 'A Gin Fizz with soda — the long thirst-quencher.' },
      garnish: { zh: '柠檬片', en: 'Lemon slice' },
      ingredients: [
        { id: 'gin', v: 45, u: 'ml' },
        { id: 'lemon_juice', v: 30, u: 'ml' },
        { id: 'sugar_syrup', v: 15, u: 'ml' },
        { id: 'soda_water', v: 60, u: 'ml', note: { zh: '补满', en: 'to top' } }
      ],
      steps: [
        { t: { zh: '摇壶加冰，倒入金酒、柠檬汁、糖浆', en: 'Add ice, gin, lemon juice and syrup to a shaker' } },
        { t: { zh: '用力摇荡', en: 'Shake hard' }, time: 12, action: 'shake' },
        { t: { zh: '滤入加冰柯林斯杯', en: 'Strain into an ice-filled Collins glass' }, action: 'pour' },
        { t: { zh: '苏打水补满，柠檬片装饰', en: 'Top with soda, garnish with a lemon slice' } }
      ]
    },
    {
      id: 'french_75', name: { zh: '法兰西75', en: 'French 75' },
      method: 'shake', glass: 'flute', tags: ['classic', 'sour', 'refreshing'],
      blurb: { zh: '金酒与香槟，一战名炮的优雅。', en: 'Gin and Champagne — elegance named after a WWI cannon.' },
      garnish: { zh: '柠檬皮', en: 'Lemon twist' },
      ingredients: [
        { id: 'gin', v: 30, u: 'ml' },
        { id: 'lemon_juice', v: 15, u: 'ml' },
        { id: 'sugar_syrup', v: 10, u: 'ml' },
        { id: 'champagne', v: 60, u: 'ml', note: { zh: '补满', en: 'to top' } }
      ],
      steps: [
        { t: { zh: '摇壶加冰，倒入金酒、柠檬汁、糖浆', en: 'Add ice, gin, lemon juice and syrup to a shaker' } },
        { t: { zh: '用力摇荡', en: 'Shake hard' }, time: 10, action: 'shake' },
        { t: { zh: '滤入香槟杯', en: 'Strain into a flute' }, action: 'pour' },
        { t: { zh: '香槟补满，柠檬皮拧香', en: 'Top with Champagne, twist lemon peel over' } }
      ]
    },
    {
      id: 'sidecar', name: { zh: '边车', en: 'Sidecar' },
      method: 'shake', glass: 'coupe', tags: ['classic', 'sour', 'rich'],
      blurb: { zh: '干邑的华贵，一战军官的发明。', en: 'Cognac luxury — invented by a WWI officer.' },
      garnish: { zh: '糖边 + 柠檬皮', en: 'Sugar rim + lemon twist' },
      ingredients: [
        { id: 'cognac', v: 45, u: 'ml' },
        { id: 'cointreau', v: 20, u: 'ml' },
        { id: 'lemon_juice', v: 20, u: 'ml' }
      ],
      steps: [
        { t: { zh: '杯口沾一圈糖', en: 'Rim the glass with sugar' } },
        { t: { zh: '摇壶加冰，倒入全部材料', en: 'Add ice and all ingredients to a shaker' } },
        { t: { zh: '用力摇荡', en: 'Shake hard' }, time: 12, action: 'shake' },
        { t: { zh: '滤入冰镇杯', en: 'Strain into the chilled glass' }, action: 'pour' },
        { t: { zh: '柠檬皮拧香', en: 'Twist lemon peel over the drink' }, action: 'garnish' }
      ]
    },
    {
      id: 'white_russian', name: { zh: '白俄', en: 'White Russian' },
      method: 'build', glass: 'rocks', tags: ['sweet', 'rich', 'after_dinner'],
      blurb: { zh: '奶油与咖啡利口酒，丝滑如甜品。', en: 'Cream and coffee liqueur, smooth as dessert.' },
      garnish: { zh: '无', en: 'None' },
      ingredients: [
        { id: 'vodka', v: 45, u: 'ml' },
        { id: 'coffee_liqueur', v: 30, u: 'ml' },
        { id: 'cream', v: 30, u: 'ml', note: { zh: '轻浮上层', en: 'floated on top' } }
      ],
      steps: [
        { t: { zh: '古典杯加冰', en: 'Fill a rocks glass with ice' } },
        { t: { zh: '倒入伏特加与咖啡利口酒', en: 'Pour in vodka and coffee liqueur' } },
        { t: { zh: '奶油沿勺背轻浮上层', en: 'Float cream over the back of a spoon' }, action: 'pour' },
        { t: { zh: '饮用前搅匀', en: 'Stir before drinking' } }
      ]
    },
    {
      id: 'paloma', name: { zh: '帕洛玛', en: 'Paloma' },
      method: 'build', glass: 'highball', tags: ['refreshing', 'bitter'],
      blurb: { zh: '西柚苏打与龙舌兰，墨西哥国民调酒。', en: "Grapefruit soda and tequila — Mexico's favorite tall drink." },
      garnish: { zh: '青柠角', en: 'Lime wedge' },
      ingredients: [
        { id: 'tequila', v: 45, u: 'ml' },
        { id: 'grapefruit_soda', v: 120, u: 'ml', note: { zh: '补满', en: 'to top' } },
        { id: 'lime_juice', v: 15, u: 'ml' }
      ],
      steps: [
        { t: { zh: '高球杯加满冰', en: 'Fill a highball glass with ice' } },
        { t: { zh: '倒入龙舌兰与青柠汁', en: 'Pour in tequila and lime juice' } },
        { t: { zh: '西柚苏打补满，轻搅', en: 'Top with grapefruit soda, stir gently' }, action: 'pour' },
        { t: { zh: '青柠角装饰', en: 'Garnish with a lime wedge' }, action: 'garnish' }
      ]
    },
    {
      id: 'boulevardier', name: { zh: '花花公子', en: 'Boulevardier' },
      method: 'stir', glass: 'rocks', tags: ['bitter', 'rich', 'aperitif'],
      blurb: { zh: '把尼格罗尼的金酒换成波本，更浑厚。', en: 'A Negroni with bourbon instead of gin — bolder.' },
      garnish: { zh: '橙皮', en: 'Orange peel' },
      ingredients: [
        { id: 'bourbon', v: 45, u: 'ml' },
        { id: 'campari', v: 30, u: 'ml' },
        { id: 'sweet_vermouth', v: 30, u: 'ml' }
      ],
      steps: [
        { t: { zh: '调酒杯加冰，倒入全部材料', en: 'Add ice and all ingredients to a mixing glass' } },
        { t: { zh: '搅拌至冰凉', en: 'Stir until well chilled' }, time: 30, action: 'stir' },
        { t: { zh: '滤入加冰古典杯', en: 'Strain into an ice-filled rocks glass' }, action: 'pour' },
        { t: { zh: '橙皮拧香', en: 'Express orange peel over the drink' }, action: 'garnish' }
      ]
    },
    {
      id: 'mai_tai', name: { zh: '迈泰', en: 'Mai Tai' },
      method: 'shake', glass: 'rocks', tags: ['classic', 'sweet', 'refreshing'],
      blurb: { zh: '两种朗姆加杏仁糖浆，热带经典。', en: 'Two rums and orgeat — the tiki classic.' },
      garnish: { zh: '薄荷枝', en: 'Mint sprig' },
      ingredients: [
        { id: 'white_rum', v: 30, u: 'ml' },
        { id: 'dark_rum', v: 20, u: 'ml' },
        { id: 'cointreau', v: 15, u: 'ml' },
        { id: 'lime_juice', v: 15, u: 'ml' },
        { id: 'orgeat', v: 15, u: 'ml' }
      ],
      steps: [
        { t: { zh: '摇壶加冰，倒入全部材料', en: 'Add ice and all ingredients to a shaker' } },
        { t: { zh: '用力摇荡', en: 'Shake hard' }, time: 12, action: 'shake' },
        { t: { zh: '滤入加碎冰古典杯', en: 'Strain into a rocks glass over crushed ice' }, action: 'pour' },
        { t: { zh: '薄荷枝装饰', en: 'Garnish with a mint sprig' }, action: 'garnish' }
      ]
    },
    {
      id: 'mint_julep', name: { zh: '薄荷朱莉普', en: 'Mint Julep' },
      method: 'muddle', glass: 'julep', tags: ['classic', 'rich'],
      blurb: { zh: '碎冰上的薄荷与波本，赛马日传统。', en: 'Bourbon and mint over crushed ice — Derby Day tradition.' },
      garnish: { zh: '薄荷枝', en: 'Mint sprig' },
      ingredients: [
        { id: 'bourbon', v: 60, u: 'ml' },
        { id: 'mint', v: 8, u: 'leaf' },
        { id: 'sugar', v: 2, u: 'spoon' }
      ],
      steps: [
        { t: { zh: '杯中放薄荷与糖，轻捣出香', en: 'Muddle mint and sugar gently' }, action: 'muddle' },
        { t: { zh: '加满碎冰', en: 'Fill with crushed ice' } },
        { t: { zh: '倒入波本，搅至杯壁挂霜', en: 'Add bourbon, stir until the cup frosts' }, action: 'pour' },
        { t: { zh: '薄荷枝装饰', en: 'Garnish with a mint sprig' }, action: 'garnish' }
      ]
    },
    {
      id: 'gin_tonic', name: { zh: '金汤力', en: 'Gin & Tonic' },
      method: 'build', glass: 'highball', tags: ['classic', 'bitter', 'refreshing'],
      blurb: { zh: '简单的两味原料，永恒的经典。', en: 'Two simple ingredients, an eternal classic.' },
      garnish: { zh: '青柠角', en: 'Lime wedge' },
      ingredients: [
        { id: 'gin', v: 45, u: 'ml' },
        { id: 'tonic_water', v: 120, u: 'ml', note: { zh: '补满', en: 'to top' } },
        { id: 'lime_juice', v: 15, u: 'ml' }
      ],
      steps: [
        { t: { zh: '高球杯加满冰', en: 'Fill a highball glass with ice' } },
        { t: { zh: '倒入金酒，挤入青柠角', en: 'Pour in gin, squeeze in a lime wedge' } },
        { t: { zh: '汤力水沿杯壁倒入，轻提一次', en: 'Pour tonic down the side, lift once through' }, action: 'pour' },
        { t: { zh: '青柠角装饰', en: 'Garnish with a lime wedge' }, action: 'garnish' }
      ]
    },
    {
      id: 'dark_stormy', name: { zh: '黑暗风暴', en: 'Dark & Stormy' },
      method: 'build', glass: 'highball', tags: ['refreshing', 'bitter'],
      blurb: { zh: '黑朗姆沉底，姜汁汽水翻涌。', en: 'Dark rum sinking, ginger beer storming.' },
      garnish: { zh: '青柠角', en: 'Lime wedge' },
      ingredients: [
        { id: 'dark_rum', v: 60, u: 'ml' },
        { id: 'ginger_beer', v: 120, u: 'ml', note: { zh: '补满', en: 'to top' } },
        { id: 'lime_juice', v: 15, u: 'ml' }
      ],
      steps: [
        { t: { zh: '高球杯加满冰', en: 'Fill a highball glass with ice' } },
        { t: { zh: '倒入黑朗姆，挤入青柠汁', en: 'Pour in dark rum and lime juice' } },
        { t: { zh: '姜汁汽水补满，轻搅', en: 'Top with ginger beer, stir gently' }, action: 'pour' },
        { t: { zh: '青柠角装饰', en: 'Garnish with a lime wedge' }, action: 'garnish' }
      ]
    },
    {
      id: 'americano', name: { zh: '美国佬', en: 'Americano' },
      method: 'build', glass: 'rocks', tags: ['bitter', 'refreshing', 'aperitif'],
      blurb: { zh: '尼格罗尼的祖先，苏打水稀释的苦甜。', en: "The Negroni's ancestor — bittersweet, lengthened with soda." },
      garnish: { zh: '橙片', en: 'Orange slice' },
      ingredients: [
        { id: 'campari', v: 30, u: 'ml' },
        { id: 'sweet_vermouth', v: 30, u: 'ml' },
        { id: 'soda_water', v: 60, u: 'ml', note: { zh: '补满', en: 'to top' } }
      ],
      steps: [
        { t: { zh: '古典杯加冰', en: 'Fill a rocks glass with ice' } },
        { t: { zh: '倒入金巴利与甜味美思', en: 'Pour in Campari and sweet vermouth' } },
        { t: { zh: '苏打水补满，轻搅', en: 'Top with soda, stir gently' }, action: 'pour' },
        { t: { zh: '橙片装饰', en: 'Garnish with an orange slice' }, action: 'garnish' }
      ]
    },
    {
      id: 'pimms_cup', name: { zh: '皮姆斯杯', en: "Pimm's Cup" },
      method: 'build', glass: 'highball', tags: ['refreshing', 'aperitif'],
      blurb: { zh: '英国夏天的国民饮品，温布尔登的看台味道。', en: 'The taste of British summer — Wimbledon in a glass.' },
      garnish: { zh: '黄瓜片、草莓、薄荷', en: 'Cucumber, strawberry & mint' },
      ingredients: [
        { id: 'pimms_no1', v: 50, u: 'ml' },
        { id: 'lemon_lime_soda', v: 120, u: 'ml', note: { zh: '补满', en: 'to top' } }
      ],
      steps: [
        { t: { zh: '高球杯加满冰', en: 'Fill a highball glass with ice' } },
        { t: { zh: '倒入皮姆斯一号，柠檬汽水补满', en: "Pour in Pimm's, top with lemonade" }, action: 'pour' },
        { t: { zh: '轻搅一圈', en: 'Stir gently once around' } },
        { t: { zh: '黄瓜片、草莓与薄荷装饰', en: 'Garnish with cucumber, strawberry and mint' }, action: 'garnish' }
      ]
    },
    {
      id: 'last_word', name: { zh: '最后的话', en: 'Last Word' },
      method: 'shake', glass: 'coupe', tags: ['sour', 'bitter', 'rich'],
      blurb: { zh: '四种等分烈酒的禁酒令遗珠。', en: 'Four equal parts — a Prohibition-era gem.' },
      garnish: { zh: '樱桃', en: 'Cherry' },
      ingredients: [
        { id: 'gin', v: 20, u: 'ml' },
        { id: 'green_chartreuse', v: 20, u: 'ml' },
        { id: 'maraschino', v: 20, u: 'ml' },
        { id: 'lime_juice', v: 20, u: 'ml' }
      ],
      steps: [
        { t: { zh: '摇壶加冰，倒入四种材料', en: 'Add ice and all four ingredients to a shaker' } },
        { t: { zh: '用力摇荡', en: 'Shake hard' }, time: 12, action: 'shake' },
        { t: { zh: '滤入冰镇杯', en: 'Strain into the chilled glass' }, action: 'pour' },
        { t: { zh: '樱桃装饰', en: 'Garnish with a cherry' }, action: 'garnish' }
      ]
    },
    {
      id: 'paper_plane', name: { zh: '纸飞机', en: 'Paper Plane' },
      method: 'shake', glass: 'coupe', tags: ['sour', 'aperitif'],
      blurb: { zh: '四味等分的现代经典，酸苦平衡。', en: 'An equal-parts modern classic that flies off the shelf.' },
      garnish: { zh: '无', en: 'None' },
      ingredients: [
        { id: 'bourbon', v: 22.5, u: 'ml' },
        { id: 'aperol', v: 22.5, u: 'ml' },
        { id: 'amaro_nonino', v: 22.5, u: 'ml' },
        { id: 'lemon_juice', v: 22.5, u: 'ml' }
      ],
      steps: [
        { t: { zh: '摇壶加冰，倒入四种材料', en: 'Add ice and all four ingredients to a shaker' } },
        { t: { zh: '用力摇荡', en: 'Shake hard' }, time: 12, action: 'shake' },
        { t: { zh: '滤入冰镇杯', en: 'Strain into the chilled glass' }, action: 'pour' }
      ]
    },
    {
      id: 'long_island', name: { zh: '长岛冰茶', en: 'Long Island Iced Tea' },
      method: 'build', glass: 'highball', tags: ['classic', 'sweet', 'rich'],
      blurb: { zh: '五种烈酒一杯，名字唬人的“冰茶”。', en: "Five spirits in one glass — an 'iced tea' with a kick." },
      garnish: { zh: '柠檬片', en: 'Lemon slice' },
      ingredients: [
        { id: 'vodka', v: 15, u: 'ml' },
        { id: 'gin', v: 15, u: 'ml' },
        { id: 'white_rum', v: 15, u: 'ml' },
        { id: 'tequila', v: 15, u: 'ml' },
        { id: 'cointreau', v: 15, u: 'ml' },
        { id: 'lemon_juice', v: 20, u: 'ml' },
        { id: 'sugar_syrup', v: 15, u: 'ml' },
        { id: 'cola', v: 30, u: 'ml', note: { zh: '补满', en: 'to top' } }
      ],
      steps: [
        { t: { zh: '高球杯加满冰', en: 'Fill a highball glass with ice' } },
        { t: { zh: '倒入五种基酒、柠檬汁与糖浆', en: 'Pour in the five spirits, lemon juice and syrup' }, action: 'pour' },
        { t: { zh: '可乐补满，轻搅', en: 'Top with cola, stir gently' } },
        { t: { zh: '柠檬片装饰', en: 'Garnish with a lemon slice' }, action: 'garnish' }
      ]
    },
    {
      id: 'clover_club', name: { zh: '三叶草俱乐部', en: 'Clover Club' },
      method: 'shake', glass: 'coupe', tags: ['sweet', 'sour'],
      blurb: { zh: '覆盆子的粉色泡沫，老派绅士俱乐部。', en: "Raspberry-pink froth, a gentlemen's club classic." },
      garnish: { zh: '覆盆子', en: 'Raspberry' },
      ingredients: [
        { id: 'gin', v: 45, u: 'ml' },
        { id: 'raspberry_syrup', v: 15, u: 'ml' },
        { id: 'lemon_juice', v: 15, u: 'ml' },
        { id: 'egg_white', v: 15, u: 'ml', optional: true, note: { zh: '可选', en: 'optional' } }
      ],
      steps: [
        { t: { zh: '摇壶中倒入金酒、覆盆子糖浆、柠檬汁', en: 'Pour gin, raspberry syrup and lemon juice into a shaker' } },
        { t: { zh: '（可选）加蛋清干摇 5 秒', en: '(Optional) add egg white, dry-shake 5 seconds' } },
        { t: { zh: '加冰用力摇荡', en: 'Add ice and shake hard' }, time: 12, action: 'shake' },
        { t: { zh: '滤入冰镇杯', en: 'Strain into the chilled glass' }, action: 'pour' },
        { t: { zh: '覆盆子点缀', en: 'Garnish with a raspberry' }, action: 'garnish' }
      ]
    },
    {
      id: 'aviation', name: { zh: '飞行', en: 'Aviation' },
      method: 'shake', glass: 'coupe', tags: ['sour', 'classic'],
      blurb: { zh: '紫罗兰利口酒染出天空的颜色。', en: 'Crème de violette paints the color of the sky.' },
      garnish: { zh: '樱桃', en: 'Cherry' },
      ingredients: [
        { id: 'gin', v: 45, u: 'ml' },
        { id: 'maraschino', v: 15, u: 'ml' },
        { id: 'lemon_juice', v: 15, u: 'ml' },
        { id: 'creme_de_violette', v: 5, u: 'ml' }
      ],
      steps: [
        { t: { zh: '摇壶加冰，倒入全部材料', en: 'Add ice and all ingredients to a shaker' } },
        { t: { zh: '用力摇荡', en: 'Shake hard' }, time: 12, action: 'shake' },
        { t: { zh: '滤入冰镇杯', en: 'Strain into the chilled glass' }, action: 'pour' },
        { t: { zh: '樱桃装饰', en: 'Garnish with a cherry' }, action: 'garnish' }
      ]
    },
    {
      id: 'shirley_temple', name: { zh: '秀兰·邓波儿', en: 'Shirley Temple' },
      method: 'build', glass: 'highball', tags: ['sweet', 'non_alcoholic', 'refreshing'],
      blurb: { zh: '石榴红气泡，献给不喝酒的人。', en: 'Grenadine fizz for those skipping the booze.' },
      garnish: { zh: '樱桃', en: 'Cherry' },
      ingredients: [
        { id: 'grenadine', v: 15, u: 'ml' },
        { id: 'lemon_lime_soda', v: 120, u: 'ml', note: { zh: '补满', en: 'to top' } },
        { id: 'lime_juice', v: 15, u: 'ml', optional: true }
      ],
      steps: [
        { t: { zh: '高球杯加满冰', en: 'Fill a highball glass with ice' } },
        { t: { zh: '倒入红石榴糖浆', en: 'Pour in the grenadine' } },
        { t: { zh: '柠檬汽水补满，轻搅', en: 'Top with lemon-lime soda, stir gently' }, action: 'pour' },
        { t: { zh: '樱桃装饰', en: 'Garnish with a cherry' }, action: 'garnish' }
      ]
    },
    {
      id: 'virgin_mojito', name: { zh: '无酒精莫吉托', en: 'Virgin Mojito' },
      method: 'muddle', glass: 'collins', tags: ['refreshing', 'non_alcoholic'],
      blurb: { zh: '薄荷青柠苏打水，无酒精版古巴。', en: 'Mint, lime and soda — Cuba without the rum.' },
      garnish: { zh: '薄荷枝', en: 'Mint sprig' },
      ingredients: [
        { id: 'mint', v: 8, u: 'leaf' },
        { id: 'lime', v: 1, u: 'pc', note: { zh: '切角', en: 'wedges' } },
        { id: 'sugar', v: 2, u: 'spoon' },
        { id: 'soda_water', v: 120, u: 'ml', note: { zh: '补满', en: 'to top' } }
      ],
      steps: [
        { t: { zh: '杯中放薄荷与糖，轻捣出香', en: 'Muddle mint and sugar gently' }, action: 'muddle' },
        { t: { zh: '加入青柠角，轻捣几下', en: 'Add lime wedges, muddle lightly' } },
        { t: { zh: '加满碎冰', en: 'Fill with crushed ice' } },
        { t: { zh: '苏打水补满，轻提薄荷', en: 'Top with soda, lift the mint through' }, action: 'pour' },
        { t: { zh: '薄荷枝装饰', en: 'Garnish with a mint sprig' }, action: 'garnish' }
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
