import React, { createContext, useContext, useEffect, useState } from 'react';

export type LangCode = 'en' | 'ar' | 'ur' | 'hi';

export interface LangOption {
  code: LangCode;
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
}

export const LANGUAGES: LangOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'EN', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', dir: 'rtl' },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو', dir: 'rtl' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', dir: 'ltr' },
];

type TranslationDict = Record<string, string>;

const TRANSLATIONS: Record<LangCode, TranslationDict> = {
  en: {
    gov_bar: 'Government of Dubai • Content Authenticity & Verification',
    gov_tag: 'Dubai Police DeepfakeX Challenge',
    nav_overview: 'Overview',
    nav_pillars: '3-Pillar Verification',
    nav_login: 'Sign In',
    nav_start: 'Open Console',
    hero_badge: 'Content Authenticity & Verification',
    hero_title: 'Verify the Origin & Integrity of Any Digital Media.',
    hero_sub:
      'Everyone builds a black-box deepfake score. VerifyX goes further—independently auditing Origin (C2PA), Integrity (SHA-256 & Signatures), and Manipulation Signals for defensible government decisions.',
    cta_verify: 'Verify Media Now',
    cta_signin: 'Investigator Login',
    pillar_1_title: '1. Origin & Provenance',
    pillar_1_desc: 'Audits C2PA Content Credentials, camera EXIF lineage, and creator signatures.',
    pillar_2_title: '2. Cryptographic Integrity',
    pillar_2_desc: 'Computes SHA-256 digests, matches reference hashes, and validates PDF PKCS#7 signatures.',
    pillar_3_title: '3. AI Manipulation Check',
    pillar_3_desc: 'Runs dual-model ensembles (ViT, Swin, EfficientNet, Wav2Vec2) as independent supporting evidence.',
    unique_eyebrow: 'Why VerifyX Stands Out',
    unique_title: 'Proof First. Probability Second.',
    unique_desc: 'Simple three-state verdicts—no confusing jargon, no false certainty.',
    verdict_verified: 'VERIFIED',
    verdict_verified_desc: 'Cryptographic origin or integrity confirmed with no tampering indicators.',
    verdict_suspicious: 'SUSPICIOUS',
    verdict_suspicious_desc: 'Credible tampering, hash mismatch, broken signature, or AI flag detected.',
    verdict_unable: 'UNABLE TO VERIFY',
    verdict_unable_desc: 'Insufficient provenance to prove origin—missing signature does not mean fake.',
    supported_label: 'Supported Evidence',
    footer_note: 'VerifyX • Government of Dubai Edition • Digital Forensics & Content Authenticity',
    // Dashboard Nav
    sb_modules: 'Verification Console',
    sb_overview: 'Overview',
    sb_new: 'Verify Evidence',
    sb_image: 'Image',
    sb_video: 'Video',
    sb_audio: 'Audio',
    sb_document: 'Document',
    sb_history: 'Evidence Log',
    sb_reports: 'Dossiers & Audit',
    sb_settings: 'Settings',
    sb_signout: 'End Session',
    sb_ready: 'READY',
    sb_standby: 'STANDBY',
    sb_engines: 'Forensic Engines',
    hdr_console: 'Content Authenticity Console',
    // Auth
    auth_badge: 'Authorized Access',
    auth_title: 'Sign In to VerifyX',
    auth_sub: 'Access the origin & integrity verification console.',
    auth_user: 'Username or Official Email',
    auth_pass: 'Password',
    auth_submit: 'Sign In',
    auth_register_link: 'Create Investigator Account',
  },
  ar: {
    gov_bar: 'حكومة دبي • أصالة المحتوى الرقمي والتحقق منه',
    gov_tag: 'تحدي شرطة دبي ديب فيك إكس',
    nav_overview: 'نظرة عامة',
    nav_pillars: 'التحقق الثلاثي',
    nav_login: 'تسجيل الدخول',
    nav_start: 'فتح المنصة',
    hero_badge: 'أصالة المحتوى والتحقق من المصدر',
    hero_title: 'تحقق من مصدر وسلامة أي محتوى رقمي.',
    hero_sub:
      'الجميع يبني مجرد أداة لكشف التزييف بنسبة مئوية. تتفوق VerifyX عبر تدقيق المصدر (C2PA)، والسلامة الرقمية (SHA-256 والتوقيعات)، ومؤشرات التلاعب بشكل مستقل لاتخاذ قرارات حكومية موثوقة.',
    cta_verify: 'ابدأ التحقق الآن',
    cta_signin: 'دخول المحققين',
    pillar_1_title: '١. المصدر والموثوقية',
    pillar_1_desc: 'تدقيق بيانات C2PA وسلسلة بيانات الكاميرا وتوقيعات المنشئ.',
    pillar_2_title: '٢. السلامة التشفيرية',
    pillar_2_desc: 'حساب بصمة SHA-256 ومطابقتها والتحقق من توقيعات PDF الرقمية.',
    pillar_3_title: '٣. فحص التلاعب بالذكاء الاصطناعي',
    pillar_3_desc: 'تشغيل نماذج متعددة (ViT وSwin وEfficientNet وWav2Vec2) كأدلة مساندة مستقلة.',
    unique_eyebrow: 'لماذا تتميز VerifyX',
    unique_title: 'الإثبات أولاً. الاحتمالية ثانياً.',
    unique_desc: 'ثلاث حالات واضحة للحكم — بدون تعقيد وبدون استنتاجات خاطئة.',
    verdict_verified: 'موثّق',
    verdict_verified_desc: 'تم تأكيد المصدر أو السلامة التشفيرية دون مؤشرات تلاعب.',
    verdict_suspicious: 'مشبوه',
    verdict_suspicious_desc: 'تم رصد تلاعب محتمل أو عدم تطابق البصمة أو توقيع غير صالح.',
    verdict_unable: 'تعذّر التحقق',
    verdict_unable_desc: 'عدم وجود إثبات مصدر كافٍ — غياب التوقيع لا يعني أن الملف مزوّر.',
    supported_label: 'الملفات المدعومة',
    footer_note: 'VerifyX • نسخة حكومة دبي • الأدلة الجنائية الرقمية وأصالة المحتوى',
    sb_modules: 'منصة التحقق',
    sb_overview: 'نظرة عامة',
    sb_new: 'تحقق من دليل',
    sb_image: 'الصور',
    sb_video: 'الفيديو',
    sb_audio: 'الصوت',
    sb_document: 'المستندات',
    sb_history: 'سجل الأدلة',
    sb_reports: 'التقارير والتدقيق',
    sb_settings: 'الإعدادات',
    sb_signout: 'تسجيل الخروج',
    sb_ready: 'جاهز',
    sb_standby: 'انتظار',
    sb_engines: 'محركات التحقق',
    hdr_console: 'منصة أصالة المحتوى',
    auth_badge: 'دخول المصرّح لهم فقط',
    auth_title: 'تسجيل الدخول إلى VerifyX',
    auth_sub: 'الدخول إلى منصة التحقق من مصدر وسلامة الوسائط.',
    auth_user: 'اسم المستخدم أو البريد الرسمي',
    auth_pass: 'كلمة المرور',
    auth_submit: 'دخول',
    auth_register_link: 'إنشاء حساب محقق',
  },
  ur: {
    gov_bar: 'حکومتِ دبئی • ڈیجیٹل مواد کی صداقت اور تصدیق',
    gov_tag: 'دبئی پولیس ڈیپ فیک ایکس چیلنج',
    nav_overview: 'جائزہ',
    nav_pillars: 'سہ جہتی تصدیق',
    nav_login: 'لاگ ان',
    nav_start: 'کنسول کھولیں',
    hero_badge: 'مواد کی صداقت اور تصدیق',
    hero_title: 'کسی بھی ڈیجیٹل میڈیا کی اصل اور سالمیت کی تصدیق کریں۔',
    hero_sub:
      'سب لوگ صرف ڈیپ فیک اسکور بناتے ہیں۔ VerifyX اس سے آگے بڑھ کر اصل (C2PA)، سالمیت (SHA-256 اور دستخط)، اور AI چھیڑ چھاڑ کے اشارے الگ الگ جانچتی ہے۔',
    cta_verify: 'ابھی تصدیق کریں',
    cta_signin: 'تفتیش کار لاگ ان',
    pillar_1_title: '1. اصل اور ماخذ',
    pillar_1_desc: 'C2PA اسناد، کیمرہ EXIF اور تخلیق کار کے دستخط کی جانچ۔',
    pillar_2_title: '2. خفیہ سالمیت',
    pillar_2_desc: 'SHA-256 ہیش، ریفرنس موازنہ اور PDF PKCS#7 دستخط کی تصدیق۔',
    pillar_3_title: '3. AI چھیڑ چھاڑ جانچ',
    pillar_3_desc: 'آزاد معاون ثبوت کے طور پر جدید AI ماڈلز کا تجزیہ۔',
    unique_eyebrow: 'VerifyX کیوں منفرد ہے',
    unique_title: 'پہلے ثبوت، بعد میں امکان۔',
    unique_desc: 'واضح اور سادہ تین درجے کے فیصلے — بغیر کسی الجھاؤ کے۔',
    verdict_verified: 'تصدیق شدہ',
    verdict_verified_desc: 'بغیر کسی چھیڑ چھاڑ کے ماخذ یا سالمیت کی تصدیق ہوگئی۔',
    verdict_suspicious: 'مشتبہ',
    verdict_suspicious_desc: 'چھیڑ چھاڑ، ہیش فرق، خراب دستخط یا AI اشارے ملے ہیں۔',
    verdict_unable: 'تصدیق ممکن نہیں',
    verdict_unable_desc: 'ماخذ ثابت کرنے کے لیے ناکافی اسناد — دستخط نہ ہونے کا مطلب جعلی نہیں۔',
    supported_label: 'تعاون یافتہ فائلیں',
    footer_note: 'VerifyX • حکومتِ دبئی ایڈیشن • ڈیجیٹل فرانزک پلیٹ فارم',
    sb_modules: 'تصدیقی کنسول',
    sb_overview: 'جائزہ',
    sb_new: 'ثبوت کی تصدیق',
    sb_image: 'تصویر',
    sb_video: 'ویڈیو',
    sb_audio: 'آڈیو',
    sb_document: 'دستاویز',
    sb_history: 'ثبوت ریکارڈ',
    sb_reports: 'رپورٹس اور آڈٹ',
    sb_settings: 'ترتیبات',
    sb_signout: 'سائن آؤٹ',
    sb_ready: 'تیار',
    sb_standby: 'انتظار',
    sb_engines: 'فرانزک انجن',
    hdr_console: 'صداقت تصدیق کنسول',
    auth_badge: 'صرف مجاز عملہ',
    auth_title: 'VerifyX میں لاگ ان کریں',
    auth_sub: 'میڈیا کی اصل اور سالمیت کے کنسول تک رسائی۔',
    auth_user: 'صارف نام یا سرکاری ای میل',
    auth_pass: 'پاس ورڈ',
    auth_submit: 'لاگ ان',
    auth_register_link: 'نیا اکاؤنٹ بنائیں',
  },
  hi: {
    gov_bar: 'दुबई सरकार • डिजिटल सामग्री प्रामाणिकता एवं सत्यापन',
    gov_tag: 'दुबई पुलिस डीपफेकX चैलेंज',
    nav_overview: 'अवलोकन',
    nav_pillars: '3-स्तंभ सत्यापन',
    nav_login: 'लॉग इन',
    nav_start: 'कंसोल खोलें',
    hero_badge: 'सामग्री प्रामाणिकता और सत्यापन',
    hero_title: 'किसी भी डिजिटल मीडिया के मूल और अखंडता की पुष्टि करें।',
    hero_sub:
      'अन्य लोग केवल डीपफेक स्कोर बनाते हैं। VerifyX मूल (C2PA), अखंडता (SHA-256 और डिजिटल हस्ताक्षर), और AI छेड़छाड़ संकेतों की स्वतंत्र रूप से जाँच करता है।',
    cta_verify: 'अभी सत्यापित करें',
    cta_signin: 'अन्वेषक लॉग इन',
    pillar_1_title: '1. मूल और स्रोत',
    pillar_1_desc: 'C2PA क्रेडेंशियल, कैमरा EXIF और निर्माता हस्ताक्षर की जाँच।',
    pillar_2_title: '2. क्रिप्टोग्राफ़िक अखंडता',
    pillar_2_desc: 'SHA-256 हैश, संदर्भ मिलान और PDF PKCS#7 हस्ताक्षर सत्यापन।',
    pillar_3_title: '3. AI छेड़छाड़ जाँच',
    pillar_3_desc: 'स्वतंत्र सहायक साक्ष्य के रूप में मल्टी-मॉडल AI विश्लेषण।',
    unique_eyebrow: 'VerifyX क्यों अलग है',
    unique_title: 'पहले प्रमाण। बाद में संभावना।',
    unique_desc: 'सरल और स्पष्ट तीन-स्तरीय निर्णय — बिना किसी भ्रम के।',
    verdict_verified: 'सत्यापित',
    verdict_verified_desc: 'बिना किसी छेड़छाड़ के मूल या अखंडता की पुष्टि हुई।',
    verdict_suspicious: 'संदिग्ध',
    verdict_suspicious_desc: 'छेड़छाड़, हैश असंगति, टूटा हस्ताक्षर या AI संकेत मिले।',
    verdict_unable: 'सत्यापित करने में असमर्थ',
    verdict_unable_desc: 'मूल सिद्ध करने हेतु अपर्याप्त प्रमाण — हस्ताक्षर न होना नकली नहीं है।',
    supported_label: 'समर्थित फ़ाइलें',
    footer_note: 'VerifyX • दुबई सरकार संस्करण • डिजिटल फ़ोरेंसिक प्लेटफ़ॉर्म',
    sb_modules: 'सत्यापन कंसोल',
    sb_overview: 'अवलोकन',
    sb_new: 'साक्ष्य सत्यापित करें',
    sb_image: 'छवि',
    sb_video: 'वीडियो',
    sb_audio: 'ऑडियो',
    sb_document: 'दस्तावेज़',
    sb_history: 'साक्ष्य लॉग',
    sb_reports: 'रिपोर्ट और ऑडिट',
    sb_settings: 'सेटिंग्स',
    sb_signout: 'साइन आउट',
    sb_ready: 'तैयार',
    sb_standby: 'प्रतीक्षा',
    sb_engines: 'फ़ोरेंसिक इंजन',
    hdr_console: 'सामग्री प्रामाणिकता कंसोल',
    auth_badge: 'केवल अधिकृत उपयोगकर्ता',
    auth_title: 'VerifyX में साइन इन करें',
    auth_sub: 'मीडिया मूल एवं अखंडता कंसोल तक पहुँच।',
    auth_user: 'उपयोगकर्ता नाम या आधिकारिक ईमेल',
    auth_pass: 'पासवर्ड',
    auth_submit: 'साइन इन',
    auth_register_link: 'नया खाता बनाएँ',
  },
};

interface I18nContextValue {
  lang: LangCode;
  dir: 'ltr' | 'rtl';
  setLang: (code: LangCode) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined);
const STORAGE_KEY = 'verifyx_lang';

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LangCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as LangCode | null;
      if (saved && LANGUAGES.some((l) => l.code === saved)) return saved;
    } catch {
      // ignore
    }
    return 'en';
  });

  const currentOpt = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = currentOpt.dir;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang, currentOpt.dir]);

  const t = (key: string) => TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;

  return (
    <I18nContext.Provider value={{ lang, dir: currentOpt.dir, setLang: setLangState, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return ctx;
}
