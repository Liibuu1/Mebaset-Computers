export const TELEGRAM_USERNAME = 'MebasetComputers';
export const QUOTE_BAG_STORAGE_KEY = 'mebaset_quote_bag_v1';
export const REPAIR_VIDEO_SRC = '/src/assets/media/repair_service_loop.mp4';
export const REPAIR_POSTER_SRC = '/src/assets/media/repair_service_poster.jpg';

export type ProductCategory =
  | 'all'
  | 'computers'
  | 'printers'
  | 'bags'
  | 'stands-hubs'
  | 'storage-network'
  | 'services';

export type ShowcaseModelId = 'elitebook' | 'latitude' | 'ecotank' | 'router-ssd';

export type StageStyle = 'plinth-light' | 'obsidian-frame';

export interface ProductItem {
  id: string;
  name: string;
  category: Exclude<ProductCategory, 'all'>;
  categoryLabel: string;
  availability: string;
  inStock?: boolean;
  priceEtb: number;
  stageStyle: StageStyle;
  imageUrl: string;
  imageAlt: string;
  videoUrl?: string;
  videoPosterUrl?: string;
  summary: string;
  specs: string[];
  modelId?: ShowcaseModelId;
  featuredInReel?: boolean;
  inquiryText: string;
}

export interface ShowcaseModelInfo {
  id: ShowcaseModelId;
  tabLabel: string;
  title: string;
  categoryLabel: string;
  description: string;
  highlights: { label: string; value: string }[];
  inquiryText: string;
}

export interface ServiceItem {
  index: string;
  title: string;
  description: string;
  details: string[];
  turnaround: string;
  topicValue: string;
  imageUrl?: string;
  imageAlt?: string;
  videoUrl?: string;
  videoPosterUrl?: string;
}

export interface QuoteBagItem {
  productId: string;
  quantity: number;
}

export const STORE_INFO = {
  name: 'Mebaset Computers',
  address: 'Bale Robe Biyaf Market Center G+1 (Opposite Ethiopian Insurance Corporation)',
  addressAm: 'ባሌ ሮቤ ቢያፍ የገበያ ማዕከል G+1 (ከኢትዮጵያ መድን ድርጅት ፊትለፊት)',
  addressOm: 'Baalee Roobee giddu gala gabaa biyyaaf G+1',
  phones: ['0912648797', '0913364287'] as const,
  city: 'Bale Robe, Ethiopia',
  hours: 'Mon–Sat: 8:30 AM – 6:30 PM EAT',
  closedDay: 'Sunday: Closed',
  telegramHandle: `@${TELEGRAM_USERNAME}`,
};

export const FILTER_OPTIONS: { id: ProductCategory; label: string }[] = [
  { id: 'all', label: 'All Items' },
  { id: 'computers', label: 'Laptops & Desktops' },
  { id: 'printers', label: 'Printers & Office' },
  { id: 'bags', label: 'Bags & Sleeves' },
  { id: 'stands-hubs', label: 'Stands & Hubs' },
  { id: 'storage-network', label: 'Storage, Network & Power' },
  { id: 'services', label: 'Repair & Software' },
];

export function formatEtb(amount: number): string {
  return `ETB ${Math.round(amount).toLocaleString('en-US')}`;
}

export const PRODUCTS: ProductItem[] = [
  // New Electronics Devices (5)
  {
    id: 'monitor-27-ips',
    name: '27" Frameless IPS Monitor',
    category: 'computers',
    categoryLabel: 'Laptops & Desktops',
    availability: 'In Store · New',
    inStock: true,
    priceEtb: 18500,
    stageStyle: 'obsidian-frame',
    imageUrl: '/src/assets/images/device_27inch_monitor_1798546991472.jpg',
    imageAlt: 'Ultra-thin 27-inch frameless IPS monitor on a matte aluminum stand in a dark studio',
    summary: 'Wide-gamut 27-inch frameless IPS display with ultra-slim aluminum stand, crisp Full HD / QHD clarity, and eye-care low-blue-light mode.',
    specs: ['27" Anti-Glare IPS Panel', 'HDMI & DisplayPort Inputs', 'Ultra-Thin Aluminum Stand'],
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I would like to buy the 27" Frameless IPS Monitor (ETB 18,500).',
  },
  {
    id: 'android-tablet-11-stylus',
    name: '11" Aluminum Tablet & Stylus',
    category: 'computers',
    categoryLabel: 'Laptops & Desktops',
    availability: 'New Arrival',
    inStock: true,
    priceEtb: 24000,
    stageStyle: 'obsidian-frame',
    imageUrl: '/src/assets/images/device_tablet_stylus_1798546992296.jpg',
    imageAlt: 'Slim 11-inch slate grey aluminum tablet angled beside a magnetic stylus pen on a dark plinth',
    summary: 'Sleek 11-inch study and business tablet with responsive magnetic stylus pen for lecture notes, PDF markup, sketching, and video calls.',
    specs: ['11" 2K Vivid Touch Display', 'Includes Active Stylus Pen', '8 GB RAM · 128 GB Storage'],
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I would like to buy the 11" Aluminum Tablet & Stylus (ETB 24,000).',
  },
  {
    id: 'portable-nvme-ssd-1tb',
    name: '1TB External Portable USB-C SSD',
    category: 'storage-network',
    categoryLabel: 'Storage, Network & Power',
    availability: 'In Store · New',
    inStock: true,
    priceEtb: 11500,
    stageStyle: 'obsidian-frame',
    imageUrl: '/src/assets/images/device_portable_ssd_1798546992564.jpg',
    imageAlt: 'Pocket-sized space-grey aluminum 1TB external USB-C NVMe SSD with braided cable on dark slate',
    summary: 'Pocket-sized anodized aluminum NVMe external SSD delivering blazing transfer speeds for large videos, backups, and project archives.',
    specs: ['1 TB Solid-State NVMe Speed', 'Braided USB-C Cable Included', 'Shock-Resistant Aluminum Shell'],
    modelId: 'router-ssd',
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I would like to order the 1TB External Portable USB-C SSD (ETB 11,500).',
  },
  {
    id: 'ups-1000va-backup',
    name: '1000VA Digital UPS Power Backup',
    category: 'storage-network',
    categoryLabel: 'Storage, Network & Power',
    availability: 'In Store · New',
    inStock: true,
    priceEtb: 9800,
    stageStyle: 'obsidian-frame',
    imageUrl: '/src/assets/images/device_ups_backup_1798546992052.jpg',
    imageAlt: 'Matte black 1000VA digital UPS backup battery tower with blue front LCD status display',
    summary: 'Protect desktops, routers, and printers against sudden outages and voltage spikes with AVR stabilization and clear front LCD display.',
    specs: ['1000VA / 600W Backup Capacity', 'Built-In AVR Voltage Guard', 'Digital LCD Battery & Load Meter'],
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I want to order the 1000VA Digital UPS Power Backup (ETB 9,800).',
  },
  {
    id: 'wireless-mech-keyboard-mouse',
    name: 'Wireless Mechanical Keyboard & Mouse',
    category: 'stands-hubs',
    categoryLabel: 'Stands & Hubs',
    availability: 'In Store · New',
    inStock: true,
    priceEtb: 5200,
    stageStyle: 'obsidian-frame',
    imageUrl: '/src/assets/images/device_mech_keyboard_mouse_1798546992538.jpg',
    imageAlt: 'Compact matte black backlit wireless mechanical keyboard paired with ergonomic wireless mouse on dark desk pad',
    summary: 'Tactile backlit mechanical keyboard paired with an ergonomic matte black wireless mouse for comfortable coding, writing, and gaming.',
    specs: ['Compact Backlit Mechanical Deck', 'Wireless Dual-Mode Mouse', 'Rechargeable USB-C Battery'],
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I want to buy the Wireless Mechanical Keyboard & Mouse combo (ETB 5,200).',
  },

  // Laptops & Desktops (5)
  {
    id: 'hp-elitebook-1030-g2',
    name: 'HP EliteBook x360 1030 G2',
    category: 'computers',
    categoryLabel: 'Laptops & Desktops',
    availability: 'In Store · Inspected',
    inStock: true,
    priceEtb: 44500,
    stageStyle: 'obsidian-frame',
    imageUrl: '/assets/aistudio/Hp_Elitebook_1030g2_Laptop_45841140.jfif',
    imageAlt: 'Silver HP EliteBook x360 1030 G2 convertible laptop running Windows 11 held in shop',
    summary: 'Convertible 360-degree aluminum ultrabook with vivid touch display, Windows 11 ready, and crisp backlit keyboard.',
    specs: ['Intel Core i5 / i7 Business Class', '360° Touch Hinge · Bang & Olufsen', 'NVMe SSD · Windows 11 Ready'],
    modelId: 'elitebook',
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! Please confirm availability for HP EliteBook x360 1030 G2.',
  },
  {
    id: 'hp-elitebook-stack',
    name: 'HP EliteBook Series (Multi-Unit Stock)',
    category: 'computers',
    categoryLabel: 'Laptops & Desktops',
    availability: 'New & Refurbished',
    inStock: true,
    priceEtb: 39000,
    stageStyle: 'obsidian-frame',
    imageUrl: '/assets/aistudio/download_958ea2d7.jfif',
    imageAlt: 'Stack of inspected silver brushed aluminum HP EliteBook convertible laptops in shop',
    summary: 'Bulk-tested brushed aluminum HP EliteBooks available for university students, offices, and institutional orders.',
    specs: ['Multiple Grade-A Units in Stock', '8 GB – 16 GB RAM Configurations', '14" FHD · 256 GB – 512 GB SSD'],
    modelId: 'elitebook',
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I would like to check configurations for HP EliteBook Series.',
  },
  {
    id: 'lenovo-ideapad-slim-3',
    name: 'Lenovo IdeaPad Slim 3 (i7-13620H)',
    category: 'computers',
    categoryLabel: 'Laptops & Desktops',
    availability: 'New Arrival',
    inStock: true,
    priceEtb: 78500,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/Lenovo_IdeaPad_Slim_3__83K1016NIN__Laptop_Price_in_Pune_44018bd7.jfif',
    imageAlt: 'Lenovo IdeaPad Slim 3 Luna Grey laptop with Core i7-13620H, 16GB RAM, and 512GB SSD specs',
    summary: 'High-performance 13th-gen Core i7 slim notebook built for heavy multitasking, engineering software, and office productivity.',
    specs: ['Intel Core i7-13620H · 16 GB RAM', '512 GB SSD · Intel UHD Graphics', '15.3" WUXGA IPS · Backlit · Win 11'],
    modelId: 'latitude',
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I would like to order Lenovo IdeaPad Slim 3 (i7-13620H, 16GB / 512GB).',
  },
  {
    id: 'desktop-pc-silver-set',
    name: 'Complete Desktop PC Set (Silver)',
    category: 'computers',
    categoryLabel: 'Laptops & Desktops',
    availability: 'Ready to Setup',
    inStock: true,
    priceEtb: 29500,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/download__1__6c79307b.jfif',
    imageAlt: 'Complete desktop computer setup with silver tower, widescreen monitor, keyboard, and mouse',
    summary: 'Full office desktop workstation pairing a spacious tower PC, widescreen LCD monitor, full-size keyboard, and optical mouse.',
    specs: ['Tower PC + Widescreen Monitor', 'Full Keyboard & Mouse Included', 'Ideal for Offices & Print Centers'],
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! Please share details for Complete Desktop PC Set (Silver).',
  },
  {
    id: 'desktop-pc-black-bundle',
    name: 'Desktop PC Tower & Monitor Bundle',
    category: 'computers',
    categoryLabel: 'Laptops & Desktops',
    availability: 'In Store',
    inStock: true,
    priceEtb: 25500,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/download__8__beea7205.jfif',
    imageAlt: 'Dark desktop PC tower bundled with monitor, full keyboard, and wired optical mouse',
    summary: 'Affordable plug-and-play desktop computer bundle configured for schools, accounting desks, and everyday home computing.',
    specs: ['Compact Tower + HD Display', 'Wired USB Keyboard & Mouse', 'Custom RAM / HDD Upgrade Options'],
    inquiryText: 'Hello Mebaset Computers! I want to ask about the Desktop PC Tower & Monitor Bundle.',
  },

  // Printers & Office (4)
  {
    id: 'epson-ecotank-aio',
    name: 'Epson EcoTank All-in-One Printer',
    category: 'printers',
    categoryLabel: 'Printers & Office',
    availability: 'In Store',
    inStock: true,
    priceEtb: 28500,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/__Back_to_School_2025_Must-Haves___Shop_Top_Amazon_Picks_for_Students_____83fafaaf.jfif',
    imageAlt: 'Epson EcoTank matte black all-in-one printer with refillable CMYK ink tanks and scanner lid',
    summary: 'Cartridge-free color printing with visible front refillable CMYK tanks, flatbed scanner, and automatic document feeder.',
    specs: ['Print · Scan · Copy All-in-One', 'Refillable High-Yield CMYK Tanks', 'Color LCD Control Panel · Wi-Fi'],
    modelId: 'ecotank',
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! Please share availability for Epson EcoTank All-in-One Printer.',
  },
  {
    id: 'hp-laserjet-p1108',
    name: 'HP LaserJet P1108 Monochrome',
    category: 'printers',
    categoryLabel: 'Printers & Office',
    availability: 'In Store',
    inStock: true,
    priceEtb: 19200,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/Printer_416f130b.jfif',
    imageAlt: 'Compact HP LaserJet P1108 monochrome laser printer with front paper tray',
    summary: 'Fast, low-cost compact black-and-white laser printer trusted for receipts, reports, exams, and office document volume.',
    specs: ['Monochrome Laser · Fast First Page', 'Compact Desktop Footprint', 'Reliable Low-Cost Toner Supply'],
    modelId: 'ecotank',
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I would like to buy HP LaserJet P1108 printer.',
  },
  {
    id: 'isdir-paper-cutter',
    name: 'ISDIR 12" Guillotine Paper Cutter',
    category: 'printers',
    categoryLabel: 'Printers & Office',
    availability: 'In Store',
    inStock: true,
    priceEtb: 4200,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/Amazon_com___ISDIR_Paper_Cutter_Guillotine__12_Inch_Paper_Cutting_Board__12_Sheets_Capacity__Heavy_Duty_Metal_Base__Dual_Paper_Guide_Bars__Professional_Paper_Cutter_and_Trimmer_for_Home__Office___Office_Produ_b5501e76.jfif',
    imageAlt: 'ISDIR 12-inch heavy-duty black metal guillotine paper cutter with alignment grid and safety arm',
    summary: 'Heavy-duty metal base guillotine trimmer with crisp A4/B5/A5/B7 grid markings and ergonomic cutting lever for print shops.',
    specs: ['12" Blade · 12-Sheet Capacity', 'Ruled Metal Base (A4 / B5 / A5)', 'Dual Alignment Guide Bars'],
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I would like to order ISDIR 12-Inch Paper Cutter Guillotine.',
  },
  {
    id: 'office-stapler-set',
    name: 'Heavy-Duty Office Stapler & Staples',
    category: 'printers',
    categoryLabel: 'Printers & Office',
    availability: 'In Store',
    inStock: true,
    priceEtb: 850,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/download__6__31609af7.jfif',
    imageAlt: 'Black matte desktop stapler paired with silver staple refill strips',
    summary: 'Full-strip classic matte black office stapler supplied with metal staple strips for crisp binding of reports and handouts.',
    specs: ['Full-Strip Metal Mechanism', 'Includes Refill Staple Strips', 'Ideal for Offices & Copy Desks'],
    inquiryText: 'Hello Mebaset Computers! I want to order Heavy-Duty Office Stapler & Staples pack.',
  },

  // Bags & Sleeves (5)
  {
    id: 'smatree-hardshell-backpack',
    name: 'Smatree Hard-Shell Laptop Backpack',
    category: 'bags',
    categoryLabel: 'Bags & Sleeves',
    availability: 'In Store',
    inStock: true,
    priceEtb: 4800,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/Smatree_Backpack_Waterproof_Pavilion_Vivobook_c34df6f6.jfif',
    imageAlt: 'Smatree faceted charcoal hard-shell waterproof laptop backpack showing open interior organizer',
    summary: 'Impact-resistant geometric hard-shell waterproof backpack with wide clamshell opening and padded laptop compartment.',
    specs: ['Faceted Crush-Resistant Shell', 'Waterproof Exterior & Dual Zips', 'Fits 14" – 15.6" Laptops'],
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I want to order Smatree Hard-Shell Laptop Backpack.',
  },
  {
    id: 'bg-tsa-backpack',
    name: 'BG Anti-Theft TSA Business Backpack',
    category: 'bags',
    categoryLabel: 'Bags & Sleeves',
    availability: 'In Store',
    inStock: true,
    priceEtb: 3900,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/download__13__1f1a8cb8.jfif',
    imageAlt: 'Grey BG Future Aesthetics hard-shell business laptop backpack with side TSA lock and USB charging port',
    summary: 'Structured grey commuter pack built with integrated combination TSA zipper lock and external pass-through USB charging port.',
    specs: ['Integrated Side Combination Lock', 'External USB Charging Port', 'Structured Water-Resistant Fabric'],
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I want to order BG Anti-Theft TSA Business Backpack.',
  },
  {
    id: 'minimal-black-backpack',
    name: 'Minimalist Matte Black Backpack',
    category: 'bags',
    categoryLabel: 'Bags & Sleeves',
    availability: 'In Store',
    inStock: true,
    priceEtb: 3100,
    stageStyle: 'obsidian-frame',
    imageUrl: '/assets/aistudio/Bag__Modern__Minimal__Product_Design_5a340a8d.jfif',
    imageAlt: 'Sleek matte black minimalist flap laptop backpack with subtle orange accent tag',
    summary: 'Clean modern flap-top backpack featuring weather-resistant matte shell, quick-access front zip, and padded shoulder harness.',
    specs: ['Sleek Flap-Top Silhouette', 'Orange Key-Clip Accent Tag', 'Padded Laptop Sleeve Interior'],
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I want to order Minimalist Matte Black Backpack.',
  },
  {
    id: 'walker-circuit-backpack',
    name: 'Walker Blue Circuit Tech Backpack',
    category: 'bags',
    categoryLabel: 'Bags & Sleeves',
    availability: 'In Store',
    inStock: true,
    priceEtb: 2900,
    stageStyle: 'obsidian-frame',
    imageUrl: '/assets/aistudio/Bag_Clo3D_85cabf52.jfif',
    imageAlt: 'Royal blue Walker tech backpack with subtle glowing circuit-board trace pattern',
    summary: 'Bold blue student backpack styled with modern PCB trace lines, dual spacious compartments, and reinforced grab handle.',
    specs: ['Circuit-Trace Graphic Shell', 'Dual Zip Main Compartments', 'Lightweight Daily Carry Fit'],
    inquiryText: 'Hello Mebaset Computers! I want to order Walker Blue Circuit Tech Backpack.',
  },
  {
    id: 'tomtoc-360-shoulder-bag',
    name: 'tomtoc 360° Protective Shoulder Bag',
    category: 'bags',
    categoryLabel: 'Bags & Sleeves',
    availability: 'In Store',
    inStock: true,
    priceEtb: 3400,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/tomtoc_360__Protective_Laptop_Sleeve_Designed_for_14-inch_MacBook_Pro___PROLED_XDR_M5_M6_2026__M4_M3_Pro_Max__13_8___Surface_Laptop_AI_PC__2c99f9af.jfif',
    imageAlt: 'Black tomtoc 360-degree padded protective laptop shoulder bag with detachable strap and front pocket',
    summary: 'Corner-armored slim shoulder briefcase with plush interior padding, detachable strap, and zippered charger pocket.',
    specs: ['360° Corner Armor Padding', 'Detachable Crossbody Strap', 'Fits 13.8" – 14.2" Laptops'],
    inquiryText: 'Hello Mebaset Computers! I want to order tomtoc 360° Protective Shoulder Bag.',
  },

  // Stands & Hubs (8)
  {
    id: 'maicong-rotating-stand',
    name: '360° Rotating Aluminum Stand',
    category: 'stands-hubs',
    categoryLabel: 'Stands & Hubs',
    availability: 'In Store',
    inStock: true,
    priceEtb: 2800,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/download__10__0537199e.jfif',
    imageAlt: 'Silver Maicong rotating aluminum ergonomic laptop stand with anti-slip silicone pads',
    summary: 'Heavy-duty brushed silver riser featuring smooth 360° swivel base, dual tension hinges, and open airflow cutout.',
    specs: ['360° Swivel Turntable Base', 'Heavy Aluminum Alloy Frame', 'Non-Slip Silicone Grip Strips'],
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I want to buy 360° Rotating Aluminum Stand.',
  },
  {
    id: 'swivel-stand-desk-view',
    name: 'Adjustable Desk Riser (Silver)',
    category: 'stands-hubs',
    categoryLabel: 'Stands & Hubs',
    availability: 'In Store',
    inStock: true,
    priceEtb: 2600,
    stageStyle: 'obsidian-frame',
    imageUrl: '/assets/aistudio/Do_you_wanna_one___ba8087e6.jfif',
    imageAlt: 'Silver adjustable aluminum laptop stand elevating a laptop on a modern glowing dark desk',
    summary: 'Height-and-angle adjustable aluminum workstation stand raising your laptop screen to comfortable eye level for long coding sessions.',
    specs: ['Ergonomic Eye-Level Elevation', 'Supports 10" – 17" Notebooks', 'Rigid Dual-Arm Tilt Hinge'],
    inquiryText: 'Hello Mebaset Computers! I want to buy Adjustable Desk Riser (Silver).',
  },
  {
    id: 'dual-fan-cooling-stand',
    name: 'Dual-Fan Aluminum Cooling Stand',
    category: 'stands-hubs',
    categoryLabel: 'Stands & Hubs',
    availability: 'In Store',
    inStock: true,
    priceEtb: 3200,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/download__11__7bbb014f.jfif',
    imageAlt: 'Foldable silver aluminum laptop stand with twin integrated USB cooling fans and braided cable',
    summary: 'Portable aluminum riser with twin high-airflow cooling fans and braided USB power cable to prevent thermal throttling.',
    specs: ['Dual Quiet Cooling Fans', 'Foldable Aluminum Frame', 'Braided USB-C / USB-A Cable'],
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I want to buy Dual-Fan Aluminum Cooling Stand.',
  },
  {
    id: 'black-xframe-stand',
    name: 'Black X-Frame Cooling Stand',
    category: 'stands-hubs',
    categoryLabel: 'Stands & Hubs',
    availability: 'In Store',
    inStock: true,
    priceEtb: 2200,
    stageStyle: 'obsidian-frame',
    imageUrl: '/assets/aistudio/Laptop_Stand_9c9ecc03.jfif',
    imageAlt: 'Matte black X-frame ergonomic aluminum laptop stand on a blue-lit desk setup',
    summary: 'Minimalist matte black X-bracket stand offering wide open ventilation underneath and clean desk styling.',
    specs: ['Matte Black Open X-Frame', 'Wide Rubber Grip Pads', 'Matches Dark Workstation Setups'],
    inquiryText: 'Hello Mebaset Computers! I want to buy Black X-Frame Cooling Stand.',
  },
  {
    id: 'folding-portable-stand',
    name: 'Foldable Pocket Laptop Stand',
    category: 'stands-hubs',
    categoryLabel: 'Stands & Hubs',
    availability: 'In Store',
    inStock: true,
    priceEtb: 1450,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/download__12__3173c52c.jfif',
    imageAlt: 'Compact folding black multi-angle portable laptop stand shown both open and folded flat',
    summary: 'Ultra-light multi-level adjustable folding stand that collapses completely flat to slip easily into any laptop sleeve.',
    specs: ['7-Level Height Adjustment', 'Folds Flat for Backpack Carry', 'Textured Anti-Slip Support Bars'],
    inquiryText: 'Hello Mebaset Computers! I want to buy Foldable Pocket Laptop Stand.',
  },
  {
    id: 'hyperdrive-usbc-hub',
    name: 'HyperDrive 8-in-2 USB-C Hub',
    category: 'stands-hubs',
    categoryLabel: 'Stands & Hubs',
    availability: 'In Store',
    inStock: true,
    priceEtb: 4900,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/Amazon_com__HyperDrive_Mac_USB_C_Hub_Adapter__Sanho_USB_Type_C_Multi-port_Hub_MacBook_Pro_2019_2018-2016__MacBook_Air_8-in-2_Dongle_w_Thunderbolt_3__USB-C_100W_PD__4K_HDMI__MiniDP__microSD_SD_Card_Reader__2xU_3b572ba5.jfif',
    imageAlt: 'HyperDrive dual USB-C multi-port hub adapter showing HDMI, Thunderbolt 3, MiniDP, SD, microSD, and USB 3.0 ports',
    summary: 'Precision CNC-machined space-grey dual USB-C hub delivering 4K HDMI, Thunderbolt 3 pass-through, SD/microSD, and USB 3.0.',
    specs: ['4K HDMI · MiniDP · 100W PD', 'SD & microSD UHS-I Slots', '2× USB 3.0 · Dual USB-C Body'],
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I want to order HyperDrive 8-in-2 USB-C Hub.',
  },
  {
    id: 'zmuipng-12in1-hub',
    name: '12-in-1 USB-C Multi-Port Dock',
    category: 'stands-hubs',
    categoryLabel: 'Stands & Hubs',
    availability: 'In Store',
    inStock: true,
    priceEtb: 4600,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/download__4__4efc64f6.jfif',
    imageAlt: 'Grey aluminum 12-in-1 USB-C docking station with dual 4K HDMI, VGA, Ethernet RJ-45, USB, audio, and SD slots',
    summary: 'All-in-one aluminum docking hub expanding any USB-C laptop with Ethernet LAN, VGA projector out, dual HDMI, and card readers.',
    specs: ['Dual 4K HDMI + VGA + RJ-45 LAN', '3× USB Ports · SD / TF Reader', '3.5 mm Audio & PD Charging'],
    inquiryText: 'Hello Mebaset Computers! I want to order 12-in-1 USB-C Multi-Port Dock.',
  },
  {
    id: 'orico-7port-usb-hub',
    name: 'ORICO 7-Port USB 3.0 Hub',
    category: 'stands-hubs',
    categoryLabel: 'Stands & Hubs',
    availability: 'In Store',
    inStock: true,
    priceEtb: 2100,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/download__3__24dccb02.jfif',
    imageAlt: 'ORICO sleek black vertical 7-port USB 3.0 expansion hub with blue LED indicator',
    summary: 'Clean 7-port high-speed USB 3.0 hub with cyan status LED for connecting flash drives, keyboards, mice, and printers at once.',
    specs: ['7× SuperSpeed USB 3.0 Ports', 'Integrated Cable · Status LED', 'Compact Textured Desk Design'],
    inquiryText: 'Hello Mebaset Computers! I want to order ORICO 7-Port USB 3.0 Hub.',
  },

  // Storage, Network & Power (8)
  {
    id: 'owc-ddr4-ram-kit',
    name: 'OWC DDR4 2666MHz SO-DIMM RAM',
    category: 'storage-network',
    categoryLabel: 'Storage, Network & Power',
    availability: 'In Store',
    inStock: true,
    priceEtb: 3800,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/OWC_64GB__16GB_KIT__2666MHz_DDR4_PC4-21300_SO-DIMM_260_Pin_Memory_Upgrade___OWC2666DDR4S64S___for_2019-2020_27_inch_i____a2e1e3f6.jfif',
    imageAlt: 'Stack of four OWC 2666MHz DDR4 PC4-21300 SO-DIMM 260-pin laptop memory modules',
    summary: 'Genuine 260-pin DDR4 laptop memory upgrade sticks delivering instant multitasking smoothness for business notebooks.',
    specs: ['DDR4 2666MHz PC4-21300 SO-DIMM', 'Single Sticks or Matched Kits', 'In-Shop Installation Available'],
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I want to buy OWC DDR4 2666MHz SO-DIMM RAM.',
  },
  {
    id: 'wd-blue-1tb-hdd',
    name: 'WD Blue 1.0TB SATA 3.5" HDD',
    category: 'storage-network',
    categoryLabel: 'Storage, Network & Power',
    availability: 'In Store',
    inStock: true,
    priceEtb: 5400,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/download__5__ef3a1a18.jfif',
    imageAlt: 'Western Digital Caviar Blue 1.0TB SATA internal 3.5-inch hard disk drive',
    summary: 'Dependable 1 TB Western Digital desktop internal hard drive ideal for archives, CCTV recording, and office file storage.',
    specs: ['1.0 TB Capacity · 3.5" SATA', '32 MB Cache · Tested Health', 'Desktop & Enclosure Ready'],
    modelId: 'router-ssd',
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I want to buy WD Blue 1.0TB SATA HDD.',
  },
  {
    id: 'sandisk-usb-flash',
    name: 'SanDisk Cruzer Blade USB Flash',
    category: 'storage-network',
    categoryLabel: 'Storage, Network & Power',
    availability: 'In Store',
    inStock: true,
    priceEtb: 950,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/SanDisk_USB_Flash_Pen_Drive_PNG_Image_d2d671b0.jfif',
    imageAlt: 'Compact black and red SanDisk Cruzer Blade USB flash pen drive',
    summary: 'Pocket-sized reliable flash drive for transferring lecture notes, documents, Windows installers, and photo backups.',
    specs: ['16 GB / 32 GB / 64 GB Options', 'Compact Capless Keyring Design', 'Plug-and-Play USB Storage'],
    inquiryText: 'Hello Mebaset Computers! I want to order SanDisk Cruzer Blade USB Flash Drive.',
  },
  {
    id: 'beikell-card-reader',
    name: 'Beikell Dual SD / microSD Reader',
    category: 'storage-network',
    categoryLabel: 'Storage, Network & Power',
    availability: 'In Store',
    inStock: true,
    priceEtb: 1200,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/download__2__398fa87f.jfif',
    imageAlt: 'Beikell metallic dual USB-C and USB-A SD and microSD card reader with memory cards',
    summary: 'Dual-ended USB-C and USB-A metallic card reader transferring camera SD and phone microSD files at high speed.',
    specs: ['Dual USB-C + USB-A Connectors', 'Reads Full SD & microSD Cards', 'Protective Caps + Keychain Loop'],
    inquiryText: 'Hello Mebaset Computers! I want to order Beikell Dual SD / microSD Card Reader.',
  },
  {
    id: 'wifi-triple-router',
    name: 'Triple-Antenna Wi-Fi Router',
    category: 'storage-network',
    categoryLabel: 'Storage, Network & Power',
    availability: 'In Store',
    inStock: true,
    priceEtb: 3900,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/How_to_Cancel_Cable_and_Start_Saving_Money_in_2019_-_Tablo_TV_8212718e.jfif',
    imageAlt: 'Glossy black triple-antenna wireless Wi-Fi router with blue front indicator LEDs',
    summary: 'Wide-coverage wireless router equipped with three high-gain antennas and clear front signal LEDs for homes and cafés.',
    specs: ['3× High-Gain Omni Antennas', 'Stable Multi-Device Coverage', 'Blue Front Status Indicators'],
    modelId: 'router-ssd',
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I want to order Triple-Antenna Wi-Fi Router.',
  },
  {
    id: 'wifi-repeater-extender',
    name: 'Wall-Plug Wi-Fi Signal Repeater',
    category: 'storage-network',
    categoryLabel: 'Storage, Network & Power',
    availability: 'In Store',
    inStock: true,
    priceEtb: 1850,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/download__7__5d9b99ef.jfif',
    imageAlt: 'Compact white and black wall-plug Wi-Fi repeater range extender with LAN port and WPS button',
    summary: 'Eliminate dead Wi-Fi corners quickly with this compact wall-plug repeater featuring one-touch WPS pairing and Ethernet LAN.',
    specs: ['Plug-in 2.4 GHz Range Booster', 'One-Tap WPS · Reset Button', 'Side Ethernet LAN Port'],
    modelId: 'router-ssd',
    inquiryText: 'Hello Mebaset Computers! I want to order Wall-Plug Wi-Fi Signal Repeater.',
  },
  {
    id: 'vga-monitor-cable',
    name: 'VGA to VGA 15-Pin Display Cable',
    category: 'storage-network',
    categoryLabel: 'Storage, Network & Power',
    availability: 'In Store',
    inStock: true,
    priceEtb: 650,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/VGA_To_VGA_Cable_15_Pin_Male_To_Male_Extension_Converter_Connector_for_Computer_Monitor_Projector_PC_00884428.jfif',
    imageAlt: 'Shielded black VGA to VGA 15-pin male-to-male cable with blue thumb-screw connectors and ferrite cores',
    summary: 'Heavy-shielded male-to-male VGA cable with dual ferrite noise suppressors for monitors, desktop PCs, and classroom projectors.',
    specs: ['15-Pin Male-to-Male Shielded', 'Dual Ferrite Noise Suppressors', 'Thumb-Screw Secure Lock'],
    inquiryText: 'Hello Mebaset Computers! I want to buy VGA to VGA 15-Pin Display Cable.',
  },
  {
    id: 'laptop-ac-charger',
    name: 'Replacement Laptop AC Charger',
    category: 'storage-network',
    categoryLabel: 'Storage, Network & Power',
    availability: 'In Store',
    inStock: true,
    priceEtb: 2400,
    stageStyle: 'plinth-light',
    imageUrl: '/assets/aistudio/Replace_laptop_cord_07c54b47.jfif',
    imageAlt: 'Black replacement laptop AC power adapter brick with detachable power cord and barrel tip',
    summary: 'Voltage-tested replacement AC power adapters and detachable cloverleaf cords compatible with HP, Dell, Lenovo, and more.',
    specs: ['Multi-Brand Wattage Options', 'Surge & Overheat Protection', 'Tested on Your Laptop In-Shop'],
    inquiryText: 'Hello Mebaset Computers! I need a replacement laptop AC charger.',
  },

  // Repair & Software (3)
  {
    id: 'repair-diagnostics-bench',
    name: 'Screen & Motherboard Repair Service',
    category: 'services',
    categoryLabel: 'Repair & Software',
    availability: 'Workshop Service',
    inStock: true,
    priceEtb: 1500,
    stageStyle: 'obsidian-frame',
    imageUrl: '/assets/aistudio/download__9__0f57a7cf.jfif',
    imageAlt: 'Disassembled laptop with cracked display and exposed circuit boards on a glowing repair diagnostics bench',
    videoUrl: REPAIR_VIDEO_SRC,
    videoPosterUrl: REPAIR_POSTER_SRC,
    summary: 'Component-level troubleshooting, cracked LCD screen replacement, hinge rebuilds, and logic board diagnostics at Gebeya Maikel.',
    specs: ['Same-Day Initial Diagnosis', 'Screen · Hinge · Port Replacement', 'Genuine Tested Spare Parts'],
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I would like to book Screen & Motherboard Repair Service.',
  },
  {
    id: 'os-setup-optimization',
    name: 'OS Setup, Software & Recovery',
    category: 'services',
    categoryLabel: 'Repair & Software',
    availability: 'Workshop Service',
    inStock: true,
    priceEtb: 1200,
    stageStyle: 'obsidian-frame',
    imageUrl: '/assets/aistudio/Isometric_system_in_motion__3ee94382.jfif',
    imageAlt: 'Isometric glowing 3D illustration of a laptop surrounded by software UI windows, gears, and system setup icons',
    summary: 'Clean Windows & Linux installation, driver tuning, office suite setup, antivirus hardening, and careful data recovery.',
    specs: ['Clean Windows / Linux Installs', 'Driver Tuning & System Speedup', 'Backup & Drive Data Recovery'],
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I would like to book OS Setup, Software & Recovery.',
  },
  {
    id: 'software-solutions',
    name: 'Software Solutions',
    category: 'services',
    categoryLabel: 'Repair & Software',
    availability: 'Business & Personal',
    inStock: true,
    priceEtb: 4500,
    stageStyle: 'obsidian-frame',
    imageUrl: '/src/assets/images/service_software_solutions_1798546316400.jpg',
    imageAlt: 'Floating modern laptop over a dark slate pedestal surrounded by glowing cyan glass software dashboards, cloud sync, and security panels',
    summary: 'End-to-end business and personal software solutions—POS and inventory setups, office suites, antivirus protection, accounting tools, and workflow configuration.',
    specs: ['Office Suites & Productivity Setup', 'POS · Inventory · Accounting Systems', 'Security · Cloud Backup · Licensing'],
    featuredInReel: true,
    inquiryText: 'Hello Mebaset Computers! I would like to book Software Solutions setup.',
  },
];

export const SHOWCASE_MODELS: ShowcaseModelInfo[] = [
  {
    id: 'elitebook',
    tabLabel: 'HP EliteBook',
    title: 'HP EliteBook Series',
    categoryLabel: 'Laptops',
    description: 'Brushed aluminum chassis with chamfered edges, precision dual hinges, backlit keyboard deck, and anti-glare IPS panel.',
    highlights: [
      { label: 'Chassis', value: 'Anodized Aluminum' },
      { label: 'Display', value: '14" FHD IPS' },
      { label: 'Storage', value: 'NVMe PCIe SSD' },
    ],
    inquiryText: 'Hello Mebaset Computers! I viewed the HP EliteBook in your 3D Showroom and want to check current ETB pricing.',
  },
  {
    id: 'latitude',
    tabLabel: 'Dell Latitude',
    title: 'Dell Latitude Frame',
    categoryLabel: 'Laptops',
    description: 'Reinforced matte-slate business housing with full-width hinge bar, narrow display bezel, and ergonomic palm rest.',
    highlights: [
      { label: 'Finish', value: 'Matte Slate Alloy' },
      { label: 'Keyboard', value: 'Spill-Resistant LED' },
      { label: 'Ports', value: 'USB-C / HDMI / RJ-45' },
    ],
    inquiryText: 'Hello Mebaset Computers! I viewed the Dell Latitude in your 3D Showroom and want to check current ETB pricing.',
  },
  {
    id: 'ecotank',
    tabLabel: 'Epson EcoTank',
    title: 'Epson EcoTank Printer',
    categoryLabel: 'Printers & Office',
    description: 'Integrated front-facing CMYK refillable ink reservoir with flatbed scanner lid, angled LCD control panel, and paper trays.',
    highlights: [
      { label: 'Ink System', value: '4-Color CMYK Tanks' },
      { label: 'Functions', value: 'Print · Scan · Copy' },
      { label: 'Paper Path', value: 'Rear Feed + Front Tray' },
    ],
    inquiryText: 'Hello Mebaset Computers! I viewed the Epson EcoTank Printer in your 3D Showroom and want to check current ETB pricing.',
  },
  {
    id: 'router-ssd',
    tabLabel: 'Router & NVMe SSD',
    title: 'Wi-Fi Router & NVMe SSD',
    categoryLabel: 'Accessories',
    description: 'Dual high-gain swivel antennas on a vented wireless router chassis paired beside an M.2 2280 NVMe solid-state drive.',
    highlights: [
      { label: 'Wireless', value: 'Dual High-Gain Antennas' },
      { label: 'Form Factor', value: 'M.2 2280 PCIe NVMe' },
      { label: 'Cooling', value: 'Louvered Vent + Heatsink' },
    ],
    inquiryText: 'Hello Mebaset Computers! I viewed the Wi-Fi Router and NVMe SSD in your 3D Showroom and want to check current ETB pricing.',
  },
];

export const SERVICES: ServiceItem[] = [
  {
    index: '01',
    title: 'Diagnostics & Component Repair',
    description: 'Thorough hardware testing and precision replacement for keyboards, hinges, charging ports, display panels, and batteries.',
    details: ['Power rail & motherboard checks', 'LCD screen & hinge replacements', 'Printer feed & printhead servicing'],
    turnaround: 'Same-day initial diagnosis',
    topicValue: 'Hardware Repair & Diagnostics',
    imageUrl: '/assets/aistudio/download__9__0f57a7cf.jfif',
    imageAlt: 'Laptop screen and motherboard diagnostics bench at Mebaset Computers',
    videoUrl: REPAIR_VIDEO_SRC,
    videoPosterUrl: REPAIR_POSTER_SRC,
  },
  {
    index: '02',
    title: 'SSD & Memory Boosting',
    description: 'Bring sluggish laptops and office desktops back to instant boot speeds with verified NVMe/SATA SSDs and dual-channel RAM kits.',
    details: ['M.2 NVMe & 2.5" SATA upgrades', 'RAM expansion up to 32 GB', 'Thermal paste & fan cleaning'],
    turnaround: 'Usually 1–3 hours in shop',
    topicValue: 'SSD & RAM Upgrade',
    imageUrl: '/assets/aistudio/OWC_64GB__16GB_KIT__2666MHz_DDR4_PC4-21300_SO-DIMM_260_Pin_Memory_Upgrade___OWC2666DDR4S64S___for_2019-2020_27_inch_i____a2e1e3f6.jfif',
    imageAlt: 'DDR4 laptop RAM upgrade modules',
  },
  {
    index: '03',
    title: 'OS Setup & Recovery',
    description: 'Clean operating system installation, complete driver calibration, essential office tooling, and careful file recovery from failing drives.',
    details: ['Windows & Linux clean installs', 'Data backup & drive migration', 'Printer & Wi-Fi network configuration'],
    turnaround: 'Ready same or next day',
    topicValue: 'OS Setup & Data Recovery',
    imageUrl: '/assets/aistudio/Isometric_system_in_motion__3ee94382.jfif',
    imageAlt: 'Operating system setup and software configuration graphic',
  },
  {
    index: '04',
    title: 'Software Solutions',
    description: 'Complete business and personal software deployment including office suites, POS and inventory tools, antivirus security, and cloud backup setup.',
    details: ['POS, billing & inventory software', 'Office suites & engineering tools', 'Antivirus security & cloud sync'],
    turnaround: 'Configured in-shop or on-site',
    topicValue: 'Software Solutions & Licensing',
    imageUrl: '/src/assets/images/service_software_solutions_1798546316400.jpg',
    imageAlt: 'Software solutions dashboard and cloud security visualization on a dark studio laptop',
  },
];

export const INQUIRY_TOPICS = [
  'Laptop & Desktop Pricing',
  'Epson EcoTank & Office Printers',
  'Bags, Stands & USB-C Hubs',
  'Storage, RAM & Networking',
  'Hardware Repair & Diagnostics',
  'SSD & RAM Upgrade',
  'OS Setup & Data Recovery',
  'Software Solutions & Licensing',
];

export function buildTelegramUrl(message?: string, usernameOverride?: string): string {
  const handle = (usernameOverride || TELEGRAM_USERNAME).replace(/^@/, '').trim() || TELEGRAM_USERNAME;
  const base = `https://t.me/${handle}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function buildQuoteBagTelegramMessage(
  items: QuoteBagItem[],
  catalogProducts: ProductItem[],
  customerName?: string,
  customerContact?: string,
  note?: string,
): string {
  const lines: string[] = ['Hello Mebaset Computers! I would like to place an order:'];
  lines.push('');
  let total = 0;
  items.forEach((entry, idx) => {
    const prod = catalogProducts.find((p) => p.id === entry.productId);
    if (!prod) return;
    const lineTotal = prod.priceEtb * entry.quantity;
    total += lineTotal;
    lines.push(`${idx + 1}. ${prod.name} x${entry.quantity} — ${formatEtb(lineTotal)}`);
  });
  lines.push('');
  lines.push(`Estimated Total: ${formatEtb(total)}`);
  if (customerName?.trim()) {
    lines.push(`Name: ${customerName.trim()}`);
  }
  if (customerContact?.trim()) {
    lines.push(`Phone / Telegram: ${customerContact.trim()}`);
  }
  if (note?.trim()) {
    lines.push(`Note: ${note.trim()}`);
  }
  return lines.join('\n');
}
