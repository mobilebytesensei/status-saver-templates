#!/usr/bin/env node
// Generates the GLOBAL, paginated status-saver catalogue.
// Data-driven: a multi-region quote corpus x gradient variants -> thousands of cards, split into pages.
// Output: index.json + pages/NNNN.json under an output dir. Scales to 100k by growing the corpus.
// Usage: node gen-templates.mjs <outDir> [pageSize]

import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const OUT = process.argv[2] || "sst-repo/v1";
const PAGE_SIZE = Number(process.argv[3] || 150);
const GRADIENT_VARIANTS = 3; // each quote rendered in N colourways (variety + scale)

const GRADIENTS = [
  "#FF7E5F,#FEB47B", "#43C6AC,#F8FFAE", "#F7971E,#FFD200", "#36D1DC,#5B86E5",
  "#DA22FF,#9733EE", "#0F2027,#2C5364", "#11998E,#38EF7D", "#CB356B,#BD3F32",
  "#355C7D,#6C5B7B", "#232526,#414345", "#FF512F,#DD2476", "#1D2B64,#F8CDDA",
  "#654ea3,#eaafc8", "#2C3E50,#4CA1AF", "#FDC830,#F37335", "#F09819,#EDDE5D",
  "#42275a,#734b6d", "#000428,#004e92", "#ee9ca7,#ffdde1", "#52c234,#061700",
  "#FC5C7D,#6A82FB", "#e52d27,#b31217", "#1f4037,#99f2c8", "#360033,#0b8793",
  "#c94b4b,#4b134f", "#16222A,#3A6073", "#f12711,#f5af19", "#8E2DE2,#4A00E0",
  "#005AA7,#FFFDE4", "#eecda3,#ef629f",
];

// Common greetings/quotes. English is broad (global reach: US/UK/CA/EU/AU). Other languages are common,
// safe phrases (native review pending, spec §15). Not every language fills every category.
const C = {
  GOOD_MORNING: {
    en: ["Good morning! Make today beautiful.", "Rise and shine — a fresh start awaits.", "A new day, a new reason to smile.", "Good morning! Choose joy today.", "Every morning is a fresh page.", "Wake up with gratitude.", "The sun is up, and so are your chances.", "Good morning! Shine brighter than yesterday.", "New day. New energy. New you.", "Mornings are nature's way of saying: try again.", "Good morning! Small steps, big days.", "Begin today with a grateful heart."],
    es: ["¡Buenos días! Que tengas un día maravilloso.", "Buenos días, brilla hoy.", "Un nuevo día, una nueva oportunidad.", "¡Buenos días! Sonríe y empieza bien."],
    fr: ["Bonjour ! Passe une belle journée.", "Bon matin, brille aujourd'hui.", "Un nouveau jour, un nouveau départ.", "Bonjour ! Commence avec le sourire."],
    de: ["Guten Morgen! Hab einen schönen Tag.", "Guten Morgen, strahle heute.", "Ein neuer Tag, ein neuer Anfang."],
    pt: ["Bom dia! Tenha um dia maravilhoso.", "Bom dia, brilhe hoje.", "Um novo dia, uma nova chance."],
    hi: ["सुप्रभात! आपका दिन मंगलमय हो।", "सुप्रभात! हर सुबह एक नई उम्मीद लाती है।", "शुभ प्रभात! आज का दिन खुशियों से भरा हो।", "सुप्रभात! मुस्कुराते हुए दिन की शुरुआत करें।"],
    mr: ["शुभ सकाळ! तुमचा दिवस आनंदी जावो.", "शुभ सकाळ! नवा दिवस, नवी सुरुवात."],
    gu: ["સુપ્રભાત! તમારો દિવસ શુભ રહે.", "સુપ્રભાત! નવો દિવસ, નવી આશા."],
    ta: ["காலை வணக்கம்! இனிய நாள் ஆகட்டும்.", "காலை வணக்கம்! புன்னகையுடன் தொடங்குங்கள்."],
    bn: ["শুভ সকাল! আপনার দিন ভালো কাটুক।", "শুভ সকাল! হাসিমুখে দিন শুরু করুন।"],
  },
  GOOD_NIGHT: {
    en: ["Good night. Sweet dreams.", "Rest well — tomorrow is a new chance.", "Let the stars watch over you tonight.", "End the day with a grateful heart.", "Sleep peacefully, wake up stronger.", "Switch off the worries, switch on the dreams.", "May your dreams be as sweet as you are."],
    es: ["Buenas noches. Dulces sueños.", "Descansa, mañana será mejor.", "Buenas noches, que las estrellas te cuiden."],
    fr: ["Bonne nuit. Fais de beaux rêves.", "Repose-toi, demain est un autre jour."],
    de: ["Gute Nacht. Süße Träume.", "Schlaf gut, morgen wird besser."],
    pt: ["Boa noite. Bons sonhos.", "Descanse, amanhã é um novo dia."],
    hi: ["शुभ रात्रि! मीठे सपने।", "शुभ रात्रि! कल एक नया दिन है।"],
    mr: ["शुभ रात्री! गोड स्वप्ने पडोत."],
    gu: ["શુભ રાત્રિ! મીઠાં સપનાં."],
    ta: ["இனிய இரவு! இனிய கனவுகள்."],
    bn: ["শুভ রাত্রি! মিষ্টি স্বপ্ন দেখুন।"],
  },
  MOTIVATIONAL: {
    en: ["Dream big. Work hard. Stay humble.", "Your only limit is you.", "Small steps every day.", "Discipline beats motivation.", "Fall seven times, stand up eight.", "Done is better than perfect.", "Grow through what you go through.", "One day or day one — you decide.", "Be stronger than your excuses.", "Progress, not perfection.", "Hard work beats talent when talent doesn't work hard.", "Start where you are. Use what you have.", "Believe you can and you're halfway there.", "Great things never come from comfort zones."],
    es: ["Cree en ti y lo lograrás.", "El éxito empieza con un paso.", "Nunca te rindas.", "Haz hoy lo que otros no harán."],
    fr: ["Crois en toi.", "Le succès commence par un pas.", "N'abandonne jamais."],
    de: ["Glaube an dich.", "Erfolg beginnt mit einem Schritt.", "Gib niemals auf."],
    pt: ["Acredite em você.", "O sucesso começa com um passo.", "Nunca desista."],
    hi: ["मेहनत इतनी खामोशी से करो कि सफलता शोर मचा दे।", "कोशिश करने वालों की कभी हार नहीं होती।", "सपने वो नहीं जो सोते समय आएं, सपने वो हैं जो नींद न आने दें।"],
    mr: ["स्वप्न पाहा, कष्ट करा, यश मिळवा.", "प्रयत्नांती परमेश्वर."],
    gu: ["મહેનત કરતા રહો, સફળતા ચોક્કસ મળશે.", "સપનાં જુઓ અને તેને સાકાર કરો."],
    ta: ["கனவு காணு, உழைப்பு செய், வெற்றி பெறு."],
    bn: ["স্বপ্ন দেখুন, পরিশ্রম করুন, সফল হন।"],
  },
  LOVE: {
    en: ["You are my favourite hello and my hardest goodbye.", "Every love story is beautiful, but ours is my favourite.", "You're the reason I believe in love.", "Together is my favourite place to be.", "My heart is, and always will be, yours.", "You make my heart smile.", "In your arms is where I belong.", "Love you to the moon and back."],
    es: ["Eres mi persona favorita.", "Contigo todo es mejor.", "Mi corazón es tuyo."],
    fr: ["Tu es mon cœur.", "Avec toi, tout est plus beau."],
    de: ["Du bist mein Herz.", "Mit dir ist alles schöner."],
    pt: ["Você é meu amor.", "Com você tudo é melhor."],
    hi: ["तुम मेरी हर सुबह की पहली मुस्कान हो।", "तुम्हारे साथ हर पल खास है।"],
    mr: ["तू माझं सर्वस्व आहेस."],
    gu: ["તું મારું હૃદય છે."],
    ta: ["நீ என் இதயம்."],
    bn: ["তুমি আমার হৃদয়।"],
  },
  FRIENDSHIP: {
    en: ["A good friend is a treasure.", "Friends make the world a better place.", "Side by side or miles apart, friends are always close to the heart.", "Good times and crazy friends make the best memories.", "A true friend is one soul in two bodies.", "Friends are the family we choose."],
    es: ["Un buen amigo es un tesoro.", "Los amigos son la familia que elegimos."],
    fr: ["Un bon ami est un trésor.", "Les amis sont la famille qu'on choisit."],
    de: ["Ein guter Freund ist ein Schatz."],
    pt: ["Um bom amigo é um tesouro.", "Amigos são a família que escolhemos."],
    hi: ["दोस्ती ज़िंदगी का सबसे खूबसूरत रिश्ता है।", "सच्चा दोस्त किस्मत से मिलता है।"],
    mr: ["खरी मैत्री नशिबाने मिळते."],
    gu: ["સાચો મિત્ર નસીબથી મળે છે."],
    ta: ["உண்மையான நட்பு பொக்கிஷம்."],
    bn: ["প্রকৃত বন্ধু ভাগ্যে মেলে।"],
  },
  DEVOTIONAL: {
    en: ["Blessings for a peaceful day.", "Faith makes all things possible.", "Let go and let God."],
    hi: ["जय श्री राम 🙏", "राधे राधे 🙏", "ॐ नमः शिवाय", "जय माता दी 🙏", "जय हनुमान 🙏", "गणपति बाप्पा मोरया 🙏", "हर हर महादेव 🙏"],
    mr: ["गणपती बाप्पा मोरया 🙏", "जय भवानी 🙏"],
    gu: ["જય શ્રી કૃષ્ણ 🙏", "જય જિનેન્દ્ર 🙏"],
    ta: ["ஓம் நமசிவாய 🙏"],
    bn: ["জয় মা কালী 🙏"],
  },
  BIRTHDAY: {
    en: ["Happy birthday! A wonderful year ahead.", "Another year of amazing you! 🎉", "Cake, smiles and good times — happy birthday!", "Wishing you the happiest of birthdays!"],
    es: ["¡Feliz cumpleaños! 🎉", "¡Que cumplas muchos más!"],
    fr: ["Joyeux anniversaire ! 🎉"],
    de: ["Alles Gute zum Geburtstag! 🎉"],
    pt: ["Feliz aniversário! 🎉"],
    hi: ["जन्मदिन की हार्दिक शुभकामनाएं! 🎂", "जन्मदिन मुबारक हो!"],
    mr: ["वाढदिवसाच्या हार्दिक शुभेच्छा! 🎂"],
    gu: ["જન્મદિવસની હાર્દિક શુભકામનાઓ! 🎂"],
    ta: ["பிறந்தநாள் வாழ்த்துக்கள்! 🎂"],
    bn: ["শুভ জন্মদিন! 🎂"],
  },
  ANNIVERSARY: {
    en: ["Happy anniversary! Here's to many more.", "Cheers to your love story! 💑"],
    es: ["¡Feliz aniversario! 💑"],
    fr: ["Joyeux anniversaire de mariage ! 💑"],
    hi: ["शादी की सालगिरह मुबारक हो! ❤️"],
    mr: ["लग्नाच्या वाढदिवसाच्या शुभेच्छा! ❤️"],
    gu: ["લગ્નની વર્ષગાંઠની શુભકામનાઓ! ❤️"],
  },
};

const FESTIVALS = [
  { id: "fs_sankranti_hi", languageTag: "hi", quote: "मकर संक्रांति की हार्दिक शुभकामनाएं!", gradient: "#F7971E,#FFD200", validOn: "2027-01-14" },
  { id: "fs_republic_hi", languageTag: "hi", quote: "गणतंत्र दिवस की शुभकामनाएं! 🇮🇳", gradient: "#FF9933,#138808", validOn: "2027-01-26" },
  { id: "fs_holi_hi", languageTag: "hi", quote: "होली की शुभकामनाएं! रंगों से भरा हो जीवन।", gradient: "#52c234,#061700", validOn: "2027-03-22", premium: true },
  { id: "fs_diwali_hi", languageTag: "hi", quote: "दीपावली की हार्दिक शुभकामनाएं! 🪔", gradient: "#F7971E,#FFD200", validOn: "2027-10-29", premium: true },
  { id: "fs_newyear_en", languageTag: "en", quote: "Happy New Year! 🎆", gradient: "#000428,#004e92", validOn: "2027-01-01", premium: true },
  { id: "fs_christmas_en", languageTag: "en", quote: "Merry Christmas! 🎄", gradient: "#e52d27,#b31217", validOn: "2027-12-25", premium: true },
  { id: "fs_thanksgiving_en", languageTag: "en", quote: "Happy Thanksgiving! 🦃", gradient: "#FDC830,#F37335", premium: true },
  { id: "fs_valentine_en", languageTag: "en", quote: "Happy Valentine's Day! ❤️", gradient: "#FC5C7D,#6A82FB", validOn: "2027-02-14", premium: true },
  { id: "fs_eid_en", languageTag: "en", quote: "Eid Mubarak! Peace and happiness.", gradient: "#1f4037,#99f2c8", premium: true },
];

const SHORT = { GOOD_MORNING: "gm", GOOD_NIGHT: "gn", MOTIVATIONAL: "mv", DEVOTIONAL: "dv", BIRTHDAY: "bd", ANNIVERSARY: "an", LOVE: "lv", FRIENDSHIP: "fr" };

const cards = [];
let gi = 0;
for (const [category, byLang] of Object.entries(C)) {
  for (const [lang, quotes] of Object.entries(byLang)) {
    quotes.forEach((quote, qi) => {
      for (let v = 0; v < GRADIENT_VARIANTS; v++) {
        const premium = cards.length % 6 === 5;
        cards.push({
          id: `${SHORT[category]}_${lang}_${String(qi + 1).padStart(3, "0")}_${v + 1}`,
          category, languageTag: lang, gradient: GRADIENTS[gi % GRADIENTS.length], quote,
          ...(premium ? { premium: true } : {}),
        });
        gi++;
      }
    });
  }
}
for (const f of FESTIVALS) cards.push({ id: f.id, category: "FESTIVAL", languageTag: f.languageTag, gradient: f.gradient, quote: f.quote, ...(f.premium ? { premium: true } : {}), ...(f.validOn ? { validOn: f.validOn } : {}) });

// Paginate
rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, "pages"), { recursive: true });
const pages = [];
for (let i = 0; i < cards.length; i += PAGE_SIZE) {
  const n = String(pages.length + 1).padStart(4, "0");
  const path = `pages/${n}.json`;
  writeFileSync(join(OUT, path), JSON.stringify({ page: pages.length + 1, cards: cards.slice(i, i + PAGE_SIZE) }));
  pages.push(path);
}
const version = new Date().toISOString().slice(0, 10).replace(/-/g, ".");
writeFileSync(join(OUT, "index.json"), JSON.stringify({ schema: 1, version, generated: new Date().toISOString(), count: cards.length, pageSize: PAGE_SIZE, pages }));
process.stderr.write(`generated ${cards.length} cards across ${pages.length} pages (pageSize ${PAGE_SIZE}) in ${OUT}\n`);
