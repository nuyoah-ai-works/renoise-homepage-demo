/* ==========================================================================
   Renoise · Scheme 3 v3: Feed-First Showcase (沉浸发现流首页)
   Pure Vanilla ES6 + window.RenoiseMotion (./shared/motion-engine.js)
   ========================================================================== */

(() => {
  'use strict';

  const RM = window.RenoiseMotion || {
    initSlidingTabs: () => ({ update() {}, sync() {}, destroy() {} }),
    wipeSwap: (el, fn) => {
      const node = typeof el === 'string' ? document.querySelector(el) : el;
      return Promise.resolve(node && typeof fn === 'function' ? fn(node) : undefined);
    },
    animateNumber: (el, _from, to, fmt) => {
      if (el) el.textContent = typeof fmt === 'function' ? fmt(to) : String(to);
      return { cancel() {} };
    },
    initMagnetic: () => ({ destroy() {} }),
    initHairlineSpotlight: () => ({ destroy() {} }),
    flipGrid: (container, fn) => {
      const node = typeof container === 'string' ? document.querySelector(container) : container;
      if (node && typeof fn === 'function') fn(node);
    },
  };

  // ========================================================================
  // 1. AUDITED DATA CATALOGS (15 Exact Local Assets, 100% Chinese UI)
  // ========================================================================
  const SPOTLIGHT_DROPS = [
    {
      modelId: 'happywan',
      dotStatus: 'day0',
      dotText: 'HappyWan · Day-0 首发',
      chipTone: 'emerald',
      chipText: '返还 105% 积分',
      title: 'HappyWan 首发上线，直连全球 44+ 音视频大模型',
      sub: '45 秒电影级多镜连贯叙事 · 70 张参考图强一致 · 首发窗口返还 105% 积分',
      img: './assets/hero-cinema.png',
      videoSrc: './assets/videos/trailer-happywan.mp4',
      watchVideoId: 'silicon',
      watchLabel: '观看样片',
      starterPrompt: '赛博雨夜高架桥上，银色概念跑车极速漂移穿行，35mm 变形宽银幕镜头，45 秒多镜连贯电影叙事',
    },
    {
      modelId: 'magi-2',
      dotStatus: 'day0',
      dotText: 'MAGI-2 · Day-0 首发',
      chipTone: 'vermilion',
      chipText: '自回归物理引擎',
      title: 'MAGI-2 真实物理世界引擎，30 秒长镜连贯直出',
      sub: '1080p 原生高清 · 精准流体光影与高张力动作运镜 · $0.052/s 起',
      img: './assets/model-magi2.png',
      videoSrc: './assets/videos/trailer-magi2.mp4',
      watchVideoId: 'chase',
      watchLabel: '观看样片',
      starterPrompt: '黄昏高架城市峡谷极速跑酷追逐，低角度手持跟拍，真实尘土与衣摆惯性物理，30 秒连贯动作长镜',
    },
    {
      modelId: 'seedance-25-flash',
      dotStatus: 'amber',
      dotText: 'Seedance 2.5 Flash · 2× 极速',
      chipTone: 'amber',
      chipText: '4K HDR · $0.048/s',
      title: 'Seedance 2.5 Flash 推理翻倍，商业 4K 广告即刻交付',
      sub: '速度提升 2 倍 · 珠宝玻璃微距材质精准还原 · 电商 TVC 首选',
      img: './assets/model-seedance.png',
      videoSrc: './assets/videos/trailer-seedance.mp4',
      watchVideoId: 'luxury',
      watchLabel: '观看样片',
      starterPrompt: '黑曜石水镜之上矗立黑金玻璃香水瓶，琥珀金丝光液缓慢缠绕瓶身，4K 120fps 商业棚拍微距环绕运镜',
    },
    {
      modelId: 'seedream-55',
      dotStatus: 'audio',
      dotText: 'Seedream 5.5 · Day-0 图像',
      chipTone: 'indigo',
      chipText: '原生透明 PNG · $0.012/张',
      title: 'Seedream 5.5 像素级局部精编，原生输出透明通道',
      sub: '指哪改哪零伪影 · 精准中英商业海报文字排版 · 一键送入视频工作流',
      img: './assets/model-seedream.png',
      videoSrc: './assets/videos/trailer-seedream.mp4',
      watchVideoId: 'fashion',
      watchLabel: '观看样片',
      starterPrompt: '极简高定美妆瓶身主视觉图，原生纯透明 PNG 通道，精准中文海报标题与锐利玻璃高光反射',
    },
    {
      modelId: 'seed-audio-15',
      dotStatus: 'audio',
      dotText: 'Seed Audio 1.5 · 影视音频',
      chipTone: 'indigo',
      chipText: '30+ 语种 · 智能分轨',
      title: 'Seed Audio 1.5 多语种情感配音与原混音智能分轨',
      sub: '人声 / 配乐 / 环境音效独立轨道母带输出 · $0.084/分 起',
      img: './assets/model-audio.png',
      videoSrc: './assets/videos/trailer-audio.mp4',
      watchVideoId: 'silicon',
      watchLabel: '观看样片',
      starterPrompt: '为 45 秒科幻预告片生成中英日三语低沉磁性旁白，并自动分离人声、交响配乐与雨夜环境拟音三轨母带',
    },
  ];

  const ACCENT_PALETTES = {
    vermilion: { label: '朱砂红', hex: '#F05636', rgb: '240, 86, 54', inkDark: '#FF866A', inkLight: '#C63417' },
    amber: { label: '琥珀金', hex: '#D97706', rgb: '217, 119, 6', inkDark: '#FBBF24', inkLight: '#9A4D04' },
    indigo: { label: '靛蓝紫', hex: '#6366F1', rgb: '99, 102, 241', inkDark: '#A5B4FC', inkLight: '#3730A3' },
    emerald: { label: '翡翠青', hex: '#10B981', rgb: '16, 185, 129', inkDark: '#6EE7B7', inkLight: '#065F46' },
  };

  const I18N_DICT = {
    zh: {
      htmlLang: 'zh-CN',
      langLabel: '简体中文',
      toast: '已切换至简体中文',
      promoChip: '限时订阅特惠',
      promoCopy: 'Advanced 年付 2.1 折（$42/月，立省 $1,896）· HappyWan 首发返 105%',
      promoCta: '前往订阅 →',
      navOffersPill: '2.1折特惠',
      navHome: '首页',
      navCreate: '创作',
      navAssets: '资产管理',
      navStudios: '工作室',
      navMcp: 'MCP',
      navCommunity: '创作者社区',
      navAffiliate: '推广计划',
      navMore: '更多',
      navLogin: '登录',
      heroBadge: 'Day-0 同步接入全球 44+ 音视频大模型',
      heroGreeting: '你好，今天想要创作什么？',
      modeDialog: '对话创作',
      modeCanvas: '画布创作',
      dialogPlaceholder: '上传参考图、输入文字或 @ 主体，一句话描述你想生成的画面、短片或配音…',
      spotlightModuleTitle: '新模型首发接入',
      spotlightModuleSub: '第一时间同步全球 SOTA 引擎',
      spotlightAllLink: '查看全部模型单价 →',
      spotlightTry: '立即试用此模型',
      spotlightWatch: '观看样片',
      sec01Title: '核心功能与版本更新',
      sec01Sub: 'Cutting Room · Skills 大师 · 动效创作与重磅上新',
      sec01Chip: 'v2.6 新功能上线',
      sec02Title: '社区创作者发现流',
      sec02Sub: 'Renoise × Contra $8,500 大赛展映',
      sec02Upload: '＋ 上传视频',
      sec03Title: '热门趋势预测',
      sec03Sub: '未来 72h 爆款视频预测 · 实时捕捉上升内容赛道',
      sec04Title: '透明定价',
      sec04Sub: '全站通用积分 · 无隐藏加价',
      accSignInTitle: '登录 Renoise 账号',
      accSignInSub: '同步云端画布、作品资产与 105% 首发返还',
      accLoginBtn: '立即登录（Alex Chen）',
      accProfile: '个人主页',
      accLanguage: '语言',
      accAppearance: '外观',
      accAffiliate: '推广计划',
      accCommunity: '加入社区',
      accLogout: '退出账号',
      halftoneToggleLabel: '背景点阵显影',
    },
    en: {
      htmlLang: 'en',
      langLabel: 'English',
      toast: 'Switched UI language to English',
      promoChip: 'Limited Offer',
      promoCopy: 'Advanced Annual 79% OFF ($42/mo, save $1,896) · HappyWan 105% Cashback',
      promoCta: 'Subscribe →',
      navOffersPill: '79% OFF',
      navHome: 'Home',
      navCreate: 'Create',
      navAssets: 'Assets',
      navStudios: 'Studios',
      navMcp: 'MCP',
      navCommunity: 'Community',
      navAffiliate: 'Affiliate',
      navMore: 'More',
      navLogin: 'Sign In',
      heroBadge: 'Day-0 Access to 44+ Frontier Video, Image & Audio Models',
      heroGreeting: 'What will you create today?',
      modeDialog: 'Prompt Studio',
      modeCanvas: 'Node Canvas',
      dialogPlaceholder: 'Drop a reference frame, type a prompt, or @mention a locked subject…',
      spotlightModuleTitle: 'Day-0 Model Premieres',
      spotlightModuleSub: 'Instant global SOTA engine drops',
      spotlightAllLink: 'View All Model Rates →',
      spotlightTry: 'Try This Model',
      spotlightWatch: 'Watch Reel',
      sec01Title: 'Flagship Features & Updates',
      sec01Sub: 'Cutting Room · Skills Master · Motion Engine & New Releases',
      sec01Chip: 'v2.6 Live Now',
      sec02Title: 'Creator Community Feed',
      sec02Sub: 'Renoise × Contra $8,500 Showcase',
      sec02Upload: '＋ Upload Video',
      sec03Title: 'Viral Trend Forecast',
      sec03Sub: 'Next 72h Breakout Video Radar · Rising Content Formats',
      sec04Title: 'Transparent Pricing',
      sec04Sub: 'Universal Credits · Zero Hidden Markup',
      accSignInTitle: 'Sign in to Renoise',
      accSignInSub: 'Sync canvases, assets & 105% HappyWan cashback',
      accLoginBtn: 'Sign In (Alex Chen)',
      accProfile: 'Creator Profile',
      accLanguage: 'Language',
      accAppearance: 'Appearance',
      accAffiliate: 'Affiliate Program',
      accCommunity: 'Join Community',
      accLogout: 'Sign Out',
      halftoneToggleLabel: 'Halftone Dot Backdrop',
    },
    ja: {
      htmlLang: 'ja',
      langLabel: '日本語',
      toast: 'UI言語を日本語に切り替えました',
      promoChip: '期間限定セール',
      promoCopy: 'Advanced 年額 79% OFF（$42/月・$1,896 節約）· HappyWan 105% 還元',
      promoCta: 'プランを見る →',
      navOffersPill: '79% OFF',
      navHome: 'ホーム',
      navCreate: 'クリエイト',
      navAssets: 'アセット',
      navStudios: 'スタジオ',
      navMcp: 'MCP',
      navCommunity: 'コミュニティ',
      navAffiliate: '紹介制度',
      navMore: 'その他',
      navLogin: 'ログイン',
      heroBadge: '世界 44+ 最先端映像・画像・音声モデルを Day-0 統合',
      heroGreeting: '今日は何を創りますか？',
      modeDialog: '対話スタジオ',
      modeCanvas: '無限キャンバス',
      dialogPlaceholder: '参照画像をドロップ、またはプロンプトや @主体 を入力して生成…',
      spotlightModuleTitle: '新モデル最速導入',
      spotlightModuleSub: '世界の SOTA エンジンをリアルタイム同期',
      spotlightAllLink: '全モデル単価を見る →',
      spotlightTry: 'このモデルを試す',
      spotlightWatch: '予告を見る',
      sec01Title: '主力機能・最新アップデート',
      sec01Sub: 'Cutting Room · Skills マスター · モーション制作 & 新機能',
      sec01Chip: 'v2.6 新機能公開',
      sec02Title: 'クリエイター作品フィード',
      sec02Sub: 'Renoise × Contra $8,500 コンテスト受賞作',
      sec02Upload: '＋ 作品を投稿',
      sec03Title: '注目トレンド予測',
      sec03Sub: '今後 72 時間のバズ動画予測・急上昇フォーマット',
      sec04Title: '透明な料金プラン',
      sec04Sub: '全モデル共通クレジット・追加手数料なし',
      accSignInTitle: 'Renoise にログイン',
      accSignInSub: 'キャンバス・アセット・105% 還元残高を同期',
      accLoginBtn: 'ログイン（Alex Chen）',
      accProfile: 'プロフィール',
      accLanguage: '言語',
      accAppearance: '外観',
      accAffiliate: '紹介プログラム',
      accCommunity: 'コミュニティ参加',
      accLogout: 'ログアウト',
      halftoneToggleLabel: 'ドット背景エフェクト',
    },
  };

  // 12 Predicted Viral Video Trends (Exact category counts: all=12, surging=5, commerce=3, drama=4, guofeng=3)
  const VIRAL_TRENDS = [
    {
      id: 'trend-luxury-macro',
      rank: '#01',
      title: '黑金微距液态奢品广告',
      category: 'commerce',
      surging: true,
      tagLabel: '商业广告 · 飙升',
      tagTone: 'vermilion',
      velocityBadge: '+420% 预测飙升',
      velocityShort: '+420%',
      score: 98,
      retention: '84%',
      length: '15s · 9:16',
      modelId: 'seedance-25-flash',
      modelName: 'Seedance 2.5 Flash',
      videoSrc: './assets/videos/trend-luxury.mp4',
      poster: './assets/community-luxury.png',
      hook: '前 2 秒暗镜高光液态缠绕破冰，极简黑白金强反差瞬间拉高电商停留与点击转化。',
      sparkPoints: [28, 25, 21, 14, 7, 3],
      prompt: '黑曜石水镜之上矗立棱角分明的黑金玻璃香水瓶，琥珀金丝光液缓慢缠绕瓶身，4K 120fps 棚拍微距环绕运镜，强反差高光折射',
    },
    {
      id: 'trend-cyber-drama',
      rank: '#02',
      title: '雨夜赛博电影级长镜短剧',
      category: 'drama',
      surging: true,
      tagLabel: '剧情短片 · 飙升',
      tagTone: 'vermilion',
      velocityBadge: '+385% 预测飙升',
      velocityShort: '+385%',
      score: 96,
      retention: '81%',
      length: '45s · 16:9',
      modelId: 'happywan',
      modelName: 'HappyWan',
      videoSrc: './assets/videos/trailer-happywan.mp4',
      poster: './assets/hero-cinema.png',
      hook: '45 秒多镜锁人脸不断层，冷暖霓虹雨夜氛围叠加强反转悬念字幕，完播率稳居前列。',
      sparkPoints: [29, 24, 19, 15, 9, 4],
      prompt: '近未来赛博雨夜电影摄影棚与高架桥，主角回眸瞬间镜头一镜推近至眼眸全息倒影，35mm 变形宽银幕，45 秒多镜连贯电影叙事',
    },
    {
      id: 'trend-ink-wuxia',
      rank: '#03',
      title: '宣纸水墨武侠一镜到底',
      category: 'guofeng',
      surging: true,
      tagLabel: '创意国风 · 飙升',
      tagTone: 'emerald',
      velocityBadge: '+340% 预测飙升',
      velocityShort: '+340%',
      score: 95,
      retention: '86%',
      length: '30s · 16:9',
      modelId: 'happywan',
      modelName: 'HappyWan',
      videoSrc: './assets/videos/trend-ink.mp4',
      poster: './assets/community-ink.png',
      hook: '极简留白宣纸质感叠加朱砂落叶粒子，出剑瞬切 3D 环绕镜头制造极强东方美学反差。',
      sparkPoints: [28, 25, 22, 16, 10, 5],
      prompt: '云雾绝壁竹林，斗笠孤侠拔剑挥出浓墨剑气与朱砂红叶，宣纸水墨晕染融合 3D 环绕升格运镜，古琴低频渐入',
    },
    {
      id: 'trend-corgi-beat',
      rank: '#04',
      title: '萌宠水花卡点节奏变装',
      category: 'viral',
      surging: true,
      tagLabel: '飙升热点 · 萌宠',
      tagTone: 'emerald',
      velocityBadge: '+310% 预测飙升',
      velocityShort: '+310%',
      score: 94,
      retention: '91%',
      length: '12s · 9:16',
      modelId: 'seedance-25-flash',
      modelName: 'Seedance 2.5 Flash',
      videoSrc: './assets/videos/trend-corgi.mp4',
      poster: './assets/community-corgi.png',
      hook: '逆光水珠 120fps 慢动作叠加高频鼓点踩点切换，天然高分享率与评论区二次传播。',
      sparkPoints: [27, 24, 20, 14, 9, 5],
      prompt: '夏日金色逆光庭院草坪，戴着复古墨镜的柯基犬在喷泉水花中卡点起跳，120fps 超高速慢镜捕捉晶莹彩虹水珠与绒毛细节',
    },
    {
      id: 'trend-fpv-parkour',
      rank: '#05',
      title: '高张力第一视角跑酷追逐',
      category: 'drama',
      surging: true,
      tagLabel: '剧情短片 · 飙升',
      tagTone: 'vermilion',
      velocityBadge: '+295% 预测飙升',
      velocityShort: '+295%',
      score: 93,
      retention: '83%',
      length: '30s · 2.39:1',
      modelId: 'magi-2',
      modelName: 'MAGI-2',
      videoSrc: './assets/videos/trend-chase.mp4',
      poster: './assets/community-chase.png',
      hook: '真实重力惯性与广角手持呼吸抖动，开场 1 秒跃过玻璃幕墙直接拉满肾上腺素。',
      sparkPoints: [29, 26, 21, 16, 11, 6],
      prompt: '黄昏高架城市峡谷极速跑酷追逐，低角度广角手持跟拍，真实尘土与衣摆物理惯性，强烈逆光剪影与运动模糊',
    },
    {
      id: 'trend-flame-culinary',
      rank: '#06',
      title: '电商爆款 4K 火焰厨具微距',
      category: 'commerce',
      surging: false,
      tagLabel: '商业广告',
      tagTone: 'amber',
      velocityBadge: '+248% 上升中',
      velocityShort: '+248%',
      score: 91,
      retention: '79%',
      length: '18s · 16:9',
      modelId: 'seedance-25-flash',
      modelName: 'Seedance 2.5 Flash',
      videoSrc: './assets/videos/trailer-seedance.mp4',
      poster: './assets/model-seedance.png',
      hook: '铁锅烈焰翻炒与热油飞溅 4K 升格特写，强感官冲击带动餐饮与厨电类目高 ROI。',
      sparkPoints: [29, 27, 23, 19, 13, 8],
      prompt: '深夜中式高定厨房，铸铁炒锅腾起金红烈焰，热油与香料在 4K 超高速镜头下晶莹腾空，暖橙边缘光勾勒金属质感',
    },
    {
      id: 'trend-global-avatar',
      rank: '#07',
      title: '跨国多语种 AI 数字人播客',
      category: 'viral',
      surging: false,
      tagLabel: '出海口播',
      tagTone: 'indigo',
      velocityBadge: '+230% 上升中',
      velocityShort: '+230%',
      score: 90,
      retention: '77%',
      length: '60s · 16:9',
      modelId: 'seed-audio-15',
      modelName: 'Seed Audio 1.5',
      videoSrc: './assets/videos/trend-avatar.mp4',
      poster: './assets/studio-avatar.png',
      hook: '一条口播素材一键生成中英日西 4 语种原声唇形同步，矩阵出海效率提升 10 倍。',
      sparkPoints: [28, 26, 23, 18, 14, 9],
      prompt: '柔和暖调播客演播室，数字人主理人自然手势与微表情讲解 AI 趋势，精准唇形同步中英双语原声配音，浅景深电影柔光',
    },
    {
      id: 'trend-transparent-unbox',
      rank: '#08',
      title: '透明通道悬浮新品拆箱秀',
      category: 'commerce',
      surging: false,
      tagLabel: '商业广告',
      tagTone: 'indigo',
      velocityBadge: '+215% 上升中',
      velocityShort: '+215%',
      score: 89,
      retention: '80%',
      length: '15s · 1:1',
      modelId: 'seedream-55',
      modelName: 'Seedream 5.5',
      videoSrc: './assets/videos/trailer-seedream.mp4',
      poster: './assets/model-seedream.png',
      hook: '原生透明 PNG 零抠图叠加极简动态排版，适合苹果风 3C 与美妆新品首发预热。',
      sparkPoints: [29, 27, 24, 20, 15, 10],
      prompt: '极简高定电子新品悬浮拆解主视觉，原生透明通道，纯净棚拍镜面高光与中英无衬线动态参数标注',
    },
    {
      id: 'trend-fluid-scifi',
      rank: '#09',
      title: '真实流体物理科幻悬疑片头',
      category: 'drama',
      surging: false,
      tagLabel: '剧情短片',
      tagTone: 'slate',
      velocityBadge: '+198% 上升中',
      velocityShort: '+198%',
      score: 88,
      retention: '82%',
      length: '25s · 16:9',
      modelId: 'magi-2',
      modelName: 'MAGI-2',
      videoSrc: './assets/videos/trailer-magi2.mp4',
      poster: './assets/model-magi2.png',
      hook: '液态金属与冷银琥珀光场缓慢坍缩重组，强视觉奇观适合科幻短剧开篇定调。',
      sparkPoints: [30, 27, 25, 21, 16, 11],
      prompt: '失重深空实验室中液态银色流体缓慢聚合为几何核心，琥珀激光扫描折射真实物理波纹，1080p 30 秒连续自回归长镜',
    },
    {
      id: 'trend-zen-tea',
      rank: '#10',
      title: '东方禅意茶器慢镜头空镜',
      category: 'guofeng',
      surging: false,
      tagLabel: '创意国风',
      tagTone: 'emerald',
      velocityBadge: '+184% 上升中',
      velocityShort: '+184%',
      score: 87,
      retention: '88%',
      length: '20s · 9:16',
      modelId: 'happywan',
      modelName: 'HappyWan',
      videoSrc: './assets/videos/trend-ink.mp4',
      poster: './assets/community-ink.png',
      hook: '袅袅茶烟与窗棂丁达尔晨光配合低噪白噪音，高收藏率与助眠治愈赛道黑马。',
      sparkPoints: [29, 27, 24, 21, 17, 12],
      prompt: '清晨江南木窗透入柔和丁达尔光束，青瓷茶盏注入沸水升腾细腻水雾，极致克制慢推镜头与宣纸影调',
    },
    {
      id: 'trend-asmr-trailer',
      rank: '#11',
      title: '双语 ASMR 电影预告原声混剪',
      category: 'drama',
      surging: false,
      tagLabel: '剧情短片',
      tagTone: 'indigo',
      velocityBadge: '+172% 上升中',
      velocityShort: '+172%',
      score: 86,
      retention: '85%',
      length: '35s · 16:9',
      modelId: 'seed-audio-15',
      modelName: 'Seed Audio 1.5',
      videoSrc: './assets/videos/trailer-audio.mp4',
      poster: './assets/model-audio.png',
      hook: '立体空间雨滴拟音与低频磁性旁白分离混音，戴耳机观看沉浸度倍增。',
      sparkPoints: [30, 28, 25, 22, 18, 13],
      prompt: '为 35 秒暗黑悬疑电影预告片生成贴耳磁性双语旁白，独立分轨输出雨滴空间拟音、低频大提琴与脉冲鼓点母带',
    },
    {
      id: 'trend-dunhuang-particles',
      rank: '#12',
      title: '敦煌霓裳国风粒子转场大片',
      category: 'guofeng',
      surging: false,
      tagLabel: '创意国风',
      tagTone: 'amber',
      velocityBadge: '+165% 上升中',
      velocityShort: '+165%',
      score: 85,
      retention: '84%',
      length: '24s · 9:16',
      modelId: 'happywan',
      modelName: 'HappyWan',
      videoSrc: './assets/videos/trailer-happywan.mp4',
      poster: './assets/hero-cinema.png',
      hook: '金箔流沙与敦煌石绿朱红渐变粒子转场，文旅宣传与国潮品牌高转发爆款公式。',
      sparkPoints: [30, 28, 26, 22, 18, 14],
      prompt: '大漠落日余晖中飞天绸带化作金色流沙粒子，石绿与朱砂矿彩在光影中旋转重构为华美霓裳，4K 丝滑长镜转场',
    },
  ];

  const HALFTONE_LIGHT_DEFAULTS = {
    mode: 'mono',
    shape: 'dot',
    cellSize: 24,
    angle: 0,
    dotScale: 0.11,
    contrast: 0.90,
    brightness: 0.20,
    invert: false,
    roughness: 0,
    misregistration: 0,
    fit: 'cover',
    inkColor: '#ccd1dc',
    accentColor: '#ff4f2a',
    paperColor: '#f7f8fa',
    revealRadius: 170,
    softness: 0.85,
    linger: 1.2,
    revealOpacity: 0.22,
    burstOpacity: 0.30,
    reverse: false,
    wander: false,
    clickBurst: true,
    intro: true,
  };

  const HALFTONE_DARK_DEFAULTS = {
    mode: 'mono',
    shape: 'dot',
    cellSize: 24,
    angle: 0,
    dotScale: 0.12,
    contrast: 0.90,
    brightness: 0.12,
    invert: false,
    roughness: 0,
    misregistration: 0,
    fit: 'cover',
    inkColor: '#242a38',
    accentColor: '#ff4f2a',
    paperColor: '#090b10',
    revealRadius: 170,
    softness: 0.85,
    linger: 1.2,
    revealOpacity: 0.28,
    burstOpacity: 0.36,
    reverse: false,
    wander: false,
    clickBurst: true,
    intro: true,
  };

  const MODALITY_META = {
    video: {
      label: '视频生成',
      defaultModel: 'happywan',
      svg: '<svg viewBox="0 0 16 16" fill="none"><rect x="2" y="3.5" width="9" height="9" rx="1.5" stroke="currentColor" stroke-width="1.3"/><path d="M11 6.5L14 4.8V11.2L11 9.5" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    },
    image: {
      label: '图片生成',
      defaultModel: 'seedream-55',
      svg: '<svg viewBox="0 0 16 16" fill="none"><rect x="2.2" y="2.6" width="11.6" height="10.8" rx="1.5" stroke="currentColor" stroke-width="1.3"/><circle cx="5.8" cy="6" r="1.1" fill="currentColor"/><path d="M3.2 12L6.8 8.6L9.4 10.8L11.4 9.1L13.2 11.4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    },
    agent: {
      label: 'Agent 导演',
      defaultModel: 'happywan',
      svg: '<svg viewBox="0 0 16 16" fill="none"><path d="M8 2.2L9.5 6.2L13.6 7.6L9.5 9L8 13.2L6.5 9L2.4 7.6L6.5 6.2L8 2.2Z" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/></svg>',
    },
    audio: {
      label: '音频配乐',
      defaultModel: 'seed-audio-15',
      svg: '<svg viewBox="0 0 16 16" fill="none"><path d="M3 9.5V6.5M6 12V4M9 10.5V5.5M12 13V3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
    },
  };

  const DIALOG_PRICING = {
    happywan: { cost: 24, strike: 32, unit: '©/条', modality: 'video', spotIdx: 0 },
    'magi-2': { cost: 44, strike: 56, unit: '©/条', modality: 'video', spotIdx: 1 },
    'seedance-25-flash': { cost: 36, strike: 48, unit: '©/条', modality: 'video', spotIdx: 2 },
    'seedream-55': { cost: 7, strike: 9, unit: '©/张', modality: 'image', spotIdx: 3 },
    'seed-audio-15': { cost: 28, strike: 36, unit: '©/段', modality: 'audio', spotIdx: 4 },
  };

  const FEATURE_SHORTCUTS = {
    cutting: {
      action: 'cutting',
      modelId: 'happywan',
      modality: 'video',
      text: '【Cutting Room 剪辑】将 45 秒主视频轨与动效字幕自动卡点精剪，叠加 Seed Audio 1.5 分轨配乐并导出 4K 60fps 成片',
    },
    mcp: {
      action: 'mcp',
    },
    canvas: {
      action: 'canvas',
    },
    director: {
      action: 'prompt',
      modelId: 'happywan',
      modality: 'agent',
      text: '【导演模式】基于雨夜赛博都市追逐剧本，自动规划 12 镜分镜表与运镜调度，锁定主角三视图跨镜一致性',
    },
    remix: {
      action: 'prompt',
      modelId: 'magi-2',
      modality: 'video',
      text: '【视频复刻】提取参考爆款短片的镜头节奏与运镜轨迹，替换为黑金未来影棚实景与真实光影物理',
    },
    reshoot: {
      action: 'prompt',
      modelId: 'seedance-25-flash',
      modality: 'video',
      text: '【视频重拍】保持原片主体动作与情绪不变，重拍为 35mm 变形宽银幕黄昏逆光构图与 4K 高速升格细节',
    },
    avatar: {
      action: 'prompt',
      modelId: 'seed-audio-15',
      modality: 'audio',
      text: '【数字人口播】基于单张出镜人像生成中文、English、日本語 6 语种声画同译口播，保持原音色与 99.4% 音唇对齐',
    },
  };

  const CAPABILITY_KEYS = ['skills', 'motion', 'cutting', 'canvas2', 'tvc', 'mcp'];

  const CAPABILITIES = {
    skills: {
      img: './assets/hero-cinema.png',
      status: 'day0',
      badge: 'Skills 大师技能库 · 48+ 专家级工作流',
      title: '一键调用短剧拆镜、电商详情与多语种口播封装技能',
      facts: [
        { k: '48+ 技能', v: '覆盖短剧 / TVC / 动漫 / 播客' },
        { k: '一步到位', v: '自动串联多模型提示词与参数' },
        { k: '团队复用', v: '支持自定义封装与一键分享' },
      ],
      interactiveType: 'skills',
      options: [
        { label: '短剧 12 镜拆镜', detail: '自动输出分镜脚本、景别调度与 HappyWan 45s 连贯提示词链' },
        { label: '电商爆款详情', detail: '白底商品图自动扩展 6 组棚拍主图 + 15s 4K 动态视频流' },
        { label: '多语种口播出海', detail: '一条实拍自动克隆音色并同步中英日西 4 语种精准口型' },
        { label: '爆款风格复刻', detail: '自动拆解参考短片运镜曲线与光影配方，替换主体一键复刻' },
      ],
    },
    motion: {
      img: './assets/studio-motion.png',
      status: 'amber',
      badge: '动效创作引擎 · 60fps 镜头动力学曲线',
      title: '新增运镜速度曲线、关键帧缓动与粒子转场精准控帧',
      facts: [
        { k: '60fps 曲线', v: '贝塞尔速度坡道与关键帧缓动' },
        { k: '粒子转场', v: '金箔 / 水墨 / 液态光效一键叠加' },
        { k: '音画卡点', v: '自动识别鼓点瞬切镜头节奏' },
      ],
      interactiveType: 'motion',
      options: [
        { label: '速度曲线缓动', detail: '自定义 Ease-Out / 升格慢放曲线，前 0.5 秒爆发拉升完播钩子' },
        { label: '粒子光效转场', detail: '无痕融合流体光丝、星尘与水墨飞白，零生硬硬切感' },
        { label: '动态字效标题', detail: 'Kinetic 电影级片名与卖点动态排版，自适应 16:9 / 9:16 安全框' },
        { label: '节拍自动卡点', detail: '读取 Seed Audio 鼓点峰值自动对齐镜头切点，误差 < 12ms' },
      ],
    },
    cutting: {
      img: './assets/studio-motion.png',
      status: 'emerald',
      badge: 'Cutting Room · 主推在线多轨精剪（Advanced 限时免费）',
      title: '无损时间线剪辑、AI 节拍卡点与 4K HDR 无水印导出',
      facts: [
        { k: '在线多轨', v: '视频 / 动效字幕 / 分轨母带' },
        { k: 'AI 卡点', v: '自动对齐转场节奏与气口剪辑' },
        { k: '限时免费', v: '4K 60fps 无水印直接导出交付' },
      ],
      interactiveType: 'tracks',
      options: [
        { label: 'V1 主视频轨', detail: 'HappyWan 45s 主镜 + MAGI-2 动作转场 · 4K HDR 60fps 无损拼接' },
        { label: 'V2 动效字幕', detail: 'Kinetic 动态标题卡 + 品牌落版粒子自动卡点同步' },
        { label: 'A1 分轨母带', detail: 'Seed Audio 1.5 原声配乐 + FoleyCraft 帧级拟音 · -14 LUFS 响度' },
      ],
    },
    canvas2: {
      img: './assets/studio-anime.png',
      status: 'audio',
      badge: '无限画布 2.0 · 重磅版本公告',
      title: '全新节点并发画布上线，支持 70 参考图跨镜锁脸编排',
      facts: [
        { k: '70 参考图', v: '角色三视图与服化道跨镜零漂移' },
        { k: '并发节点', v: '文生图 → 图生视频 → 配音并行跑' },
        { k: '云端协作', v: '历史版本快照与链接一键复刻' },
      ],
      interactiveType: 'styles',
      options: [
        { label: '角色三视图锁脸', filter: 'saturate(1.16) contrast(1.04)', detail: '锚定 70 张多角度角色资产，番剧与短剧连载人物始终如一' },
        { label: '多模型并发流', filter: 'contrast(1.12) saturate(1.18)', detail: '同一分镜同时对比 HappyWan / MAGI-2 / Seedance 2.5 出片效果' },
        { label: '水墨国风节点', filter: 'grayscale(0.35) contrast(1.18) sepia(0.14)', detail: '预置 23 套国风与日漫风格节点，一键切换全画布视觉影调' },
        { label: '团队审片共享', filter: 'brightness(1.05)', detail: '节点级批注与画布链接一键分发，团队实时同步最新渲染帧' },
      ],
    },
    tvc: {
      img: './assets/studio-marketing.png',
      status: 'amber',
      badge: 'TVC 商业广告直出 · 4K 影棚级动态广告',
      title: '白底商品图一键生成 4K 影棚级动态广告与高奢微距大片',
      facts: [
        { k: 'Logo 零畸变', v: '商品标签与玻璃轮廓 100% 锚定' },
        { k: '点击率 +38%', v: '黑金棚拍与自然光效自由切换' },
        { k: '多端投放', v: '一键适配抖音 / YouTube / 小红书' },
      ],
      interactiveType: 'presets',
      options: [
        { label: '黑金奢华棚拍', filter: 'contrast(1.12) saturate(1.1)', detail: '黑曜石水镜反射 + 琥珀金轮廓光，适配美妆珠宝高定 TVC' },
        { label: '自然柔光桌面', filter: 'brightness(1.06) saturate(1.04)', detail: '北欧午后窗景自然漫反射光，提升 3C 与家居亲和质感' },
        { label: '120fps 微距流体', filter: 'contrast(1.16) saturate(1.2)', detail: '高速水花与液态光丝环绕运镜，3 秒黄金完播视觉钩子' },
        { label: '9:16 竖屏直投', filter: 'saturate(1.14)', detail: '自动重构主体安全框与动态卖点字幕区，直出商业投放成片' },
      ],
    },
    mcp: {
      img: './assets/model-seedance.png',
      status: 'audio',
      badge: 'Renoise MCP · 正式开放公告',
      title: '在 Claude Code、Antigravity、Codex 与任意 Agent 中直连 44+ 音视频模型',
      facts: [
        { k: '标准 MCP', v: 'Streamable HTTP 一行地址接入' },
        { k: '44+ 工具', v: '文生图 / 图生视频 / 音频分轨全通' },
        { k: '自动交付', v: '在 IDE 与 Agent 对话中直接回填资产' },
      ],
      interactiveType: 'mcp',
      mcpUrl: 'https://renoise.tv/api/public/mcp',
      options: [
        { label: 'Claude Code', detail: 'mcpServers.renoise → Streamable HTTP 直连 44+ 音视频模型' },
        { label: 'Antigravity', detail: '原生长连接调用，自动执行分镜编排与多媒体资产交付' },
        { label: 'Codex', detail: 'codex mcp add renoise --url https://renoise.tv/api/public/mcp' },
        { label: '任意 Agent', detail: '标准 MCP SSE / Streamable HTTP 通用接入，一行 JSON 配置即连' },
      ],
    },
  };

  const MAGIC_BENTO_ITEMS = [
    {
      id: 'skills',
      label: '01 · SKILLS 大师',
      title: 'Skills 大师技能库',
      description: '一键调用短剧拆镜、电商详情、多语种口播等封装技能，复杂制作流一步到位',
      visual: 'dashboard',
      metricValue: '48+',
      metricNote: '专家级工作流技能',
      bars: [42, 60, 74, 88, 96, 82],
      colSpan: 1,
      rowSpan: 1,
      active: true,
    },
    {
      id: 'motion',
      label: '02 · 动效创作',
      title: '动效创作引擎',
      description: '新增运镜速度曲线、关键帧缓动与粒子转场，精准控制每一帧的律动与节奏',
      visual: 'analytics',
      series: [18.0, 28.5, 34.0, 46.2, 54.8, 60.0],
      metricUnit: 'fps',
      metricNote: '镜头动力学曲线',
      scrubLabels: ['缓入 18fps', '加速 28fps', '变焦 34fps', '推轨 46fps', '升格 55fps', '满帧 60fps'],
      colSpan: 1,
      rowSpan: 1,
    },
    {
      id: 'cutting',
      label: '03 · CUTTING ROOM · 主推',
      title: 'Cutting Room 在线多轨精剪',
      description: '无损时间线剪辑、AI 节拍卡点、Seed Audio 1.5 分轨配音与 4K HDR 无水印导出，Advanced 限时免费',
      visual: 'automation',
      flowTitle: 'Cutting Room · 多轨精剪流',
      flowMeta: '4K · 60fps',
      steps: [
        { label: 'V1 HappyWan 45s 无损主轨', time: '1.8s' },
        { label: 'V2 AI 节拍卡点 & 动效字幕', time: '0.9s' },
        { label: 'A1 Seed Audio 1.5 分轨配音', time: '1.4s' },
        { label: '4K HDR 无水印直出交付', time: '0.6s' },
      ],
      colSpan: 2,
      rowSpan: 2,
    },
    {
      id: 'canvas2',
      label: '04 · 无限画布 2.0 · 公告',
      title: '无限画布 2.0 · 70 参考图并发',
      description: '全新节点并发画布上线，支持 70 张角色三视图跨镜锁脸与多模型协同编排',
      image: './assets/studio-anime.png',
      colSpan: 2,
      rowSpan: 2,
    },
    {
      id: 'tvc',
      label: '05 · TVC 商业广告',
      title: '商业广告与 TVC 直出',
      description: '白底商品图一键生成 4K 影棚级动态广告与高奢微距流体大片',
      image: './assets/studio-marketing.png',
      colSpan: 1,
      rowSpan: 1,
    },
    {
      id: 'mcp',
      label: '06 · RENOISE MCP · 公告',
      title: 'Renoise MCP 协议正式开放',
      description: '在 Claude Code、Antigravity、Codex 与任意 Agent 中直连 44+ 音视频模型，自动化全链路出片',
      visual: 'integration',
      colSpan: 1,
      rowSpan: 1,
    },
  ];

  const MODELS_CATALOG = [
    // Day-0 Flagships (8)
    { id: 'happywan', name: 'HappyWan', vendor: 'Wan Lab', category: 'video', day0: true, unlimited: false, status: 'day0', statusText: 'Day-0 · 返105%', tone: 'emerald', toneLabel: '返还 105%', specLine: '45s 多镜连贯 · 70 参考图锁一致 · 4K 声画同步', rateLabel: '$0.036/s', previewImg: './assets/hero-cinema.png' },
    { id: 'magi-2', name: 'MAGI-2', vendor: 'Sand.ai', category: 'video', day0: true, unlimited: false, status: 'day0', statusText: 'Day-0 首发', tone: 'vermilion', toneLabel: '物理引擎', specLine: '1080p 自回归 · 30s 连续叙事 · 真实流体惯性', rateLabel: '$0.052/s', previewImg: './assets/model-magi2.png' },
    { id: 'seedance-25-flash', name: 'Seedance 2.5 Flash', vendor: 'Seed Lab', category: 'video', day0: true, unlimited: false, status: 'amber', statusText: '2× 极速', tone: 'amber', toneLabel: '4K · 2×', specLine: '速度翻倍 · 4K 商业运镜 · 商品微距质感精准', rateLabel: '$0.048/s', previewImg: './assets/model-seedance.png' },
    { id: 'seedream-55', name: 'Seedream 5.5', vendor: 'Seed Lab', category: 'image', day0: true, unlimited: false, status: 'audio', statusText: '像素编辑', tone: 'indigo', toneLabel: '透明 PNG', specLine: '指哪改哪局部精编 · 原生透明通道 · 中英排版', rateLabel: '$0.012/张', previewImg: './assets/model-seedream.png' },
    { id: 'seed-audio-15', name: 'Seed Audio 1.5', vendor: 'Seed Lab', category: 'audio', day0: true, unlimited: false, status: 'audio', statusText: '30+ 语种', tone: 'indigo', toneLabel: '多轨分离', specLine: '30+ 语种情感配音 · 拟音音效 · 原混音分轨母带', rateLabel: '$0.084/分', previewImg: './assets/model-audio.png' },
    { id: 're-banana-3', name: 'Re Banana 3', vendor: 'Renoise Lab', category: 'image', day0: true, unlimited: false, status: 'day0', statusText: '8K 超清', tone: 'vermilion', toneLabel: '8K 原图', specLine: '8K 商业印刷级材质重构 · 玻璃金属微距零伪影', rateLabel: '$0.028/张', previewImg: './assets/community-luxury.png' },
    { id: 'kling-40', name: 'Kling 4.0', vendor: '快手可灵', category: 'video', day0: true, unlimited: false, status: 'day0', statusText: 'Day-0 同步', tone: 'slate', toneLabel: '动作物理', specLine: '复杂人体动力学 · 首尾帧精准响应 · 4K 输出', rateLabel: '$0.078/s', previewImg: './assets/community-ink.png' },
    { id: 'veo-31-pro', name: 'Veo 3.1 Cinema', vendor: 'Google DeepMind', category: 'video', day0: true, unlimited: false, status: 'day0', statusText: 'Day-0 同步', tone: 'slate', toneLabel: '空间音频', specLine: '原生空间音频同步 · 电影光学景深与光影过渡', rateLabel: '$0.086/s', previewImg: './assets/community-silicon.png' },
    // Monthly 7-Day Unlimited (3)
    { id: 'minimax-h3', name: 'MiniMax H3', vendor: 'MiniMax 稀宇', category: 'video', day0: false, unlimited: true, status: 'emerald', statusText: '每月限免 7 天', tone: 'emerald', toneLabel: 'Unlimited', specLine: '人物微表情细腻 · Advanced 每月 7 天无限生成', rateLabel: '$0.000/s', previewImg: './assets/community-fashion.png' },
    { id: 'seedance-20-mini', name: 'Seedance 2.0 Mini', vendor: 'Seed Lab', category: 'video', day0: false, unlimited: true, status: 'emerald', statusText: '每月限免 7 天', tone: 'emerald', toneLabel: 'Unlimited', specLine: '秒级高速抽卡与分镜预演 · 限免日零扣费', rateLabel: '$0.000/s', previewImg: './assets/community-corgi.png' },
    { id: 'seedream-50-pro', name: 'Seedream 5.0 Pro', vendor: 'Seed Lab', category: 'image', day0: false, unlimited: true, status: 'emerald', statusText: '每月限免 7 天', tone: 'emerald', toneLabel: 'Unlimited', specLine: '4K 商业概念图与分镜底图 · 限免日无限出图', rateLabel: '$0.000/张', previewImg: './assets/studio-anime.png' },
    // Additional Video (9 -> 16 total)
    { id: 'wan-30', name: 'Wan 3.0', vendor: 'Wan Lab', category: 'video', day0: false, unlimited: false, status: 'live', statusText: '高性价比', tone: 'slate', toneLabel: '$0.018/s', specLine: '批量短剧交付主力 · 中式美学稳定高性价比', rateLabel: '$0.018/s', previewImg: './assets/community-ink.png' },
    { id: 'sora-2-pro', name: 'Sora 2 Pro', vendor: 'OpenAI', category: 'video', day0: false, unlimited: false, status: 'live', statusText: '在线', tone: 'slate', toneLabel: '多视角连贯', specLine: '高度写实时空连贯 · 城市航拍与复杂穿越镜头', rateLabel: '$0.095/s', previewImg: './assets/community-chase.png' },
    { id: 'runway-gen45', name: 'Runway Gen-4.5', vendor: 'Runway', category: 'video', day0: false, unlimited: false, status: 'live', statusText: '在线', tone: 'slate', toneLabel: '导演运镜', specLine: '导演级焦段推移 · 电影风格迁移与调色控制', rateLabel: '$0.068/s', previewImg: './assets/studio-motion.png' },
    { id: 'vidu-q2', name: 'Vidu Q2 Pro', vendor: '生数科技', category: 'video', day0: false, unlimited: false, status: 'live', statusText: '在线', tone: 'indigo', toneLabel: '二次元一致', specLine: '动漫番剧多主体强一致 · 多图角色资产入镜', rateLabel: '$0.034/s', previewImg: './assets/studio-anime.png' },
    { id: 'luma-ray3', name: 'Luma Ray 3', vendor: 'Luma AI', category: 'video', day0: false, unlimited: false, status: 'live', statusText: '在线', tone: 'slate', toneLabel: '关键帧丝滑', specLine: '首尾帧过渡顺滑 · 超现实奇幻转场与 HDR 光照', rateLabel: '$0.054/s', previewImg: './assets/studio-marketing.png' },
    { id: 'pixverse-v5', name: 'PixVerse V5', vendor: '爱诗科技', category: 'video', day0: false, unlimited: false, status: 'live', statusText: '在线', tone: 'amber', toneLabel: '创意特效', specLine: '社媒变装与萌宠特效模板 · 5s 极速直出', rateLabel: '$0.026/s', previewImg: './assets/community-corgi.png' },
    { id: 'pika-25', name: 'Pika 2.5 Additions', vendor: 'Pika Labs', category: 'video', day0: false, unlimited: false, status: 'live', statusText: '在线', tone: 'slate', toneLabel: '物体植入', specLine: '实拍视频无缝增删物体与服装局部替换', rateLabel: '$0.044/s', previewImg: './assets/community-fashion.png' },
    { id: 'hunyuan-video-2', name: 'Hunyuan Video 2.0', vendor: '腾讯混元', category: 'video', day0: false, unlimited: false, status: 'live', statusText: '在线', tone: 'slate', toneLabel: '中文原生', specLine: '古风建筑与现代都市语义精准 · 高帧率细腻光影', rateLabel: '$0.024/s', previewImg: './assets/community-ink.png' },
    { id: 'hailuo-director', name: 'Hailuo Director', vendor: 'MiniMax 稀宇', category: 'video', day0: false, unlimited: false, status: 'live', statusText: '在线', tone: 'slate', toneLabel: '18 运镜', specLine: '18 种电影运镜指令标签 · 微表情精准响应', rateLabel: '$0.036/s', previewImg: './assets/studio-avatar.png' },
    // Additional Image (9 -> 12 total)
    { id: 'flux-2-max', name: 'Flux 2 Max', vendor: 'Black Forest Labs', category: 'image', day0: false, unlimited: false, status: 'live', statusText: '在线', tone: 'slate', toneLabel: '光学写实', specLine: '德系光学摄影写实 · 棚拍人像皮肤与胶片颗粒', rateLabel: '$0.016/张', previewImg: './assets/community-luxury.png' },
    { id: 'gpt-image-2', name: 'GPT Image 2', vendor: 'OpenAI', category: 'image', day0: false, unlimited: false, status: 'live', statusText: '在线', tone: 'indigo', toneLabel: '精准排版', specLine: '复杂多元素逻辑构图与信息图表级文字排版', rateLabel: '$0.024/张', previewImg: './assets/model-seedream.png' },
    { id: 'midjourney-v7', name: 'Midjourney v7 Bridge', vendor: 'Midjourney', category: 'image', day0: false, unlimited: false, status: 'live', statusText: '在线', tone: 'amber', toneLabel: '艺术审美', specLine: '画布内直调艺术构图与 --sref 风格参考权重', rateLabel: '$0.022/张', previewImg: './assets/hero-cinema.png' },
    { id: 'ideogram-35', name: 'Ideogram 3.5', vendor: 'Ideogram', category: 'image', day0: false, unlimited: false, status: 'live', statusText: '在线', tone: 'slate', toneLabel: '平面字体', specLine: '品牌 Logo、包装印刷与主视觉艺术字体排版', rateLabel: '$0.015/张', previewImg: './assets/studio-marketing.png' },
    { id: 'recraft-v4', name: 'Recraft V4 Vector', vendor: 'Recraft', category: 'image', day0: false, unlimited: false, status: 'live', statusText: '在线', tone: 'slate', toneLabel: 'SVG 矢量', specLine: '原生直出可编辑 SVG 矢量图标与品牌色板插画', rateLabel: '$0.018/张', previewImg: './assets/model-seedream.png' },
    { id: 'imagen-4-ultra', name: 'Imagen 4 Ultra', vendor: 'Google', category: 'image', day0: false, unlimited: false, status: 'live', statusText: '在线', tone: 'slate', toneLabel: '商业微距', specLine: '自然光商业摄影与建筑空间 4K 忠实色彩渲染', rateLabel: '$0.020/张', previewImg: './assets/studio-marketing.png' },
    { id: 'kolors-25', name: 'Kolors 2.5 可图', vendor: '快手', category: 'image', day0: false, unlimited: false, status: 'live', statusText: '在线', tone: 'slate', toneLabel: '国潮电商', specLine: '东方人像审美与服装垂坠质感 · 高性价比出图', rateLabel: '$0.009/张', previewImg: './assets/community-fashion.png' },
    { id: 'anime-atelier-23', name: 'Anime Atelier 23', vendor: 'Renoise 工坊', category: 'image', day0: false, unlimited: false, status: 'audio', statusText: '23 画风', tone: 'indigo', toneLabel: '连载锁脸', specLine: '23 套精调日漫 / 赛璐璐 / 水墨风格权重', rateLabel: '$0.011/张', previewImg: './assets/studio-anime.png' },
    { id: 'qwen-image-pro', name: 'Qwen Image Pro', vendor: '通义实验室', category: 'image', day0: false, unlimited: false, status: 'live', statusText: '在线', tone: 'slate', toneLabel: '中文长文', specLine: '复杂中文海报长文本精准渲染与电商主图直出', rateLabel: '$0.010/张', previewImg: './assets/model-seedream.png' },
    // Additional Audio (7 -> 8 total)
    { id: 'suno-v5', name: 'Suno v5 Studio', vendor: 'Suno', category: 'audio', day0: false, unlimited: false, status: 'audio', statusText: '全曲母带', tone: 'amber', toneLabel: '4分钟全曲', specLine: '完整流行与影视编曲人声 · 段落重绘与分轨导出', rateLabel: '$0.092/首', previewImg: './assets/model-audio.png' },
    { id: 'udio-pro-20', name: 'Udio Pro 2.0', vendor: 'Udio', category: 'audio', day0: false, unlimited: false, status: 'audio', statusText: '在线', tone: 'slate', toneLabel: '交响原声', specLine: '电影预告片交响史诗配乐与无损 WAV 输出', rateLabel: '$0.086/首', previewImg: './assets/model-audio.png' },
    { id: 'elevenlabs-v3', name: 'ElevenLabs v3 Dub', vendor: 'ElevenLabs', category: 'audio', day0: false, unlimited: false, status: 'audio', statusText: '在线', tone: 'indigo', toneLabel: '音色克隆', specLine: '毫秒级停顿气口控制 · 29 语种跨语种音色克隆', rateLabel: '$0.088/分', previewImg: './assets/studio-avatar.png' },
    { id: 'minimax-speech-02', name: 'MiniMax Speech 02', vendor: 'MiniMax 稀宇', category: 'audio', day0: false, unlimited: false, status: 'audio', statusText: '在线', tone: 'slate', toneLabel: '中文播客', specLine: '自然中文影视旁白与双人播客对话情绪微调', rateLabel: '$0.052/分', previewImg: './assets/studio-avatar.png' },
    { id: 'foley-craft-hd', name: 'FoleyCraft HD', vendor: 'Renoise Audio', category: 'audio', day0: false, unlimited: false, status: 'audio', statusText: '在线', tone: 'slate', toneLabel: '自动拟音', specLine: '读懂画面脚步雨滴与金属碰撞 · 48kHz 帧级对齐', rateLabel: '$0.036/段', previewImg: './assets/model-audio.png' },
    { id: 'stable-audio-25', name: 'Stable Audio 2.5', vendor: 'Stability AI', category: 'audio', day0: false, unlimited: false, status: 'audio', statusText: '在线', tone: 'slate', toneLabel: '商用纯乐', specLine: '100% 版权清晰商用 BGM · 按 BPM 精确卡点', rateLabel: '$0.044/首', previewImg: './assets/model-audio.png' },
    { id: 'stem-splitter-pro', name: 'Stem Splitter Pro', vendor: 'Renoise Audio', category: 'audio', day0: false, unlimited: false, status: 'audio', statusText: '在线', tone: 'slate', toneLabel: '6 轨分离', specLine: '人声 / 鼓点 / 贝斯 / 吉他 / 合成器 / 环境声分离', rateLabel: '$0.028/分', previewImg: './assets/model-audio.png' },
  ];

  let communityVideos = [
    {
      id: 'silicon',
      title: 'SILICON LOVE',
      creator: 'Mr dejie',
      tag: '一等奖 · $5,000',
      tagStatus: 'amber',
      categories: ['award', 'film'],
      model: 'HappyWan',
      modelId: 'happywan',
      img: './assets/community-silicon.png',
      videoSrc: './assets/videos/trailer-happywan.mp4',
      duration: '01:42',
      durationSec: 102,
      views: '12,840',
      upvotes: 1920,
      upvoted: false,
      spec: '16:9 · 4K HDR · 24fps',
      prompt: '赛博朋克近未来雨夜实验室，仿生人女孩指尖触碰悬浮全息玻璃心脏，蓝紫冷光与暖橙霓虹交汇于眼眸微距特写，35mm 电影变形镜头浅景深，45秒连贯情感叙事。',
    },
    {
      id: 'chase',
      title: "YOU CAN'T CATCH ME",
      creator: 'Vishnu Nettem',
      tag: '二等奖 · $2,500',
      tagStatus: 'amber',
      categories: ['award', 'film'],
      model: 'MAGI-2',
      modelId: 'magi-2',
      img: './assets/community-chase.png',
      videoSrc: './assets/videos/trend-chase.mp4',
      duration: '01:18',
      durationSec: 78,
      views: '9,610',
      upvotes: 1485,
      upvoted: false,
      spec: '2.39:1 · 1080p · 60fps',
      prompt: '黄昏高架城市峡谷极速追逐，跑酷主角跨越楼顶玻璃幕墙，低角度广角手持跟拍，真实尘土与衣摆物理惯性，强烈逆光剪影与运动模糊。',
    },
    {
      id: 'luxury',
      title: '黑金奢华香水片',
      creator: '林屿视觉',
      tag: 'Seedance 2.5',
      tagStatus: 'day0',
      categories: ['ad'],
      model: 'Seedance 2.5 Flash',
      modelId: 'seedance-25-flash',
      img: './assets/community-luxury.png',
      videoSrc: './assets/videos/trend-luxury.mp4',
      duration: '00:30',
      durationSec: 30,
      views: '8,320',
      upvotes: 1104,
      upvoted: false,
      spec: '16:9 · 4K · 商业 TVC',
      prompt: '黑曜石水镜之上矗立棱角分明的黑金玻璃香水瓶，琥珀金丝光液缓慢缠绕瓶身，高速微距镜头 120fps，高定珠宝棚拍顶光折射锐利高光。',
    },
    {
      id: 'corgi',
      title: '萌宠水花舞',
      creator: '阿橘拍片',
      tag: 'HappyWan',
      tagStatus: 'day0',
      categories: ['creative'],
      model: 'HappyWan',
      modelId: 'happywan',
      img: './assets/community-corgi.png',
      videoSrc: './assets/videos/trend-corgi.mp4',
      duration: '00:15',
      durationSec: 15,
      views: '18,450',
      upvotes: 2640,
      upvoted: false,
      spec: '9:16 · 4K · 120fps',
      prompt: '夏日金色逆光庭院草坪，戴着小墨镜的柯基犬在喷泉水花中欢快跳跃起舞，超高速慢镜捕捉晶莹彩虹水珠与蓬松绒毛动态。',
    },
    {
      id: 'ink',
      title: '水墨孤侠短片',
      creator: '墨影工作室',
      tag: 'MAGI-2',
      tagStatus: 'audio',
      categories: ['anime', 'film'],
      model: 'MAGI-2',
      modelId: 'magi-2',
      img: './assets/community-ink.png',
      videoSrc: './assets/videos/trend-ink.mp4',
      duration: '00:45',
      durationSec: 45,
      views: '11,200',
      upvotes: 1738,
      upvoted: false,
      spec: '16:9 · 4K · 国风',
      prompt: '云雾缭绕绝壁竹林，斗笠孤侠拔剑出鞘，漫天墨色剑气与朱砂落叶随风盘旋，宣纸晕染质感与 3D 环绕运镜无缝融合。',
    },
    {
      id: 'fashion',
      title: '红丝绒星光变装',
      creator: 'Chloe Chen',
      tag: 'Seedream 5.5',
      tagStatus: 'audio',
      categories: ['creative', 'ad'],
      model: 'Seedream 5.5',
      modelId: 'seedream-55',
      img: './assets/community-fashion.png',
      videoSrc: './assets/videos/trailer-seedream.mp4',
      duration: '00:22',
      durationSec: 22,
      views: '14,910',
      upvotes: 2105,
      upvoted: false,
      spec: '9:16 · 4K · 时尚视觉',
      prompt: '巴黎冬夜暖金灯火橱窗前，模特优雅旋转瞬间化作酒红色丝绒高定礼服，金色星尘粒子环绕裙摆飘散，焦外梦幻散景光斑。',
    },
    {
      id: 'tram',
      title: '跨海日落电车',
      creator: '星野绘梦',
      tag: '动漫 23 画风',
      tagStatus: 'audio',
      categories: ['anime'],
      model: 'Anime Atelier 23',
      modelId: 'anime-atelier-23',
      img: './assets/studio-anime.png',
      videoSrc: './assets/videos/trailer-magi2.mp4',
      duration: '00:36',
      durationSec: 36,
      views: '7,890',
      upvotes: 986,
      upvoted: false,
      spec: '16:9 · 4K · 新海诚风',
      prompt: '浅海镜面轨道上驶过复古蓝白电车，盛夏橘紫晚霞与积雨云倒映海面，少女站在车窗旁长发随海风轻拂。',
    },
    {
      id: 'sneaker',
      title: '极光跑鞋广告',
      creator: 'BrandLab',
      tag: '商业广告 4K',
      tagStatus: 'emerald',
      categories: ['ad'],
      model: 'Seedance 2.5 Flash',
      modelId: 'seedance-25-flash',
      img: './assets/studio-marketing.png',
      videoSrc: './assets/videos/trailer-seedance.mp4',
      duration: '00:20',
      durationSec: 20,
      views: '6,740',
      upvotes: 842,
      upvoted: false,
      spec: '16:9 · 4K · 电商直投',
      prompt: '未来流线缓震跑鞋悬浮于极光紫与朱红光带之中，能量气垫随光线脉冲呼吸，超高速环绕轨道运镜，暗黑磨砂地面倒影锐利。',
    },
  ];

  const SUBSCRIPTION_PLANS = {
    annual: {
      starter: { price: 16, strike: '$20', note: '年付 $192 · 省 $48' },
      standard: { price: 36, strike: '$60', note: '首年 $432 · 省 $288' },
      advanced: { price: 42, strike: '$200', note: '首年 $504 · 立省 $1,896' },
    },
    monthly: {
      starter: { price: 20, strike: '', note: '按月灵活订阅 · 随时取消' },
      standard: { price: 60, strike: '', note: '专业创作者主力算力 · 按月计费' },
      advanced: { price: 200, strike: '', note: '满血算力 · 切换年付立省 79%' },
    },
  };

  const RATE_CATS = ['video', 'image', 'audio'];

  const UNIT_RATES = {
    video: [
      { id: 'happywan', name: 'HappyWan', spec: '45s 长镜 · 70 参考图 · 返 105%', starter: '$0.042/s', standard: '$0.036/s', advanced: '返 105% 积分' },
      { id: 'seedance-25-flash', name: 'Seedance 2.5 Flash', spec: '2× 极速 · 4K 商业运镜', starter: '$0.068/s', standard: '$0.056/s', advanced: '$0.048/s' },
      { id: 'kling-40', name: 'Kling 4.0', spec: '物理动作与首尾帧控制', starter: '$0.108/s', standard: '$0.092/s', advanced: '$0.078/s' },
      { id: 'magi-2', name: 'MAGI-2', spec: '1080p 自回归 · 30s 连续叙事', starter: '$0.076/s', standard: '$0.064/s', advanced: '$0.052/s' },
      { id: 'wan-30', name: 'Wan 3.0', spec: '高性价比短剧量产', starter: '$0.028/s', standard: '$0.022/s', advanced: '$0.018/s' },
      { id: 'minimax-h3', name: 'MiniMax H3', spec: 'Advanced 每月 7 天无限生成', starter: '$0.045/s', standard: '$0.038/s', advanced: '$0.000/s (限免日)' },
    ],
    image: [
      { id: 'seedream-55', name: 'Seedream 5.5', spec: '像素精编 · 原生透明 PNG', starter: '$0.018/张', standard: '$0.015/张', advanced: '$0.012/张' },
      { id: 're-banana-3', name: 'Re Banana 3', spec: '8K 超清原图 · 材质精修', starter: '$0.042/张', standard: '$0.034/张', advanced: '$0.028/张' },
      { id: 'seedream-50-pro', name: 'Seedream 5.0 Pro', spec: 'Advanced 每月 7 天无限生成', starter: '$0.016/张', standard: '$0.013/张', advanced: '$0.000/张 (限免日)' },
      { id: 'flux-2-max', name: 'Flux 2 Max', spec: '光学写实摄影 · 胶片人像', starter: '$0.026/张', standard: '$0.021/张', advanced: '$0.016/张' },
      { id: 'gpt-image-2', name: 'GPT Image 2', spec: '复杂语义与商业文字排版', starter: '$0.035/张', standard: '$0.029/张', advanced: '$0.024/张' },
    ],
    audio: [
      { id: 'seed-audio-15', name: 'Seed Audio 1.5', spec: '30+ 语种配音 · 原混音分轨', starter: '$0.118/分', standard: '$0.098/分', advanced: '$0.084/分' },
      { id: 'suno-v5', name: 'Suno v5 Studio', spec: '4 分钟全编曲人声母带', starter: '$0.140/首', standard: '$0.115/首', advanced: '$0.092/首' },
      { id: 'udio-pro-20', name: 'Udio Pro 2.0', spec: '影视史诗交响原声配乐', starter: '$0.130/首', standard: '$0.105/首', advanced: '$0.086/首' },
      { id: 'elevenlabs-v3', name: 'ElevenLabs v3 Dub', spec: '跨语种高保真音色克隆', starter: '$0.125/分', standard: '$0.104/分', advanced: '$0.088/分' },
      { id: 'foley-craft-hd', name: 'FoleyCraft HD', spec: '视频画面自动帧级立体拟音', starter: '$0.052/段', standard: '$0.044/段', advanced: '$0.036/段' },
    ],
  };

  // ========================================================================
  // 2. STATE
  // ========================================================================
  const state = {
    theme: 'dark',
    accent: 'vermilion',
    lang: 'zh',
    signedIn: true,
    halftoneVisible: true,
    heroMode: 'dialog',
    dialogModality: 'video',
    dialogAspect: '16:9',
    dialogQuality: '1080p',
    dialogStyle: '',
    lastUnitCost: 24,
    offersRemainingSec: 2 * 86400 + 14 * 3600 + 38 * 60 + 20,
    spotlightIdx: 0,
    spotlightModelId: 'happywan',
    spotlightPlaying: true,
    halftoneImageSrc: './assets/hero-cinema.png',
    halftoneUserOpts: {
      mode: 'mono',
      shape: 'dot',
      cellSize: 24,
      revealRadius: 170,
      linger: 1.2,
      revealOpacity: null,
      clickBurst: true,
    },
    isGenerating: false,
    cap: {
      activeKey: 'skills',
      optIdx: { skills: 0, motion: 0, cutting: 0, canvas2: 0, tvc: 0, mcp: 0 },
    },
    trends: {
      filter: 'all',
      search: '',
    },
    community: {
      category: 'all',
      lightboxId: null,
      lightboxVideoOverride: null,
      lightboxPlaying: true,
      lightboxPct: 24,
      selectedCover: './assets/hero-cinema.png',
      uploadedObjectUrl: null,
    },
    pricing: {
      type: 'subscription',
      billing: 'annual',
      rateCat: 'video',
    },
  };

  const tabCtrls = {};
  let animatedCtrls = [];
  let trendsListInstance = null;
  let ratesListInstance = null;
  let magicBentoInstance = null;
  let promoCountdownCtrl = null;
  let offersCountdownCtrl = null;
  let voicePillInstance = null;
  let capInnerCtrl = null;
  let halftoneInstance = null;
  let activeTrendId = VIRAL_TRENDS[0].id;
  let syncHtControlsUIFn = () => {};
  let renderTimer = null;
  let lightboxTimer = null;
  let closeHeaderMenusFn = () => {};
  let closeGlidePopoversFn = () => {};
  let closeHalftonePopoverFn = () => {};
  let openMcpModalFn = () => {};

  // ========================================================================
  // 3. UTILITIES
  // ========================================================================
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function getModel(id) {
    return MODELS_CATALOG.find((m) => m.id === id) || MODELS_CATALOG[0];
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function showToast(msg) {
    const stack = $('#toastStack');
    if (!stack) return;
    const item = document.createElement('div');
    item.className = 'toast-item';
    item.innerHTML = `<span class="status-dot-label" data-status="live">${escapeHtml(msg)}</span>`;
    stack.appendChild(item);
    setTimeout(() => {
      item.style.opacity = '0';
      item.style.transform = 'translateY(6px)';
      item.style.transition = 'opacity 180ms ease, transform 180ms ease';
      setTimeout(() => item.remove(), 200);
    }, 2600);
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast(successMsg || '已复制');
    } catch {
      showToast('已触发复制');
    }
  }

  // ========================================================================
  // 4. FULL-WIDTH TOPBAR + HIGGSFIELD HOVER MEGA-CARD + COMPACT ACCOUNT MENU
  // ========================================================================
  function getCurrentAccent() {
    return ACCENT_PALETTES[state.accent] || ACCENT_PALETTES.vermilion;
  }

  function getHalftoneThemeConfig(theme) {
    const base = theme === 'light' ? HALFTONE_LIGHT_DEFAULTS : HALFTONE_DARK_DEFAULTS;
    const { revealOpacity, ...restUser } = state.halftoneUserOpts;
    return {
      ...base,
      ...restUser,
      accentColor: getCurrentAccent().hex,
      revealOpacity: revealOpacity !== null ? revealOpacity : base.revealOpacity,
    };
  }

  function applyTheme(theme, notify = false) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    try {
      localStorage.setItem('renoise-feed-v3-theme', state.theme);
    } catch {
      // ignore storage errors
    }

    $$('#accountThemeTrack .seg-tab').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.setTheme === state.theme);
    });
    tabCtrls.accountTheme?.sync(false);

    const accent = getCurrentAccent();
    if (halftoneInstance) {
      halftoneInstance.setOptions(getHalftoneThemeConfig(state.theme));
    }
    if (magicBentoInstance) {
      magicBentoInstance.setOptions({ theme: state.theme, glowColor: accent.rgb });
    }
    if (trendsListInstance) {
      trendsListInstance.setOptions({ theme: state.theme, accentColor: accent.hex });
    }
    if (ratesListInstance) {
      ratesListInstance.setOptions({ theme: state.theme, accentColor: accent.hex });
    }
    if (offersCountdownCtrl) {
      offersCountdownCtrl.setOptions({
        textColor: state.theme === 'light' ? accent.inkLight : accent.inkDark,
      });
    }
    syncHtControlsUIFn();

    if (notify) {
      showToast(state.theme === 'light' ? '已切换至浅色首页' : '已切换至深色首页');
    }
  }

  function applyAccent(accentKey, notify = false) {
    const key = ACCENT_PALETTES[accentKey] ? accentKey : 'vermilion';
    state.accent = key;
    document.documentElement.setAttribute('data-accent', key);
    try {
      localStorage.setItem('renoise-feed-v3-accent', key);
    } catch {
      // ignore storage errors
    }

    const accent = getCurrentAccent();
    $$('#accentSwatchGroup .acc-jewel-btn').forEach((btn) => {
      const active = btn.dataset.accentOpt === key;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (magicBentoInstance) magicBentoInstance.setOptions({ glowColor: accent.rgb });
    if (trendsListInstance) trendsListInstance.setOptions({ accentColor: accent.hex });
    if (ratesListInstance) ratesListInstance.setOptions({ accentColor: accent.hex });
    if (halftoneInstance) halftoneInstance.setOptions({ accentColor: accent.hex });
    if (offersCountdownCtrl) {
      offersCountdownCtrl.setOptions({
        textColor: state.theme === 'light' ? accent.inkLight : accent.inkDark,
      });
    }

    if (notify) {
      showToast(`已切换强调色为「${accent.label}」`);
    }
  }

  function syncAccountUI() {
    const triggerBtn = $('#accountMenuTrigger');
    const avatarCircle = $('#accountCircleAvatar');
    const loginText = $('#accountLoginText');
    const creditsPill = $('#topbarCreditsBtn');
    const signedInHead = $('#accountSignedInHead');
    const signedOutHead = $('#accountSignedOutHead');
    const profileBtn = $('#accProfileBtn');
    const logoutBlock = $('#accountLogoutBlock');

    if (triggerBtn) triggerBtn.classList.toggle('is-signed-in', state.signedIn);
    if (avatarCircle) avatarCircle.hidden = !state.signedIn;
    if (loginText) loginText.hidden = state.signedIn;
    if (creditsPill) creditsPill.hidden = !state.signedIn;
    if (signedInHead) signedInHead.hidden = !state.signedIn;
    if (signedOutHead) signedOutHead.hidden = state.signedIn;
    if (profileBtn) profileBtn.hidden = !state.signedIn;
    if (logoutBlock) logoutBlock.hidden = !state.signedIn;
  }

  function applyLanguage(langKey, notify = false) {
    const key = I18N_DICT[langKey] ? langKey : 'zh';
    state.lang = key;
    const dict = I18N_DICT[key];
    document.documentElement.setAttribute('lang', dict.htmlLang);
    try {
      localStorage.setItem('renoise-feed-v3-lang', key);
    } catch {
      // ignore storage errors
    }

    $$('#langTrack .seg-tab').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.lang === key);
    });
    tabCtrls.lang?.sync(false);

    if ($('#accLangCurrent')) $('#accLangCurrent').textContent = dict.langLabel;

    $$('[data-i18n]').forEach((el) => {
      const k = el.dataset.i18n;
      if (dict[k]) el.textContent = dict[k];
    });

    const promptInput = $('#dialogPromptInput');
    if (promptInput && dict.dialogPlaceholder) {
      promptInput.placeholder = dict.dialogPlaceholder;
    }

    window.requestAnimationFrame(() => {
      tabCtrls.topbar?.sync(false);
      tabCtrls.heroMode?.sync(false);
    });

    if (notify) {
      showToast(dict.toast);
    }
  }

  function applyHalftoneVisibility(visible, notify = false) {
    state.halftoneVisible = Boolean(visible);
    document.documentElement.classList.toggle('is-halftone-hidden', !state.halftoneVisible);
    const toggle = $('#halftoneVisibleToggle');
    if (toggle) toggle.checked = state.halftoneVisible;
    if (notify) {
      showToast(state.halftoneVisible ? '已开启背景点阵显影' : '已关闭背景点阵显影');
    }
  }

  function initNavigationAndTheme() {
    let savedTheme = 'dark';
    let savedAccent = 'vermilion';
    let savedLang = 'zh';
    try {
      const t = localStorage.getItem('renoise-feed-v3-theme');
      if (t === 'light' || t === 'dark') savedTheme = t;
      const a = localStorage.getItem('renoise-feed-v3-accent');
      if (a && ACCENT_PALETTES[a]) savedAccent = a;
      const l = localStorage.getItem('renoise-feed-v3-lang');
      if (l && I18N_DICT[l]) savedLang = l;
    } catch {
      // ignore storage errors
    }

    state.theme = savedTheme;
    state.accent = savedAccent;
    state.lang = savedLang;
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.setAttribute('data-accent', state.accent);

    const creatorModal = $('#creatorModal');
    const affiliateModal = $('#affiliateModal');
    const mcpModal = $('#mcpModal');
    const mobileDrawer = $('#mobileNavDrawer');
    const mobileBtn = $('#mobileMenuBtn');
    const hoverCard = $('#navHoverCard');
    const accountPopover = $('#accountPopover');
    const accountTrigger = $('#accountMenuTrigger');
    const hoverTriggers = $$('[data-hover-card]');
    const hoverPanels = $$('#navHoverCard .nhc-panel');

    let activeHoverCardId = null;
    let activeHoverTriggerEl = null;
    let hoverCloseTimer = null;

    const positionHoverCard = (triggerEl) => {
      if (!hoverCard) return;
      const vw = window.innerWidth || 1280;
      const cardW = hoverCard.offsetWidth || Math.min(760, vw - 32);
      let x = (vw - cardW) / 2;
      if (triggerEl && typeof triggerEl.getBoundingClientRect === 'function') {
        const rect = triggerEl.getBoundingClientRect();
        if (rect.width > 0) {
          x = rect.left + rect.width / 2 - cardW / 2;
        }
      }
      const clampedX = Math.round(Math.max(16, Math.min(vw - cardW - 16, x)));
      hoverCard.style.setProperty('--nhc-x', `${clampedX}px`);
    };

    const closeHoverCard = () => {
      clearTimeout(hoverCloseTimer);
      hoverCloseTimer = null;
      activeHoverCardId = null;
      activeHoverTriggerEl = null;
      if (hoverCard) {
        hoverCard.classList.remove('is-open');
        hoverCard.setAttribute('aria-hidden', 'true');
        hoverCard.setAttribute('inert', '');
      }
      hoverTriggers.forEach((tr) => {
        tr.classList.remove('is-hover-active');
        tr.setAttribute('aria-expanded', 'false');
      });
    };

    const scheduleHoverClose = () => {
      clearTimeout(hoverCloseTimer);
      hoverCloseTimer = setTimeout(closeHoverCard, 140);
    };

    const setAccountOpen = (open) => {
      if (!accountPopover) return;
      if (open) {
        closeHoverCard();
        setMobileOpen(false);
        closeGlidePopoversFn();
        closeHalftonePopoverFn();
      }
      accountPopover.classList.toggle('is-open', open);
      accountPopover.setAttribute('aria-hidden', String(!open));
      if (open) {
        accountPopover.removeAttribute('inert');
        if (state.signedIn) {
          const creditsEl = $('#apCreditsValue');
          if (creditsEl) {
            RM.animateNumber(creditsEl, 13840, 14200, (v) => `${Math.round(v).toLocaleString()} ©`, 320);
          }
        }
      } else {
        accountPopover.setAttribute('inert', '');
        const glider = $('#apHoverGlider');
        if (glider) glider.style.opacity = '0';
      }
      accountTrigger?.setAttribute('aria-expanded', String(open));
    };

    const openHoverCard = (cardId, triggerEl = null) => {
      if (!hoverCard || !cardId) return;
      clearTimeout(hoverCloseTimer);
      hoverCloseTimer = null;
      setAccountOpen(false);
      setMobileOpen(false);
      closeGlidePopoversFn();
      closeHalftonePopoverFn();

      const changed = activeHoverCardId !== cardId;
      activeHoverCardId = cardId;
      activeHoverTriggerEl = triggerEl || hoverTriggers.find((tr) => tr.dataset.hoverCard === cardId) || null;

      hoverTriggers.forEach((tr) => {
        const active = tr.dataset.hoverCard === cardId;
        tr.classList.toggle('is-hover-active', active);
        tr.setAttribute('aria-expanded', String(active));
      });

      if (changed) {
        hoverPanels.forEach((p) => {
          const isMatch = p.dataset.cardId === cardId;
          p.classList.toggle('is-active', isMatch);
        });
      }

      positionHoverCard(activeHoverTriggerEl);
      hoverCard.classList.add('is-open');
      hoverCard.setAttribute('aria-hidden', 'false');
      hoverCard.removeAttribute('inert');
    };

    const setMobileOpen = (open) => {
      if (!mobileDrawer) return;
      mobileDrawer.classList.toggle('is-open', open);
      mobileDrawer.setAttribute('aria-hidden', String(!open));
      if (open) mobileDrawer.removeAttribute('inert');
      else mobileDrawer.setAttribute('inert', '');
      mobileBtn?.setAttribute('aria-expanded', String(open));
    };

    const closeProgramModals = () => {
      if (creatorModal && !creatorModal.hidden) creatorModal.hidden = true;
      if (affiliateModal && !affiliateModal.hidden) affiliateModal.hidden = true;
      if (mcpModal && !mcpModal.hidden) mcpModal.hidden = true;
      if ($('#videoLightboxModal')?.hidden && $('#uploadVideoModal')?.hidden) {
        document.body.style.overflow = '';
      }
    };

    const closeAllHeaderOverlays = () => {
      closeHoverCard();
      setAccountOpen(false);
      setMobileOpen(false);
    };
    closeHeaderMenusFn = closeAllHeaderOverlays;

    const openCreatorModal = () => {
      closeAllHeaderOverlays();
      closeGlidePopoversFn();
      closeHalftonePopoverFn();
      if (affiliateModal) affiliateModal.hidden = true;
      if (mcpModal) mcpModal.hidden = true;
      if (!creatorModal) return;
      creatorModal.hidden = false;
      document.body.style.overflow = 'hidden';
    };

    const openAffiliateModal = () => {
      closeAllHeaderOverlays();
      closeGlidePopoversFn();
      closeHalftonePopoverFn();
      if (creatorModal) creatorModal.hidden = true;
      if (mcpModal) mcpModal.hidden = true;
      if (!affiliateModal) return;
      affiliateModal.hidden = false;
      document.body.style.overflow = 'hidden';
    };

    const openMcpModal = () => {
      closeAllHeaderOverlays();
      closeGlidePopoversFn();
      closeHalftonePopoverFn();
      if (creatorModal) creatorModal.hidden = true;
      if (affiliateModal) affiliateModal.hidden = true;
      if (!mcpModal) return;
      mcpModal.hidden = false;
      document.body.style.overflow = 'hidden';
    };
    openMcpModalFn = openMcpModal;

    const jumpToAnnualSubscription = () => {
      closeAllHeaderOverlays();
      closeProgramModals();
      state.pricing.type = 'subscription';
      state.pricing.billing = 'annual';
      $$('#pricingTypeTrack .seg-tab').forEach((b) => {
        const active = b.dataset.ptype === 'subscription';
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      $$('#billingTrack .seg-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.billing === 'annual'));
      tabCtrls.pricingType?.sync(false);
      tabCtrls.billing?.sync(false);
      updatePricingPanels();
      updateSubscriptionPrices(true);
      $('#pricing')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

      const featured = $('#pricingPanelSubscription .tier-col-featured');
      if (featured) {
        featured.classList.remove('is-promo-highlight');
        void featured.offsetWidth;
        featured.classList.add('is-promo-highlight');
        setTimeout(() => featured.classList.remove('is-promo-highlight'), 1300);
      }
    };

    const flashCopied = (btn, msg) => {
      if (!btn) return;
      const orig = btn.dataset.origLabel || btn.textContent;
      btn.dataset.origLabel = orig;
      btn.textContent = '已复制 ✓';
      clearTimeout(btn._copyTimer);
      btn._copyTimer = setTimeout(() => {
        btn.textContent = orig;
      }, 2000);
      if (msg) showToast(msg);
    };

    // Sliding underline on topbar nav
    tabCtrls.topbar = RM.initSlidingTabs('#topbarNav', {
      tabSelector: '.nav-link',
      variant: 'underline',
      underlineHeight: 2,
      underlineInsetX: 10,
      spring: true,
    });

    const setActiveTopNav = (key) => {
      $$('#topbarNav .nav-link').forEach((lnk) => {
        lnk.classList.toggle('is-active', lnk.dataset.nav === key);
      });
      tabCtrls.topbar?.sync(false);
    };

    // Bind Hover + Click on all [data-hover-card] nav triggers (silky morph across items)
    hoverTriggers.forEach((tr) => {
      const cardId = tr.dataset.hoverCard;
      tr.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        openHoverCard(cardId, tr);
      });
      tr.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'touch') return;
        scheduleHoverClose();
      });
      tr.addEventListener('click', (e) => {
        // Community anchor scrolls directly on click while closing hover card
        if (tr.tagName === 'A') {
          closeHoverCard();
          if (tr.dataset.nav) setActiveTopNav(tr.dataset.nav);
          return;
        }
        e.stopPropagation();
        if (activeHoverCardId === cardId && hoverCard?.classList.contains('is-open')) {
          closeHoverCard();
        } else {
          openHoverCard(cardId, tr);
        }
      });
    });

    hoverCard?.addEventListener('pointerenter', () => {
      clearTimeout(hoverCloseTimer);
      hoverCloseTimer = null;
    });
    hoverCard?.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') return;
      scheduleHoverClose();
    });

    window.addEventListener('resize', () => {
      if (activeHoverCardId && hoverCard?.classList.contains('is-open')) {
        positionHoverCard(activeHoverTriggerEl);
      }
    });

    // Hover Card internal click routing
    const MODALITY_DEFAULT_MODEL = {
      image: 'seedream-55',
      video: 'happywan',
      audio: 'seed-audio-15',
      agent: 'happywan',
    };

    hoverCard?.addEventListener('click', (e) => {
      const switchBtn = e.target.closest('[data-nhc-switch]');
      if (switchBtn) {
        const targetCard = switchBtn.dataset.nhcSwitch;
        openHoverCard(targetCard, $(`[data-hover-card="${targetCard}"]`));
        return;
      }

      const copyAff = e.target.closest('[data-nhc-copy-affiliate]');
      if (copyAff) {
        copyText('https://renoise.tv/invite/creator-2026', '已复制专属推广邀请链接');
        flashCopied($('#nhcCopyAffCta'));
        return;
      }

      const copyMcp = e.target.closest('[data-nhc-copy-mcp]');
      if (copyMcp) {
        copyText('https://renoise.tv/api/public/mcp', '已复制 Renoise MCP 接入端点');
        flashCopied($('#nhcCopyMcpCta'));
        return;
      }

      const copyMcpJson = e.target.closest('[data-nhc-copy-mcp-json]');
      if (copyMcpJson) {
        const json = $('#mcpModalJsonCode')?.textContent?.trim() || '{"mcpServers":{"renoise":{"url":"https://renoise.tv/api/public/mcp"}}}';
        copyText(json, '已复制 mcp_config.json 配置');
        return;
      }

      const modBtn = e.target.closest('[data-nhc-modality]');
      if (modBtn) {
        const mod = modBtn.dataset.nhcModality;
        closeHoverCard();
        switchHeroMode('dialog', false);
        const modOpt = $(`#modalityPopover [data-modality-opt="${mod}"]`);
        modOpt?.click();
        const defModel = MODALITY_DEFAULT_MODEL[mod];
        if (defModel) bindDialogModel(defModel, true, false);
        $('#discover')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setTimeout(() => $('#dialogPromptInput')?.focus({ preventScroll: true }), 260);
        return;
      }

      const modelBtn = e.target.closest('[data-nhc-model]');
      if (modelBtn) {
        closeHoverCard();
        tryModelInDialog(getModel(modelBtn.dataset.nhcModel));
        return;
      }

      const capBtn = e.target.closest('[data-nhc-cap]');
      if (capBtn) {
        closeHoverCard();
        activateCapability(capBtn.dataset.nhcCap, true);
        $('#capabilities')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      const offerBtn = e.target.closest('[data-nhc-offer]');
      if (offerBtn) {
        const act = offerBtn.dataset.nhcOffer;
        closeHoverCard();
        if (act === 'happywan') {
          tryModelInDialog(getModel('happywan'));
        } else if (act === 'annual') {
          jumpToAnnualSubscription();
        } else if (act === 'unlimited') {
          jumpToAnnualSubscription();
          showToast('Advanced 会员享 MiniMax H3 / Seedream 5.0 Pro 每月 7 天无限生成');
        } else if (act === 'sd25') {
          tryModelInDialog(getModel('seedance-25-flash'));
        }
        return;
      }

      const actEl = e.target.closest('[data-nhc-action]');
      if (actEl) {
        const act = actEl.dataset.nhcAction;
        closeHoverCard();
        if (act === 'canvas') {
          switchHeroMode('canvas', true);
          $('#discover')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (act === 'remix') {
          $('[data-feature-chip="remix"]')?.click();
          $('#discover')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (act === 'avatar') {
          $('[data-feature-chip="avatar"]')?.click();
          $('#discover')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (act === 'community') {
          $('#community')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (act === 'trends') {
          $('#trends')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (act === 'pricing') {
          jumpToAnnualSubscription();
        } else if (act === 'enterprise') {
          state.pricing.type = 'enterprise';
          $$('#pricingTypeTrack .seg-tab').forEach((b) => {
            const active = b.dataset.ptype === 'enterprise';
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-selected', String(active));
          });
          tabCtrls.pricingType?.sync(false);
          updatePricingPanels();
          $('#pricing')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (act === 'creatorModal') {
          openCreatorModal();
        } else if (act === 'affiliateModal') {
          openAffiliateModal();
        } else if (act === 'mcpModal') {
          openMcpModal();
        } else if (act === 'upload') {
          openUploadModal();
        }
      }
    });

    // Home link click
    $$('#topbarNav a.nav-link:not([data-hover-card])').forEach((lnk) => {
      lnk.addEventListener('click', () => {
        closeAllHeaderOverlays();
        if (lnk.dataset.nav) setActiveTopNav(lnk.dataset.nav);
      });
    });

    // Scroll-spy syncing topbar underline across discover / community
    if (typeof window.IntersectionObserver === 'function') {
      const spyMap = [
        { id: 'discover', nav: 'discover' },
        { id: 'community', nav: 'community' },
      ];
      const spyIO = new IntersectionObserver(
        (entries) => {
          const hit = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
          if (!hit) return;
          const found = spyMap.find((s) => s.id === hit.target.id);
          if (found) setActiveTopNav(found.nav);
        },
        { rootMargin: '-25% 0px -55% 0px', threshold: [0.05, 0.25] }
      );
      spyMap.forEach((s) => {
        const el = document.getElementById(s.id);
        if (el) spyIO.observe(el);
      });
    }

    // Beautified Motion-Unified User Account & Settings Popover
    // 1. Harmonic Spring Sliding Tabs inside Language & Appearance inline drawers
    tabCtrls.accountTheme = RM.initSlidingTabs('#accountThemeTrack', {
      tabSelector: '.seg-tab',
      variant: 'surface',
      spring: true,
    });
    tabCtrls.lang = RM.initSlidingTabs('#langTrack', {
      tabSelector: '.seg-tab',
      variant: 'surface',
      spring: true,
    });

    // 2. Magic-Bento / Hero-Dialog RAF-Smoothed Pointer Glow on #accountPopover
    if (accountPopover) {
      const reducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
      let axCur = 0;
      let ayCur = 0;
      let axTgt = 0;
      let ayTgt = 0;
      let agCur = 0;
      let agTgt = 0;
      let agReady = false;
      let agRaf = 0;

      const stepApGlow = () => {
        agRaf = 0;
        const ease = reducedMotion() ? 1 : 0.22;
        axCur += (axTgt - axCur) * ease;
        ayCur += (ayTgt - ayCur) * ease;
        agCur += (agTgt - agCur) * (reducedMotion() ? 1 : 0.16);
        accountPopover.style.setProperty('--ax', `${axCur.toFixed(1)}px`);
        accountPopover.style.setProperty('--ay', `${ayCur.toFixed(1)}px`);
        accountPopover.style.setProperty('--aglow', agCur.toFixed(3));
        if (Math.abs(axTgt - axCur) > 0.35 || Math.abs(ayTgt - ayCur) > 0.35 || Math.abs(agTgt - agCur) > 0.008) {
          agRaf = window.requestAnimationFrame(stepApGlow);
        }
      };

      accountPopover.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const rect = accountPopover.getBoundingClientRect();
        axTgt = e.clientX - rect.left;
        ayTgt = e.clientY - rect.top;
        if (!agReady) {
          axCur = axTgt;
          ayCur = ayTgt;
          agReady = true;
        }
        agTgt = 1;
        if (!agRaf) agRaf = window.requestAnimationFrame(stepApGlow);
      });

      accountPopover.addEventListener('pointerleave', () => {
        agTgt = 0;
        agReady = false;
        if (!agRaf) agRaf = window.requestAnimationFrame(stepApGlow);
      });
    }

    // 3. Animated-List 240Hz Spring-Gliding Hover Indicator inside #accountMenuList
    const accMenuList = $('#accountMenuList');
    const apGlider = $('#apHoverGlider');
    const apGliderSpring = {
      y: 0,
      h: 36,
      vy: 0,
      vh: 0,
      ty: 0,
      th: 36,
      ready: false,
      raf: 0,
      last: 0,
      activeRow: null,
    };

    const paintApGlider = () => {
      if (!apGlider) return;
      apGlider.style.transform = `translate3d(0, ${apGliderSpring.y.toFixed(2)}px, 0)`;
      apGlider.style.height = `${apGliderSpring.h.toFixed(2)}px`;
    };

    const tickApGlider = (now) => {
      apGliderSpring.raf = 0;
      const dt = Math.min(0.05, Math.max(0, (now - apGliderSpring.last) / 1000) || 1 / 60);
      apGliderSpring.last = now;
      const omega = 30;
      const zeta = 0.78;
      const substeps = Math.max(1, Math.ceil(dt / (1 / 240)));
      const h = dt / substeps;
      for (let s = 0; s < substeps; s += 1) {
        apGliderSpring.vy += (omega * omega * (apGliderSpring.ty - apGliderSpring.y) - 2 * zeta * omega * apGliderSpring.vy) * h;
        apGliderSpring.vh += (omega * omega * (apGliderSpring.th - apGliderSpring.h) - 2 * zeta * omega * apGliderSpring.vh) * h;
        apGliderSpring.y += apGliderSpring.vy * h;
        apGliderSpring.h += apGliderSpring.vh * h;
      }
      const moving =
        Math.abs(apGliderSpring.ty - apGliderSpring.y) > 0.08 ||
        Math.abs(apGliderSpring.th - apGliderSpring.h) > 0.08 ||
        Math.abs(apGliderSpring.vy) + Math.abs(apGliderSpring.vh) > 0.6;
      if (!moving) {
        apGliderSpring.y = apGliderSpring.ty;
        apGliderSpring.h = apGliderSpring.th;
        apGliderSpring.vy = 0;
        apGliderSpring.vh = 0;
      }
      paintApGlider();
      if (moving) apGliderSpring.raf = window.requestAnimationFrame(tickApGlider);
    };

    const moveApGliderTo = (rowEl, instant = false) => {
      if (!accMenuList || !apGlider || !rowEl || rowEl.hidden) return;
      const listRect = accMenuList.getBoundingClientRect();
      const rowRect = rowEl.getBoundingClientRect();
      if (!rowRect.height) return;
      apGliderSpring.activeRow = rowEl;
      apGliderSpring.ty = rowRect.top - listRect.top;
      apGliderSpring.th = rowRect.height;
      apGlider.style.opacity = '1';
      const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
      if (instant || reduced || !apGliderSpring.ready) {
        apGliderSpring.y = apGliderSpring.ty;
        apGliderSpring.h = apGliderSpring.th;
        apGliderSpring.vy = 0;
        apGliderSpring.vh = 0;
        apGliderSpring.ready = true;
        paintApGlider();
        return;
      }
      if (!apGliderSpring.raf) {
        apGliderSpring.last = window.performance.now();
        apGliderSpring.raf = window.requestAnimationFrame(tickApGlider);
      }
    };

    if (accMenuList && apGlider) {
      $$('[data-ap-row]', accMenuList).forEach((row) => {
        row.addEventListener('pointerenter', (e) => {
          if (e.pointerType === 'touch') return;
          moveApGliderTo(row, false);
        });
        row.addEventListener('focus', () => moveApGliderTo(row, false));
      });
      accMenuList.addEventListener('pointerleave', () => {
        apGliderSpring.activeRow = null;
        apGliderSpring.ready = false;
        apGlider.style.opacity = '0';
      });
    }

    accountTrigger?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !accountPopover?.classList.contains('is-open');
      setAccountOpen(willOpen);
      if (e.detail > 0) e.currentTarget.blur();
    });

    // 4. Silky Grid-Rows Smooth Inline Accordions (Language & Appearance)
    const langToggleBtn = $('#accLangToggleBtn');
    const langDrawer = $('#accLangDrawer');
    const appearToggleBtn = $('#accAppearToggleBtn');
    const appearDrawer = $('#accAppearDrawer');

    const setInlineDrawer = (drawer, btn, expand, syncTabFn) => {
      if (!drawer || !btn) return;
      drawer.classList.toggle('is-expanded', expand);
      drawer.setAttribute('aria-hidden', String(!expand));
      if (expand) drawer.removeAttribute('inert');
      else drawer.setAttribute('inert', '');
      btn.setAttribute('aria-expanded', String(expand));
      if (expand && typeof syncTabFn === 'function') {
        window.requestAnimationFrame(() => syncTabFn(true));
        setTimeout(() => syncTabFn(true), 250);
      }
      if (apGliderSpring.activeRow) {
        setTimeout(() => moveApGliderTo(apGliderSpring.activeRow, false), 250);
      }
    };

    langToggleBtn?.addEventListener('click', () => {
      const willExpand = !langDrawer?.classList.contains('is-expanded');
      setInlineDrawer(langDrawer, langToggleBtn, willExpand, (i) => tabCtrls.lang?.sync(i));
      if (willExpand) setInlineDrawer(appearDrawer, appearToggleBtn, false);
    });

    appearToggleBtn?.addEventListener('click', () => {
      const willExpand = !appearDrawer?.classList.contains('is-expanded');
      setInlineDrawer(appearDrawer, appearToggleBtn, willExpand, (i) => tabCtrls.accountTheme?.sync(i));
      if (willExpand) setInlineDrawer(langDrawer, langToggleBtn, false);
    });

    $('#accProfileBtn')?.addEventListener('click', () => {
      setAccountOpen(false);
      $('#community')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      showToast('Alex Chen · Advanced 创作者主页（24 部作品 · 14,200 ©）');
    });

    $('#accAffiliateBtn')?.addEventListener('click', openAffiliateModal);
    $('#accCommunityBtn')?.addEventListener('click', openCreatorModal);

    $('#demoLoginBtn')?.addEventListener('click', () => {
      state.signedIn = true;
      syncAccountUI();
      showToast('已登录 Alex Chen（Advanced 年付 · 14,200 ©）');
    });

    $('#demoLogoutBtn')?.addEventListener('click', () => {
      state.signedIn = false;
      syncAccountUI();
      setAccountOpen(false);
      showToast('已退出账号，可随时重新登录');
    });

    $('#accountThemeTrack')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-set-theme]');
      if (!btn || btn.dataset.setTheme === state.theme) return;
      applyTheme(btn.dataset.setTheme, true);
    });

    $('#accentSwatchGroup')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-accent-opt]');
      if (!btn || btn.dataset.accentOpt === state.accent) return;
      applyAccent(btn.dataset.accentOpt, true);
    });

    $('#langTrack')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-lang]');
      if (!btn || btn.dataset.lang === state.lang) return;
      applyLanguage(btn.dataset.lang, true);
    });

    $('#halftoneVisibleToggle')?.addEventListener('change', (e) => {
      applyHalftoneVisibility(Boolean(e.target.checked), true);
    });

    // Mobile drawer controls (7-item order synced)
    mobileBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !mobileDrawer?.classList.contains('is-open');
      closeHoverCard();
      setAccountOpen(false);
      closeGlidePopoversFn();
      closeHalftonePopoverFn();
      setMobileOpen(willOpen);
    });

    $$('[data-mobile-close]').forEach((lnk) => {
      lnk.addEventListener('click', () => setMobileOpen(false));
    });

    $('#mobileCreateTrigger')?.addEventListener('click', () => {
      setMobileOpen(false);
      switchHeroMode('dialog', false);
      $('#discover')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => $('#dialogPromptInput')?.focus({ preventScroll: true }), 240);
    });
    $('#mobileAssetsTrigger')?.addEventListener('click', () => {
      setMobileOpen(false);
      switchHeroMode('canvas', true);
      $('#discover')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#mobileStudiosTrigger')?.addEventListener('click', () => {
      setMobileOpen(false);
      $('#capabilities')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#mobileMcpTrigger')?.addEventListener('click', openMcpModal);
    $('#mobileAffiliateTrigger')?.addEventListener('click', openAffiliateModal);
    $('#mobileOpenOffersBtn')?.addEventListener('click', () => {
      setMobileOpen(false);
      jumpToAnnualSubscription();
    });
    $('#mobileOpenAccountBtn')?.addEventListener('click', () => {
      setMobileOpen(false);
      setAccountOpen(true);
    });

    // MCP Modal controls
    $('#closeMcpModalBtn')?.addEventListener('click', closeProgramModals);
    mcpModal?.addEventListener('click', (e) => {
      if (e.target === mcpModal) closeProgramModals();
    });
    $('#mcpModalCopyUrlBtn')?.addEventListener('click', (e) => {
      const url = $('#mcpModalUrlCode')?.textContent?.trim() || 'https://renoise.tv/api/public/mcp';
      copyText(url, '已复制 Renoise MCP 端点地址');
      flashCopied(e.currentTarget);
    });
    $('#mcpModalCopyJsonBtn')?.addEventListener('click', (e) => {
      const json = $('#mcpModalJsonCode')?.textContent?.trim() || '';
      copyText(json, '已复制 MCP JSON 配置');
      flashCopied(e.currentTarget);
    });
    $('#mcpModalJumpCapBtn')?.addEventListener('click', () => {
      closeProgramModals();
      activateCapability('mcp', true);
      $('#capabilities')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // Apply persisted visual preferences
    applyTheme(savedTheme, false);
    applyAccent(savedAccent, false);
    applyLanguage(savedLang, false);
    applyHalftoneVisibility(true, false);
    syncAccountUI();

    // Live mechanical odometer countdown synced across #promoBanner AND #offersCountdownValue
    const offersCountdownEl = $('#offersCountdownValue');
    const promoCountdownEl = $('#promoCountdownValue');
    const RRC = window.RenoiseRollerCounter;

    if (RRC && typeof RRC.createCountdown === 'function') {
      if (promoCountdownEl) {
        promoCountdownCtrl = RRC.createCountdown(promoCountdownEl, {
          seconds: state.offersRemainingSec,
          fontSize: 13,
          fontWeight: 700,
          textColor: '#FFFFFF',
          showUnits: true,
          unitLabels: ['d', 'h', 'm', 's'],
          compact: true,
          fade: true,
          motionBlur: true,
          duration: 0.42,
          bounce: 0.14,
          intro: false,
          autoTick: false,
        });
      }
      if (offersCountdownEl) {
        const accent = getCurrentAccent();
        offersCountdownCtrl = RRC.createCountdown(offersCountdownEl, {
          seconds: state.offersRemainingSec,
          fontSize: 12.5,
          fontWeight: 700,
          textColor: state.theme === 'light' ? accent.inkLight : accent.inkDark,
          showUnits: true,
          unitLabels: ['d', 'h', 'm', 's'],
          compact: true,
          fade: true,
          motionBlur: true,
          duration: 0.42,
          bounce: 0.14,
          intro: false,
          autoTick: false,
        });
      }
    }

    const paintCountdown = () => {
      const rem = Math.max(0, state.offersRemainingSec);
      if (promoCountdownCtrl || offersCountdownCtrl) {
        promoCountdownCtrl?.setSeconds(rem);
        offersCountdownCtrl?.setSeconds(rem);
        return;
      }
      const d = String(Math.floor(rem / 86400)).padStart(2, '0');
      const h = String(Math.floor((rem % 86400) / 3600)).padStart(2, '0');
      const m = String(Math.floor((rem % 3600) / 60)).padStart(2, '0');
      const s = String(rem % 60).padStart(2, '0');
      const formatted = `${d}d ${h}h ${m}m ${s}s`;
      if (offersCountdownEl) offersCountdownEl.textContent = formatted;
      if (promoCountdownEl) promoCountdownEl.textContent = formatted;
    };
    paintCountdown();
    setInterval(() => {
      state.offersRemainingSec = state.offersRemainingSec > 0 ? state.offersRemainingSec - 1 : 225500;
      paintCountdown();
    }, 1000);

    $('#promoBannerLink')?.addEventListener('click', (e) => {
      e.preventDefault();
      jumpToAnnualSubscription();
    });

    $('#promoBannerClose')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const banner = $('#promoBanner');
      if (!banner || banner.hidden) return;
      document.documentElement.classList.add('is-promo-dismissed');
      banner.classList.add('is-closing');
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      setTimeout(() => {
        banner.hidden = true;
      }, reduced ? 0 : 230);
    });

    $('#closeCreatorModalBtn')?.addEventListener('click', closeProgramModals);
    $('#closeAffiliateModalBtn')?.addEventListener('click', closeProgramModals);
    creatorModal?.addEventListener('click', (e) => {
      if (e.target === creatorModal) closeProgramModals();
    });
    affiliateModal?.addEventListener('click', (e) => {
      if (e.target === affiliateModal) closeProgramModals();
    });

    $('#creatorOpenUploadBtn')?.addEventListener('click', () => {
      closeProgramModals();
      openUploadModal();
    });

    $('#creatorJumpCommunityBtn')?.addEventListener('click', () => {
      closeProgramModals();
      $('#community')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    const handleCopyAffiliate = (btn) => {
      const url = $('#affiliateLinkCode')?.textContent?.trim() || 'https://renoise.tv/invite/creator-2026';
      copyText(url, '已复制专属推广链接');
      flashCopied(btn);
    };

    $('#copyAffiliateInlineBtn')?.addEventListener('click', (e) => handleCopyAffiliate(e.currentTarget));
    $('#copyAffiliatePrimaryBtn')?.addEventListener('click', (e) => handleCopyAffiliate(e.currentTarget));
    $('#affiliateJumpPricingBtn')?.addEventListener('click', () => jumpToAnnualSubscription());

    document.addEventListener('click', (e) => {
      const inHover = hoverCard?.contains(e.target) || e.target.closest?.('[data-hover-card]');
      if (!inHover && hoverCard?.classList.contains('is-open')) closeHoverCard();

      const inAcc = accountPopover?.contains(e.target) || accountTrigger?.contains(e.target);
      if (!inAcc && accountPopover?.classList.contains('is-open')) setAccountOpen(false);

      const inMobile = mobileDrawer?.contains(e.target) || mobileBtn?.contains(e.target);
      if (!inMobile && mobileDrawer?.classList.contains('is-open')) setMobileOpen(false);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (hoverCard?.classList.contains('is-open')) closeHoverCard();
        if (accountPopover?.classList.contains('is-open')) setAccountOpen(false);
        if (mobileDrawer?.classList.contains('is-open')) setMobileOpen(false);
        if (
          (creatorModal && !creatorModal.hidden) ||
          (affiliateModal && !affiliateModal.hidden) ||
          (mcpModal && !mcpModal.hidden)
        ) {
          closeProgramModals();
        }
      }
    });
  }

  // ========================================================================
  // 5. HERO: HALFTONE REVEAL + BESPOKE GLIDE-SELECT DIALOG & LIVING CANVAS
  // ========================================================================
  function updateHalftoneImage(imgSrc, replayIntro = true) {
    if (!imgSrc || imgSrc === state.halftoneImageSrc) return;
    state.halftoneImageSrc = imgSrc;
    halftoneInstance?.setImage(imgSrc, { replayIntro });
  }

  function initHalftoneHero() {
    const layer = $('#pageHalftoneBackdrop');
    if (layer && window.RenoiseHalftone && typeof window.RenoiseHalftone.create === 'function') {
      halftoneInstance = window.RenoiseHalftone.create(layer, {
        ...getHalftoneThemeConfig(state.theme),
        src: state.halftoneImageSrc,
        listenTarget: window,
        hoverIgnoreSelector:
          '.site-header-stack, .promo-banner, .topbar, #navHoverCard, .nav-hover-card, #accountPopover, .account-popover, .mobile-nav-drawer, .modal, .modal-backdrop, .modal-dialog, .glide-popover, .halftone-corner-wrap, .hero-dialog, .canvas-quick-bar, .animated-list, .al-root, .trends-split, .trend-inspector, .rates-list-shell',
        ignoreSelector:
          'button, a, input, textarea, select, label, [role="dialog"], [role="listbox"], .site-header-stack, .promo-banner, .topbar, #navHoverCard, .nav-hover-card, #accountPopover, .account-popover, .mobile-nav-drawer, .hero-dialog, .dialog-voice-slot, .voice-pill, .canvas-cards-grid, .canvas-quick-bar, .skill-chips-row, .spotlight-stage, .cap-magic-bento-host, .cap-preview, .video-item, .animated-list, .al-root, .trends-split, .trend-inspector, .pricing-matrix, .enterprise-strip, .rates-list-shell, .glide-popover, .halftone-popover, .halftone-corner-wrap',
      });
    }

    // Minimal Hidden-by-Default Halftone & Entrance Controls Popover
    const cornerWrap = $('#halftoneCornerWrap');
    const trigger = $('#halftoneMenuTrigger');
    const popover = $('#halftonePopover');
    if (!trigger || !popover) return;

    tabCtrls.htMode = RM.initSlidingTabs('#htModeTrack', { tabSelector: '.seg-tab', variant: 'surface' });
    tabCtrls.htShape = RM.initSlidingTabs('#htShapeTrack', { tabSelector: '.seg-tab', variant: 'surface' });

    const setHtOpen = (open) => {
      cornerWrap?.classList.toggle('is-open', open);
      popover.classList.toggle('is-open', open);
      popover.setAttribute('aria-hidden', String(!open));
      if (open) {
        popover.removeAttribute('inert');
        window.requestAnimationFrame(() => {
          tabCtrls.htMode?.sync(true);
          tabCtrls.htShape?.sync(true);
        });
      } else {
        popover.setAttribute('inert', '');
      }
      trigger.setAttribute('aria-expanded', String(open));
    };

    closeHalftonePopoverFn = () => setHtOpen(false);

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !popover.classList.contains('is-open');
      closeHeaderMenusFn();
      closeGlidePopoversFn();
      setHtOpen(willOpen);
      if (e.detail > 0) e.currentTarget.blur();
    });

    const syncHtControlsUI = () => {
      const cfg = getHalftoneThemeConfig(state.theme);
      $$('#htModeTrack .seg-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.htMode === cfg.mode));
      $$('#htShapeTrack .seg-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.htShape === cfg.shape));
      tabCtrls.htMode?.sync(false);
      tabCtrls.htShape?.sync(false);
      if ($('#htRevealOpacity')) $('#htRevealOpacity').value = String(cfg.revealOpacity);
      if ($('#htRevealOpacityVal')) $('#htRevealOpacityVal').textContent = `${Math.round(cfg.revealOpacity * 100)}%`;
      if ($('#htCellSize')) $('#htCellSize').value = String(cfg.cellSize);
      if ($('#htCellSizeVal')) $('#htCellSizeVal').textContent = `${cfg.cellSize}px`;
      if ($('#htRadius')) $('#htRadius').value = String(cfg.revealRadius);
      if ($('#htRadiusVal')) $('#htRadiusVal').textContent = `${cfg.revealRadius}px`;
      if ($('#htLinger')) $('#htLinger').value = String(cfg.linger);
      if ($('#htLingerVal')) $('#htLingerVal').textContent = `${cfg.linger.toFixed(1)}s`;
      if ($('#htBurstToggle')) $('#htBurstToggle').checked = Boolean(cfg.clickBurst);
    };
    syncHtControlsUIFn = syncHtControlsUI;
    syncHtControlsUI();

    $('#htModeTrack')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ht-mode]');
      if (!btn) return;
      state.halftoneUserOpts.mode = btn.dataset.htMode;
      syncHtControlsUI();
      halftoneInstance?.setOptions({ mode: state.halftoneUserOpts.mode });
    });

    $('#htShapeTrack')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ht-shape]');
      if (!btn) return;
      state.halftoneUserOpts.shape = btn.dataset.htShape;
      syncHtControlsUI();
      halftoneInstance?.setOptions({ shape: state.halftoneUserOpts.shape });
    });

    $('#htRevealOpacity')?.addEventListener('input', (e) => {
      const v = Number(e.target.value);
      state.halftoneUserOpts.revealOpacity = v;
      if ($('#htRevealOpacityVal')) $('#htRevealOpacityVal').textContent = `${Math.round(v * 100)}%`;
      halftoneInstance?.setOptions({ revealOpacity: v });
    });

    $('#htCellSize')?.addEventListener('input', (e) => {
      const v = Number(e.target.value);
      state.halftoneUserOpts.cellSize = v;
      if ($('#htCellSizeVal')) $('#htCellSizeVal').textContent = `${v}px`;
      halftoneInstance?.setOptions({ cellSize: v });
    });

    $('#htRadius')?.addEventListener('input', (e) => {
      const v = Number(e.target.value);
      state.halftoneUserOpts.revealRadius = v;
      if ($('#htRadiusVal')) $('#htRadiusVal').textContent = `${v}px`;
      halftoneInstance?.setOptions({ revealRadius: v });
    });

    $('#htLinger')?.addEventListener('input', (e) => {
      const v = Number(e.target.value);
      state.halftoneUserOpts.linger = v;
      if ($('#htLingerVal')) $('#htLingerVal').textContent = `${v.toFixed(1)}s`;
      halftoneInstance?.setOptions({ linger: v });
    });

    $('#htBurstToggle')?.addEventListener('change', (e) => {
      state.halftoneUserOpts.clickBurst = Boolean(e.target.checked);
      halftoneInstance?.setOptions({ clickBurst: state.halftoneUserOpts.clickBurst });
    });

    $('#htTriggerBurstBtn')?.addEventListener('click', () => {
      if (!halftoneInstance) return;
      halftoneInstance.triggerBurst(window.innerWidth * 0.16, window.innerHeight * 0.42);
    });

    $('#htReplayAnimBtn')?.addEventListener('click', () => {
      initAnimatedContentChoreography();
      magicBentoInstance?.replayVisual?.();
      showToast('已重播全页入场编排动效');
    });

    $('#htResetBtn')?.addEventListener('click', () => {
      state.halftoneUserOpts = {
        mode: 'mono',
        shape: 'dot',
        cellSize: 24,
        revealRadius: 170,
        linger: 1.2,
        revealOpacity: null,
        clickBurst: true,
      };
      syncHtControlsUI();
      halftoneInstance?.reset(getHalftoneThemeConfig(state.theme));
      showToast('已重置背景显影默认参数');
    });

    document.addEventListener('click', (e) => {
      if (popover.classList.contains('is-open') && !popover.contains(e.target) && !trigger.contains(e.target)) {
        setHtOpen(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && popover.classList.contains('is-open')) setHtOpen(false);
    });
  }

  function getDialogPriceInfo(modelId) {
    const base = DIALOG_PRICING[modelId];
    const mult = state.dialogQuality === '4K' ? 1.25 : 1;
    if (base) {
      return {
        cost: Math.round(base.cost * mult),
        strike: Math.round(base.strike * mult),
        unit: base.unit,
        modality: base.modality,
      };
    }
    const model = getModel(modelId);
    const unit = model.category === 'image' ? '©/张' : model.category === 'audio' ? '©/段' : '©/条';
    const raw = model.unlimited ? 0 : model.category === 'image' ? 7 : model.category === 'audio' ? 22 : 24;
    return {
      cost: Math.round(raw * mult),
      strike: raw > 0 ? Math.round(raw * mult * 1.3) : 0,
      unit,
      modality: model.category === 'image' ? 'image' : model.category === 'audio' ? 'audio' : 'video',
    };
  }

  function updateDialogUnitCost(animate = true) {
    const info = getDialogPriceInfo(state.spotlightModelId);
    const costEl = $('#dialogUnitCost');
    const strikeEl = $('#dialogStrikeCost');
    if (costEl) {
      if (animate) {
        RM.animateNumber(costEl, state.lastUnitCost, info.cost, (v) => `${Math.round(v)} ${info.unit}`, 320);
      } else {
        costEl.textContent = `${info.cost} ${info.unit}`;
      }
      state.lastUnitCost = info.cost;
    }
    if (strikeEl) {
      strikeEl.textContent = info.strike > info.cost ? `${info.strike} ${info.unit}` : '';
      strikeEl.hidden = !(info.strike > info.cost);
    }
  }

  function syncModalityUI(modKey) {
    const meta = MODALITY_META[modKey] || MODALITY_META.video;
    state.dialogModality = modKey;
    const lbl = $('#modalityTriggerLabel');
    const icon = $('#modalityIconSlot');
    if (lbl) lbl.textContent = meta.label;
    if (icon) icon.innerHTML = meta.svg;
    $$('#modalityPopover .glide-option').forEach((opt) => {
      const sel = opt.dataset.modalityOpt === modKey;
      opt.classList.toggle('is-selected', sel);
      opt.setAttribute('aria-selected', String(sel));
    });
  }

  function syncDialogModelUI(modelId, preserveModality = false) {
    const model = getModel(modelId);
    const dot = $('#modelTriggerDot');
    if (dot) {
      dot.dataset.status = model.status || 'day0';
      dot.textContent = model.name;
    }
    $$('#modelPopover .glide-option').forEach((opt) => {
      const sel = opt.dataset.modelOpt === modelId;
      opt.classList.toggle('is-selected', sel);
      opt.setAttribute('aria-selected', String(sel));
    });
    if (!preserveModality) {
      const info = getDialogPriceInfo(modelId);
      syncModalityUI(info.modality);
    }
    updateDialogUnitCost(true);
    updateHalftoneImage(model.previewImg, true);
  }

  function bindDialogModel(modelId, syncSpotlight = true, preserveModality = false) {
    const isSame = modelId === state.spotlightModelId;
    const dropIdx = SPOTLIGHT_DROPS.findIndex((d) => d.modelId === modelId);
    if (syncSpotlight && !isSame) {
      if (dropIdx >= 0) {
        renderSpotlightSlide(dropIdx, dropIdx >= state.spotlightIdx ? 'left' : 'right', null, false);
      } else {
        renderSpotlightSlide(state.spotlightIdx, 'left', getModel(modelId), false);
      }
    } else {
      state.spotlightModelId = modelId;
      syncSpotlightModelButtons();
    }
    syncDialogModelUI(modelId, preserveModality);
  }

  function switchHeroMode(mode, useWipe = true) {
    if (mode !== 'dialog' && mode !== 'canvas') return;
    if (mode === state.heroMode && useWipe) return;
    closeGlidePopoversFn();
    if (mode === 'canvas' && voicePillInstance?.isRecording?.()) {
      voicePillInstance.stop('cancel');
    }
    const dir = mode === 'canvas' ? 'left' : 'right';
    state.heroMode = mode;

    $$('#heroModeTrack .seg-tab').forEach((b) => {
      const active = b.dataset.heroMode === mode;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    tabCtrls.heroMode?.sync(false);

    const stage = $('#heroCreationStage');
    const apply = () => {
      $('#heroDialogView').hidden = mode !== 'dialog';
      $('#heroCanvasView').hidden = mode !== 'canvas';
    };

    if (useWipe && stage) {
      RM.wipeSwap(stage, apply, dir, { mode: 'two-phase', duration: 260, distance: 10 });
    } else {
      apply();
    }
  }

  function syncSpotlightModelButtons() {
    $$('[data-rate-model-id]').forEach((el) => {
      const isCurrent = el.dataset.rateModelId === state.spotlightModelId;
      el.classList.toggle('is-active-model', isCurrent);
      el.textContent = isCurrent ? '展示中' : '试用 →';
    });
  }

  function resolveModelVideo(model) {
    const drop = SPOTLIGHT_DROPS.find((d) => d.modelId === model?.id);
    if (drop?.videoSrc) return drop.videoSrc;
    if (model?.category === 'image') return './assets/videos/trailer-seedream.mp4';
    if (model?.category === 'audio') return './assets/videos/trailer-audio.mp4';
    return './assets/videos/trailer-happywan.mp4';
  }

  function setSpotlightVideo(videoSrc, posterSrc, label) {
    const stage = $('#spotlightStage');
    const vid = $('#spotlightVideo');
    const prog = $('#spotlightProgressFill');
    const playBtn = $('#spotlightPlayToggle');
    if (!vid) return;

    const src = videoSrc || './assets/videos/trailer-happywan.mp4';
    const poster = posterSrc || './assets/hero-cinema.png';

    if (stage) stage.classList.add('is-switching');
    vid.poster = poster;
    if (label) vid.setAttribute('aria-label', label);
    if (vid.getAttribute('src') !== src) {
      vid.setAttribute('src', src);
      vid.load();
    } else {
      vid.currentTime = 0;
    }
    if (prog) prog.style.width = '0%';

    state.spotlightPlaying = true;
    stage?.classList.add('is-playing');
    if (playBtn) playBtn.textContent = '⏸';
    const p = vid.play?.();
    if (p && typeof p.catch === 'function') p.catch(() => {});

    setTimeout(() => stage?.classList.remove('is-switching'), 180);
  }

  function renderSpotlightSlide(idx, direction = 'left', customModel = null, updateDialog = true) {
    const dot = $('#spotlightDot');
    const chip = $('#spotlightChip');
    const idxEl = $('#spotlightIndex');
    const titleEl = $('#spotlightTitle');
    const subEl = $('#spotlightSub');
    const watchLbl = $('#spotlightWatchLabel');
    const prevBtn = $('#spotlightPrevBtn');
    const nextBtn = $('#spotlightNextBtn');

    if (customModel) {
      state.spotlightModelId = customModel.id;
      if (dot) {
        dot.dataset.status = customModel.status || 'day0';
        dot.textContent = `${customModel.name} · ${customModel.vendor}`;
      }
      if (chip) {
        chip.className = `tonal-chip tonal-${customModel.tone || 'slate'}`;
        chip.textContent = `${customModel.toneLabel} · ${customModel.rateLabel}`;
      }
      if (idxEl) idxEl.textContent = '模型预告';
      if (titleEl) titleEl.textContent = `${customModel.name} — ${customModel.statusText}`;
      if (subEl) subEl.textContent = customModel.specLine;
      if (watchLbl) watchLbl.textContent = I18N_DICT[state.lang]?.spotlightWatch || '观看样片';
      $$('#spotlightTabs .spot-tab').forEach((btn) => {
        btn.classList.remove('is-active');
        btn.setAttribute('aria-selected', 'false');
      });
      tabCtrls.spotlight?.sync(false);
      setSpotlightVideo(resolveModelVideo(customModel), customModel.previewImg, `${customModel.name} 预告视频`);
      if (updateDialog) syncDialogModelUI(customModel.id);
      syncSpotlightModelButtons();
      return;
    }

    const clamped = Math.max(0, Math.min(SPOTLIGHT_DROPS.length - 1, idx));
    state.spotlightIdx = clamped;
    const drop = SPOTLIGHT_DROPS[clamped];
    state.spotlightModelId = drop.modelId;

    if (dot) {
      dot.dataset.status = drop.dotStatus;
      dot.textContent = drop.dotText;
    }
    if (chip) {
      chip.className = `tonal-chip tonal-${drop.chipTone}`;
      chip.textContent = drop.chipText;
    }
    if (idxEl) idxEl.textContent = `0${clamped + 1} / 0${SPOTLIGHT_DROPS.length}`;
    if (titleEl) titleEl.textContent = drop.title;
    if (subEl) subEl.textContent = drop.sub;
    if (watchLbl) watchLbl.textContent = I18N_DICT[state.lang]?.spotlightWatch || drop.watchLabel;
    if (prevBtn) prevBtn.disabled = clamped <= 0;
    if (nextBtn) nextBtn.disabled = clamped >= SPOTLIGHT_DROPS.length - 1;

    $$('#spotlightTabs .spot-tab').forEach((btn, i) => {
      const active = i === clamped;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    tabCtrls.spotlight?.sync(false);

    setSpotlightVideo(drop.videoSrc, drop.img, `${drop.dotText} 预告视频`);

    if (updateDialog) syncDialogModelUI(drop.modelId);
    syncSpotlightModelButtons();
  }

  function updateDialogSendDisabled() {
    const input = $('#dialogPromptInput');
    const btn = $('#dialogSendBtn');
    const host = $('#dialogSendHost');
    const hint = $('#dialogMicroHint');
    const empty = !((input?.value || '').trim().length > 0);
    if (btn) btn.disabled = empty || state.isGenerating;
    if (host) host.classList.toggle('is-disabled-host', Boolean(btn?.disabled));
    if (hint) {
      hint.innerHTML = empty ? '按 <kbd>Tab</kbd> 填入示例' : '<kbd>⌘/Ctrl</kbd> + <kbd>Enter</kbd> 发送';
    }
  }

  function runDialogGeneration(promptText) {
    if (!promptText || state.isGenerating) return;
    state.isGenerating = true;
    updateDialogSendDisabled();

    const model = getModel(state.spotlightModelId);
    const strip = $('#dialogProgressStrip');
    const lbl = $('#dialogProgressLabel');
    const pctEl = $('#dialogProgressPct');
    const fill = $('#dialogProgressFill');

    if (strip) strip.hidden = false;
    if (fill) fill.style.width = '0%';
    if (pctEl) pctEl.textContent = '0%';
    if (lbl) lbl.textContent = `正在通过 ${model.name} 生成实时预览…`;

    clearInterval(renderTimer);
    let pct = 0;
    renderTimer = setInterval(() => {
      pct = Math.min(100, pct + 12);
      if (fill) fill.style.width = `${pct}%`;
      if (pctEl) pctEl.textContent = `${pct}%`;

      if (pct >= 100) {
        clearInterval(renderTimer);
        state.isGenerating = false;
        if (strip) strip.hidden = true;
        updateDialogSendDisabled();

        const titleEl = $('#spotlightTitle');
        const subEl = $('#spotlightSub');
        if (titleEl) titleEl.textContent = `预览已完成 · ${model.name}`;
        if (subEl) subEl.textContent = `“${promptText}”`;
        setSpotlightVideo(resolveModelVideo(model), model.previewImg || './assets/hero-cinema.png', `${model.name} 生成预览`);
        showToast(`${model.name} 实时预览已呈现在下方视窗`);
      }
    }, 95);
  }

  function initHeroDiscovery() {
    tabCtrls.heroMode = RM.initSlidingTabs('#heroModeTrack', {
      tabSelector: '.seg-tab',
      variant: 'surface',
      spring: true,
    });

    tabCtrls.spotlight = RM.initSlidingTabs('#spotlightTabs', {
      tabSelector: '.spot-tab',
      variant: 'underline',
      underlineHeight: 2,
      underlineInsetX: 12,
      spring: true,
    });

    // 2-way "对话创作 | 画布创作" toggle
    $('#heroModeTrack')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-hero-mode]');
      if (btn) switchHeroMode(btn.dataset.heroMode, true);
    });

    // Dialog Box controls (including Tab to fill curated Day-0 starter example when empty)
    const dialogForm = $('#heroDialogForm');
    const promptInput = $('#dialogPromptInput');
    promptInput?.addEventListener('input', updateDialogSendDisabled);
    promptInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' && !e.shiftKey && !(promptInput.value || '').trim()) {
        e.preventDefault();
        const drop =
          SPOTLIGHT_DROPS.find((d) => d.modelId === state.spotlightModelId) ||
          SPOTLIGHT_DROPS[state.spotlightIdx] ||
          SPOTLIGHT_DROPS[0];
        promptInput.value =
          drop?.starterPrompt ||
          '赛博雨夜高架桥上，银色概念跑车极速漂移穿行，35mm 变形宽银幕镜头，45 秒多镜连贯电影叙事';
        updateDialogSendDisabled();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !$('#dialogSendBtn')?.disabled) {
        e.preventDefault();
        runDialogGeneration(promptInput.value.trim());
      }
    });

    // Magic-Bento-Grade Smooth RAF Pointer Light Reaction on Hero Dialog
    if (dialogForm) {
      const reducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
      let dxCur = 0;
      let dyCur = 0;
      let dxTgt = 0;
      let dyTgt = 0;
      let glowCur = 0;
      let glowTgt = 0;
      let glowReady = false;
      let glowRaf = 0;

      const stepDialogGlow = () => {
        glowRaf = 0;
        dxCur += (dxTgt - dxCur) * 0.18;
        dyCur += (dyTgt - dyCur) * 0.18;
        glowCur += (glowTgt - glowCur) * 0.16;

        dialogForm.style.setProperty('--dx', `${dxCur.toFixed(1)}px`);
        dialogForm.style.setProperty('--dy', `${dyCur.toFixed(1)}px`);
        dialogForm.style.setProperty('--dglow', glowCur.toFixed(3));

        const stillMoving =
          Math.abs(dxTgt - dxCur) > 0.35 ||
          Math.abs(dyTgt - dyCur) > 0.35 ||
          Math.abs(glowTgt - glowCur) > 0.008;
        if (stillMoving) {
          glowRaf = window.requestAnimationFrame(stepDialogGlow);
        }
      };

      const wakeDialogGlow = () => {
        if (!glowRaf) glowRaf = window.requestAnimationFrame(stepDialogGlow);
      };

      dialogForm.addEventListener(
        'pointermove',
        (e) => {
          if (reducedMotion()) return;
          const rect = dialogForm.getBoundingClientRect();
          dxTgt = e.clientX - rect.left;
          dyTgt = e.clientY - rect.top;
          if (!glowReady) {
            dxCur = dxTgt;
            dyCur = dyTgt;
            glowReady = true;
          }
          glowTgt = 1;
          wakeDialogGlow();
        },
        { passive: true }
      );

      dialogForm.addEventListener(
        'pointerleave',
        () => {
          glowTgt = 0;
          wakeDialogGlow();
        },
        { passive: true }
      );
    }

    // React Bits · Voice Pill inside Hero Dialog Footer
    const voiceSlot = $('#dialogVoiceSlot');
    const RVP = window.RenoiseVoicePill;
    if (voiceSlot && RVP && typeof RVP.create === 'function') {
      const SPOKEN_PROMPTS = {
        happywan:
          '雨夜霓虹街头，主角回头望向悬浮光影列车，35mm 变形宽银幕缓慢推轨，45 秒电影级多镜连贯叙事与雨滴环境音效',
        'magi-2':
          '黄昏玻璃天桥极速奔跑追逐，低角度贴地手持跟拍，真实风衣摆动与水花飞溅物理细节，30 秒连贯长镜',
        'seedance-25-flash':
          '黑曜石镜面之上黑金香水瓶缓缓旋转，琥珀金色丝带光流环绕折射，4K 120fps 高定珠宝棚拍广告特写',
        'seedream-55':
          '高定极简玻璃瓶身商业主视觉，原生纯透明 PNG 通道，精准中文标题排版与冷暖双色轮廓高光',
        'seed-audio-15':
          '用低沉克制的电影旁白录制中英双语开场独白，叠加柔和弦乐铺底与雨夜城市环境声三轨独立分轨母带',
      };

      voicePillInstance = RVP.create(voiceSlot, {
        accentColor: '#f5f5f5',
        iconColor: '#a1a1aa',
        background: '#27272a',
        size: 40,
        shape: 'pill',
        reach: 12,
        showTime: true,
        waveform: true,
        slideToCancel: true,
        cancelDistance: 64,
        attack: 40,
        release: 240,
        sensitivity: 1,
        floor: 0.1,
        openDuration: 200,
        pressScale: 0.95,
        mode: 'auto',
        holdAfter: 300,
        reactive: 'simulated',
        disabled: false,
        ariaLabel: '语音输入',
        cancelLabel: '左滑取消',
        onStart: () => {
          dialogForm?.classList.add('is-voice-recording');
          const hint = $('#dialogMicroHint');
          if (hint) hint.textContent = '正在语音输入 · 轻点完成，按住左滑取消';
        },
        onStop: ({ reason, duration }) => {
          dialogForm?.classList.remove('is-voice-recording');
          if (reason === 'cancel') {
            updateDialogSendDisabled();
            showToast('已取消语音录制');
            return;
          }
          if (duration >= 250 && promptInput) {
            const spoken =
              SPOKEN_PROMPTS[state.spotlightModelId] ||
              SPOKEN_PROMPTS.happywan;
            promptInput.value = spoken;
            updateDialogSendDisabled();
            promptInput.focus();
            showToast(`语音已转写为提示词（${(duration / 1000).toFixed(1)}s）`);
          } else {
            updateDialogSendDisabled();
          }
        },
      });
    }

    $('#dialogRefInput')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file || !file.type.startsWith('image/')) return;
      const preview = $('#dialogRefPreview');
      const glyph = $('#dialogRefGlyph');
      if (preview) {
        preview.src = URL.createObjectURL(file);
        preview.hidden = false;
      }
      if (glyph) glyph.hidden = true;
      showToast(`已附加参考图：${file.name}`);
    });

    // 5 Bespoke React Bits · glide-select Popovers (Mutually Exclusive, Viewport-Safe, Keyboard Accessible)
    const glideMap = [
      { key: 'modality', trigger: $('#modalityTrigger'), pop: $('#modalityPopover') },
      { key: 'model', trigger: $('#modelTrigger'), pop: $('#modelPopover') },
      { key: 'spec', trigger: $('#specTrigger'), pop: $('#specPopover') },
      { key: 'style', trigger: $('#styleTrigger'), pop: $('#stylePopover') },
      { key: 'mention', trigger: $('#mentionTrigger'), pop: $('#mentionPopover') },
    ];

    tabCtrls.specAspect = RM.initSlidingTabs('#specAspectTrack', { tabSelector: '.seg-tab', variant: 'surface' });
    tabCtrls.specQuality = RM.initSlidingTabs('#specQualityTrack', { tabSelector: '.seg-tab', variant: 'surface' });

    const positionGlidePopover = (anchor, pop) => {
      if (!anchor || !pop) return;
      pop.style.left = '0';
      pop.style.right = 'auto';
      pop.style.transformOrigin = 'top left';
      const anchorRect = anchor.getBoundingClientRect();
      const popWidth = pop.offsetWidth || 260;
      const pad = 14;
      if (anchorRect.left + popWidth > window.innerWidth - pad) {
        const clampedLeft = Math.max(pad - anchorRect.left, window.innerWidth - pad - popWidth - anchorRect.left);
        pop.style.left = `${Math.round(clampedLeft)}px`;
        pop.style.transformOrigin = 'top right';
      }
    };

    const setGlideOpen = (entry, open) => {
      if (!entry?.pop || !entry?.trigger) return;
      entry.pop.classList.toggle('is-open', open);
      entry.pop.setAttribute('aria-hidden', String(!open));
      if (open) {
        entry.pop.removeAttribute('inert');
        positionGlidePopover(entry.trigger.closest('.glide-anchor'), entry.pop);
        if (entry.key === 'spec') {
          window.requestAnimationFrame(() => {
            tabCtrls.specAspect?.sync(true);
            tabCtrls.specQuality?.sync(true);
          });
        }
      } else {
        entry.pop.setAttribute('inert', '');
      }
      entry.trigger.setAttribute('aria-expanded', String(open));
    };

    const closeAllGlides = (exceptKey = null) => {
      glideMap.forEach((entry) => {
        if (entry.key !== exceptKey) setGlideOpen(entry, false);
      });
    };
    closeGlidePopoversFn = () => closeAllGlides(null);

    glideMap.forEach((entry) => {
      entry.trigger?.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = !entry.pop.classList.contains('is-open');
        closeHeaderMenusFn();
        closeHalftonePopoverFn();
        closeAllGlides(entry.key);
        setGlideOpen(entry, willOpen);
        if (e.detail > 0) e.currentTarget.blur();
      });

      entry.pop?.addEventListener('keydown', (e) => {
        const options = $$('.glide-option', entry.pop);
        if (!options.length) return;
        const curIdx = options.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          options[(curIdx + 1) % options.length].focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          options[(curIdx - 1 + options.length) % options.length].focus();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          setGlideOpen(entry, false);
          entry.trigger.focus();
        }
      });
    });

    // 1. Modality select
    $('#modalityPopover')?.addEventListener('click', (e) => {
      const opt = e.target.closest('[data-modality-opt]');
      if (!opt) return;
      const modKey = opt.dataset.modalityOpt;
      const meta = MODALITY_META[modKey];
      if (!meta) return;
      syncModalityUI(modKey);
      bindDialogModel(meta.defaultModel, true, true);
      closeAllGlides();
    });

    // 2. Model select
    $('#modelPopover')?.addEventListener('click', (e) => {
      const opt = e.target.closest('[data-model-opt]');
      if (!opt) return;
      bindDialogModel(opt.dataset.modelOpt, true, false);
      closeAllGlides();
    });

    // 3. Spec select (Aspect + Quality gliders)
    const updateSpecLabel = () => {
      const lbl = $('#specTriggerLabel');
      if (lbl) lbl.textContent = `${state.dialogAspect} · ${state.dialogQuality}`;
    };

    $('#specAspectTrack')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-spec-aspect]');
      if (!btn) return;
      state.dialogAspect = btn.dataset.specAspect;
      $$('#specAspectTrack .seg-tab').forEach((b) => b.classList.toggle('is-active', b === btn));
      tabCtrls.specAspect?.sync(false);
      updateSpecLabel();
    });

    $('#specQualityTrack')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-spec-quality]');
      if (!btn) return;
      state.dialogQuality = btn.dataset.specQuality;
      $$('#specQualityTrack .seg-tab').forEach((b) => b.classList.toggle('is-active', b === btn));
      tabCtrls.specQuality?.sync(false);
      updateSpecLabel();
      updateDialogUnitCost(true);
    });

    // 4. Style Preset select
    $('#stylePopover')?.addEventListener('click', (e) => {
      const opt = e.target.closest('[data-style-opt]');
      if (!opt) return;
      state.dialogStyle = opt.dataset.styleOpt;
      $$('#stylePopover .glide-option').forEach((o) => {
        const sel = o === opt;
        o.classList.toggle('is-selected', sel);
        o.setAttribute('aria-selected', String(sel));
      });
      const trigger = $('#styleTrigger');
      const lbl = $('#styleTriggerLabel');
      if (lbl) lbl.textContent = state.dialogStyle || '效果预设';
      if (trigger) trigger.classList.toggle('is-selected-pill', Boolean(state.dialogStyle));
      closeAllGlides();
      showToast(state.dialogStyle ? `已应用效果预设：${state.dialogStyle}` : '已恢复自然默认光影');
    });

    // 5. @ Subject Reference select
    $('#mentionPopover')?.addEventListener('click', (e) => {
      const opt = e.target.closest('[data-mention-opt]');
      if (!opt || !promptInput) return;
      const token = opt.dataset.mentionOpt;
      const prefix = promptInput.value && !promptInput.value.endsWith(' ') ? ' ' : '';
      promptInput.value += `${prefix}${token} `;
      closeAllGlides();
      promptInput.focus();
      updateDialogSendDisabled();
      showToast(`已插入主体引用：${token}`);
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.glide-anchor')) closeAllGlides();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllGlides();
    });

    window.addEventListener('resize', () => closeAllGlides(), { passive: true });

    $('#heroDialogForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = (promptInput?.value || '').trim();
      if (!text) return;
      closeAllGlides();
      runDialogGeneration(text);
    });

    // Renoise Core Feature Shortcut Chips below Dialog
    $$('[data-feature-chip]').forEach((chip) => {
      chip.addEventListener('click', (e) => {
        const key = chip.dataset.featureChip;
        const cfg = FEATURE_SHORTCUTS[key];
        if (!cfg) return;
        if (e.detail > 0) chip.blur();

        if (cfg.action === 'canvas') {
          switchHeroMode('canvas', true);
          showToast('已切换至无限画布创作模式');
          return;
        }
        if (cfg.action === 'mcp') {
          activateCapability('mcp', true);
          copyText(CAPABILITIES.mcp.mcpUrl, '已复制 Renoise MCP 地址并展开接入指南');
          $('#capabilities')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        if (cfg.action === 'cutting') {
          activateCapability('cutting', true);
          syncModalityUI(cfg.modality);
          bindDialogModel(cfg.modelId, true, true);
          if (promptInput) {
            promptInput.value = cfg.text;
            promptInput.focus();
          }
          updateDialogSendDisabled();
          showToast('已载入 Cutting Room 剪辑指令（下方可查看多轨便当盒）');
          return;
        }

        syncModalityUI(cfg.modality);
        bindDialogModel(cfg.modelId, true, true);
        if (promptInput) {
          promptInput.value = cfg.text;
          promptInput.focus();
        }
        updateDialogSendDisabled();
      });
    });

    // Canvas View interactions (including honest disabled Quick-Start bar)
    const canvasInput = $('#canvasQuickInput');
    const canvasSubmit = $('#canvasQuickSubmitBtn');
    const canvasHost = $('#canvasQuickHost');
    const syncCanvasQuickDisabled = () => {
      const empty = !((canvasInput?.value || '').trim().length > 0);
      if (canvasSubmit) canvasSubmit.disabled = empty;
      if (canvasHost) canvasHost.classList.toggle('is-disabled-host', empty);
    };
    canvasInput?.addEventListener('input', syncCanvasQuickDisabled);
    $('#canvasQuickForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = (canvasInput?.value || '').trim();
      if (!val) return;
      showToast(`已按指令生成多节点画布：「${val.slice(0, 18)}${val.length > 18 ? '…' : ''}」`);
      canvasInput.value = '';
      syncCanvasQuickDisabled();
    });
    syncCanvasQuickDisabled();

    $('#createNewCanvasBtn')?.addEventListener('click', () => {
      showToast('已创建空白无限画布工程（支持 70 参考图并发）');
    });

    $$('[data-canvas-open]').forEach((card) => {
      const openCanvas = () => {
        showToast(`正在打开画布「${card.dataset.canvasOpen}」`);
      };
      card.addEventListener('click', openCanvas);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openCanvas();
        }
      });
    });

    $('#viewAllCanvasBtn')?.addEventListener('click', () => {
      activateCapability('cutting', true);
      $('#capabilities')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // Compact Day-0 Spotlight Carousel + Real Trailer Video Controls
    const spotVid = $('#spotlightVideo');
    const spotProg = $('#spotlightProgressFill');
    const spotPlayBtn = $('#spotlightPlayToggle');

    spotVid?.addEventListener('timeupdate', () => {
      if (!spotProg || !spotVid.duration) return;
      const pct = Math.min(100, (spotVid.currentTime / spotVid.duration) * 100);
      spotProg.style.width = `${pct.toFixed(1)}%`;
    });

    spotPlayBtn?.addEventListener('click', () => {
      if (!spotVid) return;
      if (spotVid.paused) {
        state.spotlightPlaying = true;
        $('#spotlightStage')?.classList.add('is-playing');
        spotPlayBtn.textContent = '⏸';
        const p = spotVid.play?.();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } else {
        state.spotlightPlaying = false;
        $('#spotlightStage')?.classList.remove('is-playing');
        spotPlayBtn.textContent = '▶';
        spotVid.pause?.();
      }
    });

    $('#spotlightTabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-spot-idx]');
      if (!btn) return;
      const next = Number(btn.dataset.spotIdx);
      if (next === state.spotlightIdx && state.spotlightModelId === SPOTLIGHT_DROPS[next].modelId) return;
      renderSpotlightSlide(next, next >= state.spotlightIdx ? 'left' : 'right');
    });

    $('#spotlightPrevBtn')?.addEventListener('click', () => {
      if (state.spotlightIdx > 0) renderSpotlightSlide(state.spotlightIdx - 1, 'right');
    });

    $('#spotlightNextBtn')?.addEventListener('click', () => {
      if (state.spotlightIdx < SPOTLIGHT_DROPS.length - 1) renderSpotlightSlide(state.spotlightIdx + 1, 'left');
    });

    $('#spotlightTryBtn')?.addEventListener('click', () => {
      const drop = SPOTLIGHT_DROPS.find((d) => d.modelId === state.spotlightModelId) || SPOTLIGHT_DROPS[state.spotlightIdx] || SPOTLIGHT_DROPS[0];
      const model = getModel(state.spotlightModelId || drop.modelId);
      switchHeroMode('dialog', false);
      bindDialogModel(model.id, false, false);
      if (promptInput) {
        promptInput.value = drop?.starterPrompt || `使用 ${model.name} 生成 4K 电影级视觉样片，展现 ${model.specLine}`;
        updateDialogSendDisabled();
      }
      $('#discover')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => promptInput?.focus({ preventScroll: true }), 260);
      showToast(`已在创作台载入 ${model.name}，可直接发送生成`);
    });

    $('#spotlightWatchBtn')?.addEventListener('click', () => {
      const drop = SPOTLIGHT_DROPS.find((d) => d.modelId === state.spotlightModelId) || SPOTLIGHT_DROPS[state.spotlightIdx] || SPOTLIGHT_DROPS[0];
      openVideoLightbox(drop.watchVideoId || 'silicon', null, drop.videoSrc);
    });

    // Global delegated video lightbox handler
    document.addEventListener('click', (e) => {
      const openVid = e.target.closest('[data-open-video]');
      if (openVid) openVideoLightbox(openVid.dataset.openVideo);
    });

    updateDialogUnitCost(false);
    updateDialogSendDisabled();
    syncSpotlightModelButtons();
  }

  // ========================================================================
  // 6. SECTION 01: 聚合能力视窗 (5-Tile Strip + Inline WipeSwap Preview)
  // ========================================================================
  function buildCapabilityPreviewMarkup(key) {
    const cap = CAPABILITIES[key];
    if (!cap) return '';
    const activeOptIdx = state.cap.optIdx[key] || 0;
    const activeOpt = cap.options[activeOptIdx] || cap.options[0];
    const imgFilter = activeOpt.filter ? `filter:${activeOpt.filter};` : '';

    const mcpBar =
      cap.interactiveType === 'mcp'
        ? `
          <div class="mcp-inline-bar hairline-slot">
            <code class="mcp-url">${escapeHtml(cap.mcpUrl)}</code>
            <button type="button" class="btn-tonal tactile-press" id="copyMcpBtn">复制 MCP 地址</button>
          </div>
        `
        : '';

    return `
      <div class="cap-preview-media">
        <img id="capPreviewImg" src="${escapeHtml(cap.img)}" alt="${escapeHtml(cap.title)}" style="${imgFilter}" />
      </div>
      <div class="cap-preview-body">
        <div class="cap-preview-top">
          <div>
            <span class="status-dot-label" data-status="${escapeHtml(cap.status)}">${escapeHtml(cap.badge)}</span>
            <h3 class="cap-preview-title">${escapeHtml(cap.title)}</h3>
          </div>
        </div>

        <div class="cap-facts">
          ${cap.facts
            .map(
              (f) => `
                <div class="cap-fact">
                  <strong>${escapeHtml(f.k)}</strong>
                  <span>${escapeHtml(f.v)}</span>
                </div>
              `
            )
            .join('')}
        </div>

        ${mcpBar}

        <div class="cap-interactive-row">
          <div class="seg-track" id="capOptionTrack">
            ${cap.options
              .map(
                (o, i) =>
                  `<button type="button" class="seg-tab${i === activeOptIdx ? ' is-active' : ''}" data-cap-opt="${i}">${escapeHtml(o.label)}</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="cap-readout-line" id="capReadoutLine">${escapeHtml(activeOpt.detail)}</div>
      </div>
    `;
  }

  function renderCapabilityPreview(useWipe = false, direction = 'left') {
    const panel = $('#capabilityPreview');
    if (!panel) return;
    const paint = (el) => {
      capInnerCtrl?.destroy();
      el.innerHTML = buildCapabilityPreviewMarkup(state.cap.activeKey);
      const track = $('#capOptionTrack');
      if (track) {
        capInnerCtrl = RM.initSlidingTabs(track, { tabSelector: '.seg-tab', variant: 'surface' });
      }
    };
    if (useWipe) {
      RM.wipeSwap(panel, paint, direction, { duration: 310, distance: 10 });
    } else {
      paint(panel);
    }
  }

  function activateCapability(key, replayCardVisual = false) {
    if (!CAPABILITIES[key]) return;
    const prevIdx = CAPABILITY_KEYS.indexOf(state.cap.activeKey);
    const nextIdx = CAPABILITY_KEYS.indexOf(key);
    const changed = key !== state.cap.activeKey;
    state.cap.activeKey = key;

    magicBentoInstance?.setActive?.(key);
    if (replayCardVisual && nextIdx >= 0) {
      magicBentoInstance?.replayVisual?.(nextIdx);
    }

    if (changed) {
      renderCapabilityPreview(true, nextIdx >= prevIdx ? 'left' : 'right');
    }
  }

  function initCapabilities() {
    const bentoHost = $('#capabilityMagicBento');
    if (bentoHost && window.RenoiseMagicBento && typeof window.RenoiseMagicBento.create === 'function') {
      magicBentoInstance?.destroy?.();
      magicBentoInstance = window.RenoiseMagicBento.create(bentoHost, {
        columns: 4,
        rowHeight: 200,
        gap: 12,
        radius: 20,
        theme: state.theme,
        glowColor: getCurrentAccent().rgb,
        spotlightRadius: 300,
        enableBorderGlow: true,
        enableSpotlight: true,
        enableStars: false,
        particleCount: 24,
        enableTilt: false,
        enableMagnetism: false,
        clickEffect: true,
        textAutoHide: true,
        intro: true,
        items: MAGIC_BENTO_ITEMS,
        onItemClick: (item) => {
          if (item?.id) activateCapability(item.id, false);
        },
      });
    }

    $('#capabilityPreview')?.addEventListener('click', (e) => {
      const optBtn = e.target.closest('[data-cap-opt]');
      if (optBtn) {
        const key = state.cap.activeKey;
        const idx = Number(optBtn.dataset.capOpt);
        state.cap.optIdx[key] = idx;
        const opt = CAPABILITIES[key].options[idx];

        $$('#capOptionTrack .seg-tab').forEach((b, i) => b.classList.toggle('is-active', i === idx));
        capInnerCtrl?.sync(false);

        const ro = $('#capReadoutLine');
        if (ro && opt) ro.textContent = opt.detail;
        const img = $('#capPreviewImg');
        if (img && opt?.filter !== undefined) img.style.filter = opt.filter || '';
        return;
      }

      if (e.target.closest('#copyMcpBtn')) {
        copyText(CAPABILITIES.mcp.mcpUrl, '已复制 https://renoise.tv/api/public/mcp');
      }
    });

    renderCapabilityPreview(false);
  }

  // ========================================================================
  // 7. SECTION 02: 社区创作者发现流 (FLIP Media Feed + Lightbox + Upload)
  // ========================================================================
  function getVisibleCommunityList() {
    return state.community.category === 'all'
      ? communityVideos
      : communityVideos.filter((v) => v.categories.includes(state.community.category));
  }

  function renderCommunityGrid(useFlip = true) {
    const grid = $('#communityGrid');
    const countLabel = $('#communityCountLabel');
    if (!grid) return;

    const list = getVisibleCommunityList();
    if (countLabel) countLabel.textContent = `${list.length} 部作品`;

    const paint = (container) => {
      container.innerHTML = list
        .map(
          (v) => `
            <article class="video-item" data-flip-key="${escapeHtml(v.id)}" data-video-card="${escapeHtml(v.id)}" tabindex="0" role="button" aria-label="播放 ${escapeHtml(v.title)}">
              <div class="video-thumb">
                <img src="${escapeHtml(v.img)}" alt="${escapeHtml(v.title)}" loading="lazy" />
                <div class="video-thumb-scrim" aria-hidden="true"></div>
                <span class="video-play-chip" aria-hidden="true">▶</span>
                <div class="video-thumb-bottom">
                  <span class="status-dot-label" data-status="${escapeHtml(v.tagStatus)}">${escapeHtml(v.tag)}</span>
                  <span class="video-dur tabular-nums">${escapeHtml(v.duration)}</span>
                </div>
              </div>
              <div class="video-meta">
                <div class="video-meta-row">
                  <h3 class="video-title">${escapeHtml(v.title)}</h3>
                  <button type="button" class="video-like-btn ${v.upvoted ? 'is-upvoted' : ''}" data-upvote-id="${escapeHtml(v.id)}" aria-label="点赞 ${escapeHtml(v.title)}">
                    <span>${v.upvoted ? '♥' : '♡'}</span>
                    <span class="tabular-nums">${v.upvotes.toLocaleString()}</span>
                  </button>
                </div>
                <div class="video-meta-row">
                  <span class="video-sub-left">
                    <span class="video-creator">${escapeHtml(v.creator)}</span>
                    <span>·</span>
                    <span class="tabular-nums">${escapeHtml(v.views)} 播放</span>
                  </span>
                </div>
              </div>
            </article>
          `
        )
        .join('');
    };

    if (useFlip) {
      RM.flipGrid(grid, paint, { itemSelector: '.video-item', duration: 360, stagger: 26 });
    } else {
      paint(grid);
    }
  }

  function toggleVideoUpvote(id) {
    const v = communityVideos.find((item) => item.id === id);
    if (!v) return;
    v.upvoted = !v.upvoted;
    v.upvotes += v.upvoted ? 1 : -1;
    renderCommunityGrid(false);
    if (state.community.lightboxId === id) syncLightboxUpvote(v);
  }

  function syncLightboxUpvote(v) {
    const btn = $('#lightboxUpvoteBtn');
    const count = $('#lightboxUpvoteCount');
    if (btn) {
      const heart = $('.heart-glyph', btn);
      if (heart) heart.textContent = v.upvoted ? '♥' : '♡';
    }
    if (count) count.textContent = v.upvotes.toLocaleString();
  }

  function updateLightboxProgressUI(v) {
    const fill = $('#lightboxTimelineFill');
    const bar = $('#lightboxTimelineBar');
    const lbl = $('#lightboxTimeLabel');
    if (fill) fill.style.width = `${state.community.lightboxPct}%`;
    if (bar) bar.setAttribute('aria-valuenow', String(Math.round(state.community.lightboxPct)));
    if (lbl && v) {
      const cur = Math.round((state.community.lightboxPct / 100) * (v.durationSec || 30));
      lbl.textContent = `${formatTime(cur)} / ${v.duration}`;
    }
  }

  function populateLightboxContent(v, overrideVideoSrc = null) {
    const idx = communityVideos.findIndex((item) => item.id === v.id);
    $('#lightboxTagDot').dataset.status = v.tagStatus || 'day0';
    $('#lightboxTagDot').textContent = v.tag;
    $('#lightboxIndexLabel').textContent = `${idx + 1} / ${communityVideos.length}`;
    $('#lightboxPrevBtn').disabled = idx <= 0;
    $('#lightboxNextBtn').disabled = idx >= communityVideos.length - 1;

    const lbVideo = $('#lightboxVideo');
    const lbImg = $('#lightboxImg');
    const resolvedVideo = overrideVideoSrc || v.videoSrc || null;

    if (lbVideo && resolvedVideo) {
      lbVideo.hidden = false;
      if (lbImg) lbImg.hidden = true;
      lbVideo.poster = v.img;
      if (lbVideo.getAttribute('src') !== resolvedVideo) {
        lbVideo.setAttribute('src', resolvedVideo);
        lbVideo.load();
      } else {
        lbVideo.currentTime = 0;
      }
      const p = lbVideo.play?.();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } else {
      if (lbVideo) {
        lbVideo.pause?.();
        lbVideo.hidden = true;
      }
      if (lbImg) {
        lbImg.hidden = false;
        lbImg.src = v.img;
        lbImg.alt = v.title;
      }
    }

    $('#lightboxTitle').textContent = v.title;
    $('#lightboxCreatorLine').textContent = `${v.creator} · ${v.views} 播放`;
    $('#lightboxModelLabel').textContent = v.model;
    $('#lightboxSpecLabel').textContent = v.spec;
    $('#lightboxPrompt').textContent = v.prompt;
    syncLightboxUpvote(v);

    state.community.lightboxPct = resolvedVideo ? 0 : 18;
    state.community.lightboxPlaying = true;
    $('#lightboxMedia')?.classList.add('is-playing');
    $('#lightboxPlayBtn').textContent = '❚❚';
    updateLightboxProgressUI(v);
  }

  function openVideoLightbox(id, wipeDir = null, overrideVideoSrc = null) {
    const v = communityVideos.find((item) => item.id === id);
    if (!v) return;
    state.community.lightboxId = id;
    state.community.lightboxVideoOverride = overrideVideoSrc || null;

    const modal = $('#videoLightboxModal');
    const body = $('#lightboxBody');
    const wasHidden = modal.hidden;

    if (!wasHidden && wipeDir && body) {
      RM.wipeSwap(body, () => populateLightboxContent(v, overrideVideoSrc), wipeDir, { duration: 300, distance: 12 });
    } else {
      populateLightboxContent(v, overrideVideoSrc);
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
    }

    clearInterval(lightboxTimer);
    if (!overrideVideoSrc && !v.videoSrc) {
      lightboxTimer = setInterval(() => {
        if (!state.community.lightboxPlaying) return;
        const cur = communityVideos.find((item) => item.id === state.community.lightboxId);
        if (!cur) return;
        state.community.lightboxPct = (state.community.lightboxPct + 1.5) % 100;
        updateLightboxProgressUI(cur);
      }, 360);
    }
  }

  function closeVideoLightbox() {
    clearInterval(lightboxTimer);
    const lbVideo = $('#lightboxVideo');
    lbVideo?.pause?.();
    state.community.lightboxId = null;
    state.community.lightboxVideoOverride = null;
    $('#videoLightboxModal').hidden = true;
    document.body.style.overflow = '';
  }

  function updateUploadSubmitValidity() {
    const title = ($('#uploadTitleInput')?.value || '').trim();
    const prompt = ($('#uploadPromptInput')?.value || '').trim();
    const valid = Boolean(title.length > 0 && prompt.length > 0);
    const submitBtn = $('#submitUploadBtn');
    const host = $('#uploadSubmitHost');
    const hint = $('#uploadValidationHint');
    if (submitBtn) submitBtn.disabled = !valid;
    if (host) host.classList.toggle('is-disabled-host', !valid);
    if (hint) hint.textContent = valid ? '信息完整，可发布至社区发现流' : '填写标题与提示词后可发布';
  }

  function openUploadModal() {
    const modal = $('#uploadVideoModal');
    if (!modal) return;
    updateUploadSubmitValidity();
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(() => $('#uploadTitleInput')?.focus(), 60);
  }

  function closeUploadModal() {
    $('#uploadVideoModal').hidden = true;
    document.body.style.overflow = '';
  }

  function initCommunity() {
    tabCtrls.community = RM.initSlidingTabs('#communityFilterTrack', { tabSelector: '.seg-tab', variant: 'surface' });

    $('#communityFilterTrack')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-tab');
      if (!btn?.dataset.cat) return;
      state.community.category = btn.dataset.cat;
      $$('#communityFilterTrack .seg-tab').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      tabCtrls.community?.sync(false);
      renderCommunityGrid(true);
    });

    $('#communityGrid')?.addEventListener('click', (e) => {
      const likeBtn = e.target.closest('[data-upvote-id]');
      if (likeBtn) {
        e.stopPropagation();
        toggleVideoUpvote(likeBtn.dataset.upvoteId);
        return;
      }
      const card = e.target.closest('[data-video-card]');
      if (card) openVideoLightbox(card.dataset.videoCard);
    });

    $('#communityGrid')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const card = e.target.closest('[data-video-card]');
        if (card && !e.target.closest('button')) {
          e.preventDefault();
          openVideoLightbox(card.dataset.videoCard);
        }
      }
    });

    // Lightbox controls
    $('#closeLightboxBtn')?.addEventListener('click', closeVideoLightbox);
    $('#videoLightboxModal')?.addEventListener('click', (e) => {
      if (e.target === $('#videoLightboxModal')) closeVideoLightbox();
    });

    $('#lightboxPrevBtn')?.addEventListener('click', () => {
      const idx = communityVideos.findIndex((item) => item.id === state.community.lightboxId);
      if (idx > 0) openVideoLightbox(communityVideos[idx - 1].id, 'right');
    });

    $('#lightboxNextBtn')?.addEventListener('click', () => {
      const idx = communityVideos.findIndex((item) => item.id === state.community.lightboxId);
      if (idx >= 0 && idx < communityVideos.length - 1) openVideoLightbox(communityVideos[idx + 1].id, 'left');
    });

    $('#lightboxVideo')?.addEventListener('timeupdate', (e) => {
      const vid = e.currentTarget;
      if (!vid.duration) return;
      state.community.lightboxPct = (vid.currentTime / vid.duration) * 100;
      const cur = communityVideos.find((item) => item.id === state.community.lightboxId);
      updateLightboxProgressUI(cur);
    });

    $('#lightboxPlayBtn')?.addEventListener('click', () => {
      const lbVideo = $('#lightboxVideo');
      state.community.lightboxPlaying = !state.community.lightboxPlaying;
      $('#lightboxMedia')?.classList.toggle('is-playing', state.community.lightboxPlaying);
      $('#lightboxPlayBtn').textContent = state.community.lightboxPlaying ? '❚❚' : '▶';
      if (lbVideo && !lbVideo.hidden) {
        if (state.community.lightboxPlaying) {
          const p = lbVideo.play?.();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } else {
          lbVideo.pause?.();
        }
      }
    });

    $('#lightboxTimelineBar')?.addEventListener('click', (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      state.community.lightboxPct = Math.round(ratio * 100);
      const lbVideo = $('#lightboxVideo');
      if (lbVideo && !lbVideo.hidden && lbVideo.duration) {
        lbVideo.currentTime = ratio * lbVideo.duration;
      }
      const cur = communityVideos.find((item) => item.id === state.community.lightboxId);
      updateLightboxProgressUI(cur);
    });

    $('#lightboxUpvoteBtn')?.addEventListener('click', () => {
      if (state.community.lightboxId) toggleVideoUpvote(state.community.lightboxId);
    });

    $('#copyLightboxPromptBtn')?.addEventListener('click', () => {
      const cur = communityVideos.find((item) => item.id === state.community.lightboxId);
      if (cur) copyText(cur.prompt, `已复制「${cur.title}」提示词`);
    });

    $('#remixVideoBtn')?.addEventListener('click', () => {
      const cur = communityVideos.find((item) => item.id === state.community.lightboxId);
      if (!cur) return;
      closeVideoLightbox();
      switchHeroMode('dialog', false);
      const input = $('#dialogPromptInput');
      if (input) input.value = cur.prompt;
      updateDialogSendDisabled();
      bindDialogModel(cur.modelId || 'happywan', true);

      $('#discover')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => input?.focus({ preventScroll: true }), 260);
      showToast(`已载入「${cur.title}」同款提示词与模型`);
    });

    // Upload Modal
    $('#openUploadModalBtn')?.addEventListener('click', openUploadModal);
    $('#closeUploadModalBtn')?.addEventListener('click', closeUploadModal);
    $('#cancelUploadBtn')?.addEventListener('click', closeUploadModal);
    $('#uploadVideoModal')?.addEventListener('click', (e) => {
      if (e.target === $('#uploadVideoModal')) closeUploadModal();
    });

    $('#uploadTitleInput')?.addEventListener('input', updateUploadSubmitValidity);
    $('#uploadPromptInput')?.addEventListener('input', updateUploadSubmitValidity);

    $('#coverPickerGrid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.cover-opt');
      if (!btn) return;
      state.community.selectedCover = btn.dataset.cover;
      state.community.uploadedObjectUrl = null;
      $('#uploadFileStatusLabel').textContent = '＋ 本地';
      $$('#coverPickerGrid .cover-opt').forEach((b) => b.classList.toggle('is-selected', b === btn));
    });

    $('#uploadLocalFile')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.type.startsWith('image/')) {
        state.community.uploadedObjectUrl = URL.createObjectURL(file);
        $$('#coverPickerGrid .cover-opt').forEach((b) => b.classList.remove('is-selected'));
      }
      $('#uploadFileStatusLabel').textContent = `${file.name.slice(0, 6)}…`;
      showToast(`已载入本地文件：${file.name}`);
    });

    $('#uploadVideoForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = ($('#uploadTitleInput').value || '').trim();
      const prompt = ($('#uploadPromptInput').value || '').trim();
      if (!title || !prompt) return;

      const creator = ($('#uploadCreatorInput').value || '').trim() || '流光造物室';
      const cat = $('#uploadCategorySelect').value;
      const modelName = $('#uploadModelSelect').value;
      const matchedModel = MODELS_CATALOG.find((m) => modelName.includes(m.name)) || MODELS_CATALOG[0];

      communityVideos.unshift({
        id: `user-${Date.now()}`,
        title,
        creator,
        tag: '刚刚发布',
        tagStatus: 'emerald',
        categories: [cat],
        model: modelName,
        modelId: matchedModel.id,
        img: state.community.uploadedObjectUrl || state.community.selectedCover,
        duration: '00:24',
        durationSec: 24,
        views: '1',
        upvotes: 1,
        upvoted: true,
        spec: '16:9 · 4K · 社区新作',
        prompt,
      });

      state.community.category = 'all';
      $$('#communityFilterTrack .seg-tab').forEach((b) => {
        const active = b.dataset.cat === 'all';
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      tabCtrls.community?.sync(false);

      renderCommunityGrid(true);
      closeUploadModal();
      e.target.reset();
      $('#uploadCreatorInput').value = creator;
      $('#uploadFileStatusLabel').textContent = '＋ 本地';
      state.community.uploadedObjectUrl = null;
      $$('#coverPickerGrid .cover-opt').forEach((b) => {
        b.classList.toggle('is-selected', b.dataset.cover === state.community.selectedCover);
      });
      updateUploadSubmitValidity();

      $('#communityGrid')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      showToast(`作品「${title}」已置顶发布至发现流`);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!$('#videoLightboxModal')?.hidden) closeVideoLightbox();
        if (!$('#uploadVideoModal')?.hidden) closeUploadModal();
      }
    });

    renderCommunityGrid(false);
  }

  // ========================================================================
  // 8. SECTION 03: 热门趋势预测 (React Bits Animated List + Looping Trend Video Inspector)
  // ========================================================================
  function tryModelInDialog(model) {
    if (!model) return;
    switchHeroMode('dialog', false);
    bindDialogModel(model.id, true, false);
    const drop = SPOTLIGHT_DROPS.find((d) => d.modelId === model.id);
    const input = $('#dialogPromptInput');
    if (input) {
      input.value = drop?.starterPrompt || `使用 ${model.name} 生成高质量成片，充分发挥：${model.specLine}`;
      updateDialogSendDisabled();
    }
    $('#discover')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => input?.focus({ preventScroll: true }), 260);
    showToast(`已在首页对话框载入 ${model.name}`);
  }

  function applyTrendToDialog(trend) {
    if (!trend) return;
    switchHeroMode('dialog', false);
    bindDialogModel(trend.modelId || 'happywan', true, false);
    const input = $('#dialogPromptInput');
    if (input) {
      input.value = trend.prompt;
      updateDialogSendDisabled();
    }
    $('#discover')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => input?.focus({ preventScroll: true }), 260);
    showToast(`已套用趋势「${trend.title}」提示词与 ${trend.modelName}`);
  }

  function buildSparklinePaths(points) {
    const pts = Array.isArray(points) && points.length ? points : [28, 24, 19, 13, 7, 3];
    const xs = [2, 17, 31, 46, 60, 74];
    const coords = pts.map((y, idx) => [xs[idx] ?? 74, y]);
    const lineD = coords.map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'}${x} ${y}`).join(' ');
    const last = coords[coords.length - 1];
    const areaD = `${lineD} L${last[0]} 31 L${coords[0][0]} 31 Z`;
    return { lineD, areaD, endX: last[0], endY: last[1] };
  }

  function renderTrendInspector(trend) {
    if (!trend) return;
    activeTrendId = trend.id;

    const vid = $('#trendInspectorVideo');
    if (vid) {
      vid.poster = trend.poster || './assets/hero-cinema.png';
      if (vid.getAttribute('src') !== trend.videoSrc) {
        vid.setAttribute('src', trend.videoSrc);
        vid.load();
      }
      const p = vid.play?.();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }

    if ($('#trendInspectorScore')) $('#trendInspectorScore').textContent = `预测爆款指数 ${trend.score}/100`;
    if ($('#trendInspectorVelocity')) $('#trendInspectorVelocity').textContent = `72h 热度 ${trend.velocityShort}`;
    if ($('#trendInspectorRank')) $('#trendInspectorRank').textContent = trend.rank;
    const tagEl = $('#trendInspectorTag');
    if (tagEl) {
      tagEl.className = `tonal-chip tonal-${trend.tagTone || 'vermilion'}`;
      tagEl.textContent = trend.tagLabel;
    }
    if ($('#trendInspectorTitle')) $('#trendInspectorTitle').textContent = trend.title;
    if ($('#trendInspectorHook')) $('#trendInspectorHook').textContent = trend.hook;
    if ($('#trendMetricRetention')) $('#trendMetricRetention').textContent = trend.retention;
    if ($('#trendMetricLength')) $('#trendMetricLength').textContent = trend.length;
    if ($('#trendMetricModel')) $('#trendMetricModel').textContent = trend.modelName;

    const spark = buildSparklinePaths(trend.sparkPoints);
    $('#trendSparklineLine')?.setAttribute('d', spark.lineD);
    $('#trendSparklineArea')?.setAttribute('d', spark.areaD);
    $('#trendSparklineEnd')?.setAttribute('cx', String(spark.endX));
    $('#trendSparklineEnd')?.setAttribute('cy', String(spark.endY));
  }

  function getFilteredTrends() {
    const q = state.trends.search.trim().toLowerCase();
    return VIRAL_TRENDS.filter((t) => {
      if (state.trends.filter === 'surging' && !t.surging) return false;
      if (['commerce', 'drama', 'guofeng'].includes(state.trends.filter) && t.category !== state.trends.filter) {
        return false;
      }
      if (!q) return true;
      return `${t.rank} ${t.title} ${t.hook} ${t.tagLabel} ${t.modelName} ${t.velocityBadge}`.toLowerCase().includes(q);
    });
  }

  function updateTrendsList() {
    const host = $('#trendsAnimatedList');
    const emptyEl = $('#trendsEmptyState');
    const summary = $('#trendsSummaryCount');
    const filtered = getFilteredTrends();

    if (summary) summary.textContent = `${filtered.length} 个上升趋势`;

    if (!filtered.length) {
      if (host) host.hidden = true;
      if (emptyEl) emptyEl.hidden = false;
      trendsListInstance?.setItems([], { selectedIndex: -1, silent: true });
      return;
    }

    if (host) host.hidden = false;
    if (emptyEl) emptyEl.hidden = true;
    trendsListInstance?.setItems(filtered, { selectedIndex: 0, silent: true });
    renderTrendInspector(filtered[0]);
  }

  function setTrendFilter(filter) {
    state.trends.filter = filter;
    $$('#trendFilterTrack .seg-tab').forEach((b) => {
      const active = b.dataset.filter === filter;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    tabCtrls.trends?.sync(false);
    updateTrendsList();
  }

  function initTrends() {
    tabCtrls.trends = RM.initSlidingTabs('#trendFilterTrack', { tabSelector: '.seg-tab', variant: 'surface' });

    const listHost = $('#trendsAnimatedList');
    const RAL = window.RenoiseAnimatedList;
    const initialTrends = getFilteredTrends();

    if (listHost && RAL && typeof RAL.create === 'function') {
      trendsListInstance = RAL.create(listHost, {
        items: initialTrends,
        animation: 'pop',
        radius: 14,
        gap: 8,
        stagger: 0.05,
        fadeSize: 56,
        frame: true,
        showGradients: true,
        displayScrollbar: true,
        selectOnHover: true,
        enableArrowNavigation: true,
        loop: false,
        animateOnce: false,
        initialSelectedIndex: 0,
        width: '100%',
        maxHeight: 440,
        theme: state.theme,
        accentColor: getCurrentAccent().hex,
        renderItem: (t) => `
          <span class="mono-num trend-row-rank ${t.surging ? 'is-top' : ''}">${escapeHtml(t.rank)}</span>
          <span class="trend-row-main">
            <span class="trend-row-top">
              <strong class="trend-row-title">${escapeHtml(t.title)}</strong>
              <span class="trend-row-model">${escapeHtml(t.modelName)}</span>
            </span>
            <span class="trend-row-hook">${escapeHtml(t.hook)}</span>
          </span>
          <span class="trend-row-right">
            <span class="tonal-chip tonal-${t.surging ? 'vermilion' : 'emerald'} mono-num trend-row-velocity">${escapeHtml(t.velocityBadge)}</span>
          </span>
        `,
        onActiveChange: (item) => {
          if (item) renderTrendInspector(item);
        },
        onItemSelect: (item) => {
          if (item) applyTrendToDialog(item);
        },
      });
    }

    if (initialTrends.length) renderTrendInspector(initialTrends[0]);
    if ($('#trendsSummaryCount')) $('#trendsSummaryCount').textContent = `${initialTrends.length} 个上升趋势`;

    $('#trendInspectorApplyBtn')?.addEventListener('click', () => {
      const current = VIRAL_TRENDS.find((t) => t.id === activeTrendId) || VIRAL_TRENDS[0];
      applyTrendToDialog(current);
    });

    $('#trendSearchInput')?.addEventListener('input', (e) => {
      state.trends.search = e.target.value;
      updateTrendsList();
    });

    $('#trendFilterTrack')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-tab');
      if (btn?.dataset.filter) setTrendFilter(btn.dataset.filter);
    });
  }

  // ========================================================================
  // 9. SECTION 04: 透明定价与模型单价 (animateNumber + React Bits Animated List)
  // ========================================================================
  function updateSubscriptionPrices(animate = true) {
    const data = SUBSCRIPTION_PLANS[state.pricing.billing];
    if (!data) return;

    ['starter', 'standard', 'advanced'].forEach((planKey) => {
      const row = $(`.tier-price-row[data-plan="${planKey}"]`);
      const tierCol = row?.closest('.tier-col');
      if (!row) return;
      const valEl = $('[data-price-val]', row);
      const strikeEl = $('[data-price-strike]', row);
      const noteEl = tierCol ? $('[data-price-note]', tierCol) : null;

      if (valEl) {
        if (animate) RM.animateNumber(valEl, null, data[planKey].price, (v) => `$${Math.round(v)}`, 360);
        else valEl.textContent = `$${data[planKey].price}`;
      }
      if (strikeEl) {
        strikeEl.textContent = data[planKey].strike;
        strikeEl.hidden = !data[planKey].strike;
      }
      if (noteEl) noteEl.textContent = data[planKey].note;
    });
  }

  function updatePricingPanels() {
    const t = state.pricing.type;
    $('#pricingPanelSubscription').hidden = t !== 'subscription';
    $('#pricingPanelCredits').hidden = t !== 'credits';
    $('#pricingPanelEnterprise').hidden = t !== 'enterprise';
    $('#billingTrack').hidden = t !== 'subscription';
    if (t === 'subscription') tabCtrls.billing?.sync(true);
  }

  function renderRatesLedger() {
    const rows = UNIT_RATES[state.pricing.rateCat] || UNIT_RATES.video;
    ratesListInstance?.setItems(rows, { selectedIndex: -1, silent: true });
    syncSpotlightModelButtons();
  }

  function initPricing() {
    tabCtrls.pricingType = RM.initSlidingTabs('#pricingTypeTrack', { tabSelector: '.seg-tab', variant: 'surface' });
    tabCtrls.billing = RM.initSlidingTabs('#billingTrack', { tabSelector: '.seg-tab', variant: 'surface' });
    tabCtrls.rates = RM.initSlidingTabs('#ratesTabTrack', { tabSelector: '.seg-tab', variant: 'surface' });

    const ratesHost = $('#ratesAnimatedList');
    const RAL = window.RenoiseAnimatedList;
    if (ratesHost && RAL && typeof RAL.create === 'function') {
      ratesListInstance = RAL.create(ratesHost, {
        items: UNIT_RATES[state.pricing.rateCat] || UNIT_RATES.video,
        width: '100%',
        maxHeight: 340,
        animation: 'pop',
        radius: 14,
        gap: 8,
        stagger: 0.05,
        fadeSize: 56,
        frame: true,
        showGradients: true,
        displayScrollbar: true,
        selectOnHover: true,
        enableArrowNavigation: true,
        loop: false,
        animateOnce: false,
        initialSelectedIndex: -1,
        theme: state.theme,
        accentColor: getCurrentAccent().hex,
        renderItem: (r) => {
          const isCurrent = r.id === state.spotlightModelId;
          return `
            <div class="rates-row-grid">
              <div class="rates-row-model">
                <strong>${escapeHtml(r.name)}</strong>
                <span>${escapeHtml(r.spec)}</span>
              </div>
              <span class="rates-cell rates-cell-starter mono-num">${escapeHtml(r.starter)}</span>
              <span class="rates-cell rates-cell-standard mono-num">${escapeHtml(r.standard)}</span>
              <span class="rates-cell rates-cell-adv mono-num">${escapeHtml(r.advanced)}</span>
              <span class="rates-row-cta ${isCurrent ? 'is-active-model' : ''}" data-rate-model-id="${escapeHtml(r.id)}">${isCurrent ? '展示中' : '试用 →'}</span>
            </div>
          `;
        },
        onItemSelect: (r) => {
          if (r?.id) tryModelInDialog(getModel(r.id));
        },
      });
    }

    $('#pricingTypeTrack')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-tab');
      if (!btn?.dataset.ptype) return;
      state.pricing.type = btn.dataset.ptype;
      $$('#pricingTypeTrack .seg-tab').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      tabCtrls.pricingType?.sync(false);
      updatePricingPanels();
    });

    $('#billingTrack')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-tab');
      if (!btn?.dataset.billing || btn.dataset.billing === state.pricing.billing) return;
      state.pricing.billing = btn.dataset.billing;
      $$('#billingTrack .seg-tab').forEach((b) => b.classList.toggle('is-active', b === btn));
      tabCtrls.billing?.sync(false);
      updateSubscriptionPrices(true);
    });

    $('#ratesTabTrack')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-tab');
      if (!btn?.dataset.rateCat || btn.dataset.rateCat === state.pricing.rateCat) return;
      state.pricing.rateCat = btn.dataset.rateCat;
      $$('#ratesTabTrack .seg-tab').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      tabCtrls.rates?.sync(false);
      renderRatesLedger();
    });

    $$('[data-select-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const suffix =
          state.pricing.type === 'subscription'
            ? state.pricing.billing === 'annual'
              ? '（年付）'
              : '（月付）'
            : '';
        showToast(`已选择 ${btn.dataset.selectPlan}${suffix}`);
      });
    });

    RM.initHairlineSpotlight('[data-spotlight]', {
      size: 240,
      proximity: 72,
      smoothing: 0.28,
    });

    updatePricingPanels();
    updateSubscriptionPrices(false);
    syncSpotlightModelButtons();
  }

  // ========================================================================
  // 10. GLOBAL MOTION (React Bits · Animated Content Choreography) & BOOTSTRAP
  // ========================================================================
  function initAnimatedContentChoreography() {
    const RAC = window.RenoiseAnimatedContent;
    if (!RAC || typeof RAC.observe !== 'function') return;

    animatedCtrls.forEach((ctrl) => ctrl?.destroy?.());
    animatedCtrls = [];

    const add = (selector, opts) => {
      const ctrl = RAC.observe(selector, opts);
      if (ctrl) animatedCtrls.push(ctrl);
    };

    // Above-the-fold greeting: gentle immediate mount rise (never scroll-gated, zero popover blocking)
    add('.hero-greeting-head', {
      trigger: 'mount',
      direction: 'vertical',
      distance: 24,
      duration: 0.62,
      ease: 'power3.out',
      initialOpacity: 0,
      animateOpacity: true,
      once: true,
    });

    // Day-0 Spotlight: soft vertical rise + soft upward wipe
    add('#spotlightStage', {
      direction: 'vertical',
      distance: 64,
      duration: 0.85,
      ease: 'power3.out',
      initialOpacity: 0,
      animateOpacity: true,
      wipe: 'up',
      rotate: 0,
      threshold: 0.08,
      once: true,
    });

    // Section 01: 聚合能力便当盒 (Magic Bento owns its own staggered intro; animate header & preview only)
    add('#capabilities .section-head', {
      direction: 'vertical',
      distance: 56,
      duration: 0.72,
      ease: 'power3.out',
      initialOpacity: 0,
      animateOpacity: true,
      blur: 4,
      threshold: 0.1,
      once: true,
    });
    add('#capabilityPreview', {
      direction: 'vertical',
      distance: 72,
      duration: 0.8,
      ease: 'power3.out',
      initialOpacity: 0,
      animateOpacity: true,
      tilt: 8,
      blur: 3,
      threshold: 0.1,
      once: true,
    });

    // Section 02: 社区创作者发现流 (clearProps preserves flipGrid & Upload prepend)
    add('#community .section-head', {
      direction: 'vertical',
      distance: 52,
      duration: 0.7,
      ease: 'power3.out',
      initialOpacity: 0,
      animateOpacity: true,
      threshold: 0.1,
      once: true,
    });
    add('#community .filter-bar', {
      direction: 'vertical',
      distance: 36,
      duration: 0.65,
      delay: 0.06,
      ease: 'power3.out',
      initialOpacity: 0,
      animateOpacity: true,
      threshold: 0.1,
      once: true,
    });
    add('#communityGrid', {
      direction: 'vertical',
      distance: 100,
      duration: 0.8,
      ease: 'power3.out',
      initialOpacity: 0,
      animateOpacity: true,
      rotate: -3,
      stagger: 0.08,
      staggerFrom: 'start',
      childSelector: '.video-item',
      threshold: 0.1,
      once: true,
    });

    // Section 03: 热门趋势预测 (AnimatedList handles own row pop stagger)
    add('#trends .section-head', {
      direction: 'vertical',
      distance: 52,
      duration: 0.7,
      ease: 'power3.out',
      initialOpacity: 0,
      animateOpacity: true,
      threshold: 0.1,
      once: true,
    });
    add('#trends .radar-toolbar', {
      direction: 'vertical',
      distance: 36,
      duration: 0.65,
      delay: 0.06,
      ease: 'power3.out',
      initialOpacity: 0,
      animateOpacity: true,
      threshold: 0.1,
      once: true,
    });
    add('#trendInspector', {
      direction: 'vertical',
      distance: 64,
      duration: 0.8,
      ease: 'power3.out',
      initialOpacity: 0,
      animateOpacity: true,
      threshold: 0.08,
      once: true,
    });

    // Section 04: 透明阶梯定价
    add('#pricing .section-head', {
      direction: 'vertical',
      distance: 52,
      duration: 0.7,
      ease: 'power3.out',
      initialOpacity: 0,
      animateOpacity: true,
      threshold: 0.1,
      once: true,
    });
    add('#pricingPanelSubscription', {
      direction: 'vertical',
      distance: 92,
      duration: 0.85,
      ease: 'power3.out',
      initialOpacity: 0,
      animateOpacity: true,
      rotate: -2,
      tilt: 10,
      blur: 4,
      stagger: 0.09,
      staggerFrom: 'start',
      childSelector: '.tier-col',
      threshold: 0.1,
      once: true,
    });
    add('#pricing .ledger-block', {
      direction: 'vertical',
      distance: 64,
      duration: 0.8,
      ease: 'power3.out',
      initialOpacity: 0,
      animateOpacity: true,
      wipe: 'up',
      threshold: 0.1,
      once: true,
    });
  }

  function initGlobalMotion() {
    RM.initMagnetic('#dialogSendBtn, #openUploadModalBtn, #remixVideoBtn, #spotlightTryBtn, #spotlightWatchBtn', 0.18, {
      maxOffset: 5,
      padding: 40,
      exclusive: true,
    });

    initAnimatedContentChoreography();
  }

  function init() {
    initNavigationAndTheme();
    initHalftoneHero();
    initHeroDiscovery();
    initCapabilities();
    initCommunity();
    initTrends();
    initPricing();
    initGlobalMotion();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
