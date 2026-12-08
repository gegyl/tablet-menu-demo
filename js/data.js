// Demo menu for a fictional restaurant. All names and prices are made up.
// Prices are in cents. Text is bilingual: { en, zh }.

const spice = {
  id: 'spice',
  name: { en: 'Spice level', zh: '辣度' },
  required: true,
  max: 1,
  choices: [
    { id: 'none', name: { en: 'Not spicy', zh: '不辣' }, price: 0 },
    { id: 'mild', name: { en: 'Mild', zh: '微辣' }, price: 0 },
    { id: 'medium', name: { en: 'Medium', zh: '中辣' }, price: 0 },
    { id: 'hot', name: { en: 'Hot', zh: '特辣' }, price: 0 },
  ],
};

const noodleAddOns = {
  id: 'addons',
  name: { en: 'Add-ons', zh: '加料' },
  required: false,
  max: 3,
  choices: [
    { id: 'noodles', name: { en: 'Extra noodles', zh: '加面' }, price: 200 },
    { id: 'egg', name: { en: 'Soft-boiled egg', zh: '溏心蛋' }, price: 150 },
    { id: 'beef', name: { en: 'Extra beef', zh: '加牛肉' }, price: 400 },
    { id: 'greens', name: { en: 'Bok choy', zh: '青菜' }, price: 150 },
  ],
};

const noodleType = {
  id: 'noodle',
  name: { en: 'Noodle type', zh: '面条' },
  required: true,
  max: 1,
  choices: [
    { id: 'hand', name: { en: 'Hand-pulled', zh: '手拉面' }, price: 0 },
    { id: 'wide', name: { en: 'Wide flat', zh: '宽面' }, price: 0 },
    { id: 'rice', name: { en: 'Rice noodle', zh: '米粉' }, price: 0 },
  ],
};

const drinkTemp = {
  id: 'temp',
  name: { en: 'Temperature', zh: '温度' },
  required: true,
  max: 1,
  choices: [
    { id: 'iced', name: { en: 'Iced', zh: '冰' }, price: 0 },
    { id: 'hot', name: { en: 'Hot', zh: '热' }, price: 0 },
  ],
};

export const CATEGORIES = [
  { id: 'soup', name: { en: 'Noodle Soups', zh: '汤面' } },
  { id: 'dry', name: { en: 'Dry Noodles', zh: '拌面' } },
  { id: 'dumplings', name: { en: 'Dumplings', zh: '饺子' } },
  { id: 'small', name: { en: 'Small Plates', zh: '小吃' } },
  { id: 'drinks', name: { en: 'Drinks', zh: '饮品' } },
];

export const MENU = [
  {
    id: 'beef-soup', category: 'soup', emoji: '🍜', hue: 18, price: 1495, popular: true,
    name: { en: 'Braised Beef Noodle Soup', zh: '红烧牛肉面' },
    desc: { en: 'Slow-braised beef shank, rich broth, pickled greens.', zh: '慢炖牛腱，浓郁汤底，配酸菜。' },
    options: [noodleType, spice, noodleAddOns],
  },
  {
    id: 'chicken-soup', category: 'soup', emoji: '🍲', hue: 42, price: 1395,
    name: { en: 'Chicken Mushroom Noodle Soup', zh: '香菇鸡汤面' },
    desc: { en: 'Clear chicken broth with shiitake and scallion.', zh: '清鸡汤，香菇，葱花。' },
    options: [noodleType, noodleAddOns],
  },
  {
    id: 'tomato-egg', category: 'soup', emoji: '🍅', hue: 4, price: 1295,
    name: { en: 'Tomato Egg Noodle Soup', zh: '番茄鸡蛋面' },
    desc: { en: 'Home-style tomato broth with scrambled egg.', zh: '家常番茄汤底，配炒鸡蛋。' },
    options: [noodleType, noodleAddOns],
  },
  {
    id: 'dandan', category: 'dry', emoji: '🥢', hue: 12, price: 1295, popular: true,
    name: { en: 'Dan Dan Noodles', zh: '担担面' },
    desc: { en: 'Sesame, chili oil and seasoned pork.', zh: '芝麻酱，红油，肉末。' },
    options: [spice, noodleAddOns],
  },
  {
    id: 'scallion-oil', category: 'dry', emoji: '🧅', hue: 90, price: 1095,
    name: { en: 'Scallion Oil Noodles', zh: '葱油拌面' },
    desc: { en: 'Crispy scallion oil and dark soy.', zh: '焦香葱油，老抽。' },
    options: [noodleAddOns],
  },
  {
    id: 'cumin-lamb', category: 'dry', emoji: '🌶️', hue: 28, price: 1595,
    name: { en: 'Cumin Lamb Biang Biang', zh: '孜然羊肉 biangbiang 面' },
    desc: { en: 'Wide noodles, cumin lamb, chili.', zh: '宽面，孜然羊肉，辣椒。' },
    options: [spice, noodleAddOns],
  },
  {
    id: 'pork-dumplings', category: 'dumplings', emoji: '🥟', hue: 36, price: 995, popular: true,
    name: { en: 'Pork & Chive Dumplings (10)', zh: '猪肉韭菜饺子（10个）' },
    desc: { en: 'Boiled or pan-fried.', zh: '水煮或煎。' },
    options: [{
      id: 'style', name: { en: 'Style', zh: '做法' }, required: true, max: 1,
      choices: [
        { id: 'boiled', name: { en: 'Boiled', zh: '水饺' }, price: 0 },
        { id: 'fried', name: { en: 'Pan-fried', zh: '煎饺' }, price: 100 },
      ],
    }],
  },
  {
    id: 'veg-dumplings', category: 'dumplings', emoji: '🥬', hue: 120, price: 895,
    name: { en: 'Vegetable Dumplings (10)', zh: '素三鲜饺子（10个）' },
    desc: { en: 'Egg, mushroom, glass noodle, greens.', zh: '鸡蛋，香菇，粉丝，青菜。' },
    options: [],
  },
  {
    id: 'wontons', category: 'dumplings', emoji: '🥣', hue: 8, price: 1095,
    name: { en: 'Wontons in Chili Oil', zh: '红油抄手' },
    desc: { en: 'Pork wontons in spicy, tangy sauce.', zh: '猪肉抄手，酸辣红油。' },
    options: [spice],
  },
  {
    id: 'cucumber', category: 'small', emoji: '🥒', hue: 135, price: 695,
    name: { en: 'Smashed Cucumber', zh: '拍黄瓜' },
    desc: { en: 'Garlic, black vinegar, sesame oil.', zh: '蒜泥，陈醋，香油。' },
    options: [],
  },
  {
    id: 'scallion-pancake', category: 'small', emoji: '🫓', hue: 48, price: 795,
    name: { en: 'Scallion Pancake', zh: '葱油饼' },
    desc: { en: 'Flaky, crispy, made to order.', zh: '现做，酥脆。' },
    options: [],
  },
  {
    id: 'pork-bun', category: 'small', emoji: '🥙', hue: 30, price: 895,
    name: { en: 'Braised Pork Bun', zh: '肉夹馍' },
    desc: { en: 'Chopped braised pork in a griddled bun.', zh: '腊汁肉，白吉馍。' },
    options: [],
  },
  {
    id: 'milk-tea', category: 'drinks', emoji: '🧋', hue: 32, price: 595,
    name: { en: 'Milk Tea', zh: '奶茶' },
    desc: { en: 'Black tea with milk.', zh: '红茶加奶。' },
    options: [drinkTemp],
  },
  {
    id: 'plum-juice', category: 'drinks', emoji: '🍹', hue: 345, price: 495,
    name: { en: 'Sour Plum Drink', zh: '酸梅汤' },
    desc: { en: 'Smoked plum, hawthorn, osmanthus.', zh: '乌梅，山楂，桂花。' },
    options: [],
  },
  {
    id: 'soda', category: 'drinks', emoji: '🥤', hue: 210, price: 295,
    name: { en: 'Soda', zh: '汽水' },
    desc: { en: 'Assorted cans.', zh: '罐装汽水。' },
    options: [],
  },
];

export const STRINGS = {
  en: {
    table: 'Table', staff: 'Staff', yourOrder: 'Your order', empty: 'Your cart is empty. Tap a dish to add it.',
    subtotal: 'Subtotal', tax: 'Meals tax (8.5%)', total: 'Total', send: 'Send to kitchen', sending: 'Sending…',
    add: 'Add to order', soldOut: 'Sold out', popular: 'Popular', required: 'Required', upTo: 'Up to',
    note: 'Special request', notePlaceholder: 'e.g. no cilantro', cancel: 'Cancel', close: 'Close',
    synced: 'Menu synced', syncing: 'Syncing…', offline: 'POS offline — will retry',
    orderSent: 'Order sent!', orderNumber: 'Order #', orderSentBody: 'The kitchen has your order. A server will bring it to your table.',
    newOrder: 'Start a new order', added: 'Added to order', removedSoldOut: 'removed — just sold out',
    priceChanged: 'price updated', chooseRequired: 'Please choose the required options.',
    queued: 'Network issue — your order is saved and will be sent automatically.',
    rejected: 'Some items changed. Please review your order.',
    staffTitle: 'Staff panel (simulates changes made in the POS)', staffHint: 'Changes are made on the mock POS side. The tablet picks them up on its next sync, like a real integration.',
    syncNow: 'Sync now', simulateOffline: 'Simulate POS offline', price: 'Price', available: 'Available',
    queue: 'Orders waiting to send', items: 'items', each: 'each',
  },
  zh: {
    table: '桌号', staff: '员工', yourOrder: '已点菜品', empty: '还没有点菜，点一下菜品即可加入。',
    subtotal: '小计', tax: '餐饮税 (8.5%)', total: '合计', send: '下单到厨房', sending: '发送中…',
    add: '加入订单', soldOut: '已售罄', popular: '招牌', required: '必选', upTo: '最多选',
    note: '特殊要求', notePlaceholder: '例如：不要香菜', cancel: '取消', close: '关闭',
    synced: '菜单已同步', syncing: '同步中…', offline: 'POS 离线，稍后自动重试',
    orderSent: '下单成功！', orderNumber: '订单号 #', orderSentBody: '厨房已收到订单，服务员会把菜送到您的桌上。',
    newOrder: '开始新订单', added: '已加入订单', removedSoldOut: '刚刚售罄，已移除',
    priceChanged: '价格已更新', chooseRequired: '请先选择必选项。',
    queued: '网络有问题，订单已保存，恢复后会自动发送。',
    rejected: '部分菜品有变化，请确认订单。',
    staffTitle: '员工面板（模拟在 POS 后台修改）', staffHint: '这里的修改发生在模拟 POS 一侧，平板在下次同步时才会收到，和真实对接一样。',
    syncNow: '立即同步', simulateOffline: '模拟 POS 离线', price: '价格', available: '在售',
    queue: '等待发送的订单', items: '件', each: '每份',
  },
};
