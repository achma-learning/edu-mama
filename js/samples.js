/* Deux leçons d'exemple, écrites pour Edu-Mama. */
(function (root) {
  'use strict';
  const EM = (root.EM = root.EM || {});
  const S = (phase, minutes, title, body, more) => EM.model.newSlide(phase, Object.assign({ minutes, title, body }, more));

  function build(pos, level) {
    const at = { period: pos.period, week: pos.week, day: pos.day, level };
    return [
      EM.model.newLesson(Object.assign({
        title: 'Le pluriel des noms : -s ou -x ?', lang: 'fr', subject: 'fr',
        objective: 'Écrire au pluriel un nom terminé par -eau, -au ou -eu, et un nom régulier.',
        materials: 'Ardoises, craies, cahiers',
        slides: [
          S('open', 5, 'La marque du pluriel', 'Un cahier, deux **cahiers**.\nQuelle lettre ai-je ajoutée ?', { answer: 'La lettre **s** : c’est la marque du pluriel.', notes: 'Faire répondre sur l’ardoise. Interroger trois élèves au hasard.' }),
          S('model', 5, 'Je regarde la fin du mot', '- un livre → des livre**s**\n- un gâteau → des gâteau**x**\n- un cheveu → des cheveu**x**', { notes: 'Penser à voix haute : « Je lis le mot. Je regarde les dernières lettres. Je vois -eau, donc j’ajoute x. »' }),
          S('model', 5, 'Ma règle', 'Le mot finit par **-eau**, **-au** ou **-eu** ?\n- Oui : j’ajoute **x**.\n- Non : j’ajoute **s**.', { notes: 'Il existe des exceptions (un pneu, des pneus). Ne pas les donner aujourd’hui.' }),
          S('guided', 7, 'Quelle lettre ajouter ?', 'Mettons au pluriel :\n- un bateau\n- une table\n- un jeu', { answer: 'des bateau**x**, des table**s**, des jeu**x**', notes: 'Un élève explique à chaque fois la fin du mot avant d’écrire.' }),
          S('guided', 5, 'Sur l’ardoise', 'un chapeau → des …', { answer: 'des chapeau**x**', check: true, notes: 'Lever les ardoises au signal. Compter les réussites.' }),
          S('solo', 10, 'Sur le cahier', '1. un oiseau → des …\n2. un stylo → des …\n3. un neveu → des …\n4. une porte → des …', { answer: 'oiseau**x**, stylo**s**, neveu**x**, porte**s**', check: true }),
          S('close', 5, 'La règle', 'Quand le mot finit par -eau, -au ou -eu, j’ajoute **x**.\nSinon, j’ajoute **s**.', { notes: 'Faire dire la règle par deux élèves avec leurs mots.' })
        ]
      }, at)),
      EM.model.newLesson(Object.assign({
        title: 'الجمع بالاحتفاظ: عددان من رقمين', lang: 'ar', subject: 'math',
        objective: 'إنجاز عملية جمع عمودية بالاحتفاظ لعددين من رقمين.',
        materials: 'الألواح، الدفاتر، قطع العشرات والوحدات',
        slides: [
          S('open', 5, 'العشرات والوحدات', '7 + 5 = ؟\nكم عشرة وكم وحدة في الجواب؟', { answer: '12: **عشرة** واحدة و**وحدتان**', notes: 'الجواب على الألواح. التذكير بأن 10 وحدات تساوي عشرة واحدة.' }),
          S('model', 10, '27 + 15', '- أجمع الوحدات: 7 + 5 = 12\n- أكتب **2** وأحتفظ بـ **1**\n- أجمع العشرات: 1 + 2 + 1 = 4', { answer: '27 + 15 = **42**', notes: 'التفكير بصوت مرتفع، مع وضع الاحتفاظ فوق رقم العشرات.' }),
          S('guided', 8, '38 + 24', '- بماذا نبدأ؟\n- ماذا نكتب؟ وبماذا نحتفظ؟', { answer: '8 + 4 = 12، ثم 1 + 3 + 2 = 6، إذن **62**' }),
          S('guided', 7, 'على اللوحة: 46 + 37', 'أنجز العملية ثم ارفع لوحتك.', { answer: '**83**', check: true, notes: 'الخطأ المتوقع: 73 عند نسيان الاحتفاظ.' }),
          S('solo', 10, 'على الدفتر', '- 29 + 16\n- 54 + 28\n- 67 + 25', { answer: '45 ، 82 ، 92', check: true }),
          S('close', 5, 'القاعدة', 'عندما يكون مجموع الوحدات **10 أو أكثر**، نكتب الوحدات ونحتفظ بالعشرة.')
        ]
      }, at))
    ];
  }
  EM.samples = { build };
})(typeof self !== 'undefined' ? self : globalThis);
