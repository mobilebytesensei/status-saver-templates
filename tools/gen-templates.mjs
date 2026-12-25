#!/usr/bin/env node
// Generates the status-saver template catalogue as a compact JSON manifest.
// Data-driven: a curated quote corpus x gradient pool -> hundreds of cards. Grows by appending quotes.
// Output: { schema, version, generated, count, cards: [{id, category, languageTag, gradient, quote, premium?, validOn?}] }

const GRADIENTS = [
  "#FF7E5F,#FEB47B", "#43C6AC,#F8FFAE", "#F7971E,#FFD200", "#36D1DC,#5B86E5",
  "#DA22FF,#9733EE", "#0F2027,#2C5364", "#11998E,#38EF7D", "#CB356B,#BD3F32",
  "#355C7D,#6C5B7B", "#232526,#414345", "#FF512F,#DD2476", "#1D2B64,#F8CDDA",
  "#654ea3,#eaafc8", "#2C3E50,#4CA1AF", "#FDC830,#F37335", "#F09819,#EDDE5D",
  "#42275a,#734b6d", "#000428,#004e92", "#ee9ca7,#ffdde1", "#52c234,#061700",
  "#FC5C7D,#6A82FB", "#e52d27,#b31217", "#1f4037,#99f2c8", "#360033,#0b8793",
];

// category -> languageTag -> [quotes]. Curated; Indic sets are common greetings (native review pending, spec §15).
const CORPUS = {
  GOOD_MORNING: {
    en: [
      "Good morning! Make today beautiful.", "Good morning! Choose joy today.",
      "A new day, a new reason to smile.", "Rise and shine! A fresh start awaits.",
      "Every morning is a fresh page — write a good one.", "Good morning! Small steps, big days.",
      "Wake up with gratitude, move with purpose.", "The sun is up, and so are your chances.",
      "Good morning! Let today be the best yet.", "Fresh coffee, fresh thoughts, fresh start.",
      "Mornings are nature's way of saying: try again.", "Good morning! Shine brighter than yesterday.",
      "Begin today with a grateful heart.", "New day. New energy. New you.",
    ],
    hi: [
      "सुप्रभात! आपका दिन मंगलमय हो।", "सुप्रभात! हर सुबह एक नई उम्मीद लाती है।",
      "शुभ प्रभात! आज का दिन खुशियों से भरा हो।", "सुप्रभात! मुस्कुराते हुए दिन की शुरुआत करें।",
      "अच्छे विचारों के साथ दिन की शुरुआत करें।", "सुप्रभात! आज कुछ अच्छा कीजिए।",
      "हर सुबह एक नया सवेरा, एक नई शुरुआत।", "सुप्रभात! आपका दिन शुभ और सफल हो।",
    ],
    mr: [
      "शुभ सकाळ! तुमचा दिवस आनंदी जावो.", "शुभ सकाळ! नवा दिवस, नवी सुरुवात.",
      "शुभ सकाळ! आजचा दिवस सुखाचा जावो.", "हसत-खेळत दिवसाची सुरुवात करा.",
    ],
    gu: [
      "સુપ્રભાત! તમારો દિવસ શુભ રહે.", "સુપ્રભાત! આજનો દિવસ ખુશીઓથી ભરેલો રહે.",
      "સુપ્રભાત! નવો દિવસ, નવી આશા.", "સ્મિત સાથે દિવસની શરૂઆત કરો.",
    ],
  },
  GOOD_NIGHT: {
    en: [
      "Good night. Sweet dreams.", "Rest well — tomorrow is a new chance.",
      "Let the stars watch over you tonight.", "End the day with a grateful heart.",
      "Good night! Recharge for a brighter tomorrow.", "Sleep peacefully, wake up stronger.",
      "May your dreams be as sweet as you are.", "Switch off the worries, switch on the dreams.",
    ],
    hi: [
      "शुभ रात्रि! मीठे सपने।", "शुभ रात्रि! दिन की थकान को नींद में बहा दो।",
      "शुभ रात्रि! कल एक नया दिन है।", "सुकून भरी नींद आपका इंतज़ार कर रही है।",
    ],
    mr: ["शुभ रात्री! गोड स्वप्ने पडोत.", "शुभ रात्री! उद्या नवा दिवस आहे."],
    gu: ["શુભ રાત્રિ! મીઠાં સપનાં.", "શુભ રાત્રિ! કાલે નવો દિવસ છે."],
  },
  MOTIVATIONAL: {
    en: [
      "Dream big. Work hard. Stay humble.", "Your only limit is you.",
      "Small steps every day.", "Discipline beats motivation.",
      "Fall seven times, stand up eight.", "Done is better than perfect.",
      "Grow through what you go through.", "One day or day one — you decide.",
      "Be stronger than your excuses.", "Progress, not perfection.",
      "Hard work beats talent when talent doesn't work hard.", "Start where you are. Use what you have.",
    ],
    hi: [
      "मेहनत इतनी खामोशी से करो कि सफलता शोर मचा दे।", "कोशिश करने वालों की कभी हार नहीं होती।",
      "जो बीत गई सो बात गई — आज से फिर शुरू करो।", "मंज़िल उन्हीं को मिलती है जिनके सपनों में जान होती है।",
      "सपने वो नहीं जो सोते समय आएं, सपने वो हैं जो नींद न आने दें।",
    ],
    mr: ["स्वप्न पाहा, कष्ट करा, यश मिळवा.", "प्रयत्नांती परमेश्वर."],
    gu: ["મહેનત કરતા રહો, સફળતા ચોક્કસ મળશે.", "સપનાં જુઓ અને તેને સાકાર કરો."],
  },
  DEVOTIONAL: {
    en: ["Blessings for a peaceful day.", "Faith makes all things possible.", "Let go and let God."],
    hi: [
      "जय श्री राम 🙏", "राधे राधे 🙏", "ॐ नमः शिवाय", "जय माता दी 🙏",
      "जय हनुमान 🙏", "गणपति बाप्पा मोरया 🙏", "हर हर महादेव 🙏",
    ],
    mr: ["गणपती बाप्पा मोरया 🙏", "जय भवानी 🙏"],
    gu: ["જય શ્રી કૃષ્ણ 🙏", "જય જિનેન્દ્ર 🙏"],
  },
  BIRTHDAY: {
    en: ["Happy birthday! A wonderful year ahead.", "Another year of amazing you! 🎉", "Cake, smiles and good times — happy birthday!"],
    hi: ["जन्मदिन की हार्दिक शुभकामनाएं! 🎂", "जन्मदिन मुबारक हो! खुश रहो।"],
    mr: ["वाढदिवसाच्या हार्दिक शुभेच्छा! 🎂"],
    gu: ["જન્મદિવસની હાર્દિક શુભકામનાઓ! 🎂"],
  },
  ANNIVERSARY: {
    en: ["Happy anniversary! Here's to many more.", "Cheers to your love story! 💑"],
    hi: ["शादी की सालगिरह मुबारक हो! ❤️"],
    mr: ["लग्नाच्या वाढदिवसाच्या शुभेच्छा! ❤️"],
    gu: ["લગ્નની વર્ષગાંઠની શુભકામનાઓ! ❤️"],
  },
};

// Festival cards (reviewed dates, premium). validOn = yyyy-MM-dd.
const FESTIVALS = [
  { id: "fs_sankranti_hi", languageTag: "hi", quote: "मकर संक्रांति की हार्दिक शुभकामनाएं!", gradient: "#F7971E,#FFD200", validOn: "2027-01-14" },
  { id: "fs_republic_hi", languageTag: "hi", quote: "गणतंत्र दिवस की शुभकामनाएं! 🇮🇳", gradient: "#FF9933,#138808", validOn: "2027-01-26" },
  { id: "fs_holi_hi", languageTag: "hi", quote: "होली की शुभकामनाएं! रंगों से भरा हो जीवन।", gradient: "#52c234,#061700", validOn: "2027-03-22", premium: true },
  { id: "fs_independence_hi", languageTag: "hi", quote: "स्वतंत्रता दिवस की शुभकामनाएं! 🇮🇳", gradient: "#FF9933,#138808", validOn: "2027-08-15" },
  { id: "fs_rakhi_hi", languageTag: "hi", quote: "रक्षाबंधन की हार्दिक शुभकामनाएं!", gradient: "#ee9ca7,#ffdde1", premium: true },
  { id: "fs_diwali_hi", languageTag: "hi", quote: "दीपावली की हार्दिक शुभकामनाएं! 🪔", gradient: "#F7971E,#FFD200", validOn: "2027-10-29", premium: true },
  { id: "fs_newyear_en", languageTag: "en", quote: "Happy New Year! 🎆", gradient: "#000428,#004e92", validOn: "2027-01-01", premium: true },
  { id: "fs_eid_en", languageTag: "en", quote: "Eid Mubarak! Peace and happiness.", gradient: "#1f4037,#99f2c8", premium: true },
  { id: "fs_ganesh_mr", languageTag: "mr", quote: "गणेश चतुर्थीच्या हार्दिक शुभेच्छा! 🙏", gradient: "#F7971E,#FFD200", premium: true },
  { id: "fs_navratri_gu", languageTag: "gu", quote: "નવરાત્રિની શુભકામનાઓ! 🙏", gradient: "#DA22FF,#9733EE", premium: true },
];

const cards = [];
let gi = 0;
const shortCat = { GOOD_MORNING: "gm", GOOD_NIGHT: "gn", MOTIVATIONAL: "mv", DEVOTIONAL: "dv", BIRTHDAY: "bd", ANNIVERSARY: "an" };

for (const [category, byLang] of Object.entries(CORPUS)) {
  for (const [lang, quotes] of Object.entries(byLang)) {
    quotes.forEach((quote, i) => {
      // Every ~6th card is Pro, to populate the free/paid split.
      const premium = (cards.length % 6 === 5);
      cards.push({
        id: `${shortCat[category]}_${lang}_${String(i + 1).padStart(3, "0")}`,
        category, languageTag: lang, gradient: GRADIENTS[gi % GRADIENTS.length], quote,
        ...(premium ? { premium: true } : {}),
      });
      gi++;
    });
  }
}
for (const f of FESTIVALS) {
  cards.push({ id: f.id, category: "FESTIVAL", languageTag: f.languageTag, gradient: f.gradient, quote: f.quote, ...(f.premium ? { premium: true } : {}), ...(f.validOn ? { validOn: f.validOn } : {}) });
}

const manifest = {
  schema: 1,
  version: new Date().toISOString().slice(0, 10).replace(/-/g, "."),
  generated: new Date().toISOString(),
  count: cards.length,
  cards,
};
process.stdout.write(JSON.stringify(manifest, null, 0));
process.stderr.write(`generated ${cards.length} cards, ${JSON.stringify(manifest).length} bytes\n`);
