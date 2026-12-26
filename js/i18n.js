/* Textes de l'interface. Chaque clé existe dans les deux langues (vérifié par les tests). */
(function (root) {
  'use strict';
  const EM = (root.EM = root.EM || {});
  const fr = {
    navToday: "Aujourd'hui", navLessons: 'Mes leçons', navJournal: 'Cahier journal', navSettings: 'Réglages',
    period: 'Période', week: 'Semaine', day: 'Jour', level: 'Niveau', subject: 'Matière', minutes: 'min',
    posShort: 'P{period} · S{week} · J{day}', posLong: 'Période {period} · Semaine {week} · Jour {day}',
    prevDay: 'Jour de classe précédent', nextDay: 'Jour de classe suivant', goToday: "Revenir à aujourd'hui",
    sunday: 'Dimanche', vacation: 'Vacances scolaires', holiday: 'Jour férié', outside: 'Hors calendrier scolaire',
    holidayLost: 'férié', nextClass: 'Prochaine classe : {date}', goNextClass: 'Aller au {date}', noNextClass: "Aucun jour de classe à venir dans le calendrier.",
    estimated: 'date estimée, à confirmer',
    emptyDay: 'Aucune leçon préparée pour ce jour en {level}.', prepare: 'Préparer une leçon', loadSamples: 'Charger deux leçons d’exemple',
    samplesLoaded: 'Leçons d’exemple ajoutées à la date affichée.', addLesson: 'Ajouter une leçon',
    teach: 'Faire classe', edit: 'Modifier', done: 'Faite',
    newLesson: 'Nouvelle leçon', importFile: 'Importer', search: 'Chercher un titre ou un objectif', all: 'Tous', allF: 'Toutes',
    noLessons: 'Vous n’avez pas encore de leçon.', noMatch: 'Aucune leçon ne correspond à ces filtres.', clearFilters: 'Effacer les filtres',
    duplicate: 'Dupliquer', exportOne: 'Partager (fichier)', remove: 'Supprimer', copySuffix: '(copie)', untitled: 'Leçon sans titre',
    confirmRemove: 'Supprimer « {title} » ? Le cahier journal garde la trace des séances déjà faites.', cancel: 'Annuler', removed: 'Leçon supprimée.', slideRemoved: 'Diapositive supprimée.',
    importHint: 'Fichier de leçon Edu-Mama (.json) ou PowerPoint (.pptx)',
    importedLessons: 'Leçons importées : {n}.', importedPptx: '{n} diapositives importées : textes, notes et premières images. La mise en page n’est pas reprise. Classez-les par phase.',
    errNotJson: 'Ce fichier n’est pas lisible.', errNotEduMama: 'Ce fichier ne vient pas d’Edu-Mama.', errTooNew: 'Ce fichier vient d’une version plus récente. Mettez l’application à jour.',
    errPptx: 'Ce fichier PowerPoint n’a pas pu être lu. Enregistrez-le au format .pptx puis réessayez.', errImage: 'Cette image n’a pas pu être lue.', errSave: 'Enregistrement impossible : espace de stockage plein ou bloqué. Exportez une sauvegarde.',
    noStorage: 'Ce navigateur bloque le stockage : votre travail sera perdu à la fermeture. Exportez une sauvegarde avant de quitter.',
    title: 'Titre', lessonLang: 'Langue de la leçon', french: 'Français', arabic: 'Arabe', objective: 'Objectif', objectiveHint: 'À la fin, l’élève sera capable de…',
    materials: 'Matériel', threshold: 'Seuil de réussite (%)', saved: 'Enregistré', saving: 'Enregistrement…', back: 'Retour',
    lessonSheet: 'Fiche de la leçon', slides: 'Diapositives', addSlide: 'Ajouter', addSlideTo: 'Ajouter une diapositive : {phase}', slideN: 'Diapositive {n}', noSlideTitle: 'Sans titre',
    slideTitle: 'Titre affiché', slideBody: 'Texte affiché', slideBodyHint: 'Une idée par ligne. « - » pour une liste, **mot** pour mettre en valeur.',
    slideAnswer: 'Réponse cachée', slideAnswerHint: 'Les élèves la voient quand vous la révélez.', slideNotes: 'Notes pour vous', slideNotesHint: 'Jamais projetées.',
    slideMinutes: 'Durée (min)', slidePhase: 'Phase', slideCheck: 'Vérifier la compréhension ici', slideCheckHint: 'En classe, vous compterez les réussites sur cette diapositive.',
    slideImage: 'Image', chooseImage: 'Choisir une image', replaceImage: 'Remplacer', removeImage: 'Retirer', manyImages: 'Une image par diapositive',
    moveUp: 'Monter', moveDown: 'Descendre', preview: 'Aperçu', totalTime: '{n} min prévues', noSlides: 'Ajoutez une diapositive pour commencer.',
    phase_open: 'Ouverture', phase_model: 'Modelage', phase_guided: 'Pratique guidée', phase_solo: 'Pratique autonome', phase_close: 'Clôture',
    say_open: 'On se rappelle', say_model: 'Je fais', say_guided: 'Nous faisons', say_solo: 'Tu fais', say_close: 'On retient',
    s_fr: 'Français', s_ar: 'Arabe', s_math: 'Mathématiques', s_sci: 'Activité scientifique', s_islam: 'Éducation islamique', s_social: 'Sciences sociales', s_amazigh: 'Amazighe', s_art: 'Éducation artistique', s_sport: 'Éducation physique',
    openProjector: 'Ouvrir la fenêtre élèves', projectorOn: 'Fenêtre élèves ouverte', popupBlocked: 'Le navigateur a bloqué la fenêtre. Autorisez les fenêtres pour cette page, ou projetez sur cet écran.',
    projectHere: 'Projeter sur cet écran', projectorWait: 'En attente de la leçon…', projectorDrag: 'Glissez cette fenêtre sur le vidéoprojecteur, puis cliquez pour passer en plein écran.',
    prev: 'Précédente', next: 'Suivante', reveal: 'Montrer la réponse', hideAnswer: 'Cacher la réponse', black: 'Écran noir', unblack: 'Rallumer', upNext: 'Ensuite', lastSlide: 'Dernière diapositive',
    notes: 'Notes', noNotes: 'Pas de note pour cette diapositive.', elapsed: 'Temps écoulé', phaseTime: '{phase} : {spent} sur {planned} min',
    pickPupil: 'Interroger au hasard', pupilN: 'Élève n° {n}', pickedOf: '{n} sur {total} interrogés',
    check: 'Combien ont réussi ?', checkOf: 'sur {total}', saveCheck: 'Valider',
    advise_advance: 'Seuil atteint : passez à la suite.', advise_guided: 'Pas encore : refaites un exemple ensemble.', advise_model: 'Moins de la moitié : reprenez le modelage.',
    goBackTo: 'Revenir : {phase}', finish: 'Terminer la séance', finishTitle: 'Séance terminée', finishText: 'Elle sera ajoutée au cahier journal du {date}.', remark: 'Remarque', remarkHint: 'Difficultés, élèves à soutenir, suite à donner…', saveToJournal: 'Ajouter au cahier journal',
    leaveQuestion: 'Quitter sans enregistrer la séance ?', leave: 'Quitter', stay: 'Rester', keysHint: 'Clavier ou télécommande : flèches pour avancer et reculer, B pour l’écran noir, Échap pour sortir du plein écran.',
    journalDay: 'Jour', journalWeek: 'Semaine', print: 'Imprimer', teacher: 'Enseignant(e)', school: 'École', className: 'Classe', date: 'Date',
    colSubject: 'Matière', colContent: 'Leçon et objectif', colSteps: 'Déroulement', colResult: 'Bilan', journalEmpty: 'Rien de prévu ni de fait ce jour-là.', didMinutes: 'Faite en {n} min', planned: 'Prévue',
    checkResult: '{pct} % de réussite ({ok}/{total})', visa: 'Visa', wholeWeekEmpty: 'Rien de prévu ni de fait cette semaine.',
    settingsProfile: 'Votre classe', name: 'Nom', classSize: 'Nombre d’élèves', settingsApp: 'Application', uiLang: 'Langue de l’interface', theme: 'Apparence', themeAuto: 'Comme l’appareil', themeLight: 'Claire', themeDark: 'Sombre',
    settingsCalendar: 'Calendrier scolaire {year}', calendarNote: 'Vacances relevées dans la presse d’après la note ministérielle 047.26. Vérifiez-les avec votre direction ; tout est modifiable.',
    periodStart: 'Début', weeks: 'Semaines', vacations: 'Vacances', from: 'Du', to: 'au', holidays: 'Jours fériés', addRow: 'Ajouter', shiftOnHoliday: 'Reporter la séance quand un jour est férié', shiftHint: 'Sinon la séance est perdue et la semaine reste calée sur le lundi.',
    recal: 'Ma classe est en avance ou en retard', recalHint: 'Indiquez où vous en êtes ; la suite de la période se recale.', recalGo: 'Recaler', recalNone: 'Aucun recalage.', recalBad: 'Choisissez un jour de classe de cette période.', recalDone: 'Calendrier recalé à partir du {date}.',
    resetCalendar: 'Remettre le calendrier d’origine', calendarReset: 'Calendrier d’origine rétabli.', calBad: 'Calendrier non enregistré : vérifiez les dates en rouge.',
    settingsData: 'Vos données', dataNote: 'Tout reste sur cet appareil. Rien n’est envoyé. Faites une sauvegarde de temps en temps : vider le navigateur efface les leçons.',
    backup: 'Exporter une sauvegarde', restore: 'Restaurer une sauvegarde', restoreConfirm: 'Remplacer toutes vos leçons, séances et réglages par ceux du fichier (leçons : {n}) ?', restoreGo: 'Tout remplacer', restored: 'Sauvegarde restaurée.',
    offlineReady: 'Prête à fonctionner sans connexion.', close: 'Fermer', updateReady: 'Nouvelle version disponible.', reload: 'Recharger'
  };
  const ar = {
    navToday: 'اليوم', navLessons: 'دروسي', navJournal: 'المذكرة اليومية', navSettings: 'الإعدادات',
    period: 'المرحلة', week: 'الأسبوع', day: 'اليوم', level: 'المستوى', subject: 'المادة', minutes: 'د',
    posShort: 'م{period} · أ{week} · ي{day}', posLong: 'المرحلة {period} · الأسبوع {week} · اليوم {day}',
    prevDay: 'يوم الدراسة السابق', nextDay: 'يوم الدراسة الموالي', goToday: 'العودة إلى اليوم',
    sunday: 'الأحد', vacation: 'عطلة مدرسية', holiday: 'يوم عطلة', outside: 'خارج السنة الدراسية',
    holidayLost: 'عطلة', nextClass: 'الحصة المقبلة: {date}', goNextClass: 'الانتقال إلى {date}', noNextClass: 'لا يوجد يوم دراسة لاحق في التقويم.',
    estimated: 'تاريخ تقديري يحتاج إلى تأكيد',
    emptyDay: 'لا يوجد درس محضّر لهذا اليوم في مستوى {level}.', prepare: 'تحضير درس', loadSamples: 'إضافة درسين نموذجيين',
    samplesLoaded: 'أضيف الدرسان النموذجيان إلى التاريخ المعروض.', addLesson: 'إضافة درس',
    teach: 'بدء الحصة', edit: 'تعديل', done: 'أُنجز',
    newLesson: 'درس جديد', importFile: 'استيراد', search: 'ابحث في العناوين والأهداف', all: 'الكل', allF: 'الكل',
    noLessons: 'لا توجد لديك دروس بعد.', noMatch: 'لا يوجد درس يوافق هذا الاختيار.', clearFilters: 'مسح الاختيارات',
    duplicate: 'نسخ', exportOne: 'مشاركة (ملف)', remove: 'حذف', copySuffix: '(نسخة)', untitled: 'درس بدون عنوان',
    confirmRemove: 'حذف «{title}»؟ تبقى الحصص المنجزة مسجلة في المذكرة اليومية.', cancel: 'إلغاء', removed: 'حُذف الدرس.', slideRemoved: 'حُذفت الشريحة.',
    importHint: 'ملف درس Edu-Mama (.json) أو PowerPoint (.pptx)',
    importedLessons: 'عدد الدروس المستوردة: {n}.', importedPptx: 'تم استيراد {n} شريحة: النصوص والملاحظات والصورة الأولى. لا يُنقل تنسيق الشرائح. وزّعها على مراحل الدرس.',
    errNotJson: 'تعذرت قراءة هذا الملف.', errNotEduMama: 'هذا الملف ليس من Edu-Mama.', errTooNew: 'هذا الملف من إصدار أحدث. حدّث التطبيق.',
    errPptx: 'تعذرت قراءة ملف PowerPoint. احفظه بصيغة .pptx ثم أعد المحاولة.', errImage: 'تعذرت قراءة هذه الصورة.', errSave: 'تعذر الحفظ: مساحة التخزين ممتلئة أو محجوبة. صدّر نسخة احتياطية.',
    noStorage: 'هذا المتصفح يمنع التخزين: سيضيع عملك عند الإغلاق. صدّر نسخة احتياطية قبل المغادرة.',
    title: 'العنوان', lessonLang: 'لغة الدرس', french: 'الفرنسية', arabic: 'العربية', objective: 'الهدف', objectiveHint: 'في نهاية الحصة يكون المتعلم قادراً على…',
    materials: 'الوسائل', threshold: 'عتبة التحكم (%)', saved: 'تم الحفظ', saving: 'جارٍ الحفظ…', back: 'رجوع',
    lessonSheet: 'بطاقة الدرس', slides: 'الشرائح', addSlide: 'إضافة', addSlideTo: 'إضافة شريحة: {phase}', slideN: 'الشريحة {n}', noSlideTitle: 'بدون عنوان',
    slideTitle: 'العنوان المعروض', slideBody: 'النص المعروض', slideBodyHint: 'فكرة في كل سطر. «-» للائحة، و**كلمة** للإبراز.',
    slideAnswer: 'الجواب المخفي', slideAnswerHint: 'يراه المتعلمون عندما تكشفه.', slideNotes: 'ملاحظات لك', slideNotesHint: 'لا تُعرض أبداً.',
    slideMinutes: 'المدة (د)', slidePhase: 'المرحلة', slideCheck: 'التحقق من الفهم هنا', slideCheckHint: 'ستحسب عدد المتمكنين عند هذه الشريحة أثناء الحصة.',
    slideImage: 'الصورة', chooseImage: 'اختيار صورة', replaceImage: 'تغيير', removeImage: 'إزالة', manyImages: 'صورة لكل شريحة',
    moveUp: 'إلى أعلى', moveDown: 'إلى أسفل', preview: 'معاينة', totalTime: '{n} د مبرمجة', noSlides: 'أضف شريحة للبدء.',
    phase_open: 'التمهيد', phase_model: 'النمذجة', phase_guided: 'الممارسة الموجهة', phase_solo: 'الممارسة المستقلة', phase_close: 'الاختتام',
    say_open: 'نتذكر', say_model: 'أنا أنجز', say_guided: 'ننجز معاً', say_solo: 'أنت تنجز', say_close: 'نستخلص',
    s_fr: 'اللغة الفرنسية', s_ar: 'اللغة العربية', s_math: 'الرياضيات', s_sci: 'النشاط العلمي', s_islam: 'التربية الإسلامية', s_social: 'الاجتماعيات', s_amazigh: 'الأمازيغية', s_art: 'التربية الفنية', s_sport: 'التربية البدنية',
    openProjector: 'فتح نافذة المتعلمين', projectorOn: 'نافذة المتعلمين مفتوحة', popupBlocked: 'منع المتصفح فتح النافذة. اسمح بالنوافذ لهذه الصفحة أو اعرض على هذه الشاشة.',
    projectHere: 'العرض على هذه الشاشة', projectorWait: 'في انتظار الدرس…', projectorDrag: 'اسحب هذه النافذة إلى جهاز العرض ثم انقر لملء الشاشة.',
    prev: 'السابقة', next: 'التالية', reveal: 'إظهار الجواب', hideAnswer: 'إخفاء الجواب', black: 'شاشة سوداء', unblack: 'إعادة العرض', upNext: 'التالي', lastSlide: 'آخر شريحة',
    notes: 'ملاحظات', noNotes: 'لا توجد ملاحظة لهذه الشريحة.', elapsed: 'الوقت المنقضي', phaseTime: '{phase}: {spent} من {planned} د',
    pickPupil: 'اختيار متعلم عشوائياً', pupilN: 'المتعلم رقم {n}', pickedOf: 'شارك {n} من {total}',
    check: 'كم متعلماً نجح؟', checkOf: 'من {total}', saveCheck: 'تأكيد',
    advise_advance: 'تم بلوغ العتبة: انتقل إلى ما يلي.', advise_guided: 'ليس بعد: أنجزوا مثالاً آخر معاً.', advise_model: 'أقل من النصف: أعد النمذجة.',
    goBackTo: 'العودة إلى: {phase}', finish: 'إنهاء الحصة', finishTitle: 'انتهت الحصة', finishText: 'ستضاف إلى المذكرة اليومية ليوم {date}.', remark: 'ملاحظة', remarkHint: 'الصعوبات، المتعلمون المحتاجون للدعم، ما يلي…', saveToJournal: 'إضافة إلى المذكرة اليومية',
    leaveQuestion: 'المغادرة دون حفظ الحصة؟', leave: 'مغادرة', stay: 'البقاء', keysHint: 'لوحة المفاتيح أو جهاز التحكم: الأسهم للتقدم والرجوع، B للشاشة السوداء، Esc للخروج من ملء الشاشة.',
    journalDay: 'يوم', journalWeek: 'أسبوع', print: 'طباعة', teacher: 'الأستاذ(ة)', school: 'المدرسة', className: 'القسم', date: 'التاريخ',
    colSubject: 'المادة', colContent: 'الدرس والهدف', colSteps: 'مراحل الإنجاز', colResult: 'الحصيلة', journalEmpty: 'لا شيء مبرمج أو منجز في هذا اليوم.', didMinutes: 'أُنجز في {n} د', planned: 'مبرمج',
    checkResult: 'نسبة النجاح {pct} % ({ok}/{total})', visa: 'التأشيرة', wholeWeekEmpty: 'لا شيء مبرمج أو منجز في هذا الأسبوع.',
    settingsProfile: 'قسمك', name: 'الاسم', classSize: 'عدد المتعلمين', settingsApp: 'التطبيق', uiLang: 'لغة الواجهة', theme: 'المظهر', themeAuto: 'مثل الجهاز', themeLight: 'فاتح', themeDark: 'داكن',
    settingsCalendar: 'التقويم المدرسي {year}', calendarNote: 'العطل منقولة عن الصحافة استناداً إلى المقرر الوزاري 047.26. تأكد منها مع إدارتك، وكلها قابلة للتعديل.',
    periodStart: 'البداية', weeks: 'الأسابيع', vacations: 'العطل المدرسية', from: 'من', to: 'إلى', holidays: 'الأعياد', addRow: 'إضافة', shiftOnHoliday: 'تأجيل الحصة عندما يصادف اليوم عطلة', shiftHint: 'وإلا تُلغى الحصة ويبقى الأسبوع مبتدئاً بالاثنين.',
    recal: 'قسمي متقدم أو متأخر', recalHint: 'حدد أين وصلت، وتُضبط بقية المرحلة تلقائياً.', recalGo: 'ضبط', recalNone: 'لا يوجد أي ضبط.', recalBad: 'اختر يوم دراسة من هذه المرحلة.', recalDone: 'ضُبط التقويم ابتداءً من {date}.',
    resetCalendar: 'استعادة التقويم الأصلي', calendarReset: 'تمت استعادة التقويم الأصلي.', calBad: 'لم يُحفظ التقويم: راجع التواريخ باللون الأحمر.',
    settingsData: 'بياناتك', dataNote: 'كل شيء يبقى على هذا الجهاز ولا يُرسل أي شيء. احفظ نسخة احتياطية من حين لآخر: مسح بيانات المتصفح يحذف الدروس.',
    backup: 'تصدير نسخة احتياطية', restore: 'استعادة نسخة احتياطية', restoreConfirm: 'تعويض كل دروسك وحصصك وإعداداتك بما في الملف (عدد الدروس: {n})؟', restoreGo: 'تعويض الكل', restored: 'تمت استعادة النسخة الاحتياطية.',
    offlineReady: 'جاهز للعمل دون اتصال.', close: 'إغلاق', updateReady: 'يتوفر إصدار جديد.', reload: 'إعادة التحميل'
  };
  const dict = { fr, ar };
  let lang = 'fr';

  function t(key, vars, forceLang) {
    let s = dict[forceLang || lang][key];
    if (s === undefined) return key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    return s;
  }
  const locale = () => (lang === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-FR');
  function formatDate(ymd, opts) {
    const o = Object.assign({ timeZone: 'UTC' }, opts || { weekday: 'long', day: 'numeric', month: 'long' });
    return new Intl.DateTimeFormat(locale(), o).format(new Date(ymd + 'T00:00:00Z'));
  }

  function countLessons(n) {
    if (lang === 'fr') return n + (n > 1 ? ' leçons' : ' leçon');
    return n === 1 ? 'درس واحد' : n === 2 ? 'درسان' : n <= 10 ? n + ' دروس' : n + ' درساً';
  }

  EM.i18n = { t, countLessons, dict, formatDate, setLang(l) { lang = l; }, get lang() { return lang; }, dir: () => (lang === 'ar' ? 'rtl' : 'ltr') };
  if (typeof module !== 'undefined' && module.exports) module.exports = EM.i18n;
})(typeof self !== 'undefined' ? self : globalThis);
