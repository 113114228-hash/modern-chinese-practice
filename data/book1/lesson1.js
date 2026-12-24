/*
 * 時代華語 Modern Chinese — Book 1, Lesson 1 「新同學」 New Classmates
 *
 * Source: official teaching slides 時代華語簡報_B1L1.pptx, linked from
 * https://sites.google.com/clc.tku.edu.tw/modernchinese-official/第一冊/b1-l1
 *
 * Field `src` on examples / dialogues:
 *   "textbook"  – taken verbatim from the official slides
 *   "added"     – written for this platform using only Lesson 1 vocabulary
 *
 * To add a lesson: copy this file, change the id and content, and add an entry
 * in data/catalog.js. No code changes are needed.
 */
MC.registerLesson({
  id: "b1l1",
  book: 1,
  lesson: 1,
  title: "新同學",
  titlePinyin: "Xīn tóngxué",
  titleEn: "New Classmates",
  characters: [
    { name: "小林友美", short: "友美", face: "youmei", pinyin: "Xiǎolín Yǒuměi", note: "the new classmate, from Japan" },
    { name: "李中明", short: "中明", face: "zhongming", pinyin: "Lǐ Zhōngmíng", note: "a student from Indonesia" },
    { name: "王宜文", short: "宜文", face: "yiwen", pinyin: "Wáng Yíwén", note: "a student from Taiwan" }
  ],

  /* Native Taiwan Mandarin neural voices (Microsoft) used to pre-record audio:
     tools/generate_audio.py creates audio/b1l1/*.mp3 for every text below. */
  voices: { default: "zh-TW-HsiaoChenNeural", "友美": "zh-TW-HsiaoYuNeural", "宜文": "zh-TW-HsiaoChenNeural", "中明": "zh-TW-YunJheNeural" },

  /* ---------------- Vocabulary (生詞) ---------------- */
  vocabulary: [
    // Part 1
    { id: "xin", hz: "新", py: "xīn", pos: "Vs", en: "new", part: 1,
      ex: { hz: "他是新同學。", py: "Tā shì xīn tóngxué.", en: "He is a new classmate.", src: "textbook" } },
    { id: "tongxue", hz: "同學", py: "tóngxué", pos: "N", en: "classmate", part: 1,
      ex: { hz: "他是新同學。", py: "Tā shì xīn tóngxué.", en: "He is a new classmate.", src: "textbook" } },
    { id: "ta_f", hz: "她", py: "tā", pos: "N", en: "she; her", part: 1,
      ex: { hz: "她很漂亮。", py: "Tā hěn piàoliàng.", en: "She is very pretty.", src: "textbook" } },
    { id: "shei", hz: "誰", py: "shéi", pos: "N", en: "who", part: 1,
      ex: { hz: "她是誰？", py: "Tā shì shéi?", en: "Who is she?", src: "textbook" } },
    { id: "jiao", hz: "叫", py: "jiào", pos: "Vst", en: "to be called", part: 1,
      ex: { hz: "我叫王宜文。", py: "Wǒ jiào Wáng Yíwén.", en: "My name is Wang Yiwen.", src: "textbook" } },
    { id: "xing", hz: "姓", py: "xìng", pos: "Vst", en: "to be surnamed", part: 1,
      ex: { hz: "我姓王，叫宜文。", py: "Wǒ xìng Wáng, jiào Yíwén.", en: "My surname is Wang; my given name is Yiwen.", src: "textbook" } },
    { id: "hen", hz: "很", py: "hěn", pos: "Adv", en: "very", part: 1,
      ex: { hz: "她很可愛。", py: "Tā hěn kěài.", en: "She is very cute.", src: "textbook" } },
    { id: "keai", hz: "可愛", py: "kěài", pos: "Vs", en: "lovely; cute", part: 1,
      ex: { hz: "新同學很可愛。", py: "Xīn tóngxué hěn kěài.", en: "The new classmate is very cute.", src: "textbook" } },
    { id: "na", hz: "哪", py: "nǎ", alt: "něi", pos: "Det", en: "which", part: 1,
      ex: { hz: "他是哪國人？", py: "Tā shì nǎ guó rén?", en: "Which country is he from?", src: "textbook" } },
    { id: "guo", hz: "國", py: "guó", pos: "N", en: "country", part: 1,
      ex: { hz: "他是哪國人？", py: "Tā shì nǎ guó rén?", en: "Which country is he from?", src: "textbook" } },
    { id: "ni_f", hz: "妳", py: "nǐ", pos: "N", en: "you (female)", part: 1,
      ex: { hz: "他是誰？妳知道嗎？", py: "Tā shì shéi? Nǐ zhīdào ma?", en: "Who is he? Do you know?", src: "textbook" } },
    { id: "zhidao", hz: "知道", py: "zhīdào", pos: "Vst", en: "to know", part: 1,
      ex: { hz: "他是誰？妳知道嗎？", py: "Tā shì shéi? Nǐ zhīdào ma?", en: "Who is he? Do you know?", src: "textbook" } },
    { id: "ma", hz: "嗎", py: "ma", pos: "Ptc", en: "particle for a yes/no question", part: 1,
      ex: { hz: "他是日本人嗎？", py: "Tā shì Rìběn rén ma?", en: "Is he Japanese?", src: "textbook" } },
    { id: "riben", hz: "日本", py: "Rìběn", pos: "N", en: "Japan", part: 1,
      ex: { hz: "她是日本人。", py: "Tā shì Rìběn rén.", en: "She is Japanese.", src: "textbook" } },
    { id: "taiwan", hz: "臺灣", py: "Táiwān", alt: "台灣", pos: "N", en: "Taiwan", part: 1,
      ex: { hz: "他不是日本人，他是臺灣人。", py: "Tā bú shì Rìběn rén, tā shì Táiwān rén.", en: "He is not Japanese; he is Taiwanese.", src: "textbook" } },
    { id: "zhongguo", hz: "中國", py: "Zhōngguó", pos: "N", en: "China", part: 1,
      ex: { hz: "他是中國人嗎？", py: "Tā shì Zhōngguó rén ma?", en: "Is he Chinese?", src: "added" } },
    { id: "meiguo", hz: "美國", py: "Měiguó", pos: "N", en: "the USA", part: 1,
      ex: { hz: "他是美國人。", py: "Tā shì Měiguó rén.", en: "He is American.", src: "textbook" } },
    { id: "yingguo", hz: "英國", py: "Yīngguó", pos: "N", en: "the UK", part: 1,
      ex: { hz: "她是英國人嗎？", py: "Tā shì Yīngguó rén ma?", en: "Is she British?", src: "added" } },
    { id: "piaoliang", hz: "漂亮", py: "piàoliàng", pos: "Vs", en: "pretty; beautiful", part: 1,
      ex: { hz: "她很漂亮。", py: "Tā hěn piàoliàng.", en: "She is very pretty.", src: "textbook" } },

    // Part 2
    { id: "shenme", hz: "什麼", py: "shénme", pos: "N", en: "what", part: 2,
      ex: { hz: "他叫什麼名字？", py: "Tā jiào shénme míngzi?", en: "What is his name?", src: "textbook" } },
    { id: "mingzi", hz: "名字", py: "míngzi", pos: "N", en: "first name; full name", part: 2,
      ex: { hz: "他叫什麼名字？你知道嗎？", py: "Tā jiào shénme míngzi? Nǐ zhīdào ma?", en: "What is his name? Do you know?", src: "textbook" } },
    { id: "xingming", hz: "姓名", py: "xìngmíng", pos: "N", en: "surname and given name (full name)", part: 2,
      ex: { hz: "姓名：王宜文", py: "Xìngmíng: Wáng Yíwén", en: "Full name: Wang Yiwen", src: "textbook" } },
    { id: "ne", hz: "呢", py: "ne", pos: "Ptc", en: "particle for a \"how about\" question", part: 2,
      ex: { hz: "我是臺灣人，你呢？", py: "Wǒ shì Táiwān rén, nǐ ne?", en: "I'm Taiwanese. How about you?", src: "textbook" } },
    { id: "yinni", hz: "印尼", py: "Yìnní", pos: "N", en: "Indonesia", part: 2,
      ex: { hz: "印尼學生姓李，叫中明。", py: "Yìnní xuéshēng xìng Lǐ, jiào Zhōngmíng.", en: "The Indonesian student's surname is Li; his name is Zhongming.", src: "textbook" } },
    { id: "xihuan", hz: "喜歡", py: "xǐhuān", pos: "Vst", en: "to like", part: 2,
      ex: { hz: "我很喜歡臺灣。", py: "Wǒ hěn xǐhuān Táiwān.", en: "I like Taiwan very much.", src: "textbook" } },
    { id: "nihao", hz: "你好", py: "nǐ hǎo", alt: "妳好", pos: "Phrase", en: "hello", part: 2,
      ex: { hz: "你好，我叫王宜文。", py: "Nǐ hǎo, wǒ jiào Wáng Yíwén.", en: "Hello, my name is Wang Yiwen.", src: "added" } },
    { id: "hao", hz: "好", py: "hǎo", pos: "Phrase", en: "fine; good; well; nice; ok", part: 2,
      ex: { hz: "你好嗎？我很好。", py: "Nǐ hǎo ma? Wǒ hěn hǎo.", en: "How are you? I'm fine.", src: "textbook" } },
    { id: "qingwen", hz: "請問", py: "qǐngwèn", pos: "Phrase", en: "May I ask…; Excuse me, …", part: 2,
      ex: { hz: "請問你是臺灣人嗎？", py: "Qǐngwèn nǐ shì Táiwān rén ma?", en: "Excuse me, are you Taiwanese?", src: "textbook" } },

    // Part 3
    { id: "dajia", hz: "大家", py: "dàjiā", pos: "N", en: "everyone", part: 3,
      ex: { hz: "大家好，我是小林友美。", py: "Dàjiā hǎo, wǒ shì Xiǎolín Yǒuměi.", en: "Hello everyone, I'm Kobayashi Yumi.", src: "textbook" } },
    { id: "pengyou", hz: "朋友", py: "péngyǒu", pos: "N", en: "friend", part: 3,
      ex: { hz: "她是我朋友。", py: "Tā shì wǒ péngyǒu.", en: "She is my friend.", src: "added" } },
    { id: "ai", hz: "愛", py: "ài", pos: "Vst", en: "to love", part: 3,
      ex: { hz: "我愛你。", py: "Wǒ ài nǐ.", en: "I love you.", src: "textbook" } },
    { id: "chi", hz: "吃", py: "chī", pos: "V", en: "to eat", part: 3,
      ex: { hz: "我愛吃水果。", py: "Wǒ ài chī shuǐguǒ.", en: "I love eating fruit.", src: "textbook" } },
    { id: "shuiguo", hz: "水果", py: "shuǐguǒ", pos: "N", en: "fruit", part: 3,
      ex: { hz: "我愛吃水果。", py: "Wǒ ài chī shuǐguǒ.", en: "I love eating fruit.", src: "textbook" } },
    { id: "shui", hz: "水", py: "shuǐ", pos: "N", en: "water", part: 3,
      ex: { hz: "我喜歡喝水。", py: "Wǒ xǐhuān hē shuǐ.", en: "I like drinking water.", src: "added" } },
    { id: "he", hz: "喝", py: "hē", pos: "V", en: "to drink", part: 3,
      ex: { hz: "你愛喝什麼？", py: "Nǐ ài hē shénme?", en: "What do you love to drink?", src: "textbook" } },
    { id: "cha", hz: "茶", py: "chá", pos: "N", en: "tea", part: 3,
      ex: { hz: "我喜歡喝茶。", py: "Wǒ xǐhuān hē chá.", en: "I like drinking tea.", src: "textbook" } },
    { id: "xiexie", hz: "謝謝", py: "xièxie", pos: "Vst", en: "to thank", part: 3,
      ex: { hz: "謝謝你。", py: "Xièxie nǐ.", en: "Thank you.", src: "textbook" } },
    { id: "bukeqi", hz: "不客氣", py: "bú kèqì", pos: "Phrase", en: "You are welcome.", part: 3,
      ex: { hz: "謝謝你。不客氣。", py: "Xièxie nǐ. Bú kèqì.", en: "Thank you. — You're welcome.", src: "textbook" } },
    { id: "zhenzhunaicha", hz: "珍珠奶茶", py: "zhēnzhū nǎichá", pos: "Name", en: "bubble milk tea", part: 3,
      ex: { hz: "我愛喝珍珠奶茶。", py: "Wǒ ài hē zhēnzhū nǎichá.", en: "I love drinking bubble tea.", src: "added" } },
    { id: "naicha", hz: "奶茶", py: "nǎichá", pos: "Name", en: "milk tea", part: 3,
      ex: { hz: "你喜歡喝奶茶嗎？", py: "Nǐ xǐhuān hē nǎichá ma?", en: "Do you like milk tea?", src: "added" } },
    { id: "ziwojieshao", hz: "自我介紹", py: "zìwǒ jièshào", pos: "Phrase", en: "self-introduction", part: 3,
      ex: { hz: "大家好，我是小林友美。", py: "Dàjiā hǎo, wǒ shì Xiǎolín Yǒuměi.", en: "Hello everyone, I'm Kobayashi Yumi.", src: "textbook" } },
    { id: "zaoan", hz: "早安", py: "zǎo'ān", pos: "Phrase", en: "good morning", part: 3,
      ex: { hz: "早安！你好嗎？", py: "Zǎo'ān! Nǐ hǎo ma?", en: "Good morning! How are you?", src: "added" } },
    { id: "wuan", hz: "午安", py: "wǔ'ān", pos: "Phrase", en: "good afternoon", part: 3,
      ex: { hz: "午安！我很好。", py: "Wǔ'ān! Wǒ hěn hǎo.", en: "Good afternoon! I'm fine.", src: "added" } },
    { id: "wanan", hz: "晚安", py: "wǎn'ān", pos: "Phrase", en: "good night", part: 3,
      ex: { hz: "晚安，大家！", py: "Wǎn'ān, dàjiā!", en: "Good night, everyone!", src: "added" } }
  ],

  /* Words that appear in the lesson's grammar examples but are not new words
     of this lesson (they come from Lesson 0 / the grammar notes). Used to give
     pinyin to recognized speech and in games. */
  supplementary: [
    { hz: "我", py: "wǒ", en: "I; me" }, { hz: "你", py: "nǐ", en: "you" },
    { hz: "他", py: "tā", en: "he; him" }, { hz: "是", py: "shì", en: "to be" },
    { hz: "不", py: "bù", en: "not" }, { hz: "人", py: "rén", en: "person" },
    { hz: "我們", py: "wǒmen", en: "we; us" }, { hz: "先生", py: "xiānshēng", en: "Mr.; sir" },
    { hz: "太太", py: "tàitai", en: "Mrs." }, { hz: "小姐", py: "xiǎojiě", en: "Miss" },
    { hz: "忙", py: "máng", en: "busy" }, { hz: "累", py: "lèi", en: "tired" },
    { hz: "學生", py: "xuéshēng", en: "student" }, { hz: "爸爸", py: "bàba", en: "dad" },
    { hz: "媽媽", py: "māma", en: "mom" }, { hz: "王", py: "Wáng", en: "Wang (surname)" },
    { hz: "李", py: "Lǐ", en: "Li (surname)" }, { hz: "高", py: "Gāo", en: "Gao (surname)" },
    { hz: "宜文", py: "Yíwén", en: "Yiwen (given name)" }, { hz: "中明", py: "Zhōngmíng", en: "Zhongming (given name)" },
    { hz: "友美", py: "Yǒuměi", en: "Yumi (given name)" }, { hz: "小林", py: "Xiǎolín", en: "Kobayashi (surname)" },
    { hz: "家樂", py: "Jiālè", en: "Jiale (given name)" }, { hz: "台", py: "tái", en: "Tai (variant of 臺)" },
    { hz: "也", py: "yě", en: "also" }, { hz: "的", py: "de", en: "(possessive particle)" },
    { hz: "喔", py: "ò", en: "oh" }, { hz: "對", py: "duì", en: "right; correct" }, { hz: "覺得", py: "juéde", en: "to think; to feel" }
  ],

  /* ---------------- Grammar (語法) ---------------- */
  grammar: [
    {
      id: "g1", part: 1,
      title: "Sentences with 叫, 姓 or 是",
      pattern: ["N", "(Neg) V", "N"],
      explain: "叫, 姓 and 是 are used as verbs and equate two nouns in a sentence. 姓 is only used for a family name, but 叫 can be used for either a given name or a full name.",
      examples: [
        { hz: "他叫中明。", py: "Tā jiào Zhōngmíng.", en: "His name is Zhongming." },
        { hz: "誰姓李？", py: "Shéi xìng Lǐ?", en: "Whose surname is Li?" },
        { hz: "他不是臺灣人。", py: "Tā bú shì Táiwān rén.", en: "He is not Taiwanese." },
        { hz: "她是日本人，她不是臺灣人。", py: "Tā shì Rìběn rén, tā bú shì Táiwān rén.", en: "She is Japanese, not Taiwanese." },
        { hz: "她不姓李，她姓小林，叫小林友美。", py: "Tā bú xìng Lǐ, tā xìng Xiǎolín, jiào Xiǎolín Yǒuměi.", en: "Her surname isn't Li; it's Kobayashi. Her name is Kobayashi Yumi." }
      ]
    },
    {
      id: "g2", part: 1,
      title: "很/不 modifying intransitive state verbs (Vs)",
      pattern: ["S", "很/不", "Vs"],
      explain: "Adverbs 很 and 不 can be placed before a Vs. In this pattern a Vs works like an adjective, but there is no need to add the verb \"to be\" (是) because it is already embedded in the state verb.",
      examples: [
        { hz: "她很可愛。", py: "Tā hěn kěài.", en: "She is very cute." },
        { hz: "王先生很忙。", py: "Wáng xiānshēng hěn máng.", en: "Mr. Wang is very busy." },
        { hz: "我們不累，王太太很累。", py: "Wǒmen bú lèi, Wáng tàitai hěn lèi.", en: "We're not tired; Mrs. Wang is very tired." }
      ],
      warning: "✗ 她是很漂亮。 → ✓ 她很漂亮。"
    },
    {
      id: "g3", part: 1,
      title: "Simple questions with the particle 嗎",
      pattern: ["Statement", "嗎？"],
      explain: "A question can be formed by adding 嗎 at the end of a statement without any change in word order. It is close to a yes/no question in English.",
      examples: [
        { hz: "他是日本人嗎？", py: "Tā shì Rìběn rén ma?", en: "Is he Japanese?" },
        { hz: "他不是日本人，他是臺灣人。", py: "Tā bú shì Rìběn rén, tā shì Táiwān rén.", en: "He isn't Japanese; he's Taiwanese." },
        { hz: "高先生叫家樂嗎？", py: "Gāo xiānshēng jiào Jiālè ma?", en: "Is Mr. Gao's name Jiale?" },
        { hz: "他忙嗎？", py: "Tā máng ma?", en: "Is he busy?" }
      ]
    },
    {
      id: "g4", part: 2,
      title: "Abbreviated questions with 呢",
      pattern: ["Statement,", "N 呢？"],
      explain: "呢 is used at the end of a sentence as an abbreviated way to ask the same question about someone or something else (\"How about…?\").",
      examples: [
        { hz: "我是日本人，你呢？", py: "Wǒ shì Rìběn rén, nǐ ne?", en: "I'm Japanese. How about you?" },
        { hz: "小林小姐叫友美，李先生呢？", py: "Xiǎolín xiǎojiě jiào Yǒuměi, Lǐ xiānshēng ne?", en: "Miss Kobayashi's name is Yumi. What about Mr. Li?" },
        { hz: "王太太很累，王先生呢？", py: "Wáng tàitai hěn lèi, Wáng xiānshēng ne?", en: "Mrs. Wang is tired. What about Mr. Wang?" }
      ]
    },
    {
      id: "g5", part: 2,
      title: "Subject–Verb–Object structure",
      pattern: ["S", "(Neg) V", "O"],
      explain: "The basic Chinese word order is Subject + Verb + Object. Negation (不) goes directly before the verb.",
      examples: [
        { hz: "我喜歡李小姐，不喜歡王小姐。", py: "Wǒ xǐhuān Lǐ xiǎojiě, bù xǐhuān Wáng xiǎojiě.", en: "I like Miss Li, not Miss Wang." },
        { hz: "你喜歡什麼？", py: "Nǐ xǐhuān shénme?", en: "What do you like?" },
        { hz: "我愛爸爸、媽媽。", py: "Wǒ ài bàba, māma.", en: "I love my dad and mom." }
      ]
    }
  ],

  /* ---------------- Fill-in-the-blank (語法練習, from the slides) ----------------
     `answer` is the correct option; `options` includes distractors. */
  fillBlanks: [
    { hz: "友美＿＿漂亮。", py: "Yǒuměi ___ piàoliàng.", answer: "很", options: ["很", "是", "嗎", "呢"], en: "Yumi is very pretty.", grammar: "g2" },
    { hz: "印尼學生＿＿李，叫中明。", py: "Yìnní xuéshēng ___ Lǐ, jiào Zhōngmíng.", answer: "姓", options: ["姓", "叫", "是", "很"], en: "The Indonesian student is surnamed Li…", grammar: "g1" },
    { hz: "印尼學生姓李，＿＿中明。", py: "Yìnní xuéshēng xìng Lǐ, ___ Zhōngmíng.", answer: "叫", options: ["叫", "姓", "很", "嗎"], en: "…and is called Zhongming.", grammar: "g1" },
    { hz: "中明姓王＿＿？他不姓王，他姓李。", py: "Zhōngmíng xìng Wáng ___? Tā bú xìng Wáng, tā xìng Lǐ.", answer: "嗎", options: ["嗎", "呢", "很", "誰"], en: "Is Zhongming's surname Wang? No, it's Li.", grammar: "g3" },
    { hz: "我是美國人，你＿＿？我是印尼人。", py: "Wǒ shì Měiguó rén, nǐ ___? Wǒ shì Yìnní rén.", answer: "呢", options: ["呢", "嗎", "誰", "很"], en: "I'm American, how about you? I'm Indonesian.", grammar: "g4" },
    { hz: "她很累，中明＿＿累。", py: "Tā hěn lèi, Zhōngmíng ___ lèi.", answer: "不", options: ["不", "是", "嗎", "姓"], en: "She is tired; Zhongming isn't.", grammar: "g2" },
    { hz: "他是＿＿國人？他是美國人。", py: "Tā shì ___ guó rén? Tā shì Měiguó rén.", answer: "哪", options: ["哪", "誰", "什麼", "嗎"], en: "Which country is he from? He's American.", grammar: "g1" },
    { hz: "她是＿＿？她是新同學。", py: "Tā shì ___? Tā shì xīn tóngxué.", answer: "誰", options: ["誰", "哪", "嗎", "呢"], en: "Who is she? She's a new classmate.", grammar: "g1" },
    { hz: "他叫＿＿名字？", py: "Tā jiào ___ míngzi?", answer: "什麼", options: ["什麼", "誰", "哪", "嗎"], en: "What is his name?", grammar: "g1" },
    { hz: "我愛＿＿水果。", py: "Wǒ ài ___ shuǐguǒ.", answer: "吃", options: ["吃", "喝", "叫", "姓"], en: "I love eating fruit.", grammar: "g5" },
    { hz: "我喜歡＿＿茶。", py: "Wǒ xǐhuān ___ chá.", answer: "喝", options: ["喝", "吃", "是", "叫"], en: "I like drinking tea.", grammar: "g5" },
    { hz: "謝謝你。＿＿＿！", py: "Xièxie nǐ. ___!", answer: "不客氣", options: ["不客氣", "你好", "請問", "晚安"], en: "Thank you. — You're welcome!", grammar: null }
  ],

  /* ---------------- Sentence ordering ---------------- */
  scrambles: [
    { words: ["她", "是", "新", "同學"], en: "She is a new classmate." },
    { words: ["他", "是", "哪", "國", "人"], en: "Which country is he from?", punct: "？" },
    { words: ["我", "姓", "王", "叫", "宜文"], en: "My surname is Wang; I'm called Yiwen.", display: "我姓王，叫宜文。" },
    { words: ["她", "很", "漂亮"], en: "She is very pretty." },
    { words: ["你", "是", "臺灣", "人", "嗎"], en: "Are you Taiwanese?", punct: "？" },
    { words: ["她", "不", "是", "日本", "人"], en: "She is not Japanese." },
    { words: ["我", "很", "喜歡", "臺灣"], en: "I like Taiwan very much." },
    { words: ["他", "叫", "什麼", "名字"], en: "What is his name?", punct: "？" },
    { words: ["我", "愛", "吃", "水果"], en: "I love eating fruit." },
    { words: ["請問", "你", "喜歡", "喝", "茶", "嗎"], en: "Excuse me, do you like drinking tea?", punct: "？" }
  ],

  /* ---------------- 課文討論 discussion questions (verbatim from the slides) ---------------- */
  discussion: [
    { hz: "新同學叫什麼名字？", py: "Xīn tóngxué jiào shénme míngzi?" },
    { hz: "新同學是哪國人？", py: "Xīn tóngxué shì nǎ guó rén?" },
    { hz: "你是哪國人？", py: "Nǐ shì nǎ guó rén?" },
    { hz: "中明姓什麼？", py: "Zhōngmíng xìng shénme?" },
    { hz: "新同學姓什麼？", py: "Xīn tóngxué xìng shénme?" },
    { hz: "友美是日本人，中明呢？", py: "Yǒuměi shì Rìběn rén, Zhōngmíng ne?" },
    { hz: "友美喜歡台灣嗎？", py: "Yǒuměi xǐhuān Táiwān ma?" },
    { hz: "你喜歡台灣嗎？", py: "Nǐ xǐhuān Táiwān ma?" },
    { hz: "友美愛吃什麼？", py: "Yǒuměi ài chī shénme?" },
    { hz: "友美愛喝什麼？", py: "Yǒuměi ài hē shénme?" },
    { hz: "你愛吃什麼？愛喝什麼？", py: "Nǐ ài chī shénme? Ài hē shénme?" }
  ],

  /* ---------------- Dialogues for listening ----------------
     The official 課文 text is not in the slides, so these practice dialogues
     were written with Lesson 1 vocabulary and characters only (src: "added").
     Replace with the official text when it is available. */
  dialogues: [
    {
      id: "d1", title: "她是誰？ Who is she?", src: "added",
      lines: [
        { sp: "中明", hz: "宜文，她是誰？妳知道嗎？", py: "Yíwén, tā shì shéi? Nǐ zhīdào ma?", en: "Yiwen, who is she? Do you know?" },
        { sp: "宜文", hz: "她是新同學。", py: "Tā shì xīn tóngxué.", en: "She's a new classmate." },
        { sp: "中明", hz: "她叫什麼名字？", py: "Tā jiào shénme míngzi?", en: "What's her name?" },
        { sp: "宜文", hz: "她姓小林，叫小林友美。", py: "Tā xìng Xiǎolín, jiào Xiǎolín Yǒuměi.", en: "Her surname is Kobayashi; her name is Kobayashi Yumi." },
        { sp: "中明", hz: "她是哪國人？", py: "Tā shì nǎ guó rén?", en: "Which country is she from?" },
        { sp: "宜文", hz: "她是日本人。", py: "Tā shì Rìběn rén.", en: "She's Japanese." },
        { sp: "中明", hz: "她很可愛。", py: "Tā hěn kěài.", en: "She's very cute." }
      ],
      questions: [
        { q: "她是誰？", qpy: "Tā shì shéi?", en: "Who is she?", options: ["新同學", "老師", "中明的朋友"], answer: 0 },
        { q: "新同學叫什麼名字？", qpy: "Xīn tóngxué jiào shénme míngzi?", en: "What is the new classmate's name?", options: ["王宜文", "小林友美", "李中明"], answer: 1 },
        { q: "新同學是哪國人？", qpy: "Xīn tóngxué shì nǎ guó rén?", en: "Which country is the new classmate from?", options: ["臺灣", "印尼", "日本"], answer: 2 }
      ]
    },
    {
      id: "d2", title: "你是哪國人？ Where are you from?", src: "added",
      lines: [
        { sp: "友美", hz: "你好！", py: "Nǐ hǎo!", en: "Hello!" },
        { sp: "中明", hz: "妳好！請問妳是臺灣人嗎？", py: "Nǐ hǎo! Qǐngwèn nǐ shì Táiwān rén ma?", en: "Hello! Excuse me, are you Taiwanese?" },
        { sp: "友美", hz: "我不是臺灣人，我是日本人。你呢？", py: "Wǒ bú shì Táiwān rén, wǒ shì Rìběn rén. Nǐ ne?", en: "I'm not Taiwanese, I'm Japanese. And you?" },
        { sp: "中明", hz: "我是印尼人。我姓李，叫李中明。", py: "Wǒ shì Yìnní rén. Wǒ xìng Lǐ, jiào Lǐ Zhōngmíng.", en: "I'm Indonesian. My surname is Li; I'm Li Zhongming." },
        { sp: "友美", hz: "我叫小林友美。你喜歡臺灣嗎？", py: "Wǒ jiào Xiǎolín Yǒuměi. Nǐ xǐhuān Táiwān ma?", en: "I'm Kobayashi Yumi. Do you like Taiwan?" },
        { sp: "中明", hz: "我很喜歡臺灣。妳呢？", py: "Wǒ hěn xǐhuān Táiwān. Nǐ ne?", en: "I like Taiwan a lot. And you?" },
        { sp: "友美", hz: "我也很喜歡臺灣！", py: "Wǒ yě hěn xǐhuān Táiwān!", en: "I like Taiwan a lot too!" }
      ],
      questions: [
        { q: "友美是臺灣人嗎？", qpy: "Yǒuměi shì Táiwān rén ma?", en: "Is Yumi Taiwanese?", options: ["是，她是臺灣人。", "不是，她是日本人。", "不是，她是印尼人。"], answer: 1 },
        { q: "中明姓什麼？", qpy: "Zhōngmíng xìng shénme?", en: "What is Zhongming's surname?", options: ["王", "小林", "李"], answer: 2 },
        { q: "友美是日本人，中明呢？", qpy: "Yǒuměi shì Rìběn rén, Zhōngmíng ne?", en: "Yumi is Japanese. What about Zhongming?", options: ["他是印尼人。", "他是美國人。", "他是日本人。"], answer: 0 },
        { q: "中明喜歡臺灣嗎？", qpy: "Zhōngmíng xǐhuān Táiwān ma?", en: "Does Zhongming like Taiwan?", options: ["他不喜歡臺灣。", "他很喜歡臺灣。"], answer: 1 }
      ]
    },
    {
      id: "d3", title: "自我介紹 Self-introduction", src: "added",
      lines: [
        { sp: "友美", hz: "大家好，我是小林友美。我是日本人。", py: "Dàjiā hǎo, wǒ shì Xiǎolín Yǒuměi. Wǒ shì Rìběn rén.", en: "Hello everyone, I'm Kobayashi Yumi. I'm Japanese." },
        { sp: "友美", hz: "我很喜歡臺灣，我愛喝珍珠奶茶。", py: "Wǒ hěn xǐhuān Táiwān, wǒ ài hē zhēnzhū nǎichá.", en: "I like Taiwan very much, and I love bubble tea." },
        { sp: "宜文", hz: "友美，妳愛吃什麼？", py: "Yǒuměi, nǐ ài chī shénme?", en: "Yumi, what do you love to eat?" },
        { sp: "友美", hz: "我愛吃水果。", py: "Wǒ ài chī shuǐguǒ.", en: "I love eating fruit." },
        { sp: "宜文", hz: "妳喝茶嗎？", py: "Nǐ hē chá ma?", en: "Do you drink tea?" },
        { sp: "友美", hz: "喝，謝謝！", py: "Hē, xièxie!", en: "Yes, thank you!" },
        { sp: "宜文", hz: "不客氣。", py: "Bú kèqì.", en: "You're welcome." }
      ],
      questions: [
        { q: "友美愛喝什麼？", qpy: "Yǒuměi ài hē shénme?", en: "What does Yumi love to drink?", options: ["水", "珍珠奶茶", "茶"], answer: 1 },
        { q: "友美愛吃什麼？", qpy: "Yǒuměi ài chī shénme?", en: "What does Yumi love to eat?", options: ["水果", "奶茶", "珍珠"], answer: 0 },
        { q: "友美喜歡台灣嗎？", qpy: "Yǒuměi xǐhuān Táiwān ma?", en: "Does Yumi like Taiwan?", options: ["她很喜歡臺灣。", "她不喜歡臺灣。"], answer: 0 }
      ]
    }
  ],

  /* ---------------- Interactive conversations (role-play) ----------------
     Each learner turn lists `accept` patterns (regular expressions, matched
     after punctuation is removed and 台 is normalised to 臺). `model` is a
     sample answer used for the "show me" button and pronunciation scoring
     when the answer cannot be recognised. */
  conversations: [
    {
      id: "c1", title: "認識新同學 Meet the new classmate",
      partner: "友美", intro: "You meet 小林友美, the new classmate. Answer her questions.",
      turns: [
        { say: { hz: "你好！", py: "Nǐ hǎo!", en: "Hello!" },
          task: "Greet her back.",
          accept: ["^(你|妳)好"], model: { hz: "妳好！", py: "Nǐ hǎo!" } },
        { say: { hz: "請問你叫什麼名字？", py: "Qǐngwèn nǐ jiào shénme míngzi?", en: "May I ask your name?" },
          task: "Tell her your name (use 叫 or 姓…叫…).",
          accept: ["^我叫.+", "^我姓.+叫.+", "^我是.+"], model: { hz: "我叫王宜文。", py: "Wǒ jiào Wáng Yíwén." },
          feedbackHint: "Use 我叫 + your name, or 我姓 + surname，叫 + name." },
        { say: { hz: "你是哪國人？", py: "Nǐ shì nǎ guó rén?", en: "Which country are you from?" },
          task: "Say which country you are from.",
          accept: ["^我是.+人$", "^我是.+人"], model: { hz: "我是美國人。", py: "Wǒ shì Měiguó rén." },
          feedbackHint: "Pattern: 我是 + country + 人. Countries: 美國, 英國, 日本, 臺灣, 中國, 印尼…" },
        { say: { hz: "我是日本人。你喜歡臺灣嗎？", py: "Wǒ shì Rìběn rén. Nǐ xǐhuān Táiwān ma?", en: "I'm Japanese. Do you like Taiwan?" },
          task: "Answer: do you like Taiwan?",
          accept: ["喜歡臺灣", "^(很)?喜歡$", "不喜歡"], model: { hz: "我很喜歡臺灣。", py: "Wǒ hěn xǐhuān Táiwān." },
          feedbackHint: "Answer with the verb: 我(很)喜歡臺灣 / 我不喜歡臺灣." },
        { say: { hz: "你愛喝什麼？", py: "Nǐ ài hē shénme?", en: "What do you love to drink?" },
          task: "Say what you love to drink.",
          accept: ["(愛|喜歡)喝.+", "^(茶|水|奶茶|珍珠奶茶)$"], model: { hz: "我愛喝茶。", py: "Wǒ ài hē chá." },
          feedbackHint: "Pattern: 我愛喝 + drink (茶, 水, 奶茶, 珍珠奶茶)." },
        { say: { hz: "我愛喝珍珠奶茶。謝謝你！", py: "Wǒ ài hē zhēnzhū nǎichá. Xièxie nǐ!", en: "I love bubble tea. Thank you!" },
          task: "Reply to her thanks.",
          accept: ["不客氣"], model: { hz: "不客氣。", py: "Bú kèqì." } }
      ]
    },
    {
      id: "c2", title: "他是誰？ Who is he?",
      partner: "宜文", intro: "宜文 asks you about the boy over there. His card says: 李中明 · 印尼 · 喜歡喝茶.",
      card: { name: "李中明", country: "印尼 Indonesia", likes: "茶 tea" },
      turns: [
        { say: { hz: "他是誰？你知道嗎？", py: "Tā shì shéi? Nǐ zhīdào ma?", en: "Who is he? Do you know?" },
          task: "Tell her who he is.",
          accept: ["(他)?(是|叫)(李)?中明", "新同學"], model: { hz: "他是李中明。", py: "Tā shì Lǐ Zhōngmíng." } },
        { say: { hz: "他姓什麼？", py: "Tā xìng shénme?", en: "What is his surname?" },
          task: "Say his surname.",
          accept: ["姓李", "^李$"], model: { hz: "他姓李。", py: "Tā xìng Lǐ." },
          feedbackHint: "Use 姓 for a surname: 他姓李." },
        { say: { hz: "他是日本人嗎？", py: "Tā shì Rìběn rén ma?", en: "Is he Japanese?" },
          task: "Answer: he is NOT Japanese, he is Indonesian.",
          accept: ["不是.*印尼人", "^印尼人$", "是印尼人"], model: { hz: "他不是日本人，他是印尼人。", py: "Tā bú shì Rìběn rén, tā shì Yìnní rén." },
          feedbackHint: "Negate with 不是, then give the right country: 他不是日本人，他是印尼人." },
        { say: { hz: "他喜歡喝什麼？", py: "Tā xǐhuān hē shénme?", en: "What does he like to drink?" },
          task: "Say what he likes to drink (look at the card).",
          accept: ["喝茶", "^茶$"], model: { hz: "他喜歡喝茶。", py: "Tā xǐhuān hē chá." } },
        { say: { hz: "我是臺灣人，你呢？", py: "Wǒ shì Táiwān rén, nǐ ne?", en: "I'm Taiwanese. How about you?" },
          task: "Say which country YOU are from.",
          accept: ["^我是.+人"], model: { hz: "我是英國人。", py: "Wǒ shì Yīngguó rén." } }
      ]
    },
    {
      id: "c3", title: "你問我答 You ask the questions",
      partner: "中明", intro: "Now YOU ask 中明 questions. Use 嗎, 呢, 什麼, 哪.",
      turns: [
        { say: { hz: "你好！我是新同學。", py: "Nǐ hǎo! Wǒ shì xīn tóngxué.", en: "Hi! I'm a new classmate." },
          task: "Ask him his name.",
          accept: ["叫什麼(名字)?", "姓什麼"], model: { hz: "請問你叫什麼名字？", py: "Qǐngwèn nǐ jiào shénme míngzi?" },
          feedbackHint: "Question word 什麼: 你叫什麼名字？" },
        { say: { hz: "我姓李，叫李中明。", py: "Wǒ xìng Lǐ, jiào Lǐ Zhōngmíng.", en: "My surname is Li, I'm Li Zhongming." },
          task: "Ask which country he is from.",
          accept: ["哪(國|国)人", "是.+人嗎"], model: { hz: "你是哪國人？", py: "Nǐ shì nǎ guó rén?" },
          feedbackHint: "Use 哪國人: 你是哪國人？" },
        { say: { hz: "我是印尼人。你呢？", py: "Wǒ shì Yìnní rén. Nǐ ne?", en: "I'm Indonesian. And you?" },
          task: "Answer, then ask if he likes Taiwan (use 嗎).",
          accept: ["喜歡臺灣嗎"], model: { hz: "我是美國人。你喜歡臺灣嗎？", py: "Wǒ shì Měiguó rén. Nǐ xǐhuān Táiwān ma?" },
          feedbackHint: "Make a yes/no question with 嗎 at the end: 你喜歡臺灣嗎？" },
        { say: { hz: "我很喜歡臺灣。我愛吃水果，你呢？", py: "Wǒ hěn xǐhuān Táiwān. Wǒ ài chī shuǐguǒ, nǐ ne?", en: "I like Taiwan a lot. I love fruit — how about you?" },
          task: "Say what you love to eat or drink.",
          accept: ["(愛|喜歡)(吃|喝).+"], model: { hz: "我也愛吃水果。", py: "Wǒ yě ài chī shuǐguǒ." } },
        { say: { hz: "晚安！", py: "Wǎn'ān!", en: "Good night!" },
          task: "Say good night back.",
          accept: ["晚安"], model: { hz: "晚安！", py: "Wǎn'ān!" } }
      ]
    }
  ],

  /* ---------------- Live talk (hands-free, face-to-face) ----------------
     The partner speaks, the microphone opens automatically, and the partner
     reacts to what the learner said. Each step: `ask` (partner line), `hint`
     (example answer), `branches` tried in order:
       when  – regex tested on the normalised answer (她→他, 妳→你, 台→臺)
       slot  – optional list name: the first item found in the answer fills {X}
       reply – partner's reaction (null = go straight on)
     If a slot item is not in the list, the text captured by `capture`
     fills {X} instead (spoken by the browser voice). */
  slots: {
    countries: [
      ["美國", "Měiguó"], ["英國", "Yīngguó"], ["日本", "Rìběn"], ["臺灣", "Táiwān"], ["中國", "Zhōngguó"], ["印尼", "Yìnní"],
      ["法國", "Fǎguó"], ["德國", "Déguó"], ["韓國", "Hánguó"], ["越南", "Yuènán"], ["泰國", "Tàiguó"], ["加拿大", "Jiānádà"],
      ["澳洲", "Àozhōu"], ["西班牙", "Xībānyá"], ["墨西哥", "Mòxīgē"], ["印度", "Yìndù"], ["菲律賓", "Fēilǜbīn"], ["巴西", "Bāxī"],
      ["義大利", "Yìdàlì"], ["俄國", "Éguó"], ["馬來西亞", "Mǎláixīyà"], ["新加坡", "Xīnjiāpō"], ["荷蘭", "Hélán"],
      ["宏都拉斯", "Hóngdūlāsī"], ["瓜地馬拉", "Guādìmǎlā"], ["巴拉圭", "Bālāguī"], ["貝里斯", "Bèilǐsī"], ["海地", "Hǎidì"],
      ["史瓦帝尼", "Shǐwǎdìní"], ["蒙古", "Ménggǔ"]
    ],
    drinks: [["珍珠奶茶", "zhēnzhū nǎichá"], ["奶茶", "nǎichá"], ["茶", "chá"], ["水", "shuǐ"], ["咖啡", "kāfēi"], ["果汁", "guǒzhī"], ["可樂", "kělè"], ["牛奶", "niúnǎi"]],
    foods: [["水果", "shuǐguǒ"], ["牛肉麵", "niúròumiàn"], ["滷肉飯", "lǔròufàn"], ["小籠包", "xiǎolóngbāo"], ["臭豆腐", "chòudòufu"], ["蛋糕", "dàngāo"],
      ["巧克力", "qiǎokèlì"], ["雞肉", "jīròu"], ["牛肉", "niúròu"], ["魚", "yú"], ["麵", "miàn"], ["飯", "fàn"]]
  },

  live: [
    {
      id: "live-youmei", partner: "友美", title: "跟友美聊天 Chat with Yumi",
      intro: "Yumi is the new classmate. She'll talk to you — just answer out loud. The microphone opens by itself after she speaks.",
      steps: [
        { ask: { hz: "你好！", py: "Nǐ hǎo!", en: "Hello!" }, task: "Greet her.", hint: { hz: "你好！", py: "Nǐ hǎo!" },
          branches: [{ when: "你好|早安|午安|晚安|大家好", reply: null }] },
        { ask: { hz: "我是小林友美。請問你叫什麼名字？", py: "Wǒ shì Xiǎolín Yǒuměi. Qǐngwèn nǐ jiào shénme míngzi?", en: "I'm Kobayashi Yumi. May I ask your name?" },
          task: "Tell her your name.", hint: { hz: "我叫王宜文。", py: "Wǒ jiào Wáng Yíwén." },
          branches: [{ when: "叫.+|姓.+|我是.+", reply: { hz: "你的名字很漂亮！", py: "Nǐ de míngzi hěn piàoliàng!", en: "Your name is very pretty!" } }] },
        { ask: { hz: "我是日本人。你是哪國人？", py: "Wǒ shì Rìběn rén. Nǐ shì nǎ guó rén?", en: "I'm Japanese. Which country are you from?" },
          task: "Say which country you're from.", hint: { hz: "我是美國人。", py: "Wǒ shì Měiguó rén." },
          branches: [
            { when: "日本", reply: { hz: "你也是日本人！", py: "Nǐ yě shì Rìběn rén!", en: "You're Japanese too!" } },
            { when: "是.+人|人$", slot: "countries", capture: "是(.+?)人", reply: { hz: "喔，你是{X}人。", py: "Ò, nǐ shì {X} rén.", en: "Oh, you're from {X}." } }] },
        { ask: { hz: "你喜歡臺灣嗎？", py: "Nǐ xǐhuān Táiwān ma?", en: "Do you like Taiwan?" },
          task: "Say if you like Taiwan.", hint: { hz: "我很喜歡臺灣。", py: "Wǒ hěn xǐhuān Táiwān." },
          branches: [
            { when: "不喜歡", reply: { hz: "喔，你不喜歡臺灣。我很喜歡臺灣！", py: "Ò, nǐ bù xǐhuān Táiwān. Wǒ hěn xǐhuān Táiwān!", en: "Oh, you don't like Taiwan. I like Taiwan a lot!" } },
            { when: "喜歡", reply: { hz: "我也很喜歡臺灣！", py: "Wǒ yě hěn xǐhuān Táiwān!", en: "I like Taiwan a lot too!" } }] },
        { ask: { hz: "你愛喝什麼？", py: "Nǐ ài hē shénme?", en: "What do you love to drink?" },
          task: "Say what you love to drink.", hint: { hz: "我愛喝茶。", py: "Wǒ ài hē chá." },
          branches: [
            { when: "珍珠奶茶", reply: { hz: "我也愛喝珍珠奶茶！", py: "Wǒ yě ài hē zhēnzhū nǎichá!", en: "I love bubble tea too!" } },
            { when: "喝.+|茶|水|咖啡|果汁|可樂|牛奶", slot: "drinks", capture: "喝(.+)", reply: { hz: "喔，你愛喝{X}。我愛喝珍珠奶茶！", py: "Ò, nǐ ài hē {X}. Wǒ ài hē zhēnzhū nǎichá!", en: "Oh, you love {X}. I love bubble tea!" } }] },
        { ask: { hz: "你愛吃什麼？", py: "Nǐ ài chī shénme?", en: "What do you love to eat?" },
          task: "Say what you love to eat.", hint: { hz: "我愛吃水果。", py: "Wǒ ài chī shuǐguǒ." },
          branches: [
            { when: "水果", reply: { hz: "我也愛吃水果！", py: "Wǒ yě ài chī shuǐguǒ!", en: "I love fruit too!" } },
            { when: "吃.+|麵|飯|肉|魚|豆腐|包|蛋糕|巧克力", slot: "foods", capture: "吃(.+)", reply: { hz: "喔，你愛吃{X}。", py: "Ò, nǐ ài chī {X}.", en: "Oh, you love {X}." } }] },
        { ask: { hz: "謝謝你！", py: "Xièxie nǐ!", en: "Thank you!" },
          task: "Reply to her thanks.", hint: { hz: "不客氣。", py: "Bú kèqì." },
          branches: [{ when: "不客氣|謝謝", reply: null }] },
        { ask: { hz: "晚安！", py: "Wǎn'ān!", en: "Good night!" },
          task: "Say good night.", hint: { hz: "晚安！", py: "Wǎn'ān!" },
          branches: [{ when: "晚安|再見|拜拜", reply: null }] }
      ]
    },
    {
      id: "live-zhongming", partner: "中明", title: "跟中明聊新同學 Talk with Zhongming",
      intro: "Zhongming wants to know about the new classmate in the photo. Her card: 小林友美 · 日本.",
      card: { face: "youmei", name: "小林友美", country: "日本 Japan" },
      steps: [
        { ask: { hz: "你好！我是李中明。你知道她是誰嗎？", py: "Nǐ hǎo! Wǒ shì Lǐ Zhōngmíng. Nǐ zhīdào tā shì shéi ma?", en: "Hi! I'm Li Zhongming. Do you know who she is?" },
          task: "Tell him who she is (look at the photo card).", hint: { hz: "她是新同學，她叫小林友美。", py: "Tā shì xīn tóngxué, tā jiào Xiǎolín Yǒuměi." },
          branches: [
            { when: "新同學|友美|小林", reply: { hz: "很好！她是新同學，她叫小林友美。", py: "Hěn hǎo! Tā shì xīn tóngxué, tā jiào Xiǎolín Yǒuměi.", en: "Great! She's the new classmate, Kobayashi Yumi." } },
            { when: "不知道", reply: { hz: "她是新同學，她叫小林友美。", py: "Tā shì xīn tóngxué, tā jiào Xiǎolín Yǒuměi.", en: "She's the new classmate. Her name is Kobayashi Yumi." } }] },
        { ask: { hz: "她是哪國人？", py: "Tā shì nǎ guó rén?", en: "Which country is she from?" },
          task: "Say her country.", hint: { hz: "她是日本人。", py: "Tā shì Rìběn rén." },
          branches: [
            { when: "日本", reply: { hz: "很好！她是日本人。", py: "Hěn hǎo! Tā shì Rìběn rén.", en: "Right! She's Japanese." } },
            { when: "是.+人|人$|國", slot: "countries", capture: "是(.+?)人", reply: { hz: "她不是{X}人，她是日本人。", py: "Tā bú shì {X} rén, tā shì Rìběn rén.", en: "She's not from {X}; she's Japanese." } },
            { when: "不知道", reply: { hz: "她是日本人。", py: "Tā shì Rìběn rén.", en: "She's Japanese." } }] },
        { ask: { hz: "她可愛嗎？", py: "Tā kěài ma?", en: "Is she cute?" },
          task: "Answer with 很 + state verb.", hint: { hz: "她很可愛。", py: "Tā hěn kěài." },
          branches: [
            { when: "不可愛|不漂亮", reply: { hz: "她不可愛嗎？我覺得她很可愛！", py: "Tā bù kěài ma? Wǒ juéde tā hěn kěài!", en: "She's not cute? I think she's very cute!" } },
            { when: "可愛|漂亮", reply: { hz: "對，她很可愛，也很漂亮！", py: "Duì, tā hěn kěài, yě hěn piàoliàng!", en: "Yes, she's cute and very pretty too!" } }] },
        { ask: { hz: "我是印尼人，你呢？", py: "Wǒ shì Yìnní rén, nǐ ne?", en: "I'm Indonesian. How about you?" },
          task: "Say which country you're from.", hint: { hz: "我是英國人。", py: "Wǒ shì Yīngguó rén." },
          branches: [
            { when: "印尼", reply: { hz: "你也是印尼人！", py: "Nǐ yě shì Yìnní rén!", en: "You're Indonesian too!" } },
            { when: "是.+人|人$", slot: "countries", capture: "是(.+?)人", reply: { hz: "喔，你是{X}人。", py: "Ò, nǐ shì {X} rén.", en: "Oh, you're from {X}." } }] },
        { ask: { hz: "你喜歡喝茶嗎？", py: "Nǐ xǐhuān hē chá ma?", en: "Do you like drinking tea?" },
          task: "Say if you like tea.", hint: { hz: "我很喜歡喝茶。", py: "Wǒ hěn xǐhuān hē chá." },
          branches: [
            { when: "不喜歡|不喝|不愛", reply: { hz: "喔，你不喜歡喝茶。我很喜歡！", py: "Ò, nǐ bù xǐhuān hē chá. Wǒ hěn xǐhuān!", en: "Oh, you don't like tea. I love it!" } },
            { when: "喜歡|愛|喝", reply: { hz: "我也喜歡喝茶！", py: "Wǒ yě xǐhuān hē chá!", en: "I like tea too!" } }] },
        { ask: { hz: "謝謝你！晚安！", py: "Xièxie nǐ! Wǎn'ān!", en: "Thanks! Good night!" },
          task: "Say goodbye.", hint: { hz: "不客氣，晚安！", py: "Bú kèqì, wǎn'ān!" },
          branches: [{ when: "晚安|不客氣|再見|拜拜", reply: null }] }
      ]
    }
  ]
});
