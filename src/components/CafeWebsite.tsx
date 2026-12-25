import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  Check,
  Clock,
  Image as ImageIcon,
  Mail,
  MapPin,
  Menu as MenuIcon,
  Navigation,
  Phone,
  ShoppingBag,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  MENU_CATEGORY_ORDER,
  type AdminAuthConfig,
  type MenuCategory,
  type MenuItem,
  type PreOrder,
  type ShopSettings,
} from '../types';
import { formatCurrency } from '../utils/billingMath';
import { AdminAccessModal } from './AdminAccessModal';
import { ShopGoogleMap } from './ShopGoogleMap';
import { IMG_MENU_CARD } from '../data/seedData';

interface CafeWebsiteProps {
  menu: MenuItem[];
  settings: ShopSettings;
  auth: AdminAuthConfig;
  isAuthenticated: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateAuth: (next: AdminAuthConfig) => void;
  onOpenBillingApp: () => void;
  onSubmitPreOrder: (po: PreOrder) => void;
}

const CATEGORIES: ('All' | MenuCategory)[] = ['All', ...MENU_CATEGORY_ORDER];

type PolicyKey = 'privacy' | 'terms' | 'refund' | 'hygiene';

const POLICY_DOCS: Record<PolicyKey, { title: string; paragraphs: string[] }> = {
  privacy: {
    title: 'Privacy Policy',
    paragraphs: [
      'Ice & Hot collects only the name, phone number, and event details you share when submitting an event booking request.',
      'We never sell, rent, or share customer contact information with third-party advertisers. Booking details are used strictly to confirm your order with you.',
      'When ordering via Swiggy or Zomato, your delivery details are handled by the respective app privacy policies.',
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    paragraphs: [
      'All menu prices shown are in Indian Rupees (INR). Takeaway parcels carry an extra ₹5 packing charge per order.',
      'Event bookings require a minimum of 10 guests and phone confirmation with our shop counter.',
      'Orders are fulfilled in-store, via takeaway, or through Swiggy and Zomato. No online card payment is collected here.',
    ],
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    paragraphs: [
      'If any snack or fresh juice does not meet our standard at the counter, please tell us right away for a replacement.',
      'Event bookings may be cancelled or rescheduled free of charge up to 12 hours before pickup.',
      'Orders placed through Swiggy or Zomato follow the support and refund flow inside those apps.',
    ],
  },
  hygiene: {
    title: 'Food Safety & Hygiene Policy',
    paragraphs: [
      'Snacks, sandwiches, momos, soups, kuzhi paniyaram, fresh juices, and milkshakes are prepared fresh when you order.',
      'Veg and non-veg items are clearly marked on our menu and handled separately during preparation.',
      'Fresh fruits and produce are washed daily and packed in clean food-grade boxes and cups.',
    ],
  },
};

const normalizeText = (value?: string) =>
  (value || '').replace(/nedungundrum/gi, 'Nedungundram').trim();

const buildFullAddress = (settings: ShopSettings) => {
  const parts = [settings.address, settings.landmark, settings.city]
    .map(normalizeText)
    .filter(Boolean);
  const seen = new Set<string>();
  const deduped: string[] = [];
  for (const part of parts) {
    for (const token of part.split(',').map((t) => t.trim()).filter(Boolean)) {
      const key = token.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        deduped.push(token);
      }
    }
  }
  return deduped.join(', ');
};

const isShopOpenNow = (now: Date = new Date()) => {
  const totalMinutes = now.getHours() * 60 + now.getMinutes();
  // 10:30 AM (630) to 9:00 PM (1260)
  return totalMinutes >= 630 && totalMinutes < 1260;
};

export const CafeWebsite: React.FC<CafeWebsiteProps> = ({
  menu,
  settings,
  auth,
  isAuthenticated,
  onSignIn,
  onSignOut,
  onUpdateAuth,
  onOpenBillingApp,
  onSubmitPreOrder,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | MenuCategory>('All');
  const [menuOpen, setMenuOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [menuCardOpen, setMenuCardOpen] = useState(false);
  const [activePolicy, setActivePolicy] = useState<PolicyKey | null>(null);
  const [isOpenNow, setIsOpenNow] = useState(() => isShopOpenNow());

  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const clickCountRef = useRef(0);
  const clickTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setIsOpenNow(isShopOpenNow()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuCardOpen && !activePolicy) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuCardOpen(false);
        setActivePolicy(null);
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [menuCardOpen, activePolicy]);

  // Triple-click on shop name opens owner admin modal
  const handleBrandClick = (e: React.MouseEvent) => {
    e.preventDefault();
    clickCountRef.current += 1;
    if (clickTimerRef.current) {
      window.clearTimeout(clickTimerRef.current);
    }
    if (clickCountRef.current >= 3) {
      clickCountRef.current = 0;
      clickTimerRef.current = null;
      setAdminModalOpen(true);
      return;
    }
    clickTimerRef.current = window.setTimeout(() => {
      if (clickCountRef.current === 1) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      clickCountRef.current = 0;
      clickTimerRef.current = null;
    }, 550);
  };

  // Event Booking state (preserved exactly)
  const [bkName, setBkName] = useState('');
  const [bkPhone, setBkPhone] = useState('');
  const [bkOccasion, setBkOccasion] = useState('Birthday Celebration');
  const [bkDate, setBkDate] = useState('');
  const [bkGuests, setBkGuests] = useState('25');
  const [bkNotes, setBkNotes] = useState('');
  const [bkError, setBkError] = useState('');
  const [bkSubmitted, setBkSubmitted] = useState<PreOrder | null>(null);

  const categoryTiles: { category: MenuCategory; label: string; image: string }[] = [
    {
      category: 'Snacks & Sandwiches',
      label: 'Snacks & Sandwiches',
      image: settings.websiteImages.snacks,
    },
    {
      category: 'Momos',
      label: 'Momos',
      image: settings.websiteImages.momos ?? settings.websiteImages.catering,
    },
    {
      category: 'Fresh Juices',
      label: 'Fresh Juices',
      image: settings.websiteImages.juices,
    },
    {
      category: 'Milkshakes',
      label: 'Milkshakes',
      image: settings.websiteImages.milkshakes,
    },
  ];

  const categoryRank = (c: MenuCategory) => {
    const idx = MENU_CATEGORY_ORDER.indexOf(c);
    return idx === -1 ? 99 : idx;
  };

  const visibleMenu = useMemo(() => {
    const active = menu
      .filter((item) => item.available)
      .slice()
      .sort((a, b) => categoryRank(a.category) - categoryRank(b.category));
    if (selectedCategory === 'All') return active;
    return active.filter((item) => item.category === selectedCategory);
  }, [menu, selectedCategory]);

  const groupedVisibleMenu = useMemo(() => {
    const groups: { category: MenuCategory; items: MenuItem[] }[] = [];
    for (const cat of MENU_CATEGORY_ORDER) {
      const items = visibleMenu.filter((i) => i.category === cat);
      if (items.length > 0) groups.push({ category: cat, items });
    }
    return groups;
  }, [visibleMenu]);

  const scrollToSection = (id: string) => {
    setMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCategoryJump = (category: MenuCategory) => {
    setSelectedCategory(category);
    const el = document.getElementById('menu');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBkError('');
    if (!bkName.trim() || !bkPhone.trim() || !bkDate) {
      setBkError('Please enter your name, phone number, and event date.');
      return;
    }
    const guestsNum = Math.max(5, parseInt(bkGuests, 10) || 10);
    const refNum = Math.floor(400 + Math.random() * 599);
    const booking: PreOrder = {
      id: `bk-${Date.now()}`,
      referenceCode: `BK-${refNum}`,
      customerName: bkName.trim(),
      phone: bkPhone.trim(),
      occasion: bkOccasion,
      eventDate: bkDate,
      guestCount: guestsNum,
      itemsSummary:
        bkNotes.trim() ||
        `Event platters of sandwiches, momos, paniyaram, fresh juices & milkshakes for ${guestsNum} guests`,
      createdAt: new Date().toISOString(),
      status: 'new',
    };
    onSubmitPreOrder(booking);
    setBkSubmitted(booking);
    setBkName('');
    setBkPhone('');
    setBkDate('');
    setBkNotes('');
  };

  const fullAddress = buildFullAddress(settings);
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`;
  const parcelFee = settings.parcelChargeAmount ?? 5;
  const menuCardSrc = settings.websiteImages.menuCard ?? IMG_MENU_CARD;
  const phoneHref = `tel:${settings.phone.replace(/\s+/g, '')}`;

  const bannerText = (
    settings.announcementBanner !== undefined
      ? settings.announcementBanner
      : `Open Daily ${settings.hours.replace(/\s*Daily$/i, '')} · Devaraja Nagar, Nedungundram, Chennai`
  ).trim();

  return (
    <div className="min-h-screen bg-white text-[#1F1D1A] flex flex-col pb-14 md:pb-0">
      {/* Editable Top Announcement Bar */}
      {bannerText ? (
        <div className="bg-[#C98E23] text-white text-[12px] font-medium py-2 px-4 text-center tracking-wide">
          <span className="font-num">{bannerText}</span>
        </div>
      ) : null}

      {/* Minimal Header — strictly shop name and one Menu button */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E7E1D6]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 md:h-[72px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleBrandClick}
            className="header-brand-font text-[26px] md:text-[30px] font-bold leading-none tracking-tight text-[#0B2E8A] whitespace-nowrap shrink-0 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E8A]"
          >
            {settings.shopName}
          </button>

          <div ref={menuContainerRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-controls="header-menu-dropdown"
              className={`inline-flex items-center gap-2 px-4 py-2 text-[13px] font-semibold tracking-wider uppercase border transition-colors cursor-pointer ${
                menuOpen
                  ? 'bg-[#0B2E8A] text-white border-[#0B2E8A]'
                  : 'bg-white text-[#1F1D1A] border-[#1F1D1A] hover:bg-[#0B2E8A] hover:text-white hover:border-[#0B2E8A]'
              }`}
            >
              {menuOpen ? <X className="w-4 h-4" /> : <MenuIcon className="w-4 h-4" />}
              <span>Menu</span>
            </button>

            {menuOpen && (
              <div
                id="header-menu-dropdown"
                role="menu"
                aria-label="Site navigation"
                className="absolute right-0 mt-2 w-56 bg-white border border-[#DED6C7] shadow-[0_14px_34px_-12px_rgba(31,29,26,0.22)] py-1.5 z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => scrollToSection('menu')}
                  className="w-full text-left px-5 py-3 text-[13px] font-semibold tracking-wide text-[#1F1D1A] hover:bg-[#EEF2FB] hover:text-[#0B2E8A] transition-colors cursor-pointer"
                >
                  Menu Card
                </button>
                <a
                  role="menuitem"
                  href={settings.swiggyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="block w-full text-left px-5 py-3 text-[13px] font-semibold tracking-wide text-[#1F1D1A] hover:bg-[#EEF2FB] hover:text-[#0B2E8A] transition-colors"
                >
                  Swiggy
                </a>
                <a
                  role="menuitem"
                  href={settings.zomatoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="block w-full text-left px-5 py-3 text-[13px] font-semibold tracking-wide text-[#1F1D1A] hover:bg-[#EEF2FB] hover:text-[#0B2E8A] transition-colors"
                >
                  Zomato
                </a>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => scrollToSection('bookings')}
                  className="w-full text-left px-5 py-3 text-[13px] font-semibold tracking-wide text-[#1F1D1A] hover:bg-[#EEF2FB] hover:text-[#0B2E8A] transition-colors cursor-pointer"
                >
                  Book for Events
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => scrollToSection('location')}
                  className="w-full text-left px-5 py-3 text-[13px] font-semibold tracking-wide text-[#1F1D1A] hover:bg-[#EEF2FB] hover:text-[#0B2E8A] transition-colors border-t border-[#EEE8DC] cursor-pointer"
                >
                  Contact
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Editorial Full-Width Hero Banner */}
        <section className="relative bg-[#0E1833] overflow-hidden">
          <div className="relative min-h-[420px] sm:min-h-[470px] lg:min-h-[500px] flex items-center">
            {settings.websiteImages.hero && (
              <img
                src={settings.websiteImages.hero}
                alt="Ice & Hot fresh juices, sandwiches, and snacks served at the counter"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#0B1224]/30 via-[#0B1224]/50 to-[#0B1224]/80 lg:from-transparent lg:via-[#0B1224]/30 lg:to-[#0B1224]/82"
            />

            <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 py-12 sm:py-16 flex justify-start lg:justify-end">
              <div className="max-w-xl text-left space-y-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#F5D68B] font-num">
                  {isOpenNow ? 'Open Now' : 'Closed'} · {settings.hours.replace(/\s*Daily$/i, '')}
                </p>
                <h1 className="header-brand-font text-[clamp(2.35rem,4.6vw,3.85rem)] font-medium leading-[1.08] tracking-[-0.01em] text-white">
                  Fresh juices &amp; hot snacks,{' '}
                  <em className="italic font-normal text-[#F7E6BE]">made to order.</em>
                </h1>
                <p className="text-[15px] sm:text-[16px] text-[#EEF2FA] leading-relaxed max-w-md">
                  Sandwiches, momos, kuzhi paniyaram, soups, fresh fruit juices and thick milkshakes
                  at Devaraja Nagar, Nedungundram.
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => scrollToSection('menu')}
                    className="min-h-[46px] px-7 py-3 bg-[#0B2E8A] hover:bg-[#072063] text-white text-[12px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
                  >
                    See Menu
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('delivery')}
                    className="min-h-[46px] px-7 py-3 bg-white hover:bg-[#F8F4EC] text-[#1F1D1A] text-[12px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
                  >
                    Order Online
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Centered Editorial Intro */}
        <section className="bg-white py-9 sm:py-11 px-5 sm:px-8 border-b border-[#EFEAE0]">
          <div className="max-w-2xl mx-auto text-center space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#0B2E8A]">
              Nedungundram, Chennai
            </p>
            <h2 className="text-[25px] sm:text-[30px] font-bold uppercase tracking-[0.06em] text-[#1F1D1A]">
              Fresh From Our Counter
            </h2>
            <p className="text-[14.5px] text-[#5C544B] leading-[1.7]">
              At Ice &amp; Hot, every sandwich, momo plate, paniyaram batch, herbal soup, fresh
              fruit juice and milkshake is prepared right when you order. Drop in between 10:30 AM
              and 9:00 PM, take away with a ₹{parcelFee} parcel pack, or order on Swiggy and Zomato.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setMenuCardOpen(true)}
                className="inline-flex items-center gap-2 min-h-[40px] px-6 py-2 border border-[#0B2E8A] bg-white hover:bg-[#0B2E8A] hover:text-white text-[12px] font-bold uppercase tracking-[0.14em] text-[#0B2E8A] transition-colors cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                View Menu Card
              </button>
            </div>
          </div>
        </section>

        {/* Edge-to-Edge Sharp Square Category Grid */}
        <section aria-label="Featured categories" className="bg-white py-5 sm:py-6">
          <div className="max-w-7xl mx-auto px-0 sm:px-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
              {categoryTiles.map((tile) => (
                <button
                  key={tile.category}
                  type="button"
                  onClick={() => handleCategoryJump(tile.category)}
                  className="group relative aspect-square w-full overflow-hidden bg-[#1D2433] text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E8A]"
                >
                  {tile.image && (
                    <img
                      src={tile.image}
                      alt={tile.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-black/44 group-hover:bg-black/54 transition-colors"
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-4 gap-3.5">
                    <h3 className="text-[15px] sm:text-[18px] font-bold uppercase tracking-[0.06em] text-white leading-snug drop-shadow-sm">
                      {tile.label}
                    </h3>
                    <span className="inline-block px-5 py-2 bg-white text-[#1F1D1A] text-[11px] font-bold uppercase tracking-[0.14em] group-hover:bg-[#0B2E8A] group-hover:text-white transition-colors">
                      Explore
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Full Commercial Menu Section */}
        <section id="menu" className="bg-white py-9 sm:py-12 scroll-mt-[72px]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5DDD0] pb-4">
              <div>
                <h2 className="text-[26px] sm:text-[32px] font-bold uppercase tracking-[0.05em] text-[#1F1D1A]">
                  Menu
                </h2>
                <p className="text-[13.5px] text-[#5C544B] mt-0.5 font-num">
                  All prices in INR · Takeaway parcel extra ₹{parcelFee} per order.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMenuCardOpen(true)}
                className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 border border-[#0B2E8A] text-[#0B2E8A] hover:bg-[#0B2E8A] hover:text-white text-[12px] font-bold uppercase tracking-[0.1em] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Printed Menu Card
              </button>
            </div>

            {/* Flat scrollable category bar */}
            <div
              role="tablist"
              aria-label="Filter menu by category"
              className="sticky top-16 md:top-[72px] z-20 -mx-5 px-5 sm:mx-0 sm:px-0 py-2.5 bg-white/95 backdrop-blur-sm border-b border-[#ECE6DA] flex items-center gap-2 overflow-x-auto no-scrollbar"
            >
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.06em] whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0B2E8A] text-white border-[#0B2E8A]'
                        : 'bg-[#F8F4EC] text-[#3A332B] border-[#E5DDD0] hover:border-[#0B2E8A] hover:text-[#0B2E8A]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Crisp two-column printed-menu layout */}
            <div id="menu-items-grid" className="space-y-8 pt-1">
              {groupedVisibleMenu.map(({ category, items }) => (
                <div key={category} className="space-y-1">
                  <div className="flex items-baseline justify-between border-b-2 border-[#0B2E8A] pb-1.5 mb-1">
                    <h3 className="text-[19px] sm:text-[21px] font-bold tracking-tight text-[#1F1D1A]">
                      {category}
                    </h3>
                    <span className="text-[12px] font-medium text-[#6B6258] tabular-nums">
                      {items.length} {items.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12">
                    {items.map((item) => (
                      <article
                        key={item.id}
                        className="py-4 border-b border-[#ECE6DA] flex items-center gap-4"
                      >
                        {item.image ? (
                          <div className="w-14 h-14 shrink-0 overflow-hidden bg-[#F8F4EC] border border-[#E5DDD0]">
                            <img
                              src={item.image}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : null}

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  aria-label={item.isVeg ? 'Vegetarian' : 'Non-Veg'}
                                  title={item.isVeg ? 'Vegetarian' : 'Non-Veg'}
                                  className={`inline-flex items-center justify-center w-3.5 h-3.5 border shrink-0 ${
                                    item.isVeg ? 'border-[#2E7D32]' : 'border-[#9E1B1F]'
                                  }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      item.isVeg ? 'bg-[#2E7D32]' : 'bg-[#9E1B1F]'
                                    }`}
                                  />
                                </span>
                                <h4 className="text-[15px] font-semibold text-[#1F1D1A] leading-snug">
                                  {item.name}
                                </h4>
                              </div>
                              {item.description ? (
                                <p className="text-[12.5px] text-[#6B6258] mt-1 leading-relaxed pl-[22px]">
                                  {item.description}
                                </p>
                              ) : null}
                            </div>

                            <span className="text-[15px] font-bold text-[#1F1D1A] tabular-nums shrink-0 pt-0.5">
                              {formatCurrency(item.price, settings.currencySymbol)}
                            </span>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Split 50/50 Editorial Section: Book for Events */}
        <section
          id="bookings"
          className="bg-[#F8F4EC] border-y border-[#E5DDD0] scroll-mt-[72px]"
        >
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2">
            <div className="relative aspect-square lg:aspect-auto lg:min-h-[520px] bg-[#24160E]">
              {settings.websiteImages.catering && (
                <img
                  src={settings.websiteImages.catering}
                  alt="Ice & Hot event catering platters with sandwiches and fresh juices"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              )}
            </div>

            <div className="px-5 sm:px-10 lg:px-12 py-10 lg:py-12 flex flex-col justify-center">
              <div className="max-w-lg w-full mx-auto lg:mx-0 space-y-5">
                <div className="space-y-2">
                  <h2 className="text-[25px] sm:text-[30px] font-bold uppercase tracking-[0.04em] text-[#1F1D1A] leading-tight">
                    Book for Events
                  </h2>
                  <p className="text-[14px] text-[#5C544B] leading-relaxed">
                    Ordering for a birthday, office gathering or family function? We pack fresh
                    sandwich trays, momos, kuzhi paniyaram, juices and milkshakes for 10 or more
                    guests.
                  </p>
                </div>

                {bkSubmitted ? (
                  <div className="bg-white border border-[#DED6C7] p-6 space-y-4">
                    <div className="w-10 h-10 bg-[#0B2E8A] text-white flex items-center justify-center">
                      <Check className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-[12px] font-bold uppercase tracking-wider text-[#0B2E8A] font-num">
                        Request {bkSubmitted.referenceCode} Received
                      </p>
                      <h3 className="text-xl font-bold text-[#1F1D1A]">
                        Thank you — we will call you soon
                      </h3>
                      <p className="text-sm text-[#5C544B] leading-relaxed">
                        We will call{' '}
                        <span className="font-semibold text-[#1F1D1A] font-num">
                          {bkSubmitted.phone}
                        </span>{' '}
                        to confirm your order for{' '}
                        <span className="font-semibold text-[#1F1D1A] font-num">
                          {bkSubmitted.eventDate}
                        </span>
                        .
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBkSubmitted(null)}
                      className="px-5 py-2.5 border border-[#0B2E8A] text-[12px] font-bold uppercase tracking-wider text-[#0B2E8A] hover:bg-[#0B2E8A] hover:text-white transition-colors cursor-pointer"
                    >
                      Book Another Event
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleBookingSubmit} className="space-y-3" noValidate>
                    {bkError && (
                      <div
                        role="alert"
                        className="text-xs text-[#072063] bg-[#EEF2FB] border border-[#C6D3F0] px-3.5 py-2.5 font-medium"
                      >
                        {bkError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="bk-name"
                          className="block text-[11px] font-bold uppercase tracking-wider text-[#3A332B] mb-1"
                        >
                          Your Name
                        </label>
                        <input
                          id="bk-name"
                          type="text"
                          value={bkName}
                          onChange={(e) => setBkName(e.target.value)}
                          placeholder="e.g., Priya Nair"
                          className="w-full min-h-[40px] px-3 bg-white border border-[#D4CBB9] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#0B2E8A]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="bk-phone"
                          className="block text-[11px] font-bold uppercase tracking-wider text-[#3A332B] mb-1"
                        >
                          Phone Number
                        </label>
                        <input
                          id="bk-phone"
                          type="tel"
                          value={bkPhone}
                          onChange={(e) => setBkPhone(e.target.value)}
                          placeholder="+91 98400 00000"
                          className="w-full min-h-[40px] px-3 bg-white border border-[#D4CBB9] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#0B2E8A]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-5">
                        <label
                          htmlFor="bk-occasion"
                          className="block text-[11px] font-bold uppercase tracking-wider text-[#3A332B] mb-1"
                        >
                          Occasion
                        </label>
                        <select
                          id="bk-occasion"
                          value={bkOccasion}
                          onChange={(e) => setBkOccasion(e.target.value)}
                          className="w-full min-h-[40px] px-2.5 bg-white border border-[#D4CBB9] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#0B2E8A]"
                        >
                          <option>Birthday Celebration</option>
                          <option>Office Team Event</option>
                          <option>College / School Fest</option>
                          <option>Family Function</option>
                          <option>Housewarming</option>
                        </select>
                      </div>
                      <div className="sm:col-span-4">
                        <label
                          htmlFor="bk-date"
                          className="block text-[11px] font-bold uppercase tracking-wider text-[#3A332B] mb-1"
                        >
                          Event Date
                        </label>
                        <input
                          id="bk-date"
                          type="date"
                          value={bkDate}
                          onChange={(e) => setBkDate(e.target.value)}
                          className="w-full min-h-[40px] px-2.5 bg-white border border-[#D4CBB9] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#0B2E8A]"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label
                          htmlFor="bk-guests"
                          className="block text-[11px] font-bold uppercase tracking-wider text-[#3A332B] mb-1"
                        >
                          Guests
                        </label>
                        <input
                          id="bk-guests"
                          type="number"
                          min={5}
                          max={500}
                          value={bkGuests}
                          onChange={(e) => setBkGuests(e.target.value)}
                          className="w-full min-h-[40px] px-3 bg-white border border-[#D4CBB9] text-sm tabular-nums text-[#1F1D1A] focus:outline-none focus:border-[#0B2E8A]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="bk-notes"
                        className="block text-[11px] font-bold uppercase tracking-wider text-[#3A332B] mb-1"
                      >
                        Items Needed
                      </label>
                      <textarea
                        id="bk-notes"
                        rows={3}
                        value={bkNotes}
                        onChange={(e) => setBkNotes(e.target.value)}
                        placeholder="e.g., 30 paneer sandwiches, 20 veg momos plates, 30 fresh juices…"
                        className="w-full p-3 bg-white border border-[#D4CBB9] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#0B2E8A] resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full min-h-[44px] bg-[#0B2E8A] hover:bg-[#072063] text-white text-[12px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
                    >
                      Book for Event
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Centered "ALSO AVAILABLE ON" Strip */}
        <section
          id="delivery"
          className="bg-white py-10 sm:py-12 px-5 sm:px-8 border-b border-[#EFEAE0] scroll-mt-[72px]"
        >
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <h2 className="text-[19px] sm:text-[22px] font-bold uppercase tracking-[0.12em] text-[#1F1D1A]">
              Also Available On
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto">
              <a
                href={settings.swiggyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group bg-white border border-[#E5DDD0] hover:border-[#FC8019] px-7 py-7 transition-colors flex flex-col items-center justify-center gap-2"
              >
                <span className="text-[28px] font-extrabold tracking-tight text-[#FC8019]">
                  swiggy
                </span>
                <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#5C544B] group-hover:text-[#1F1D1A]">
                  Order on Swiggy
                </span>
              </a>

              <a
                href={settings.zomatoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group bg-white border border-[#E5DDD0] hover:border-[#E23744] px-7 py-7 transition-colors flex flex-col items-center justify-center gap-2"
              >
                <span className="text-[28px] font-extrabold tracking-tight italic text-[#E23744]">
                  zomato
                </span>
                <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#5C544B] group-hover:text-[#1F1D1A]">
                  Order on Zomato
                </span>
              </a>
            </div>
          </div>
        </section>

        {/* Find Us / Contact Section with Google Street Map */}
        <section id="location" className="bg-[#F8F4EC] py-10 sm:py-12 scroll-mt-[72px]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center space-y-5">
              <div>
                <h2 className="text-[26px] sm:text-[32px] font-bold uppercase tracking-[0.05em] text-[#1F1D1A]">
                  Find Us
                </h2>
              </div>

              <div className="space-y-4 border-t border-[#DFD6C7] pt-5 text-[14.5px] text-[#3A332B]">
                <div className="flex items-start gap-3.5">
                  <MapPin className="w-4 h-4 text-[#0B2E8A] shrink-0 mt-1" />
                  <p className="leading-relaxed font-num">{fullAddress}</p>
                </div>

                <div className="flex items-start gap-3.5">
                  <Clock className="w-4 h-4 text-[#0B2E8A] shrink-0 mt-1" />
                  <div className="font-num">
                    <p className="font-semibold text-[#1F1D1A]">{settings.hours}</p>
                    <p className="text-[13px] text-[#5C544B] mt-0.5">
                      {isOpenNow ? 'Open right now' : 'Currently closed'} · Parcel extra ₹{parcelFee}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <Phone className="w-4 h-4 text-[#0B2E8A] shrink-0 mt-1" />
                  <a
                    href={phoneHref}
                    className="font-semibold text-[#1F1D1A] hover:text-[#0B2E8A] transition-colors font-num"
                  >
                    {settings.phone}
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center min-h-[42px] px-6 bg-[#0B2E8A] hover:bg-[#072063] text-white text-[12px] font-bold uppercase tracking-[0.14em] transition-colors"
                >
                  Get Directions
                </a>
                <a
                  href={phoneHref}
                  className="inline-flex items-center justify-center min-h-[42px] px-6 border border-[#0B2E8A] text-[#0B2E8A] hover:bg-[#0B2E8A] hover:text-white text-[12px] font-bold uppercase tracking-[0.14em] transition-colors"
                >
                  Call Shop
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <ShopGoogleMap
                shopName={settings.shopName}
                address={fullAddress}
                hours={settings.hours}
                lat={settings.mapLat}
                lng={settings.mapLng}
                directionsUrl={directionsUrl}
              />
            </div>
          </div>
        </section>

        {/* Full-Width Royal Blue 4-Column Service Strip */}
        <section aria-label="Shop highlights" className="bg-[#0B2E8A] text-white">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-5 text-center">
            <div className="flex flex-col items-center gap-1.5">
              <MapPin className="w-5 h-5 text-[#F5D68B]" />
              <span className="text-[11.5px] font-bold uppercase tracking-[0.12em]">
                Nedungundram, Chennai
              </span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <UtensilsCrossed className="w-5 h-5 text-[#F5D68B]" />
              <span className="text-[11.5px] font-bold uppercase tracking-[0.12em]">
                Made Fresh to Order
              </span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <CalendarDays className="w-5 h-5 text-[#F5D68B]" />
              <span className="text-[11.5px] font-bold uppercase tracking-[0.12em]">
                Book for Events
              </span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <Clock className="w-5 h-5 text-[#F5D68B]" />
              <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] font-num">
                10:30 AM – 9:00 PM Daily
              </span>
            </div>
          </div>
        </section>
      </main>

      {/* Deep Charcoal Footer */}
      <footer className="bg-[#222222] text-[#E6E2DC]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-2.5">
            <h2 className="header-brand-font text-[28px] font-bold text-white leading-none">
              {settings.shopName}
            </h2>
            <p className="text-[13.5px] text-[#C8C2B8] leading-relaxed">
              Fresh juices, sandwiches, momos, paniyaram, soups and milkshakes in Nedungundram,
              Chennai.
            </p>
            <p className="text-[12.5px] text-[#C8C2B8] font-num pt-1">{settings.hours}</p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-[12px] font-bold uppercase tracking-[0.14em] text-white">Menu</h3>
            <ul className="space-y-1.5 text-[13.5px] text-[#C8C2B8]">
              {(['Fresh Juices', 'Snacks & Sandwiches', 'Momos', 'Traditional Snacks', 'Soups', 'Milkshakes'] as MenuCategory[]).map(
                (cat) => (
                  <li key={cat}>
                    <button
                      type="button"
                      onClick={() => handleCategoryJump(cat)}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {cat}
                    </button>
                  </li>
                )
              )}
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-[12px] font-bold uppercase tracking-[0.14em] text-white">
              Important Links
            </h3>
            <ul className="space-y-1.5 text-[13.5px] text-[#C8C2B8]">
              {(
                [
                  { key: 'privacy', label: 'Privacy Policy' },
                  { key: 'terms', label: 'Terms & Conditions' },
                  { key: 'refund', label: 'Refund & Cancellation' },
                  { key: 'hygiene', label: 'Food Safety & Hygiene' },
                ] as const
              ).map((p) => (
                <li key={p.key}>
                  <button
                    type="button"
                    onClick={() => setActivePolicy(p.key)}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {p.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-[12px] font-bold uppercase tracking-[0.14em] text-white">
              Contact
            </h3>
            <div className="space-y-2 text-[13.5px] text-[#C8C2B8] font-num">
              <p className="leading-relaxed">{fullAddress}</p>
              <a
                href={phoneHref}
                className="flex items-center gap-2 hover:text-white transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#C98E23]" />
                {settings.phone}
              </a>
              {settings.email.trim() && (
                <a
                  href={`mailto:${settings.email.trim()}`}
                  className="flex items-center gap-2 hover:text-white transition-colors break-all"
                >
                  <Mail className="w-3.5 h-3.5 text-[#C98E23]" />
                  {settings.email.trim()}
                </a>
              )}
              <div className="flex items-center gap-4 pt-1.5 text-[12.5px] font-semibold">
                <a
                  href={settings.swiggyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#F5D68B] hover:text-white transition-colors"
                >
                  Swiggy
                </a>
                <a
                  href={settings.zomatoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#F5D68B] hover:text-white transition-colors"
                >
                  Zomato
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-[#9E988E] font-num">
            <span>
              © {new Date().getFullYear()} {settings.shopName}. All rights reserved.
            </span>
            <span>Devaraja Nagar, Nedungundram, Chennai 600127</span>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Action Bar */}
      <nav
        aria-label="Quick actions"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#DED6C7] grid grid-cols-3 h-14"
      >
        <a
          href={phoneHref}
          className="flex items-center justify-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-[#1F1D1A] active:bg-[#EEF2FB]"
        >
          <Phone className="w-4 h-4 text-[#0B2E8A]" />
          Call
        </a>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-[#1F1D1A] border-x border-[#ECE6DA] active:bg-[#EEF2FB]"
        >
          <Navigation className="w-4 h-4 text-[#0B2E8A]" />
          Directions
        </a>
        <button
          type="button"
          onClick={() => scrollToSection('delivery')}
          className="flex items-center justify-center gap-1.5 text-[12px] font-bold uppercase tracking-wider bg-[#0B2E8A] text-white active:bg-[#072063] cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          Order
        </button>
      </nav>

      {/* Printed Menu Card Lightbox */}
      {menuCardOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Printed Ice & Hot menu card"
          onClick={() => setMenuCardOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white max-w-4xl w-full overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3 bg-[#0B2E8A] text-white flex items-center justify-between">
              <span className="text-sm font-bold uppercase tracking-wider">
                Ice &amp; Hot Menu Card
              </span>
              <button
                type="button"
                onClick={() => setMenuCardOpen(false)}
                aria-label="Close menu card"
                className="p-1.5 hover:bg-white/15 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 bg-[#F8F4EC] max-h-[82vh] overflow-auto flex justify-center">
              {menuCardSrc ? (
                <img
                  src={menuCardSrc}
                  alt="Ice & Hot complete menu card"
                  className="w-full h-auto"
                />
              ) : (
                <p className="py-16 text-sm text-[#5C544B]">
                  Menu card photo has been removed. Upload a new one in Admin Settings.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Policy Modal */}
      {activePolicy && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={POLICY_DOCS[activePolicy].title}
          onClick={() => setActivePolicy(null)}
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#DED6C7] max-w-lg w-full overflow-hidden shadow-2xl"
          >
            <div className="px-6 py-4 bg-[#0B2E8A] text-white flex items-center justify-between">
              <h3 className="text-base font-bold uppercase tracking-wider">
                {POLICY_DOCS[activePolicy].title}
              </h3>
              <button
                type="button"
                onClick={() => setActivePolicy(null)}
                aria-label="Close policy dialog"
                className="p-1 hover:bg-white/15 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-sm text-[#3A332B] leading-relaxed">
              {POLICY_DOCS[activePolicy].paragraphs.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
            <div className="px-6 py-3.5 bg-[#F8F4EC] border-t border-[#E5DDD0] flex justify-end">
              <button
                type="button"
                onClick={() => setActivePolicy(null)}
                className="px-5 py-2 bg-[#0B2E8A] hover:bg-[#072063] text-white text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden Owner Admin Login & Download Billing App Modal */}
      <AdminAccessModal
        isOpen={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        auth={auth}
        isAuthenticated={isAuthenticated}
        onSignIn={onSignIn}
        onSignOut={onSignOut}
        onUpdateAuth={onUpdateAuth}
        onOpenBillingApp={() => {
          setAdminModalOpen(false);
          onOpenBillingApp();
        }}
      />
    </div>
  );
};
