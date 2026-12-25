// PlayVault i18n — Full English (EN), Russian (RU), Uzbek (UZ)

const I18N = {
  en: {
    navStore: 'Store', navLibrary: 'My Rentals', navAccount: 'Account', navAdmin: 'Admin', navBundles: 'Bundles', navPlans: 'Plans',
    searchBtn: 'Search', heroLive: 'INSTANT CLOUD RENTAL', heroRentBtn: 'Rent & Play Now', heroDetailsBtn: 'Game Details',
    heroWishlistBtn: '♡ Wishlist', heroWishlistedBtn: '♥ Wishlisted',
    m1: 'World-Famous AAA Titles', m2: 'Rent-to-Own Equity', m3: 'Cloud GPU Performance', m4: 'Redeem $10 Gift Code',
    ftTag: 'WEEKLY FREE CLOUD TRIAL · EPIC DROP', ftTitle: (t) => `Play ${t} Free for 3 Hours!`,
    ftBtnClaim: '🎁 Claim Free 3h Trial', ftBtnLaunch: '✓ Claimed — Launch',
    dealsEyebrow: 'Flash Deals · Up to 40% Off', dealsTitle: 'Weekend Rental Specials', endsIn: 'ENDS IN',
    catalogTitle: 'Browse All 74 Famous Games', catalogSub: 'Filter by genre, price, co-op, ray tracing, or compare up to 3 games side by side.',
    helpPick: '🎲 Help Me Pick', showingGames: (a, b) => `Showing ${a} of ${b} games`,
    searchPlaceholder: 'Search 74 games, studios, tags (e.g., Skyrim, CS2, Portal)...',
    allPlatforms: 'All Platforms',
    sortFeatured: 'Sort: Featured', sortPriceAsc: 'Price: Low to High', sortPriceDesc: 'Price: High to Low',
    sortRating: 'Highest Rated', sortSale: 'Biggest Discount', sortNewest: 'Newest Releases',
    smartSale: '🔥 On Sale', smartClassics: '🏆 Classics', smartCoop: '👥 Co-Op / Multi', smartRT: '✨ Ray Tracing', smart120: '⚡ 120 FPS', smartUnder: '💸 Under $2.50',
    from: 'From', hr: 'hr', rent: 'Rent', play: 'Play', ownedPass: 'OWNED PASS',
    rentBundle: 'Rent Bundle', bundlesEyebrow: 'Triple-Game Packs', bundlesTitle: 'Curated Rental Bundles',
    bundlesSub: 'Rent 3 iconic blockbusters together on a 24-Hour Day Pass and unlock instant 30–35% bundle savings.',
    howEyebrow: 'Built From the Best Stores', howTitle: 'How PlayVault Works',
    howSub: 'Combining Xbox Cloud speed, GeForce NOW RTX power, Steam community tools, and Rent-to-Own equity.',
    s1t: 'Pick a Game or Bundle', s1d: 'Choose from 24 top games, wishlist favorites, compare specs side by side, or grab this week’s free cloud trial.',
    s2t: 'Earn Points & Equity', s2d: 'Every rental earns Rewards Points AND builds 100% Rent-to-Own equity toward permanently unlocking the game.',
    s3t: 'Stream Right in Browser', s3d: 'Test your nearest edge server ping, launch in under 15 seconds, and save progress seamlessly across devices.',
    plansEyebrow: 'Play More, Pay Less', plansTitle: 'Optional Vault Memberships',
    plansSub: 'Pay-as-you-go anytime, or unlock up to 50% off every rental plus 3× Loyalty Points.',
    monthly: 'Monthly', annual: 'Annual', save20: 'Save 20%', activePlan: '✓ Active Plan', activate: 'Activate',
    faqEyebrow: 'Quick Answers', faqTitle: 'Frequently Asked Questions',
    recentTitle: 'Recently Viewed', clearHistory: 'Clear history',
    libEyebrow: 'Cloud Game Library', libTitle: 'My Active Rentals',
    libSub: 'Launch any rented game directly in your browser, extend time, or inspect order receipts.',
    joinSquad: 'Join Squad', backToStore: '← Browse More Games',
    statActive: 'Active Passes', statWallet: 'Wallet Balance', statPoints: 'Rewards Points', statHours: 'Hours Played',
    launchStream: '▶ Launch Stream', emptyLibTitle: 'Your rental vault is empty',
    emptyLibSub: 'Rent any famous blockbuster using your wallet credit or claim the weekly free trial!',
    exploreGames: 'Explore 24 Games', receiptsTitle: 'Order & Rental Receipts',
    cartTitle: 'Rental Cart', cartEmpty: 'Your rental cart is empty',
    cartEmptySub: 'Add any of our 24 games or bundles to start playing instantly.',
    checkoutBtn: 'Complete Rental & Unlock Now', applyBtn: 'Apply',
    subtotal: 'Subtotal', memberDisc: 'Member Discount', promoDisc: 'Promo Discount',
    totalDue: 'Total Due', rewardsEarn: 'Rewards Earned', walletAfter: 'Wallet After Purchase',
    switchAcc: 'Switch / Add Account', addCredit: '+ Add Credit',
    tabRewards: 'Rewards & XP', tabWishlist: 'Wishlist', tabEquity: 'Rent-to-Own Equity',
    tabGifts: 'Gift Cards & Redeem', tabGallery: 'Gallery & Trophies', tabSettings: 'Profile & Theme', tabOrders: 'Receipts & Devices',
    adminTitle: 'PlayVault Admin Dashboard',
    adminSub: 'Add new games live, toggle flash-sale discounts, create promo codes, and track revenue & RTX rig utilization.',
    adminBack: '← Back to Store',
    footerExplore: 'Explore', footerTools: 'Tools & Demo',
    footerNote: '24 blockbuster cloud rentals with multi-account switching, loyalty points, rent-to-own equity, wishlist, bundles, flash deals, gift codes (VAULT10), verified reviews & playable browser streaming.',
    soonEyebrow: 'Coming Soon · 2027–2028',
    soonTitle: 'Upcoming Releases Across All Marketplaces',
    soonSub: 'Tracked across Steam, PlayStation, Xbox & Epic. Tap Notify Me for day-one cloud rental access.',
    soonBadge: 'COMING SOON',
    notifyMe: '🔔 Notify Me',
    notified: '✓ Notified',
    daysAway: (d) => `${d} days away`,
    estLabel: 'Est.',
    perMo: '/ mo',
    perMoYearly: '/ mo billed yearly',
    planBadges: { 'Most Popular': 'Most Popular', 'Best Value': 'Best Value' },
    plansLocal: null,
    faqsLocal: null,
    langChanged: 'Language switched to English',
    ratingWord: 'Rating',
    saveWord: 'Save',
    rigsReady: (a, b) => `${a}/${b} Rigs Ready`,
    featuredTags: {
      'gta-v': 'Most Rented This Week',
      'elden-ring': 'Editor’s Choice · 96 Metacritic',
      'cyberpunk-2077': 'Path Tracing Showcase',
      'ghost-of-tsushima': 'Director’s Cut · 4K HDR'
    },
    synopses: {}
  },
  ru: {
    navStore: 'Магазин', navLibrary: 'Мои аренды', navAccount: 'Аккаунт', navAdmin: 'Админ', navBundles: 'Наборы', navPlans: 'Тарифы',
    searchBtn: 'Поиск', heroLive: 'МГНОВЕННАЯ ОБЛАЧНАЯ АРЕНДА', heroRentBtn: 'Арендовать и играть', heroDetailsBtn: 'Подробнее',
    heroWishlistBtn: '♡ В желаемое', heroWishlistedBtn: '♥ В желаемом',
    m1: 'Хитовых AAA-игр', m2: 'Выкуп через аренду', m3: 'Мощность облачных GPU', m4: 'Подарочный код на $10',
    ftTag: 'БЕСПЛАТНАЯ ПРОБНАЯ ИГРА НЕДЕЛИ', ftTitle: (t) => `Играйте в ${t} бесплатно 3 часа!`,
    ftBtnClaim: '🎁 Забрать 3 часа бесплатно', ftBtnLaunch: '✓ Получено — Запустить',
    dealsEyebrow: 'Скидки дня · до −40%', dealsTitle: 'Спецпредложения выходных', endsIn: 'ДО КОНЦА',
    catalogTitle: 'Все 74 популярные и легендарные игры', catalogSub: 'Фильтруйте по жанру, цене, классике, кооперативу или сравнивайте до 3 игр.',
    helpPick: '🎲 Подобрать игру', showingGames: (a, b) => `Показано ${a} из ${b} игр`,
    searchPlaceholder: 'Поиск 74 игр (например: Skyrim, CS2, Portal, Witcher)...',
    allPlatforms: 'Все платформы',
    sortFeatured: 'Сортировка: Популярные', sortPriceAsc: 'Цена: по возрастанию', sortPriceDesc: 'Цена: по убыванию',
    sortRating: 'Высокий рейтинг', sortSale: 'Макс. скидка', sortNewest: 'Новинки',
    smartSale: '🔥 Со скидкой', smartClassics: '🏆 Классика', smartCoop: '👥 Кооп / Онлайн', smartRT: '✨ Трассировка лучей', smart120: '⚡ 120 FPS', smartUnder: '💸 До $2.50',
    from: 'От', hr: 'ч', rent: 'Аренда', play: 'Играть', ownedPass: 'В БИБЛИОТЕКЕ',
    rentBundle: 'Взять набор', bundlesEyebrow: 'Наборы по 3 игры', bundlesTitle: 'Выгодные наборы аренды',
    bundlesSub: 'Арендуйте 3 хита сразу на 24 часа и сэкономьте 30–35%.',
    howEyebrow: 'Лучшее из всех магазинов', howTitle: 'Как работает PlayVault',
    howSub: 'Скорость Xbox Cloud, мощь GeForce NOW RTX, комьюнити Steam и выкуп игр через аренду.',
    s1t: 'Выберите игру или набор', s1d: '24 популярные игры, избранное, сравнение характеристик и бесплатная игра недели.',
    s2t: 'Копите баллы и выкуп', s2d: 'Каждая аренда приносит баллы и 100% засчитывается в выкуп полной версии игры.',
    s3t: 'Играйте прямо в браузере', s3d: 'Проверьте пинг до ближайшего сервера и запускайте игру менее чем за 15 секунд.',
    plansEyebrow: 'Играйте больше за меньшие деньги', plansTitle: 'Подписки Vault',
    plansSub: 'Платите разово или получите скидку до 50% на каждую аренду и 3× бонусных баллов.',
    monthly: 'Ежемесячно', annual: 'На год', save20: 'Скидка 20%', activePlan: '✓ Активный план', activate: 'Активировать',
    faqEyebrow: 'Частые вопросы', faqTitle: 'Вопросы и ответы',
    recentTitle: 'Недавно просмотренные', clearHistory: 'Очистить',
    libEyebrow: 'Облачная библиотека', libTitle: 'Мои активные аренды',
    libSub: 'Запускайте игры прямо в браузере, продлевайте время или смотрите чеки.',
    joinSquad: 'Войти в отряд', backToStore: '← Назад в магазин',
    statActive: 'Активные пропуска', statWallet: 'Баланс кошелька', statPoints: 'Бонусные баллы', statHours: 'Часов сыграно',
    launchStream: '▶ Запустить стрим', emptyLibTitle: 'Ваша библиотека пока пуста',
    emptyLibSub: 'Арендуйте любую игру с баланса кошелька или заберите бесплатную игру недели!',
    exploreGames: 'Смотреть 24 игры', receiptsTitle: 'История заказов и чеки',
    cartTitle: 'Корзина аренды', cartEmpty: 'Ваша корзина пуста',
    cartEmptySub: 'Добавьте любую из 24 игр или набор, чтобы начать играть сразу.',
    checkoutBtn: 'Оплатить и открыть доступ', applyBtn: 'Применить',
    subtotal: 'Подытог', memberDisc: 'Скидка подписки', promoDisc: 'Скидка по промокоду',
    totalDue: 'Итого к оплате', rewardsEarn: 'Будет начислено баллов', walletAfter: 'Баланс после покупки',
    switchAcc: 'Сменить / Создать аккаунт', addCredit: '+ Пополнить',
    tabRewards: 'Бонусы и XP', tabWishlist: 'Желаемое', tabEquity: 'Выкуп игры',
    tabGifts: 'Подарочные коды', tabGallery: 'Галерея и трофеи', tabSettings: 'Профиль и тема', tabOrders: 'Чеки и устройства',
    adminTitle: 'Панель администратора PlayVault',
    adminSub: 'Добавляйте игры, меняйте скидки, создавайте промокоды и следите за загрузкой RTX-серверов.',
    adminBack: '← Назад в магазин',
    footerExplore: 'Навигация', footerTools: 'Инструменты',
    footerNote: '24 популярные игры в облачной аренде с аккаунтами, баллами, выкупом, избранным, наборами, скидками, подарочными кодами (VAULT10), отзывами и запуском в браузере.',
    soonEyebrow: 'Скоро выйдут · 2027–2028',
    soonTitle: 'Ожидаемые релизы со всех площадок',
    soonSub: 'Отслеживаем Steam, PlayStation, Xbox и Epic. Нажмите «Уведомить», чтобы сыграть в первый день.',
    soonBadge: 'СКОРО',
    notifyMe: '🔔 Уведомить',
    notified: '✓ Подписка',
    daysAway: (d) => `Через ${d} дн.`,
    estLabel: 'Ожид.',
    perMo: '/ мес',
    perMoYearly: '/ мес при оплате за год',
    planBadges: { 'Most Popular': 'ПОПУЛЯРНЫЙ', 'Best Value': 'ЛУЧШАЯ ЦЕНА' },
    plansLocal: {
      casual: {
        tagline: 'Для тех, кто арендует игры по выходным.',
        features: [
          'Скидка 10% на все аренды и наборы',
          'Облачный стриминг 1080p / 60 FPS',
          'Хранение сохранений в облаке 30 дней',
          'Стандартная очередь (в среднем 15 сек)'
        ]
      },
      pro: {
        tagline: 'Идеальный баланс для любителей блокбастеров.',
        features: [
          'Скидка 25% на все аренды и наборы',
          'Серверы 1440p / 120 FPS HDR с низким пингом',
          '2× бонусных баллов за каждую аренду',
          'Сохранения 90 дней + приоритетная очередь'
        ]
      },
      ultimate: {
        tagline: 'Безлимитный доступ к облачным RTX 4090.',
        features: [
          'Скидка 50% на всё + 3× бонусных баллов',
          'Узлы RTX 4090 4K / 120 FPS с трассировкой лучей',
          'Бессрочное хранилище облачных сохранений',
          'Без очереди + семейный доступ (2 устройства)'
        ]
      }
    },
    faqsLocal: [
      {
        q: 'Нужен ли игровой ПК или консоль для арендованных игр?',
        a: 'Нет! Все игры запускаются на удалённых облачных серверах RTX 4090 и транслируются прямо в браузер на Windows, Mac, Chromebook, планшет или телефон. Подключите клавиатуру/мышь или Bluetooth-геймпад и играйте.'
      },
      {
        q: 'Как работает выкуп игры через аренду (Rent-to-Own)?',
        a: 'Каждый потраченный на аренду доллар автоматически засчитывается в долю выкупа в вашем аккаунте! Когда сумма достигнет полной цены игры, вы забираете её навсегда без доплат.'
      },
      {
        q: 'Можно ли переключать аккаунты или дарить аренду друзьям?',
        a: 'Да! Нажмите кнопку аккаунта в правом верхнем углу, чтобы переключиться между 3 демо-аккаунтами или создать свой. В окне любой игры нажмите «Подарить пропуск», чтобы создать код GIFT-PV.'
      },
      {
        q: 'Какие промокоды и подарочные коды можно проверить?',
        a: 'В корзине работают промокоды PLAY20 (−20%), FIRSTFREE (−$5), WEEKEND15 (−15%) и VIP30 (−30%). В разделе Аккаунт → Подарочные коды введите VAULT10 для получения $10 на баланс!'
      },
      {
        q: 'Как работают бонусные баллы?',
        a: 'Вы получаете 100 баллов за каждый $1 (200 с Pro Gamer, 300 с Ultimate Vault). Обменивайте баллы в разделе Аккаунт → Бонусы и XP на баланс кошелька, бесплатные пропуска или апгрейд подписки.'
      }
    ],
    langChanged: 'Язык изменён на Русский',
    ratingWord: 'Рейтинг',
    saveWord: 'Экономия',
    rigsReady: (a, b) => `${a}/${b} серверов свободно`,
    featuredTags: {
      'gta-v': 'Хит недели по аренде',
      'elden-ring': 'Выбор редакции · 96 Metacritic',
      'cyberpunk-2077': 'Демонстрация трассировки лучей',
      'ghost-of-tsushima': 'Режиссёрская версия · 4K HDR'
    },
    synopses: {
      'gta-v': 'Окунитесь в солнечные улицы Лос-Сантоса и округа Блэйн. Переключайтесь между тремя героями и проворачивайте дерзкие ограбления — без загрузки 115 ГБ.',
      'elden-ring': 'Восстань, Погасший, и следуй зову благодати, чтобы обрести силу Кольца Элден. Исследуйте Междуземье и дополнение Shadow of the Erdtree на серверах с минимальной задержкой.',
      'cyberpunk-2077': 'Откройте Найт-Сити на максимальных настройках без дорогой видеокарты. Станьте наёмником Ви и пройдите шпионский триллер Phantom Liberty прямо в облаке.',
      'ghost-of-tsushima': 'Отправляйтесь в феодальную Японию в роли Дзина Сакая. Острые дуэли на катанах, остров Ики и режим Куросавы в потрясающем 4K HDR.',
      'it-takes-two': 'Игра года для совместного прохождения! Пригласите друга бесплатно — одной аренды хватит на двоих онлайн или на одном экране.'
    }
  },
  uz: {
    navStore: "Do'kon", navLibrary: 'Ijaralarim', navAccount: 'Akkaunt', navAdmin: 'Admin', navBundles: "To'plamlar", navPlans: 'Tariflar',
    searchBtn: 'Qidiruv', heroLive: 'TEZKOR BULUTLI IJARA', heroRentBtn: "Ijaraga olish va o'ynash", heroDetailsBtn: 'Batafsil',
    heroWishlistBtn: '♡ Istaklarda', heroWishlistedBtn: '♥ Saqlangan',
    m1: "Mashhur AAA o'yinlar", m2: 'Sotib olish ulushi', m3: 'Bulutli GPU quvvati', m4: "$10 sovg'a kodi",
    ftTag: "HAFTANING BEPUL O'YINI · EPIC DROP", ftTitle: (t) => `${t} o'yinini 3 soat bepul o'ynang!`,
    ftBtnClaim: '🎁 3 soat bepul olish', ftBtnLaunch: '✓ Olingan — Boshlash',
    dealsEyebrow: 'Chegirmalar · 40% gacha', dealsTitle: 'Dam olish kuni takliflari', endsIn: 'TUGASHIGACHA',
    catalogTitle: "Barcha 74 mashhur va afsonaviy o'yinlar", catalogSub: "Janr, narx, klassika, ko-op bo'yicha saralang yoki 3 tagacha o'yinni solishtiring.",
    helpPick: "🎲 O'yin tanlash", showingGames: (a, b) => `${b} tadan ${a} ta o'yin ko'rsatilmoqda`,
    searchPlaceholder: "74 o'yin qidiring (masalan: Skyrim, CS2, Portal)...",
    allPlatforms: 'Barcha platformalar',
    sortFeatured: 'Saralash: Mashhurlari', sortPriceAsc: 'Narx: Arzondan qimmatga', sortPriceDesc: 'Narx: Qimmatdan arzonga',
    sortRating: 'Yuqori reyting', sortSale: 'Eng katta chegirma', sortNewest: 'Yangi chiqqanlar',
    smartSale: '🔥 Chegirmada', smartClassics: '🏆 Klassika', smartCoop: "👥 Ko-op / Do'stlar bilan", smartRT: '✨ Ray Tracing', smart120: '⚡ 120 FPS', smartUnder: '💸 $2.50 gacha',
    from: 'Dan', hr: 's', rent: 'Ijara', play: "O'ynash", ownedPass: 'MAVJUD',
    rentBundle: "To'plamni olish", bundlesEyebrow: "3 o'yinlik to'plamlar", bundlesTitle: "Foydali ijara to'plamlari",
    bundlesSub: "3 ta xit o'yinni 24 soatga birga ijaraga oling va 30–35% tejang.",
    howEyebrow: "Eng yaxshi do'konlardan", howTitle: 'PlayVault qanday ishlaydi',
    howSub: "Xbox Cloud tezligi, GeForce NOW RTX quvvati, Steam imkoniyatlari va ijaradan sotib olish ulushi.",
    s1t: "O'yin yoki to'plam tanlang", s1d: "24 ta mashhur o'yin, istaklar ro'yxati, solishtirish va haftaning bepul sinovi.",
    s2t: 'Ball va ulush yig‘ing', s2d: "Har bir ijara bonus ball beradi va o'yinni doimiy sotib olish uchun 100% ulush bo'ladi.",
    s3t: "Brauzerda darhol o'ynang", s3d: "Eng yaqin server pingini tekshiring va 15 soniya ichida o'yinni ishga tushiring.",
    plansEyebrow: "Ko'proq o'ynang, kamroq to'lang", plansTitle: 'Vault obunalari',
    plansSub: "Istalgan payt alohida ijaraga oling yoki 50% gacha chegirma va 3× bonus ball oling.",
    monthly: 'Oylik', annual: 'Yillik', save20: '20% tejang', activePlan: '✓ Faol tarif', activate: 'Faollashtirish',
    faqEyebrow: 'Tez javoblar', faqTitle: "Ko'p so'raladigan savollar",
    recentTitle: "Yaqinda ko'rilganlar", clearHistory: 'Tozalash',
    libEyebrow: 'Bulutli kutubxona', libTitle: 'Faol ijaralarim',
    libSub: "O'yinlarni brauzerda darhol ishga tushiring, vaqtni uzaytiring yoki cheklarni ko'ring.",
    joinSquad: "Jamoaga qo'shilish", backToStore: "← Do'konga qaytish",
    statActive: 'Faol ijaralar', statWallet: 'Hamyon balansi', statPoints: 'Bonus ballar', statHours: "O'ynalgan soatlar",
    launchStream: '▶ Strimni boshlash', emptyLibTitle: "Kutubxonangiz hozircha bo'sh",
    emptyLibSub: "Hamyon balansingizdan foydalanib o'yin ijaraga oling yoki haftalik bepul sinovni oling!",
    exploreGames: "24 o'yinni ko'rish", receiptsTitle: 'Buyurtma va cheklar tarixi',
    cartTitle: 'Ijara savatchasi', cartEmpty: "Savatchangiz bo'sh",
    cartEmptySub: "Darhol o'ynash uchun 24 o'yindan biri yoki to'plamni qo'shing.",
    checkoutBtn: "To'lash va ochish", applyBtn: "Qo'llash",
    subtotal: 'Oraliq jami', memberDisc: 'Obuna chegirmasi', promoDisc: 'Promokod chegirmasi',
    totalDue: "Jami to'lov", rewardsEarn: 'Beriladigan ballar', walletAfter: "Xariddan keyingi balans",
    switchAcc: 'Akkaunt almashtirish', addCredit: '+ Hisobni to‘ldirish',
    tabRewards: 'Bonuslar va XP', tabWishlist: 'Istaklar', tabEquity: 'Sotib olish ulushi',
    tabGifts: "Sovg'a kodlari", tabGallery: 'Galereya va yutuqlar', tabSettings: 'Profil va mavzu', tabOrders: 'Cheklar va qurilmalar',
    adminTitle: 'PlayVault Admin Paneli',
    adminSub: "Yangi o'yin qo'shing, chegirmalarni boshqaring, promokod yarating va RTX yuklanishini kuzating.",
    adminBack: "← Do'konga qaytish",
    footerExplore: "Bo'limlar", footerTools: 'Asboblar',
    footerNote: "24 ta mashhur o'yin bulutli ijarasi: akkauntlar, ballar, sotib olish ulushi, istaklar, to'plamlar, chegirmalar, sovg'a kodlari (VAULT10), sharhlar va brauzerda o'ynash.",
    soonEyebrow: 'Tez kunda · 2027–2028',
    soonTitle: "Barcha platformalardagi kutilayotgan o'yinlar",
    soonSub: "Steam, PlayStation, Xbox va Epic do'konlaridan kuzatildi. Birinchi kunda o'ynash uchun xabar oling.",
    soonBadge: 'TEZ KUNDA',
    notifyMe: '🔔 Xabar berish',
    notified: '✓ Saqlandi',
    daysAway: (d) => `${d} kun qoldi`,
    estLabel: 'Taxm.',
    perMo: '/ oy',
    perMoYearly: '/ oy (yillik to‘lov)',
    planBadges: { 'Most Popular': 'ENG MASHHUR', 'Best Value': 'ENG FOYDALI' },
    plansLocal: {
      casual: {
        tagline: "Dam olish kunlari o'ynaydiganlar uchun.",
        features: [
          "Har bir ijara va to'plamga 10% chegirma",
          '1080p / 60 FPS bulutli striming',
          '30 kunlik bulutli saqlash xotirasi',
          "Oddiy server navbati (o'rtacha 15 soniya)"
        ]
      },
      pro: {
        tagline: "Xit o'yinlarni sevuvchilar uchun eng qulay tarif.",
        features: [
          "Har bir ijara va to'plamga 25% chegirma",
          '1440p / 120 FPS HDR past kechikishli serverlar',
          'Har bir ijaraga 2× bonus ballar',
          '90 kunlik saqlash + tezkor navbat'
        ]
      },
      ultimate: {
        tagline: "Cheksiz RTX 4090 bulutli o'yin quvvati.",
        features: [
          'Barcha ijaraga 50% chegirma + 3× bonus ball',
          '4K / 120 FPS Path-Tracing RTX 4090 serverlar',
          'Cheksiz doimiy bulutli saqlash xotirasi',
          'Navbatsiz kirish + oilaviy ulashish (2 qurilma)'
        ]
      }
    },
    faqsLocal: [
      {
        q: "Ijaraga olingan o'yinlar uchun kuchli kompyuter yoki konsol kerakmi?",
        a: "Yo'q! Barcha o'yinlar bizning masofaviy RTX 4090 bulutli serverlarimizda ishlaydi va Windows, Mac, planshet yoki telefon brauzerida to'g'ridan-to'g'ri ochiladi. Klaviatura/sichqoncha yoki Bluetooth geympad ulang va o'ynang."
      },
      {
        q: "Rent-to-Own (ijaradan sotib olish ulushi) qanday ishlaydi?",
        a: "Ijaraga sarflangan har bir dollar akkauntingizda o'yinni sotib olish ulushi sifatida yig'iladi! Ulush to'liq narxga yetganda, o'yinni qo'shimcha to'lovsiz doimiy ochib olasiz."
      },
      {
        q: "Akkauntlarni almashtirish yoki do'stlarga sovg'a yuborish mumkinmi?",
        a: "Ha! O'ng yuqori burchakdagi akkaunt tugmasini bosib 3 ta demo akkauntdan biriga o'ting yoki yangi yarating. Istalgan o'yin oynasida «Gift Pass» bosib GIFT-PV kod yarating."
      },
      {
        q: "Qaysi promokod va sovg'a kodlarini sinash mumkin?",
        a: "Savatchada PLAY20 (20% chegirma), FIRSTFREE ($5 chegirma), WEEKEND15 (15%) va VIP30 (30%) kodlarini ishlating. Akkaunt → Sovg'a kodlari bo'limida VAULT10 kodini kiriting ($10 bepul)!"
      },
      {
        q: "Bonus ballar qanday ishlaydi?",
        a: "Har $1 xarid uchun 100 ball olasiz (Pro Gamer bilan 200, Ultimate Vault bilan 300 ball). Ballarni Akkaunt → Bonuslar bo'limida balans, bepul kunlik ijara yoki tarifga almashtiring."
      }
    ],
    langChanged: "Til O'zbekchaga o'zgartirildi",
    ratingWord: 'Reyting',
    saveWord: 'Tejash',
    rigsReady: (a, b) => `${a}/${b} server tayyor`,
    featuredTags: {
      'gta-v': 'Haftaning eng mashhur ijarasi',
      'elden-ring': 'Tahririyat tanlovi · 96 Metacritic',
      'cyberpunk-2077': 'Path Tracing namoyishi',
      'ghost-of-tsushima': 'Rejissyor versiyasi · 4K HDR'
    },
    synopses: {
      'gta-v': "Los Santos va Blaine County ko'chalariga sho'ng'ing. Uch nafar qahramon bilan katta o'g'riliklarni amalga oshiring — 115 GB yuklab olmasdan.",
      'elden-ring': "Turing, Tarnished, va inoyat nuri bilan Elden Ring kuchiga ega bo'ling. Shadow of the Erdtree kengaytmasi bilan Lands Between olamini eng past kechikishda o'rganing.",
      'cyberpunk-2077': "Qimmat videokartasiz Night City shahrini maksimal grafikada ko'ring. V roliga kiring va Phantom Liberty kengaytmasini bulutda o'ynang.",
      'ghost-of-tsushima': "Jin Sakai sifatida feodal Yaponiyaga sayohat qiling. Katana janglari, Iki oroli va Kurosawa rejimi ajoyib 4K HDR sifatida.",
      'it-takes-two': "Yilning eng yaxshi ko-op o'yini! Do'stingizni bepul taklif qiling — bitta ijara ikki kishi uchun yetarli."
    }
  }
};

function getT(lang) {
  return I18N[lang] || I18N.en;
}

function applyLanguage(lang) {
  const t = getT(lang);
  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  const setAttr = (id, attr, val) => { const el = document.getElementById(id); if (el) el.setAttribute(attr, val); };

  document.documentElement.lang = lang;
  setText('navStore', t.navStore);
  const libBtn = document.getElementById('navLibrary');
  if (libBtn && libBtn.childNodes[0]) libBtn.childNodes[0].textContent = `${t.navLibrary} `;
  setText('navAccount', t.navAccount);
  setText('navAdmin', t.navAdmin);

  document.querySelectorAll('a[data-scroll="bundles"]').forEach(el => { el.textContent = t.navBundles; });
  document.querySelectorAll('a[data-scroll="memberships"]').forEach(el => { el.textContent = t.navPlans; });
  const cmdLbl = document.querySelector('.cmd-label');
  if (cmdLbl) cmdLbl.textContent = t.searchBtn;

  const liveTag = document.querySelector('.tag-live');
  if (liveTag) liveTag.innerHTML = `<span class="pulse-dot sm"></span> ${t.heroLive}`;
  setText('heroDetailsBtn', t.heroDetailsBtn);
  const rentBtn = document.getElementById('heroRentBtn');
  if (rentBtn) rentBtn.innerHTML = `<svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18"><path d="M6.5 4.5l9 5.5-9 5.5V4.5z"/></svg> ${t.heroRentBtn}`;

  // Metrics strip
  const mLabels = document.querySelectorAll('.metric-label');
  [t.m1, t.m2, t.m3, t.m4].forEach((txt, i) => { if (mLabels[i]) mLabels[i].textContent = txt; });

  // Flash deals & catalog
  setText('openQuizBtn', t.helpPick);
  setAttr('searchInput', 'placeholder', t.searchPlaceholder);
  const pf = document.getElementById('platformFilter');
  if (pf && pf.options[0]) pf.options[0].textContent = t.allPlatforms;
  const sf = document.getElementById('sortSelect');
  if (sf && sf.options.length >= 6) {
    sf.options[0].textContent = t.sortFeatured;
    sf.options[1].textContent = t.sortPriceAsc;
    sf.options[2].textContent = t.sortPriceDesc;
    sf.options[3].textContent = t.sortRating;
    sf.options[4].textContent = t.sortSale;
    sf.options[5].textContent = t.sortNewest;
  }

  const smartMap = { sale: t.smartSale, classics: t.smartClassics, coop: t.smartCoop, rayTracing: t.smartRT, fps120: t.smart120, under250: t.smartUnder };
  document.querySelectorAll('[data-smart]').forEach(btn => {
    if (smartMap[btn.dataset.smart]) btn.textContent = smartMap[btn.dataset.smart];
  });

  const qText = (sel, val) => { const el = document.querySelector(sel); if (el) el.textContent = val; };
  qText('#deals .eyebrow-pill', t.dealsEyebrow);
  qText('#deals .section-title', t.dealsTitle);
  qText('.deal-countdown span', t.endsIn);

  qText('#catalog .section-title', t.catalogTitle);
  qText('#catalog .section-sub', t.catalogSub);
  qText('#recentlyViewedWrap h3', t.recentTitle);
  setText('clearRecentBtn', t.clearHistory);

  qText('#bundles .eyebrow-pill', t.bundlesEyebrow);
  qText('#bundles .section-title', t.bundlesTitle);
  qText('#bundles .section-sub', t.bundlesSub);
  setText('soonEyebrow', t.soonEyebrow);
  setText('soonTitle', t.soonTitle);
  setText('soonSub', t.soonSub);

  // How It Works
  qText('#how-it-works .eyebrow-pill', t.howEyebrow);
  qText('#how-it-works .section-title', t.howTitle);
  qText('#how-it-works .section-sub', t.howSub);
  const stepCards = document.querySelectorAll('#how-it-works .step-card');
  [[t.s1t, t.s1d], [t.s2t, t.s2d], [t.s3t, t.s3d]].forEach(([h, p], i) => {
    if (stepCards[i]) {
      stepCards[i].querySelector('h3').textContent = h;
      stepCards[i].querySelector('p').textContent = p;
    }
  });

  // Plans & FAQ
  qText('#memberships .eyebrow-pill', t.plansEyebrow);
  qText('#memberships .section-title', t.plansTitle);
  qText('#memberships .section-sub', t.plansSub);
  setText('billMonthly', t.monthly);
  const billAnn = document.getElementById('billAnnual');
  if (billAnn) billAnn.innerHTML = `${t.annual} <span class="save-badge">${t.save20}</span>`;
  qText('#faq .eyebrow-pill', t.faqEyebrow);
  qText('#faq .section-title', t.faqTitle);

  // Library
  qText('#libraryView .eyebrow-pill', t.libEyebrow);
  qText('#libraryView .section-title', t.libTitle);
  qText('#libraryView .section-sub', t.libSub);
  setText('joinRoomBtn', t.joinSquad);
  setText('backToStoreBtn', t.backToStore);
  const statLabels = document.querySelectorAll('#libraryView .stat-label');
  [t.statActive, t.statWallet, t.statPoints, t.statHours].forEach((txt, i) => { if (statLabels[i]) statLabels[i].textContent = txt; });
  qText('#libraryEmpty h3', t.emptyLibTitle);
  qText('#libraryEmpty p', t.emptyLibSub);
  setText('exploreFromEmptyBtn', t.exploreGames);
  qText('#historySection .history-title', t.receiptsTitle);

  // Account
  setText('openSwitchAccountBtn', t.switchAcc);
  setText('accTopUpBtn', t.addCredit);
  const tabMap = { rewards: t.tabRewards, wishlist: t.tabWishlist, equity: t.tabEquity, gifts: t.tabGifts, gallery: t.tabGallery, settings: t.tabSettings, orders: t.tabOrders };
  document.querySelectorAll('.acc-tab').forEach(btn => {
    if (tabMap[btn.dataset.acctab]) btn.textContent = tabMap[btn.dataset.acctab];
  });

  // Cart & Admin
  qText('.drawer-header h2', t.cartTitle);
  setText('checkoutBtn', t.checkoutBtn);
  setText('applyPromoBtn', t.applyBtn);
  qText('#adminView .section-title', t.adminTitle);
  qText('#adminView .section-sub', t.adminSub);
  setText('adminBackToStoreBtn', t.adminBack);

  // Footer
  qText('.footer-note', t.footerNote);
  const fHeads = document.querySelectorAll('.footer-links-group h4');
  if (fHeads[0]) fHeads[0].textContent = t.footerExplore;
  if (fHeads[1]) fHeads[1].textContent = t.footerTools;
  return t;
}
