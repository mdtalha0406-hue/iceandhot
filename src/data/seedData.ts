import type { AdminAuthConfig, Bill, Expense, MenuItem, PreOrder, ShopSettings } from '../types';
import { formatDateKey, hashSimple } from '../utils/billingMath';

export const IMG_HERO = '/src/assets/images/hero_cafe_counter_1798040063337.jpg';
export const IMG_COFFEE = '/src/assets/images/coffee_iced_latte_1798040062325.jpg';
export const IMG_MILKSHAKE = '/src/assets/images/milkshake_berry_choco_1798040061782.jpg';
export const IMG_JUICE = '/src/assets/images/fresh_juice_trio_1798040064423.jpg';
export const IMG_SNACK = '/src/assets/images/healthy_snacks_platter_1798040065378.jpg';
export const IMG_CATERING = '/src/assets/images/cafe_party_catering_1798040065393.jpg';

export const IMG_MENU_CARD = '/assets/aistudio/WhatsApp_Image_2026-12-22_at_4.36.56_PM_98d0edb4.jpeg';

export const MENU_SEED_VERSION = 'v2-menucard-2026-12';

export const DEFAULT_SETTINGS: ShopSettings = {
  shopName: 'Ice & Hot',
  tagline: 'Fresh Juices and Healthy Snacks',
  phone: '+91 90430 12921',
  email: '',
  address: 'No. 1, 2, Devaraja Nagar, Nedungundram',
  landmark: 'Chennai',
  city: 'Tamil Nadu 600127',
  hours: '10:30 AM – 9:00 PM Daily',
  announcementBanner: 'Open Daily 10:30 AM – 9:00 PM · Devaraja Nagar, Nedungundram, Chennai',
  mapLat: 12.8847,
  mapLng: 80.1136,
  swiggyUrl: 'https://www.swiggy.com/',
  zomatoUrl: 'https://www.zomato.com/',
  gstNumber: '',
  fssaiNumber: 'FSSAI Reg. Pending / Update in Settings',
  certifications: [
    'Freshly Prepared to Order',
    'Cold-Pressed & Hygienic Kitchen',
    'Eco-Friendly Food Packaging',
    'Daily Hygiene Audited',
  ],
  websiteImages: {
    hero: IMG_SNACK,
    snacks: IMG_SNACK,
    momos: IMG_CATERING,
    juices: IMG_JUICE,
    milkshakes: IMG_MILKSHAKE,
    coffee: IMG_COFFEE,
    catering: IMG_CATERING,
    menuCard: IMG_MENU_CARD,
  },
  defaultTaxPercent: 0,
  printerWidth: '2in',
  receiptFooter: 'Freshly made just for you. Visit again!',
  autoPrintOnSave: true,
  dailyBillGoal: 300,
  currencySymbol: '₹',
  parcelChargeAmount: 5,
};

export const DEFAULT_AUTH: AdminAuthConfig = {
  username: 'owner',
  passwordHash: hashSimple('icehot2026'),
  recoveryPinHash: hashSimple('2026'),
  securityHint: 'Year the cafe opened (4 digits)',
};

export const SEED_MENU: MenuItem[] = [
  // Snacks & Sandwiches
  {
    id: 'snd-1',
    name: 'Bread Omelet',
    category: 'Snacks & Sandwiches',
    price: 50,
    description: 'Toasted bread layered with spiced masala egg omelet, onions, and green chilies.',
    image: IMG_SNACK,
    isHot: true,
    isSignature: true,
    isVeg: false,
    available: true,
  },
  {
    id: 'snd-2',
    name: 'Cheese Bread Omelet',
    category: 'Snacks & Sandwiches',
    price: 60,
    description: 'Warm masala bread omelet finished with melted cheese inside golden toast.',
    isHot: true,
    isVeg: false,
    available: true,
  },
  {
    id: 'snd-3',
    name: 'Veg. Sandwich',
    category: 'Snacks & Sandwiches',
    price: 45,
    description: 'Classic toasted vegetable sandwich with crisp cucumber, tomato, mint chutney, and spice.',
    image: IMG_SNACK,
    isHot: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'snd-4',
    name: 'Paneer Sandwich',
    category: 'Snacks & Sandwiches',
    price: 50,
    description: 'Grilled sandwich stuffed with seasoned soft paneer cubes, fresh veggies, and house spread.',
    image: IMG_SNACK,
    isHot: true,
    isSignature: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'snd-5',
    name: 'Cheese Sandwich',
    category: 'Snacks & Sandwiches',
    price: 50,
    description: 'Crisp golden toast generously filled with melted cheese and mild herb seasoning.',
    isHot: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'snd-6',
    name: 'Cheese Paneer Sandwich',
    category: 'Snacks & Sandwiches',
    price: 60,
    description: 'Hearty grilled combo of spiced cottage cheese and melted cheese on buttered bread.',
    isHot: true,
    isSignature: true,
    isVeg: true,
    available: true,
  },

  // Momos
  {
    id: 'mom-1',
    name: 'Veg. Momos Steamed (5 pcs)',
    category: 'Momos',
    price: 90,
    description: 'Soft steamed dumplings packed with finely chopped vegetables and served with red chili dip.',
    isHot: true,
    isSignature: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'mom-2',
    name: 'Veg. Momos Fried (5 pcs)',
    category: 'Momos',
    price: 100,
    description: 'Crispy golden fried vegetable momos tossed light and paired with spicy garlic chutney.',
    isHot: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'mom-3',
    name: 'Corn-Cheese Momos Steamed (5 pcs)',
    category: 'Momos',
    price: 100,
    description: 'Delicate steamed momos filled with sweet corn kernels and creamy melted cheese.',
    isHot: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'mom-4',
    name: 'Corn-Cheese Momos Fried (5 pcs)',
    category: 'Momos',
    price: 100,
    description: 'Crunchy golden momos oozing with sweet corn and cheese, served piping hot.',
    isHot: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'mom-5',
    name: 'Chicken Momos Steamed (5 pcs)',
    category: 'Momos',
    price: 100,
    description: 'Juicy minced chicken momos steamed tender with ginger, garlic, and spring onions.',
    isHot: true,
    isVeg: false,
    available: true,
  },
  {
    id: 'mom-6',
    name: 'Chicken Momos Fried (5 pcs)',
    category: 'Momos',
    price: 100,
    description: 'Crispy fried chicken dumplings served hot with house spicy momo chutney.',
    isHot: true,
    isVeg: false,
    available: true,
  },

  // Traditional Snacks
  {
    id: 'trd-1',
    name: 'Sweet Kuzhi Paniyaram (5 pcs)',
    category: 'Traditional Snacks',
    price: 50,
    description: 'Soft jaggery-sweetened rice and lentil paniyarams cooked golden in a traditional mold.',
    isHot: true,
    isSignature: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'trd-2',
    name: 'Kara Kuzhi Paniyaram (5 pcs)',
    category: 'Traditional Snacks',
    price: 50,
    description: 'Savory South Indian paniyarams tempered with mustard, onions, curry leaves, and chili.',
    isHot: true,
    isSignature: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'trd-3',
    name: 'Sweet Corn (1 cup)',
    category: 'Traditional Snacks',
    price: 30,
    description: 'Warm steamed sweet corn tossed lightly with butter, pepper, lime, and salt.',
    isHot: true,
    isVeg: true,
    available: true,
  },

  // French Fries
  {
    id: 'fry-1',
    name: 'French Fries Classic Salt',
    category: 'French Fries',
    price: 90,
    description: 'Crisp golden potato fries dusted with fine sea salt and served warm.',
    isHot: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'fry-2',
    name: 'French Fries Peri Peri',
    category: 'French Fries',
    price: 100,
    description: 'Crunchy golden fries tossed hot in zesty peri peri spice blend.',
    isHot: true,
    isSignature: true,
    isVeg: true,
    available: true,
  },

  // Nuggets
  {
    id: 'nug-1',
    name: 'Veg. Nuggets',
    category: 'Nuggets',
    price: 90,
    description: 'Crispy breadcrumb-coated vegetable nuggets served hot with tangy dip.',
    isHot: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'nug-2',
    name: 'Chicken Nuggets',
    category: 'Nuggets',
    price: 90,
    description: 'Tender bite-sized chicken nuggets fried crisp and golden to order.',
    isHot: true,
    isVeg: false,
    available: true,
  },

  // Soups
  {
    id: 'sup-1',
    name: 'Veg. Soup',
    category: 'Soups',
    price: 40,
    description: 'Comforting hot vegetable broth loaded with fresh finely diced veggies and cracked pepper.',
    isHot: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'sup-2',
    name: 'Muduvattukal Soup',
    category: 'Soups',
    price: 50,
    description: 'Traditional Tamil herbal root soup brewed warm with mild pepper, cumin, and aromatics.',
    isHot: true,
    isSignature: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'sup-3',
    name: 'Mushroom Soup',
    category: 'Soups',
    price: 40,
    description: 'Warm savory mushroom soup seasoned delicately with garlic, herbs, and black pepper.',
    isHot: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'sup-4',
    name: 'Vazhaithandhu Soup',
    category: 'Soups',
    price: 40,
    description: 'Light, wholesome banana stem soup spiced gently with ginger, pepper, and coriander.',
    isHot: true,
    isVeg: true,
    available: true,
  },

  // Fresh Juices (all 17 from menu card)
  {
    id: 'jui-1',
    name: 'Apple Juice',
    category: 'Fresh Juices',
    price: 60,
    description: 'Freshly pressed crisp red apples served chilled.',
    image: IMG_JUICE,
    isIced: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'jui-2',
    name: 'Nellikai Juice',
    category: 'Fresh Juices',
    price: 50,
    description: 'Tangy vitamin-C rich Indian gooseberry (amla) juice blended fresh.',
    isIced: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'jui-3',
    name: 'Sapota Juice',
    category: 'Fresh Juices',
    price: 60,
    description: 'Naturally sweet ripe chikoo blended smooth and served cold.',
    isIced: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'jui-4',
    name: 'Orange Juice',
    category: 'Fresh Juices',
    price: 60,
    description: 'Sweet juicy oranges squeezed fresh to order.',
    image: IMG_JUICE,
    isIced: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'jui-5',
    name: 'Carrot Juice',
    category: 'Fresh Juices',
    price: 60,
    description: 'Freshly extracted bright sweet carrot juice chilled cleanly.',
    isIced: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'jui-6',
    name: 'Mosambi Juice',
    category: 'Fresh Juices',
    price: 60,
    description: 'Refreshing sweet lime juice pressed cold with zero bitterness.',
    isIced: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'jui-7',
    name: 'Beetroot Juice',
    category: 'Fresh Juices',
    price: 60,
    description: 'Earthy garden beetroot pressed fresh with a subtle hint of lime.',
    isIced: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'jui-8',
    name: 'Grape Juice',
    category: 'Fresh Juices',
    price: 60,
    description: 'Chilled black grape juice bursting with natural sweetness.',
    isIced: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'jui-9',
    name: 'ABC Juice',
    category: 'Fresh Juices',
    price: 60,
    description: 'Classic energizing blend of fresh Apple, Beetroot, and Carrot.',
    isIced: true,
    isSignature: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'jui-10',
    name: 'Watermelon Juice',
    category: 'Fresh Juices',
    price: 60,
    description: 'Cool freshly pressed ruby watermelon to beat the heat.',
    image: IMG_JUICE,
    isIced: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'jui-11',
    name: 'Red Banana Juice',
    category: 'Fresh Juices',
    price: 60,
    description: 'Rich, creamy juice made from ripe Tamil Nadu red bananas.',
    isIced: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'jui-12',
    name: 'Red Banana Juice Nuts',
    category: 'Fresh Juices',
    price: 80,
    description: 'Red banana blend enriched with roasted almonds, cashews, and dates.',
    isIced: true,
    isSignature: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'jui-13',
    name: 'Aathi Juice',
    category: 'Fresh Juices',
    price: 60,
    description: 'Wholesome ripe fig (aththi pazham) juice packed with natural richness.',
    isIced: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'jui-14',
    name: 'Pineapple Juice',
    category: 'Fresh Juices',
    price: 60,
    description: 'Sweet and tangy golden pineapple pressed fresh and served chilled.',
    isIced: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'jui-15',
    name: 'Pomegranate Juice',
    category: 'Fresh Juices',
    price: 60,
    description: 'Antioxidant-rich ruby pomegranate seeds pressed fresh to order.',
    isIced: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'jui-16',
    name: 'Avocado Juice',
    category: 'Fresh Juices',
    price: 80,
    description: 'Thick, velvety ripe butterfruit blended smoothly with chilled milk.',
    isIced: true,
    isSignature: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'jui-17',
    name: 'Lime Juice (Sweet/Salt)',
    category: 'Fresh Juices',
    price: 50,
    description: 'Refreshing freshly squeezed lime cooler prepared sweet, salted, or mixed.',
    isIced: true,
    isVeg: true,
    available: true,
  },

  // Milkshakes (kept alongside the menu card)
  {
    id: 'shk-1',
    name: 'Belgian Dark Choco Shake',
    category: 'Milkshakes',
    price: 120,
    description: 'Rich dark chocolate blended thick with chilled milk and cocoa shavings.',
    image: IMG_MILKSHAKE,
    isIced: true,
    isSignature: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'shk-2',
    name: 'Fresh Strawberry Cream',
    category: 'Milkshakes',
    price: 110,
    description: 'Ripe strawberries spun cold with creamy milk and natural fruit sweetness.',
    image: IMG_MILKSHAKE,
    isIced: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'shk-3',
    name: 'Almond Date Shake',
    category: 'Milkshakes',
    price: 130,
    description: 'Soaked almonds, dates, and chilled milk blended smooth for lasting energy.',
    isIced: true,
    isVeg: true,
    available: true,
  },
  {
    id: 'shk-4',
    name: 'Oreo Thickshake',
    category: 'Milkshakes',
    price: 110,
    description: 'Crushed dark cocoa cookies blended thick with chilled vanilla milk.',
    isIced: true,
    isVeg: true,
    available: true,
  },
];

export function buildSampleBills(now: Date = new Date()): Bill[] {
  const specs: {
    daysAgo: number;
    hour: number;
    min: number;
    orderType: Bill['orderType'];
    paymentMode: Bill['paymentMode'];
    parcelCharge?: number;
    items: { itemId: string; name: string; category: MenuItem['category']; price: number; qty: number }[];
  }[] = [
    {
      daysAgo: 0, hour: 10, min: 45, orderType: 'Dine-In', paymentMode: 'UPI',
      items: [
        { itemId: 'snd-4', name: 'Paneer Sandwich', category: 'Snacks & Sandwiches', price: 50, qty: 2 },
        { itemId: 'jui-9', name: 'ABC Juice', category: 'Fresh Juices', price: 60, qty: 2 },
      ],
    },
    {
      daysAgo: 0, hour: 12, min: 20, orderType: 'Takeaway', paymentMode: 'Cash', parcelCharge: 5,
      items: [
        { itemId: 'mom-1', name: 'Veg. Momos Steamed (5 pcs)', category: 'Momos', price: 90, qty: 1 },
        { itemId: 'jui-10', name: 'Watermelon Juice', category: 'Fresh Juices', price: 60, qty: 2 },
      ],
    },
    {
      daysAgo: 0, hour: 14, min: 10, orderType: 'Swiggy', paymentMode: 'UPI',
      items: [
        { itemId: 'fry-2', name: 'French Fries Peri Peri', category: 'French Fries', price: 100, qty: 2 },
        { itemId: 'shk-1', name: 'Belgian Dark Choco Shake', category: 'Milkshakes', price: 120, qty: 1 },
      ],
    },
    {
      daysAgo: 0, hour: 16, min: 35, orderType: 'Zomato', paymentMode: 'UPI',
      items: [
        { itemId: 'mom-6', name: 'Chicken Momos Fried (5 pcs)', category: 'Momos', price: 100, qty: 2 },
        { itemId: 'sup-2', name: 'Muduvattukal Soup', category: 'Soups', price: 50, qty: 2 },
      ],
    },
    {
      daysAgo: 0, hour: 18, min: 15, orderType: 'Dine-In', paymentMode: 'Cash',
      items: [
        { itemId: 'trd-1', name: 'Sweet Kuzhi Paniyaram (5 pcs)', category: 'Traditional Snacks', price: 50, qty: 2 },
        { itemId: 'trd-2', name: 'Kara Kuzhi Paniyaram (5 pcs)', category: 'Traditional Snacks', price: 50, qty: 1 },
        { itemId: 'jui-16', name: 'Avocado Juice', category: 'Fresh Juices', price: 80, qty: 1 },
      ],
    },
    {
      daysAgo: 1, hour: 11, min: 30, orderType: 'Dine-In', paymentMode: 'UPI',
      items: [
        { itemId: 'snd-6', name: 'Cheese Paneer Sandwich', category: 'Snacks & Sandwiches', price: 60, qty: 3 },
        { itemId: 'jui-12', name: 'Red Banana Juice Nuts', category: 'Fresh Juices', price: 80, qty: 2 },
      ],
    },
    {
      daysAgo: 1, hour: 17, min: 40, orderType: 'Swiggy', paymentMode: 'UPI',
      items: [
        { itemId: 'nug-2', name: 'Chicken Nuggets', category: 'Nuggets', price: 90, qty: 2 },
        { itemId: 'shk-4', name: 'Oreo Thickshake', category: 'Milkshakes', price: 110, qty: 2 },
      ],
    },
    {
      daysAgo: 2, hour: 15, min: 45, orderType: 'Takeaway', paymentMode: 'Cash', parcelCharge: 5,
      items: [
        { itemId: 'snd-2', name: 'Cheese Bread Omelet', category: 'Snacks & Sandwiches', price: 60, qty: 3 },
        { itemId: 'jui-4', name: 'Orange Juice', category: 'Fresh Juices', price: 60, qty: 3 },
      ],
    },
    {
      daysAgo: 3, hour: 18, min: 10, orderType: 'Dine-In', paymentMode: 'UPI',
      items: [
        { itemId: 'mom-3', name: 'Corn-Cheese Momos Steamed (5 pcs)', category: 'Momos', price: 100, qty: 2 },
        { itemId: 'trd-3', name: 'Sweet Corn (1 cup)', category: 'Traditional Snacks', price: 30, qty: 3 },
      ],
    },
    {
      daysAgo: 4, hour: 13, min: 20, orderType: 'Zomato', paymentMode: 'UPI',
      items: [
        { itemId: 'sup-4', name: 'Vazhaithandhu Soup', category: 'Soups', price: 40, qty: 2 },
        { itemId: 'fry-1', name: 'French Fries Classic Salt', category: 'French Fries', price: 90, qty: 2 },
      ],
    },
    {
      daysAgo: 5, hour: 19, min: 5, orderType: 'Dine-In', paymentMode: 'Card',
      items: [
        { itemId: 'nug-1', name: 'Veg. Nuggets', category: 'Nuggets', price: 90, qty: 2 },
        { itemId: 'jui-15', name: 'Pomegranate Juice', category: 'Fresh Juices', price: 60, qty: 2 },
      ],
    },
    {
      daysAgo: 6, hour: 16, min: 50, orderType: 'Takeaway', paymentMode: 'UPI', parcelCharge: 5,
      items: [
        { itemId: 'jui-17', name: 'Lime Juice (Sweet/Salt)', category: 'Fresh Juices', price: 50, qty: 4 },
        { itemId: 'snd-1', name: 'Bread Omelet', category: 'Snacks & Sandwiches', price: 50, qty: 3 },
      ],
    },
  ];

  const dayCounters = new Map<string, number>();

  return specs.map((spec, idx) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() - spec.daysAgo);
    dt.setHours(spec.hour, spec.min, 0, 0);
    const dateKey = formatDateKey(dt);
    const token = (dayCounters.get(dateKey) || 0) + 1;
    dayCounters.set(dateKey, token);
    const subtotal = spec.items.reduce((s, i) => s + i.price * i.qty, 0);
    const parcelCharge = spec.parcelCharge || 0;

    return {
      id: `sample-bill-${idx + 1}`,
      billNumber: `IH-${dateKey.replace(/-/g, '')}-${String(token).padStart(3, '0')}`,
      tokenNumber: token,
      createdAt: dt.toISOString(),
      dateKey,
      items: spec.items,
      subtotal,
      discountType: 'flat',
      discountValue: 0,
      discountAmount: 0,
      taxPercent: 0,
      taxAmount: 0,
      parcelCharge,
      total: subtotal + parcelCharge,
      orderType: spec.orderType,
      paymentMode: spec.paymentMode,
      status: 'paid',
      isSample: true,
    };
  });
}

export function buildSampleExpenses(now: Date = new Date()): Expense[] {
  const entries: { daysAgo: number; title: string; category: Expense['category']; amount: number; mode: Expense['paymentMode'] }[] = [
    { daysAgo: 0, title: 'Seasonal Fruits Crate', category: 'Fresh Fruits & Veg', amount: 1120, mode: 'UPI' },
    { daysAgo: 0, title: 'Bread, Paneer & Cheese', category: 'Snacks & Groceries', amount: 740, mode: 'Cash' },
    { daysAgo: 1, title: 'Farm Milk (15L)', category: 'Milk & Dairy', amount: 975, mode: 'Cash' },
    { daysAgo: 2, title: 'Parcel Boxes & Cups', category: 'Cups & Packaging', amount: 580, mode: 'Cash' },
    { daysAgo: 3, title: 'Momos & Fries Stock', category: 'Snacks & Groceries', amount: 890, mode: 'UPI' },
    { daysAgo: 5, title: 'Gas & Kitchen Cleaning', category: 'Maintenance', amount: 450, mode: 'Cash' },
  ];

  return entries.map((e, idx) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() - e.daysAgo);
    dt.setHours(10, 0, 0, 0);
    return {
      id: `sample-exp-${idx + 1}`,
      title: e.title,
      category: e.category,
      amount: e.amount,
      dateKey: formatDateKey(dt),
      createdAt: dt.toISOString(),
      paymentMode: e.mode,
      isSample: true,
    };
  });
}

export const SAMPLE_PREORDERS: PreOrder[] = [
  {
    id: 'bk-1',
    referenceCode: 'BK-401',
    customerName: 'Karthik Sundaram',
    phone: '+91 98409 32110',
    occasion: 'Office Team Event',
    eventDate: formatDateKey(new Date(Date.now() + 3 * 86400000)),
    guestCount: 35,
    itemsSummary: '35x Paneer Sandwich, 20x Veg. Momos Steamed, 35x ABC Juice & Watermelon Juice',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    status: 'confirmed',
  },
];
