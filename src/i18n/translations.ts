export type LangCode = 'en' | 'om' | 'am' | 'ar';

export const LANG_STORAGE_KEY = 'mebaset_lang_v1';

export interface LanguageOption {
  code: LangCode;
  shortLabel: string;
  label: string;
  dir: 'ltr' | 'rtl';
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', shortLabel: 'EN', label: 'English', dir: 'ltr' },
  { code: 'om', shortLabel: 'OM', label: 'Afaan Oromoo', dir: 'ltr' },
  { code: 'am', shortLabel: 'አማ', label: 'አማርኛ', dir: 'ltr' },
  { code: 'ar', shortLabel: 'عربي', label: 'العربية', dir: 'rtl' },
];

export interface TranslationStrings {
  searchPlaceholder: string;
  searchButton: string;
  quoteBag: string;
  admin: string;
  myOrders: string;
  signIn: string;
  signOut: string;
  navCatalog: string;
  navReel: string;
  navViewer: string;
  navServices: string;
  navContact: string;
  allCategories: string;
  open3dViewer: string;
  heroEyebrow: string;
  heroHeadline: string;
  shopItems: (count: number) => string;
  welcomeTo: string;
  welcomeSubtitle: string;
  repairVideoLabel: string;
  workshopService: string;
  repairSpotlightTitle: string;
  repairSpotlightDesc: string;
  watchVideoBook: string;
  directOrderDesk: string;
  bundleCardTitle: string;
  bundleCardDesc: string;
  chatTelegram: string;
  watchMotionReel: string;
  moreToExplore: string;
  itemsShown: (shown: number, total: number) => string;
  reset: string;
  sortBy: string;
  sortFeatured: string;
  sortNameAsc: string;
  sortPriceAsc: string;
  sortPriceDesc: string;
  sortCategory: string;
  noResultsTitle: string;
  noResultsDesc: string;
  showAllItems: string;
  addToBag: string;
  inBag: (qty: number) => string;
  quickView: string;
  viewIn3d: string;
  outOfStock: string;
  servicesEyebrow: string;
  servicesHeading: string;
  servicesSub: string;
  bookService: string;
  reelEyebrow: string;
  reelHeading: string;
  reelSub: string;
  viewerEyebrow: string;
  viewerHeading: string;
  viewerSub: string;
  contactEyebrow: string;
  contactHeading: string;
  contactSub: string;
  storeLocation: string;
  openingHours: string;
  directTelegram: string;
  inquiryTitle: string;
  inquirySub: string;
  fullName: string;
  phoneOrTelegram: string;
  topic: string;
  message: string;
  prepareInquiry: string;
  openTelegram: string;
  cartTitle: string;
  checkoutTitle: string;
  emptyCartTitle: string;
  emptyCartDesc: string;
  browseCatalog: string;
  subtotal: string;
  deliveryFee: string;
  freePickup: string;
  total: string;
  proceedCheckout: string;
  sendViaTelegram: string;
  backToCart: string;
  deliveryMethod: string;
  storePickup: string;
  localDelivery: string;
  deliveryAddress: string;
  paymentMethod: string;
  telebirr: string;
  cbeBirr: string;
  bankTransfer: string;
  cashOnDelivery: string;
  paymentRefLabel: string;
  paymentRefPlaceholder: string;
  paymentScreenshotLabel: string;
  paymentScreenshotHint: string;
  paymentScreenshotUpload: string;
  paymentScreenshotChange: string;
  paymentScreenshotRemove: string;
  paymentScreenshotAttached: string;
  placeOrderOnline: string;
  orderSuccessTitle: string;
  orderSuccessDesc: string;
  signInToTrack: string;
  catLabels: {
    all: string;
    computers: string;
    printers: string;
    bags: string;
    'stands-hubs': string;
    'storage-network': string;
    services: string;
  };
  orderStatus: {
    pending_payment: string;
    confirmed: string;
    preparing: string;
    ready: string;
    completed: string;
    cancelled: string;
  };
}

export const TRANSLATIONS: Record<LangCode, TranslationStrings> = {
  en: {
    searchPlaceholder: 'Search laptops, monitors, printers, SSD, repair...',
    searchButton: 'Search',
    quoteBag: 'Cart',
    admin: 'Admin',
    myOrders: 'Orders',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    navCatalog: 'Catalog',
    navReel: 'Motion Reel',
    navViewer: '3D Viewer',
    navServices: 'Services',
    navContact: 'Contact',
    allCategories: 'All Categories',
    open3dViewer: 'Open 360° 3D Viewer',
    heroEyebrow: 'Bale Robe, Ethiopia · In-Store & Online Orders',
    heroHeadline: 'Your Trusted Tech Hub in Bale Robe',
    shopItems: (count) => `Shop ${count} Items`,
    welcomeTo: 'Welcome to',
    welcomeSubtitle: 'Laptops · Monitors · Printers · Software · Repair',
    repairVideoLabel: 'Repair Video',
    workshopService: 'Workshop Service',
    repairSpotlightTitle: 'Screen & Motherboard Repair',
    repairSpotlightDesc: 'Same-day diagnostics, LCD screen swaps, hinges, and logic board repairs.',
    watchVideoBook: 'Watch video & book',
    directOrderDesk: 'Online Checkout & Desk',
    bundleCardTitle: 'Buy Online · Pay Your Way',
    bundleCardDesc: 'Order with Telebirr, CBE Birr, bank transfer, cash on delivery, or Telegram.',
    chatTelegram: 'Chat on Telegram',
    watchMotionReel: 'Watch 3D Motion Reel',
    moreToExplore: 'More to explore',
    itemsShown: (shown, total) => `${shown} of ${total} items shown`,
    reset: 'Reset',
    sortBy: 'Sort by',
    sortFeatured: 'Featured',
    sortNameAsc: 'Name A–Z',
    sortPriceAsc: 'Price: Low to High',
    sortPriceDesc: 'Price: High to Low',
    sortCategory: 'Category',
    noResultsTitle: 'No matching items found',
    noResultsDesc: 'Try clearing your search term or switching back to all items.',
    showAllItems: 'Show All Items',
    addToBag: 'Add',
    inBag: (qty) => `In Cart (${qty})`,
    quickView: 'Quick View',
    viewIn3d: 'View in 3D',
    outOfStock: 'Out of Stock',
    servicesEyebrow: 'Workshop & Bench Support',
    servicesHeading: 'Repair, Upgrades & Software Services',
    servicesSub: 'Transparent diagnostics, genuine replacement parts, and full software deployment at Gebeya Maikel.',
    bookService: 'Book this service',
    reelEyebrow: 'Interactive 3D Product Reels',
    reelHeading: 'Watch every category in motion',
    reelSub: 'Real store stock staged with 3D sweeps and repair video playback. Add items straight to your cart.',
    viewerEyebrow: 'Interactive 360° Stage',
    viewerHeading: 'Inspect every angle in our 3D viewer',
    viewerSub: 'Drag to rotate, scroll to zoom, and inspect laptops, printers, routers, and NVMe SSD hardware.',
    contactEyebrow: 'Visit or Message Us',
    contactHeading: 'Find us at Gebeya Maikel',
    contactSub: 'Test laptops in person, confirm live ETB pricing, or drop off a device for repair.',
    storeLocation: 'Store Location',
    openingHours: 'Opening Hours',
    directTelegram: 'Direct Telegram',
    inquiryTitle: 'Send a quick inquiry',
    inquirySub: 'Prepare your request below and forward it straight to our Telegram desk.',
    fullName: 'Full Name',
    phoneOrTelegram: 'Phone / Telegram',
    topic: 'Topic',
    message: 'Message',
    prepareInquiry: 'Prepare Inquiry',
    openTelegram: 'Open Telegram',
    cartTitle: 'Shopping Cart',
    checkoutTitle: 'Checkout & Payment',
    emptyCartTitle: 'Your cart is empty',
    emptyCartDesc: 'Add laptops, monitors, accessories, or services to buy online or request a quote.',
    browseCatalog: 'Browse Catalog',
    subtotal: 'Subtotal',
    deliveryFee: 'Delivery',
    freePickup: 'Free (Pickup)',
    total: 'Total',
    proceedCheckout: 'Proceed to Checkout',
    sendViaTelegram: 'Order on Telegram',
    backToCart: 'Back to Cart',
    deliveryMethod: 'Delivery Method',
    storePickup: 'Store Pickup (Gebeya Maikel · Free)',
    localDelivery: 'Bale Robe Delivery',
    deliveryAddress: 'Delivery address / landmark',
    paymentMethod: 'Payment Method',
    telebirr: 'Telebirr',
    cbeBirr: 'CBE Birr / Bank',
    bankTransfer: 'Other Bank Transfer',
    cashOnDelivery: 'Cash on Delivery / Pickup',
    paymentRefLabel: 'Transaction / Reference ID (optional)',
    paymentRefPlaceholder: 'e.g. TXN123456789',
    paymentScreenshotLabel: 'Payment Screenshot (optional)',
    paymentScreenshotHint: 'Upload Telebirr, CBE Birr, or bank receipt (JPG, PNG, WebP)',
    paymentScreenshotUpload: 'Upload Payment Screenshot',
    paymentScreenshotChange: 'Change Image',
    paymentScreenshotRemove: 'Remove',
    paymentScreenshotAttached: 'Screenshot attached',
    placeOrderOnline: 'Place Online Order',
    orderSuccessTitle: 'Order Placed Successfully',
    orderSuccessDesc: 'Your order code is saved. Keep it ready for payment confirmation and pickup or delivery.',
    signInToTrack: 'Sign in with Google to save & track your order online',
    catLabels: {
      all: 'All Items',
      computers: 'Laptops & Desktops',
      printers: 'Printers & Office',
      bags: 'Bags & Sleeves',
      'stands-hubs': 'Stands & Hubs',
      'storage-network': 'Storage, Network & Power',
      services: 'Repair & Software',
    },
    orderStatus: {
      pending_payment: 'Pending Payment',
      confirmed: 'Confirmed',
      preparing: 'Preparing',
      ready: 'Ready for Pickup',
      completed: 'Completed',
      cancelled: 'Cancelled',
    },
  },
  om: {
    searchPlaceholder: 'Laaptooppii, moniitara, priintara, SSD, suphaa barbaadi...',
    searchButton: 'Barbaadi',
    quoteBag: 'Qalqalloo',
    admin: 'Bulchaa',
    myOrders: 'Ajaja',
    signIn: 'Seeni',
    signOut: 'Ba’i',
    navCatalog: 'Meeshaalee',
    navReel: 'Viidiyoo 3D',
    navViewer: 'Mul’istuu 3D',
    navServices: 'Tajaajila',
    navContact: 'Nu Quunnamaa',
    allCategories: 'Ramaddiiwwan Hunda',
    open3dViewer: 'Mul’istuu 3D 360° Bani',
    heroEyebrow: 'Baalee Roobee, Itoophiyaa · Suuqii fi Toora Interneetii',
    heroHeadline: 'Wiirtuu Teeknooloojii Amanamaa Baalee Roobee',
    shopItems: (count) => `Meeshaalee ${count} Biti`,
    welcomeTo: 'Baga Nagaan Dhuftan',
    welcomeSubtitle: 'Laaptooppii · Moniitara · Priintara · Sooftiweerii · Suphaa',
    repairVideoLabel: 'Viidiyoo Suphaa',
    workshopService: 'Tajaajila Suphaa',
    repairSpotlightTitle: 'Suphaa Iskiriinii fi Maazarboordii',
    repairSpotlightDesc: 'Qorannoo guyyaa tokkoo, jijjiirraa iskiriinii LCD, fi suphaa boordii.',
    watchVideoBook: 'Viidiyoo ilaali & qabadhu',
    directOrderDesk: 'Bittaa Toora Interneetii',
    bundleCardTitle: 'Tooraan Biti · Akka Mijatuun Kaffali',
    bundleCardDesc: 'Telebirr, CBE Birr, dabarsa baankii, ykn yeroo fuutu kaffali.',
    chatTelegram: 'Telegram irratti haasa’i',
    watchMotionReel: 'Viidiyoo 3D Ilaali',
    moreToExplore: 'Meeshaalee biroo ilaali',
    itemsShown: (shown, total) => `${total} keessaa ${shown} mul’ata`,
    reset: 'Haaromsi',
    sortBy: 'Tartiiba',
    sortFeatured: 'Filatamoo',
    sortNameAsc: 'Maqaa A–Z',
    sortPriceAsc: 'Gatii: Xiqqaa gara Guddaa',
    sortPriceDesc: 'Gatii: Guddaa gara Xiqqaa',
    sortCategory: 'Ramaddii',
    noResultsTitle: 'Meeshaan barbaadamu hin argamne',
    noResultsDesc: 'Jecha barbaacha kee qulqulleessi ykn ramaddii hunda filadhu.',
    showAllItems: 'Hunda Agarsiisi',
    addToBag: 'Dabali',
    inBag: (qty) => `Qalqalloo (${qty})`,
    quickView: 'Ilaalcha Ariifataa',
    viewIn3d: '3D keessatti ilaali',
    outOfStock: 'Dhumee jira',
    servicesEyebrow: 'Deeggarsa Teeknikaa fi Suphaa',
    servicesHeading: 'Suphaa, Fooyya’iinsa & Sooftiweerii',
    servicesSub: 'Qorannoo ifa ta’e, qaamolee qulqullina qaban, fi fe’umsa sooftiweerii guutuu Gebeya Maikel.',
    bookService: 'Tajaajila kana qabadhu',
    reelEyebrow: 'Viidiyoo Meeshaalee 3D',
    reelHeading: 'Ramaddii hunda sochii keessatti ilaali',
    reelSub: 'Suuraa dhugaa meeshaalee fi viidiyoo suphaa waliin.',
    viewerEyebrow: 'Waltajjii 360° 3D',
    viewerHeading: 'Kallattii hundaan 3D keessatti qoradhu',
    viewerSub: 'Harkisiitii naannessi, guddifadhu, laaptooppii fi priintara qoradhu.',
    contactEyebrow: 'Nu Daawwadhaa ykn Ergaa Ergaa',
    contactHeading: 'Gebeya Maikel nu argattu',
    contactSub: 'Laaptooppii qaamaan yaali, gatii ETB ammaa mirkaneeffadhu.',
    storeLocation: 'Teessoo Suuqii',
    openingHours: 'Sa’aatii Hojii',
    directTelegram: 'Telegram Kallattii',
    inquiryTitle: 'Gaaffii ariifataa ergi',
    inquirySub: 'Gaaffii kee qopheessii kallattiin gara Telegram keenyaatti ergi.',
    fullName: 'Maqaa Guutuu',
    phoneOrTelegram: 'Bilbila / Telegram',
    topic: 'Mata Duree',
    message: 'Ergaa',
    prepareInquiry: 'Gaaffii Qopheessi',
    openTelegram: 'Telegram Bani',
    cartTitle: 'Qalqalloo Bittaa',
    checkoutTitle: 'Kaffaltii fi Xumura Ajajaa',
    emptyCartTitle: 'Qalqalloon kee duwwaadha',
    emptyCartDesc: 'Laaptooppii, moniitara, ykn tajaajila dabaliitii ajajadhu.',
    browseCatalog: 'Meeshaalee Ilaali',
    subtotal: 'Ida’ama Xiqqaa',
    deliveryFee: 'Geejjiba',
    freePickup: 'Bilisa (Suuqii)',
    total: 'Ida’ama Waliigalaa',
    proceedCheckout: 'Gara Kaffaltiitti Darbi',
    sendViaTelegram: 'Telegram irratti ajaji',
    backToCart: 'Gara Qalqallootti Deebi’i',
    deliveryMethod: 'Akkaataa Fudhannaa',
    storePickup: 'Suuqii keessaa fudhu (Bilisa)',
    localDelivery: 'Baalee Roobee keessatti geejjiba',
    deliveryAddress: 'Teessoo / mallattoo naannoo',
    paymentMethod: 'Mala Kaffaltii',
    telebirr: 'Telebirr',
    cbeBirr: 'CBE Birr / Baankii',
    bankTransfer: 'Dabarsa Baankii Biroo',
    cashOnDelivery: 'Yeroo Fuutu Kaffali (Cash)',
    paymentRefLabel: 'Lakkoofsa Ragaalee Kaffaltii (filannoo)',
    paymentRefPlaceholder: 'Fak. TXN123456789',
    paymentScreenshotLabel: 'Suuraa Ragaalee Kaffaltii (filannoo)',
    paymentScreenshotHint: 'Iskiriinshootii Telebirr, CBE Birr ykn baankii fe’i (JPG, PNG, WebP)',
    paymentScreenshotUpload: 'Suuraa Kaffaltii Fe’i',
    paymentScreenshotChange: 'Suuraa Jijjiiri',
    paymentScreenshotRemove: 'Haqi',
    paymentScreenshotAttached: 'Suuraan kaffaltii fe’ameera',
    placeOrderOnline: 'Ajaja Online Mirkanneessi',
    orderSuccessTitle: 'Ajajni Milkaa’inaan Galmaa’eera',
    orderSuccessDesc: 'Koodii ajajaa kee olkaa’i. Kaffaltii fi fudhannaa mirkaneessuuf gargaara.',
    signInToTrack: 'Ajaja kee toora irratti hordofuuf Google’n seeni',
    catLabels: {
      all: 'Hunda',
      computers: 'Laaptooppii & Desktooppii',
      printers: 'Priintara & Biiroo',
      bags: 'Boorsaa & Uffata',
      'stands-hubs': 'Standii & USB Hub',
      'storage-network': 'Kuusaa, Neetwoorkii & Humna',
      services: 'Suphaa & Sooftiweerii',
    },
    orderStatus: {
      pending_payment: 'Kaffaltii Eegaa',
      confirmed: 'Mirkanaa’eera',
      preparing: 'Qophaa’aa jira',
      ready: 'Fudhachuuf Qophii',
      completed: 'Xumurameera',
      cancelled: 'Haqameera',
    },
  },
  am: {
    searchPlaceholder: 'ላፕቶፕ፣ ሞኒተር፣ ፕሪንተር፣ SSD፣ ጥገና ፈልግ...',
    searchButton: 'ፈልግ',
    quoteBag: 'ጋሪ',
    admin: 'አስተዳዳሪ',
    myOrders: 'ትዕዛዞች',
    signIn: 'ግባ',
    signOut: 'ውጣ',
    navCatalog: 'ምርቶች',
    navReel: '3D ቪዲዮ',
    navViewer: '3D እይታ',
    navServices: 'አገልግሎት',
    navContact: 'አግኙን',
    allCategories: 'ሁሉም ምድቦች',
    open3dViewer: '360° 3D እይታ ክፈት',
    heroEyebrow: 'ባሌ ሮቤ፣ ኢትዮጵያ · በሱቅ እና በኦንላይን',
    heroHeadline: 'የእርስዎ ታማኝ የቴክኖሎጂ ማዕከል በባሌ ሮቤ',
    shopItems: (count) => `${count} ምርቶችን ይግዙ`,
    welcomeTo: 'እንኳን ደህና መጡ ወደ',
    welcomeSubtitle: 'ላፕቶፕ · ሞኒተር · ፕሪንተር · ሶፍትዌር · ጥገና',
    repairVideoLabel: 'የጥገና ቪዲዮ',
    workshopService: 'የጥገና አገልግሎት',
    repairSpotlightTitle: 'የስክሪን እና ማዘርቦርድ ጥገና',
    repairSpotlightDesc: 'የእለት ምርመራ፣ የLCD ስክሪን ቅያሬ እና የቦርድ ጥገና።',
    watchVideoBook: 'ቪዲዮውን ይመልከቱ',
    directOrderDesk: 'ኦንላይን ግዢ እና ክፍያ',
    bundleCardTitle: 'በኦንላይን ይግዙ · በቀላሉ ይክፈሉ',
    bundleCardDesc: 'በቴሌብር፣ CBE ብር፣ የባንክ ዝውውር ወይም ሲረከቡ በጥሬ ገንዘብ ይክፈሉ።',
    chatTelegram: 'በቴሌግራም ያውሩ',
    watchMotionReel: '3D ቪዲዮ ይመልከቱ',
    moreToExplore: 'ተጨማሪ ምርቶች',
    itemsShown: (shown, total) => `ከ${total} ውስጥ ${shown} ታይቷል`,
    reset: 'አጽዳ',
    sortBy: 'አስተካክል',
    sortFeatured: 'ተመራጭ',
    sortNameAsc: 'በስም (A–Z)',
    sortPriceAsc: 'ዋጋ፡ ከዝቅተኛ ወደ ከፍተኛ',
    sortPriceDesc: 'ዋጋ፡ ከከፍተኛ ወደ ዝቅተኛ',
    sortCategory: 'ምድብ',
    noResultsTitle: 'የሚመሳሰል ምርት አልተገኘም',
    noResultsDesc: 'የፍለጋ ቃልዎን ያጽዱ ወይም ሁሉንም ምርቶች ይምረጡ።',
    showAllItems: 'ሁሉንም አሳይ',
    addToBag: 'ጨምር',
    inBag: (qty) => `በጋሪ (${qty})`,
    quickView: 'በፍጥነት እይ',
    viewIn3d: 'በ3D እይ',
    outOfStock: 'አልቋል',
    servicesEyebrow: 'የጥገና እና ቴክኒክ ድጋፍ',
    servicesHeading: 'ጥገና፣ ማሻሻያ እና ሶፍትዌር አገልግሎቶች',
    servicesSub: 'ታማኝ ምርመራ፣ ኦርጅናል መለዋወጫዎች እና ሙሉ ሶፍትዌር ጭነት በገበያ ማዕከል።',
    bookService: 'ይህን አገልግሎት ይዘዙ',
    reelEyebrow: 'የ3D ምርት ቪዲዮዎች',
    reelHeading: 'ሁሉንም ምድቦች በእንቅስቃሴ ይመልከቱ',
    reelSub: 'የሱቁ ትክክለኛ ምርቶች እና የጥገና ቪዲዮዎች።',
    viewerEyebrow: '360° 3D ማሳያ',
    viewerHeading: 'ሁሉንም ማዕዘን በ3D ይመርምሩ',
    viewerSub: 'ያሽከርክሩ፣ ያጉሉ እና ላፕቶፖችን፣ ፕሪንተሮችንና ራውተሮችን ይመልከቱ።',
    contactEyebrow: 'ይጎብኙን ወይም ይጻፉልን',
    contactHeading: 'በገበያ ማዕከል ያግኙን',
    contactSub: 'ላፕቶፖችን በአካል ይሞክሩ፣ የወቅቱን የብር ዋጋ ያረጋግጡ።',
    storeLocation: 'የሱቅ አድራሻ',
    openingHours: 'የስራ ሰዓት',
    directTelegram: 'ቀጥታ ቴሌግራም',
    inquiryTitle: 'ፈጣን ጥያቄ ይላኩ',
    inquirySub: 'ጥያቄዎን ያዘጋጁና በቀጥታ ወደ ቴሌግራም ይላኩ።',
    fullName: 'ሙሉ ስም',
    phoneOrTelegram: 'ስልክ / ቴሌግራም',
    topic: 'ርዕስ',
    message: 'መልእክት',
    prepareInquiry: 'ጥያቄ አዘጋጅ',
    openTelegram: 'ቴሌግራም ክፈት',
    cartTitle: 'የግዢ ጋሪ',
    checkoutTitle: 'ክፍያ እና ትዕዛዝ ማጠናቀቂያ',
    emptyCartTitle: 'ጋሪዎ ባዶ ነው',
    emptyCartDesc: 'ላፕቶፖችን፣ ሞኒተሮችን ወይም አገልግሎቶችን በመጨመር በኦንላይን ይዘዙ።',
    browseCatalog: 'ምርቶችን ይመልከቱ',
    subtotal: 'ንዑስ ድምር',
    deliveryFee: 'ማድረሻ',
    freePickup: 'ነፃ (ከሱቅ)',
    total: 'ጠቅላላ ድምር',
    proceedCheckout: 'ወደ ክፍያ ይቀጥሉ',
    sendViaTelegram: 'በቴሌግራም ይዘዙ',
    backToCart: 'ወደ ጋሪ ተመለስ',
    deliveryMethod: 'የርክክብ መንገድ',
    storePickup: 'ከሱቅ መረከብ (ነፃ)',
    localDelivery: 'ባሌ ሮቤ ውስጥ ማድረስ',
    deliveryAddress: 'የማድረሻ አድራሻ / ምልክት',
    paymentMethod: 'የክፍያ መንገድ',
    telebirr: 'ቴሌብር (Telebirr)',
    cbeBirr: 'CBE ብር / ባንክ',
    bankTransfer: 'ሌላ ባንክ ዝውውር',
    cashOnDelivery: 'ሲረከቡ በጥሬ ገንዘብ',
    paymentRefLabel: 'የክፍያ ማረጋገጫ ቁጥር (አማራጭ)',
    paymentRefPlaceholder: 'ለምሳሌ TXN123456789',
    paymentScreenshotLabel: 'የክፍያ ስክሪንሾት (አማራጭ)',
    paymentScreenshotHint: 'የቴሌብር፣ CBE ብር ወይም ባንክ ደረሰኝ ምስል ይጫኑ (JPG, PNG, WebP)',
    paymentScreenshotUpload: 'የክፍያ ስክሪንሾት ጫን',
    paymentScreenshotChange: 'ምስል ቀይር',
    paymentScreenshotRemove: 'አስወግድ',
    paymentScreenshotAttached: 'ስክሪንሾት ተያይዟል',
    placeOrderOnline: 'ትዕዛዙን አጽድቅ',
    orderSuccessTitle: 'ትዕዛዝዎ በተሳካ ሁኔታ ተመዝግቧል',
    orderSuccessDesc: 'የትዕዛዝ ኮድዎን ይያዙ። ክፍያና ርክክብ ለማረጋገጥ ይጠቅማል።',
    signInToTrack: 'ትዕዛዝዎን በኦንላይን ለመከታተል በGoogle ይግቡ',
    catLabels: {
      all: 'ሁሉም',
      computers: 'ላፕቶፕ እና ዴስክቶፕ',
      printers: 'ፕሪንተር እና ቢሮ',
      bags: 'ቦርሳ እና መሸፈኛ',
      'stands-hubs': 'ስታንድ እና USB Hub',
      'storage-network': 'ማከማቻ፣ ኔትወርክ እና ኃይል',
      services: 'ጥገና እና ሶፍትዌር',
    },
    orderStatus: {
      pending_payment: 'ክፍያ በመጠባበቅ ላይ',
      confirmed: 'ተረጋግጧል',
      preparing: 'በዝግጅት ላይ',
      ready: 'ለመረከብ ዝግጁ',
      completed: 'ተጠናቋል',
      cancelled: 'ተሰርዟል',
    },
  },
  ar: {
    searchPlaceholder: 'ابحث عن لابتوب، شاشة، طابعة، SSD، صيانة...',
    searchButton: 'بحث',
    quoteBag: 'السلة',
    admin: 'لوحة التحكم',
    myOrders: 'طلباتي',
    signIn: 'تسجيل الدخول',
    signOut: 'خروج',
    navCatalog: 'المنتجات',
    navReel: 'عرض 3D',
    navViewer: 'عارض 3D',
    navServices: 'الخدمات',
    navContact: 'تواصل معنا',
    allCategories: 'جميع الفئات',
    open3dViewer: 'افتح العارض ثلاثي الأبعاد',
    heroEyebrow: 'بالي روبي، إثيوبيا · في المتجر وأونلاين',
    heroHeadline: 'وجهتك الموثوقة للتقنية في بالي روبي',
    shopItems: (count) => `تسوّق ${count} منتجاً`,
    welcomeTo: 'مرحباً بكم في',
    welcomeSubtitle: 'لابتوب · شاشات · طابعات · برمجيات · صيانة',
    repairVideoLabel: 'فيديو الصيانة',
    workshopService: 'خدمة الورشة',
    repairSpotlightTitle: 'صيانة الشاشة واللوحة الأم',
    repairSpotlightDesc: 'تشخيص فوري في نفس اليوم، تغيير شاشات LCD وإصلاح اللوحات.',
    watchVideoBook: 'شاهد الفيديو واحجز',
    directOrderDesk: 'شراء أونلاين ودفع سهل',
    bundleCardTitle: 'اشترِ أونلاين · ادفع بطريقتك',
    bundleCardDesc: 'ادفع عبر Telebirr أو CBE Birr أو التحويل البنكي أو عند الاستلام.',
    chatTelegram: 'تحدث عبر تيليجرام',
    watchMotionReel: 'شاهد عرض 3D المتحرك',
    moreToExplore: 'المزيد لاستكشافه',
    itemsShown: (shown, total) => `عرض ${shown} من ${total} منتج`,
    reset: 'إعادة ضبط',
    sortBy: 'ترتيب حسب',
    sortFeatured: 'المميزة',
    sortNameAsc: 'الاسم أ–ي',
    sortPriceAsc: 'السعر: من الأقل للأعلى',
    sortPriceDesc: 'السعر: من الأعلى للأقل',
    sortCategory: 'الفئة',
    noResultsTitle: 'لم يتم العثور على منتجات مطابقة',
    noResultsDesc: 'جرّب مسح البحث أو العودة لعرض جميع المنتجات.',
    showAllItems: 'عرض الكل',
    addToBag: 'أضف',
    inBag: (qty) => `بالسلة (${qty})`,
    quickView: 'عرض سريع',
    viewIn3d: 'عرض 3D',
    outOfStock: 'غير متوفر',
    servicesEyebrow: 'دعم الورشة والتقنية',
    servicesHeading: 'الصيانة والترقيات والحلول البرمجية',
    servicesSub: 'تشخيص شفاف، قطع غيار أصلية وتركيب برمجيات متكامل في سوق جبيا مايكل.',
    bookService: 'احجز هذه الخدمة',
    reelEyebrow: 'عروض المنتجات المتحركة',
    reelHeading: 'شاهد كل فئة بالحركة',
    reelSub: 'منتجات المتجر الحقيقية وفيديو الصيانة المباشر.',
    viewerEyebrow: 'منصة 360° ثلاثية الأبعاد',
    viewerHeading: 'استكشف كل زاوية في عارض 3D',
    viewerSub: 'اسحب للتدوير وكبّر لمعاينة اللابتوبات والطابعات وأجهزة الشبكة.',
    contactEyebrow: 'زورنا أو راسلنا',
    contactHeading: 'تجدنا في جبيا مايكل',
    contactSub: 'جرّب الأجهزة بنفسك وتحقق من أحدث الأسعار بالبر الإثيوبي.',
    storeLocation: 'موقع المتجر',
    openingHours: 'ساعات العمل',
    directTelegram: 'تيليجرام المباشر',
    inquiryTitle: 'أرسل استفساراً سريعاً',
    inquirySub: 'جهّز رسالتك وأرسلها مباشرة إلى مكتبنا على تيليجرام.',
    fullName: 'الاسم الكامل',
    phoneOrTelegram: 'الهاتف / تيليجرام',
    topic: 'الموضوع',
    message: 'الرسالة',
    prepareInquiry: 'تجهيز الاستفسار',
    openTelegram: 'افتح تيليجرام',
    cartTitle: 'سلة التسوق',
    checkoutTitle: 'إتمام الطلب والدفع',
    emptyCartTitle: 'سلتك فارغة',
    emptyCartDesc: 'أضف أجهزة أو ملحقات أو خدمات للشراء أونلاين أو طلب تسعيرة.',
    browseCatalog: 'تصفح المنتجات',
    subtotal: 'المجموع الفرعي',
    deliveryFee: 'التوصيل',
    freePickup: 'مجاني (استلام)',
    total: 'الإجمالي',
    proceedCheckout: 'متابعة للدفع',
    sendViaTelegram: 'اطلب عبر تيليجرام',
    backToCart: 'العودة للسلة',
    deliveryMethod: 'طريقة الاستلام',
    storePickup: 'استلام من المتجر (مجاني)',
    localDelivery: 'توصيل داخل بالي روبي',
    deliveryAddress: 'عنوان التوصيل / علامة مميزة',
    paymentMethod: 'طريقة الدفع',
    telebirr: 'Telebirr',
    cbeBirr: 'CBE Birr / البنك التجاري',
    bankTransfer: 'تحويل بنكي آخر',
    cashOnDelivery: 'الدفع عند الاستلام',
    paymentRefLabel: 'رقم مرجع التحويل (اختياري)',
    paymentRefPlaceholder: 'مثال: TXN123456789',
    paymentScreenshotLabel: 'لقطة شاشة إيصال الدفع (اختياري)',
    paymentScreenshotHint: 'ارفع إيصال Telebirr أو CBE Birr أو البنك (JPG, PNG, WebP)',
    paymentScreenshotUpload: 'رفع صورة الإيصال',
    paymentScreenshotChange: 'تغيير الصورة',
    paymentScreenshotRemove: 'إزالة',
    paymentScreenshotAttached: 'تم إرفاق صورة الإيصال',
    placeOrderOnline: 'تأكيد الطلب أونلاين',
    orderSuccessTitle: 'تم إرسال طلبك بنجاح',
    orderSuccessDesc: 'تم حفظ رقم طلبك. احتفظ به لتأكيد الدفع والاستلام.',
    signInToTrack: 'سجّل الدخول عبر Google لحفظ طلبك ومتابعته',
    catLabels: {
      all: 'الكل',
      computers: 'لابتوب ومكتبي',
      printers: 'طابعات ومكتب',
      bags: 'حقائب وحافظات',
      'stands-hubs': 'حوامل وموزعات USB',
      'storage-network': 'تخزين وشبكات وطاقة',
      services: 'صيانة وبرمجيات',
    },
    orderStatus: {
      pending_payment: 'بانتظار الدفع',
      confirmed: 'تم التأكيد',
      preparing: 'قيد التجهيز',
      ready: 'جاهز للاستلام',
      completed: 'مكتمل',
      cancelled: 'ملغي',
    },
  },
};
