/*
 * Course catalog. Each lesson listed with a `file` is loaded on demand.
 * Lesson 1 is hand-written; lessons 0 and 2–16 are generated from the official slides by
 * tools/build-lesson.js (see README "Content pipeline").
 */
MC.catalog = {
  series: "時代華語 Modern Chinese",
  books: [
    {
      book: 1, title: "第一冊 Book 1",
      lessons: [
        { id: "b1l0", lesson: 0, title: "中文基礎 Chinese Basics", file: "data/book1/lesson0.js" },
        { id: "b1l1", lesson: 1, title: "新同學 New Classmates", file: "data/book1/lesson1.js" },
        { id: "b1l2", lesson: 2, title: "你幾點去學校？ What Time Do You Go to School?", file: "data/book1/lesson2.js" },
        { id: "b1l3", lesson: 3, title: "買生日禮物 Buying a Birthday Present", file: "data/book1/lesson3.js" },
        { id: "b1l4", lesson: 4, title: "你要咖啡還是茶？ Would You Like Coffee or Tea?", file: "data/book1/lesson4.js" },
        { id: "b1l5", lesson: 5, title: "我的錢包在哪裡？ Where Is My Wallet?", file: "data/book1/lesson5.js" },
        { id: "b1l6", lesson: 6, title: "週末去打網球吧！ Let's Play Tennis This Weekend!", file: "data/book1/lesson6.js" },
        { id: "b1l7", lesson: 7, title: "怎麼到飯店去？ How Do I Get to the Hotel?", file: "data/book1/lesson7.js" },
        { id: "b1l8", lesson: 8, title: "這條裙子真好看 This Skirt Looks Great", file: "data/book1/lesson8.js" },
        { id: "b1l9", lesson: 9, title: "我的中文課 My Chinese Class", file: "data/book1/lesson9.js" },
        { id: "b1l10", lesson: 10, title: "最近感冒的人很多 Lots of People Have Colds Lately", file: "data/book1/lesson10.js" },
        { id: "b1l11", lesson: 11, title: "你們是怎麼認識的？ How Did You Meet?", file: "data/book1/lesson11.js" },
        { id: "b1l12", lesson: 12, title: "你想做什麼工作？ What Kind of Job Do You Want?", file: "data/book1/lesson12.js" },
        { id: "b1l13", lesson: 13, title: "用手機上網 Going Online with a Phone", file: "data/book1/lesson13.js" },
        { id: "b1l14", lesson: 14, title: "跨年活動 New Year's Eve Activities", file: "data/book1/lesson14.js" },
        { id: "b1l15", lesson: 15, title: "十二生肖 The Twelve Zodiac Animals", file: "data/book1/lesson15.js" },
        { id: "b1l16", lesson: 16, title: "在台灣旅行 Traveling in Taiwan", file: "data/book1/lesson16.js" }
      ]
    }
  ]
};
