/* ============================================================
   LUMI DRESS 示範資料模組（非真實商品與交易）
   ============================================================ */

window.LUMI_CATEGORIES = [
  { id: 'all', label: '全部商品', emoji: '✨' },
  { id: 'dress', label: '氣質洋裝', emoji: '👗' },
  { id: 'top', label: '甜美上衣', emoji: '🎀' },
  { id: 'skirt', label: '仙氣裙裝', emoji: '🌸' },
  { id: 'outer', label: '針織外套', emoji: '🧶' },
  { id: 'acc', label: '質感配件', emoji: '🤍' }
];

window.LUMI_CATEGORY_NAMES = {
  dress: '氣質洋裝',
  top: '甜美上衣',
  skirt: '仙氣裙裝',
  outer: '針織外套',
  acc: '質感配件'
};

window.LUMI_DEFAULT_PRODUCTS = [
  {
    id: 'ld-001',
    sku: 'LD-DR2601',
    name: '【示範】奶油色層次長洋裝',
    subtitle: '款式參考照片・僅供本機測試',
    category: 'dress',
    price: 1880,
    originalPrice: 2280,
    tag: '主打新品',
    featured: true,
    active: true,
    stock: 18,
    image: './assets/prod-satin-bow.svg',
    colors: [{ name: '奶油色', hex: '#E9E1D1', filter: 'none' }],
    sizes: ['S', 'M', 'L'],
    material: '尚未確認（示範）',
    fitNote: '實際尺寸及版型待供應商確認。',
    description: '使用者提供的款式參考照片，非正式販售商品；圖片授權及商品規格尚待確認。',
    sizeChart: [
      { size: 'S', bust: '82 cm', waist: '66 cm', length: '108 cm' },
      { size: 'M', bust: '86 cm', waist: '70 cm', length: '110 cm' },
      { size: 'L', bust: '90 cm', waist: '74 cm', length: '112 cm' }
    ]
  },
  {
    id: 'ld-002',
    sku: 'LD-DR2602',
    name: '【示範】浪漫白色蓬裙禮服',
    subtitle: '款式參考照片・僅供本機測試',
    category: 'dress',
    price: 2180,
    originalPrice: 2580,
    tag: '熱銷推薦',
    featured: true,
    active: true,
    stock: 14,
    image: './assets/prod-lace-puff.svg',
    colors: [{ name: '白色', hex: '#FFFFFF', filter: 'none' }],
    sizes: ['S', 'M', 'L'],
    material: '尚未確認（示範）',
    fitNote: '實際尺寸及版型待供應商確認。',
    description: '使用者提供的款式參考照片，非正式販售商品；圖片授權及商品規格尚待確認。',
    sizeChart: [
      { size: 'S', bust: '84 cm', waist: '68 cm', length: '116 cm' },
      { size: 'M', bust: '88 cm', waist: '72 cm', length: '118 cm' },
      { size: 'L', bust: '92 cm', waist: '76 cm', length: '120 cm' }
    ]
  },
  {
    id: 'ld-003',
    sku: 'LD-DR2603',
    name: '【示範】桃紅細肩帶長洋裝',
    subtitle: '款式參考照片・僅供本機測試',
    category: 'dress',
    price: 1690,
    originalPrice: 1980,
    tag: '約會必備',
    featured: true,
    active: true,
    stock: 22,
    image: './assets/prod-floral-tea.svg',
    colors: [{ name: '桃紅色', hex: '#B51B58', filter: 'none' }],
    sizes: ['S', 'M', 'L'],
    material: '尚未確認（示範）',
    fitNote: '實際尺寸及版型待供應商確認。',
    description: '使用者提供的款式參考照片，非正式販售商品；圖片授權及商品規格尚待確認。',
    sizeChart: [
      { size: 'S', bust: '84 cm', waist: '64-70 cm', length: '111 cm' },
      { size: 'M', bust: '88 cm', waist: '68-74 cm', length: '113 cm' },
      { size: 'L', bust: '92 cm', waist: '72-78 cm', length: '115 cm' }
    ]
  },
  {
    id: 'ld-004',
    sku: 'LD-DR2604',
    name: '【示範】黑色V領開衩長洋裝',
    subtitle: '款式參考照片・僅供本機測試',
    category: 'dress',
    price: 1580,
    originalPrice: 1880,
    tag: '氣質日常',
    featured: true,
    active: true,
    stock: 16,
    image: './assets/prod-knit-dress.svg',
    colors: [{ name: '黑色', hex: '#222222', filter: 'none' }],
    sizes: ['S', 'M', 'L'],
    material: '尚未確認（示範）',
    fitNote: '實際尺寸及版型待供應商確認。',
    description: '使用者提供的款式參考照片，非正式販售商品；圖片授權及商品規格尚待確認。',
    sizeChart: [
      { size: 'S', bust: '78-88 cm', waist: '64-72 cm', length: '106 cm' },
      { size: 'M', bust: '82-92 cm', waist: '68-76 cm', length: '108 cm' },
      { size: 'L', bust: '86-96 cm', waist: '72-80 cm', length: '110 cm' }
    ]
  },
  {
    id: 'ld-005',
    sku: 'LD-OT2605',
    name: '【示範】珍珠排釦小香風短版針織外套',
    subtitle: '玫瑰棕滾邊織帶 × 溫潤珍珠金屬釦',
    category: 'outer',
    price: 1780,
    originalPrice: 2150,
    tag: '限量上架',
    featured: false,
    active: true,
    stock: 9,
    image: './assets/prod-cardigan.svg',
    colors: [
      { name: '奶油玫瑰邊', hex: '#FAF2EA', filter: 'none' },
      { name: '櫻花粉滾邊', hex: '#F5DCE0', filter: 'hue-rotate(-10deg) saturate(1.25)' }
    ],
    sizes: ['S', 'M', 'L'],
    material: '精梳棉混紡粗花呢針織 82%、聚酯纖維 18%',
    fitNote: '短版黃金比例版型，搭配高腰洋裝或百褶裙都非常顯高。',
    description: '以奶油白為底並織入玫瑰棕編織滾邊，雙口袋與前襟飾以光澤珍珠釦，微涼季節披在肩上或扣起當上衣都十足優雅。',
    sizeChart: [
      { size: 'S', bust: '92 cm', waist: '86 cm', length: '48 cm' },
      { size: 'M', bust: '96 cm', waist: '90 cm', length: '50 cm' },
      { size: 'L', bust: '100 cm', waist: '94 cm', length: '52 cm' }
    ]
  },
  {
    id: 'ld-006',
    sku: 'LD-SK2606',
    name: '【示範】雲朵紗質百褶半身裙',
    subtitle: '雙層細網紗 × 緞面舒適鬆緊腰頭',
    category: 'skirt',
    price: 1290,
    originalPrice: 1490,
    tag: '百搭人氣',
    featured: false,
    active: true,
    stock: 25,
    image: './assets/prod-pleated-skirt.svg',
    colors: [
      { name: '霧粉色', hex: '#F2D0D4', filter: 'none' },
      { name: '奶油白', hex: '#FAF4EA', filter: 'saturate(0.2) brightness(1.06)' },
      { name: '可可玫瑰', hex: '#9D7B7A', filter: 'sepia(0.32) brightness(0.86)' }
    ],
    sizes: ['S', 'M', 'L'],
    material: '高密細膩網紗 100%（雙層網紗＋親膚滑面內襯）',
    fitNote: '高腰細百褶壓紋垂直感極佳，不顯胯寬且步履間自帶仙氣。',
    description: '精選如雲朵般輕柔的雙層雪紡網紗，搭配絲滑緞面寬腰頭，不挑上衣版型，輕鬆打造甜美柔霧感日常穿搭。',
    sizeChart: [
      { size: 'S', bust: '-', waist: '60-72 cm', length: '78 cm' },
      { size: 'M', bust: '-', waist: '64-78 cm', length: '80 cm' },
      { size: 'L', bust: '-', waist: '68-84 cm', length: '82 cm' }
    ]
  },
  {
    id: 'ld-007',
    sku: 'LD-TP2607',
    name: '【示範】櫻花刺繡雪紡荷葉襯衫',
    subtitle: '前襟波浪荷葉 × 領口細緻綁帶',
    category: 'top',
    price: 1180,
    originalPrice: 1380,
    tag: '新品',
    featured: false,
    active: true,
    stock: 19,
    image: './assets/prod-blouse.svg',
    colors: [
      { name: '象牙奶油', hex: '#FFF7F0', filter: 'none' },
      { name: '淺櫻粉', hex: '#F7DEE2', filter: 'hue-rotate(-14deg) saturate(1.25)' }
    ],
    sizes: ['S', 'M', 'L'],
    material: '天絲雪紡 80%、刺繡棉線 20%',
    fitNote: '微透浪漫燈籠袖設計，建議內搭淺色無痕內衣或小可愛。',
    description: '點綴低飽和粉櫻刺繡與立體荷葉前襟，領口附有玫瑰棕細緞帶可打成小蝴蝶結，為通勤或假日穿搭注入溫柔少女心。',
    sizeChart: [
      { size: 'S', bust: '92 cm', waist: '90 cm', length: '58 cm' },
      { size: 'M', bust: '96 cm', waist: '94 cm', length: '60 cm' },
      { size: 'L', bust: '100 cm', waist: '98 cm', length: '62 cm' }
    ]
  },
  {
    id: 'ld-008',
    sku: 'LD-AC2608',
    name: '【示範】絲絨蝴蝶結珍珠髮夾三件組',
    subtitle: '玫瑰棕絲絨 × 霧粉緞帶 × 貝殼珍珠一字夾',
    category: 'acc',
    price: 490,
    originalPrice: 650,
    tag: '湊單首選',
    featured: false,
    active: true,
    stock: 30,
    image: './assets/prod-accessory.svg',
    colors: [
      { name: '經典粉棕組', hex: '#795B5A', filter: 'none' },
      { name: '奶油珍珠組', hex: '#F3DFD8', filter: 'brightness(1.08) saturate(0.75)' }
    ],
    sizes: ['F'],
    material: '韓國絲絨織帶、仿天然貝殼珍珠、防滑鍍金鴨嘴夾',
    fitNote: '三件套組設計，可單獨夾於半頭或疊搭編髮，快速提升造型完整度。',
    description: '專為 LUMI DRESS 洋裝系列搭配設計的髮飾禮盒組，手感柔軟的絲絨蝴蝶結搭配溫潤珍珠，低調點亮甜美氣質。',
    sizeChart: [
      { size: 'F', bust: '蝴蝶結寬 12 cm', waist: '緞帶長 16 cm', length: '珍珠夾 7 cm' }
    ]
  }
];

window.LUMI_DEMO_COUPONS = [
  {
    code: 'LUMI100',
    title: '新客甜美禮（示範）',
    desc: '全館消費滿 NT$1,000 現折 NT$100',
    type: 'fixed',
    value: 100,
    minSpend: 1000
  },
  {
    code: 'SWEET15',
    title: '早春 85 折券（示範）',
    desc: '滿 NT$1,200 享 85 折（最高折抵 NT$500）',
    type: 'percent',
    value: 0.15,
    maxDiscount: 500,
    minSpend: 1200
  },
  {
    code: 'FREESHIP',
    title: '免運體驗券（示範）',
    desc: '不限消費金額折抵示範運費 NT$80',
    type: 'freeship',
    value: 80,
    minSpend: 0
  }
];

window.LUMI_DEFAULT_MEMBER = {
  id: 'LUMI-DEMO-001',
  nickname: 'LUMI 甜心示範會員',
  tier: '玫瑰粉鑽會員（原型）',
  points: 680,
  birthdayGift: '生日當月贈示範折價券 NT$200',
  pickupPreference: '台北微風南山 LUMI 示範快閃櫃位（無真實地址收集）',
  note: '本會員中心僅為前端原型展示，不收集或上傳任何真實個資。'
};

window.LUMI_DEFAULT_ORDERS = [
  {
    id: 'LUMI-DEMO-2601',
    createdAt: '2026-11-28 14:20',
    status: 'done',
    recipientLabel: '示範顧客（LUMI-DEMO-001）',
    deliveryMethod: '示範超商純取貨（非真實物流）',
    paymentMethod: '模擬付款完成（非真實金流）',
    couponCode: 'LUMI100',
    subtotal: 2370,
    shipping: 0,
    discount: 100,
    total: 2270,
    items: [
      {
        productId: 'ld-001',
        name: '【示範】柔霧緞面蝴蝶結A字洋裝',
        image: './assets/prod-satin-bow.svg',
        color: '霧粉色',
        size: 'M',
        price: 1880,
        qty: 1
      },
      {
        productId: 'ld-008',
        name: '【示範】絲絨蝴蝶結珍珠髮夾三件組',
        image: './assets/prod-accessory.svg',
        color: '經典粉棕組',
        size: 'F',
        price: 490,
        qty: 1
      }
    ]
  },
  {
    id: 'LUMI-DEMO-2602',
    createdAt: '2026-12-01 10:05',
    status: 'shipping',
    recipientLabel: '示範顧客（LUMI-DEMO-001）',
    deliveryMethod: '示範宅配配送（非真實物流）',
    paymentMethod: '模擬貨到付款（非真實金流）',
    couponCode: '',
    subtotal: 1690,
    shipping: 80,
    discount: 0,
    total: 1770,
    items: [
      {
        productId: 'ld-003',
        name: '【示範】玫瑰茶歇碎花雪紡洋裝',
        image: './assets/prod-floral-tea.svg',
        color: '玫瑰碎花',
        size: 'S',
        price: 1690,
        qty: 1
      }
    ]
  }
];
