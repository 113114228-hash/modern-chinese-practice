# Book 1 – Lesson 1 「新同學」: material analysis

Phase 1, steps 1–2: access the textbook materials and organize the lesson content.

## 1. Sources examined

| Source | What it contains | Used |
|---|---|---|
| Official site: `sites.google.com/clc.tku.edu.tw/modernchinese-official/第一冊/b1-l1` | Resource hub only. No lesson text on the page itself | Navigation and links |
| 教學簡報 `時代華語簡報_B1L1.pptx` (Google Drive) | All 生詞 with pinyin, part of speech, English and example sentences; 5 grammar points with patterns and examples; 語法練習 drills; 課文討論 questions | **Main source.** Everything in `data/book1/lesson1.js` marked `src: "textbook"` |
| 短文速讀 slides + video, 學習單 1–2 (PDF/Word), 字卡 L1.pdf, 認讀字習寫 PDF | Listed on the page as Drive file names, with no public links | Not yet read |
| Quizlet "B1-L1 填空", 3× Kahoot (課文文意問題 ×2, 詞彙語法題) | External quiz sets | Not copied. The platform has its own games |
| 音檔 page (site top level) | Official audio recordings | **Not yet integrated.** See "Next steps" |

**Not available:** the 課文 (main dialogue/text) itself. The slides contain only discussion questions about it. The three listening dialogues on the platform were therefore *written for practice* using only Lesson 1 vocabulary and characters. They are labelled "practice" in the UI and `src: "added"` in the data, and should be replaced with the official 課文 when it is available.

## 2. Lesson content inventory

* **Characters:** 小林友美 (new classmate, Japan) · 李中明 (Indonesia) · 王宜文 (Taiwan)
* **Vocabulary:** 44 items in three parts (as ordered in the slides)
  * Part 1 (19): 新 同學 她 誰 叫 姓 很 可愛 哪 國 妳 知道 嗎 日本 臺灣 中國 美國 英國 漂亮
  * Part 2 (9): 什麼 名字 姓名 呢 印尼 喜歡 你好 好 請問
  * Part 3 (16): 大家 朋友 愛 吃 水果 水 喝 茶 謝謝 不客氣 珍珠奶茶 奶茶 自我介紹 早安 午安 晚安
* **Supplementary words** from grammar examples (not new in L1): 我 你 他 是 不 人 我們 先生 太太 小姐 忙 累 學生 爸爸 媽媽 + names
* **Grammar:**
  1. Sentences with 叫 / 姓 / 是 (N + (Neg) V + N)
  2. 很 / 不 + state verb (Vs), with no 是
  3. Yes/no questions with 嗎
  4. Abbreviated questions with 呢
  5. Subject–Verb–Object
* **Drills:** 12 fill-in-the-blank items (from 語法練習), 10 sentence-ordering items
* **Discussion questions:** 11 (verbatim from the slides)

Of the 44 example sentences, 34 come from the slides (自我介紹 reuses the 大家 example). The other 10 (中國, 英國, 朋友, 水, 你好, 珍珠奶茶, 奶茶, 早安, 午安, 晚安) were written with lesson vocabulary because the slides give no example for those words.

## 3. Requirements → implementation (Phase 1 status)

| Requirement | Status | Where |
|---|---|---|
| Vocabulary: characters, pinyin, English | ✅ | `js/modules/vocab.js` |
| Audio for every word | ✅ Native **Taiwan** Mandarin recordings (Microsoft zh-TW neural voices, one voice per character). 27 lines of 中明's male voice are still missing (service failure) and use the browser voice for now | `audio/b1l1/`, `js/core/tts.js` |
| Example sentences | ✅ 44/44 | data file |
| Vocabulary exercises / memory games | ✅ Flashcards with review, memory match, listen & pick | vocab, games |
| Audio for vocabulary, sentences, dialogues; repeat listening | ✅ Normal + slow, per line or whole dialogue, two voices | listening |
| Listening quizzes (word, character, meaning, tone) | ✅ 4 quiz types + dialogue comprehension | listening |
| Microphone recording | ✅ Raw PCM capture with auto-stop | `js/core/mic.js` |
| Evaluate 聲母 / 韻母 | ✅ via speech recognition → pinyin → syllable alignment (see limitations) | `js/core/evaluator.js` |
| Evaluate 聲調 | ✅ acoustic: YIN pitch tracking + contour rules + neural model trained on native Taiwan speech; speaker-normalised, tone sandhi aware; compared with the native recording | `js/core/pitch.js`, `data/tone-model.js` |
| Immediate feedback (which sound/tone, how to fix) | ✅ per-syllable table, pitch chart, articulation tips | `js/ui.js` |
| Interactive conversations (listen, speak, feedback) | ✅ 3 role-play scenarios; content check + pronunciation | conversation |
| Direct person-to-person conversation | ✅ 📞 Live talk: hands-free call with a talking photo face, the mic opens automatically, the partner reacts to what you said (e.g. your country, drink), pronunciation scored in the background | `js/modules/live.js`, `js/avatar.js` |
| Games: pronounce characters, match, listen→character, fill-in, ordering, dialogue Q&A, speaking challenge | ✅ all 7 | games |
| Free / open-source, no paid APIs | ✅ No build step, no server code, no keys | — |
| Responsive (desktop + mobile) | ✅ Bottom navigation on phones | `css/style.css` |
| Easy to add lessons | ✅ One data file + one catalog line | `data/` |

## 4. Known limitations (input for Phase 2)

1. **Speech recognition** (initials/finals) uses the browser's free recogniser. It needs Chrome, Edge or Safari plus an internet connection, and it is biased toward real words. A slightly wrong consonant may still be "corrected" to the right character, so 聲母/韻母 errors are *under*-reported. Firefox has no recogniser, so only tones are checked there.
2. **Tone classifier.** It passes 28/28 synthetic careful-speech tests. It was then validated on the native Taiwan recordings (`tests/voice.test.js`).
   * The textbook-contour rules alone agreed with only ~44–51% of native tones, because natural speech is fast and connected.
   * A tone model trained on the native recordings now accepts ~70% of correct tones on a native voice it never heard, with ~26% of wrong tones accepted. Rules only: 44% and 18%.
   * It has still **not been validated on real learner recordings**, which is the main remaining test. Expected weak spots are whispery or creaky voices, very fast speech, and syllables run together.
3. **High vs. low** for single-syllable words depends on the stored voice profile. It becomes reliable after the learner has recorded a few multi-syllable items.
4. **Neutral tone** syllables (嗎, 呢, 謝謝's 2nd syllable) are not scored.
5. **Model audio** is neural text-to-speech in native Taiwan voices, not recordings of teachers. The voice test checks that every voice is zh-TW and that Taiwan-specific forms are used (喜歡 xǐhuān with a full 1st tone).
6. **Dialogues** are not the official 課文 (see §1).

## 5. Next steps

* Obtain the official 課文 text and the 音檔 recordings, and set `audio:` paths in the data file. Check usage rights with 淡江大學華語中心 first.
* Re-run `tools/generate_audio.py` when Microsoft's YunJhe voice works again (27 missing lines).
* Phase 2 testing with real students: collect a small set of recordings with teacher ratings and add them to `tools/train-tones.js` to retrain the tone model on real learner speech.
* Optional upgrade for 聲母/韻母: run an open-source phoneme recognition model in the browser (e.g. a wav2vec2 Mandarin pinyin/phoneme CTC model via Transformers.js / ONNX). This would detect segment errors without the recogniser's autocorrection. It costs a download of roughly 100 MB per device.

## Book 1, lessons 0 and 2–16 (added 2026-12-23)

The rest of Book 1 was generated from the official slide decks with the content pipeline described in the README (`tools/extract-pptx.py` → `tools/parse-deck.js` → `tools/build-lesson.js`, with hand-written translations and model answers in `tools/lesson-extra/`).

What each generated lesson has:

| | Source |
|---|---|
| Vocabulary, pinyin, part of speech, English, example sentences | slides |
| Grammar points, explanations, patterns, examples (with A/B speakers) | slides |
| Discussion questions | slides (課文 comprehension questions) |
| English translations of sentences and questions | written for the platform |
| Practice dialogues | slide A/B examples grouped into short dialogues (or question → model-answer pairs) |
| 聊一聊 conversation and live talk | the lesson's 你…？ questions with model answers (textbook answers where the slides give one) |

Known limits:

* The 課文 itself is not in the public slides, so, as in Lesson 1, the dialogues are practice dialogues, not the textbook's.
* About 1–15 example sentences per lesson were dropped because their pinyin on the slide could not be matched to the characters.
* 第0課 (pronunciation basics) has only its 14 words, so it shows vocabulary, listening quizzes, pronunciation practice and games; no grammar, conversation or live talk.
* In the live talk of lessons 0 and 2–16 the partner answers by echoing what you said (「喔，…」) rather than with written branches as in Lesson 1, so those replies use the browser's voice.
