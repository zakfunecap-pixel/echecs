// Traduction arabe : arabe standard simple, au masculin tutoyé. La clé est le texte français, {0} la première valeur.
//
// Vocabulaire : نقلة coup, رقعة échiquier, خانة case, تبييت roque, كش échec, كش مات mat, تفريعة variante,
// كشف / تثبيت / شوكة découverte / clouage / fourchette, حظوظ chances. Les cases restent en lettres latines (e4).
// Dans les ouvertures, « …Fb4 » et « 2. c4 » sont ensuite dits en toutes lettres : voir readable() dans chess/words.js.
//
// `node tools/i18n.mjs` liste ce qui manque. Traduction faite par Claude, à faire relire par un arabophone.

/** Noms comptés, pour « {0 مباريات} » : # est le nombre. */
export const COUNTED = {
  نقلات: {
    zero: '# نقلة',
    one: 'نقلة واحدة',
    two: 'نقلتين',
    few: '# نقلات',
    many: '# نقلة',
    other: '# نقلة',
  },
  مباريات: {
    zero: '# مباراة',
    one: 'مباراة واحدة',
    two: 'مباراتين',
    few: '# مباريات',
    many: '# مباراة',
    other: '# مباراة',
  },
  مرات: { zero: '# مرة', one: 'مرة واحدة', two: 'مرتين', few: '# مرات', many: '# مرة', other: '# مرة' },
  أيام: { zero: '# يوم', one: 'يوم واحد', two: 'يومين', few: '# أيام', many: '# يوما', other: '# يوم' },
  تمارين: {
    zero: '# تمرين',
    one: 'تمرين واحد',
    two: 'تمرينين',
    few: '# تمارين',
    many: '# تمرينا',
    other: '# تمرين',
  },
  أخطاء: { zero: '# خطأ', one: 'خطأ واحد', two: 'خطأين', few: '# أخطاء', many: '# خطأ', other: '# خطأ' },
  'أخطاء كبيرة': {
    zero: '# خطأ كبير',
    one: 'خطأ كبير واحد',
    two: 'خطأين كبيرين',
    few: '# أخطاء كبيرة',
    many: '# خطأ كبيرا',
    other: '# خطأ كبير',
  },
  تفريعات: {
    zero: '# تفريعة',
    one: 'تفريعة واحدة',
    two: 'تفريعتين',
    few: '# تفريعات',
    many: '# تفريعة',
    other: '# تفريعة',
  },
  تكتيكات: {
    zero: '# تكتيك',
    one: 'تكتيك واحد',
    two: 'تكتيكين',
    few: '# تكتيكات',
    many: '# تكتيكا',
    other: '# تكتيك',
  },
};

export default {
  // index.html
  "Mes parties d'échecs": 'مبارياتي في الشطرنج',
  Échecs: 'شطرنج',
  'Chargement de tes parties…': 'جاري تحميل مبارياتك…',
  'Partie tout juste finie ? Colle-la ici': 'انتهت مباراتك الآن؟ الصقها هنا',
  Adversaires: 'الخصوم',
  'Coller une partie': 'لصق مباراة',
  'Toutes les parties': 'كل المباريات',
  'Voir plus de parties': 'عرض مباريات أكثر',
  'Analyse : Stockfish 18 (GPLv3), calculée sur ton téléphone. Pièces : Cburnett, CC BY-SA 3.0.':
    'التحليل: Stockfish 18 (GPLv3)، يُحسب على هاتفك. رسوم القطع: Cburnett، CC BY-SA 3.0.',
  '‹ Exercice': '‹ تمرين',
  'Exercice ›': 'تمرين ›',
  'Ta couleur': 'لونك',
  Blancs: 'الأبيض',
  Noirs: 'الأسود',
  'Au hasard': 'عشوائي',
  "Niveau de l'ordinateur": 'مستوى الحاسوب',
  "S'adapte à mes résultats": 'يتأقلم مع نتائجي',
  'Un niveau de plus quand tu gagnes, un de moins après deux défaites de suite.':
    'مستوى زائد عندما تربح، ومستوى ناقص بعد خسارتين متتاليتين.',
  'Commencer la partie': 'ابدأ المباراة',
  'Échiquier libre, seul ou à deux': 'رقعة حرة، وحدك أو مع صديق',
  "Tu peux aussi partir d'une ouverture, dans « Apprendre », ou d'une de tes fautes, dans une partie analysée.":
    'يمكنك أيضا الانطلاق من افتتاح، في «تعلّم»، أو من أحد أخطائك، في مباراة محلّلة.',
  "Tes fautes contre l'ordinateur reviennent dans ta séance du jour.":
    'أخطاؤك ضد الحاسوب ترجع في حصتك اليومية.',
  "Tes parties contre l'ordinateur": 'مبارياتك ضد الحاسوب',
  'Rejouer cette position': 'إعادة لعب هذه الوضعية',
  'Analyser cette partie': 'تحليل هذه المباراة',
  'Revenir à la position': 'الرجوع إلى الوضعية',
  Annuler: 'تراجع',
  Indice: 'تلميح',
  Abandonner: 'استسلام',
  'Nouvelle partie': 'مباراة جديدة',
  "Essayer des coups d'ici": 'جرّب نقلات من هنا',
  'Coup par coup': 'نقلة بنقلة',
  'Mes erreurs': 'أخطائي',
  '‹ Erreur': '‹ خطأ',
  'Erreur ›': 'خطأ ›',
  'Tes chances au fil de la partie': 'حظوظك طوال المباراة',
  'Tous les coups': 'كل النقلات',
  'Ouvrir la partie sur chess.com': 'فتح المباراة في chess.com',
  Accueil: 'الرئيسية',
  Parties: 'المباريات',
  Apprendre: 'تعلّم',
  Progrès: 'تقدّمي',
  Jouer: 'العب',
  'Ajouter des parties': 'إضافة مباريات',
  'Charger un mois de chess.com': 'تحميل شهر من chess.com',
  'Charger ce mois': 'حمّل هذا الشهر',
  "Ou coller le PGN d'une partie": 'أو الصق PGN مباراة',
  Fermer: 'إغلاق',
  Ajouter: 'إضافة',
  'Quel est ton pseudo chess.com ?': 'ما هو اسم حسابك في chess.com؟',
  "Je lis tes parties publiques pour t'aider à progresser. Aucun mot de passe : tes analyses et ta progression restent sur ton téléphone.":
    'أقرأ مبارياتك العلنية لأساعدك على التقدّم. بدون كلمة سر: تحليلاتك وتقدّمك يبقيان في هاتفك.',
  "C'est moi": 'هذا أنا',
  "Sur iPhone, installe d'abord l'appli : dans Safari, touche Partager, puis « Sur l'écran d'accueil ». Ouvre-la ensuite depuis son icône.":
    'على iPhone، ثبّت التطبيق أولا: في Safari، المس «مشاركة» ثم «إضافة إلى الشاشة الرئيسية». بعدها افتحه من أيقونته.',
  Retour: 'رجوع',
  'Changer de joueur': 'تغيير اللاعب',
  'Chercher de nouvelles parties': 'البحث عن مباريات جديدة',
  'Piques et sons': 'النكت والأصوات',
  'Chances de gagner': 'حظوظ الفوز',
  'Parcourir les coups': 'تصفّح النقلات',
  'Exercice précédent': 'التمرين السابق',
  'Exercice suivant': 'التمرين التالي',
  'Façon de voir la partie': 'طريقة عرض المباراة',
  Échiquier: 'رقعة الشطرنج',
  'Erreur précédente': 'الخطأ السابق',
  'Erreur suivante': 'الخطأ التالي',
  'Courbe de tes chances de gain': 'منحنى حظوظك في الفوز',
  Écrans: 'الشاشات',
  'Pseudo chess.com': 'اسم الحساب في chess.com',

  // app.js
  'Mes progrès': 'تقدّمي',
  'Mon profil': 'ملفي',
  'Mon temps': 'وقتي',
  'Mes ouvertures': 'افتتاحاتي',
  'Me défendre': 'كيف أدافع',
  'Échiquier libre': 'رقعة حرة',
  Entraînement: 'تدريب',
  'Série éclair': 'السلسلة السريعة',
  Problèmes: 'مسائل',
  Exercice: 'تمرين',
  'Un instant…': 'لحظة…',
  'Mes parties': 'مبارياتي',
  "Nouvelle partie : {0} contre {1}. Voir l'analyse": 'مباراة جديدة: {0} ضد {1}. شاهد التحليل',

  // bar.js
  'Chances de gagner : calcul en cours': 'حظوظ الفوز: جاري الحساب',
  'Chances de gagner : Blancs {0} %, Noirs {1} %': 'حظوظ الفوز: الأبيض {0}%، الأسود {1}%',

  // board.js
  'Le meilleur coup': 'أفضل نقلة',
  'Ton coup': 'نقلتك',
  'Sa réponse': 'ردّه',
  'Le coup envisagé': 'النقلة المقترحة',

  // chart.js
  '{0} : de {1} à {2}': '{0}: من {1} إلى {2}',
  '{0}, le {1}': '{0}، يوم {1}',

  // dom.js
  Gagné: 'فوز',
  Perdu: 'خسارة',
  Nulle: 'تعادل',
  roque: 'تبييت',
  'Ouverture inconnue': 'افتتاح غير معروف',
  '{0} gagnée{1}, {2} nulle{3}, {4} perdue{5}': '{0} فوز، {2} تعادل، {4} خسارة',

  // fun.js
  'Piques en darija': 'نكت بالدارجة',
  'Un mot pour rire quand tu te trompes, ou quand tu joues bien.':
    'كلمة تضحكك عندما تخطئ أو عندما تلعب جيدا.',
  Ambiance: 'الأجواء',
  Sons: 'الأصوات',
  'Coups, erreurs, victoires.': 'النقلات والأخطاء والانتصارات.',

  // moveInput.js
  Dame: 'ملكة',
  Tour: 'قلعة',
  Fou: 'فيل',
  Cavalier: 'حصان',
  'Choisir la promotion': 'اختر قطعة الترقية',

  // period.js
  "Toute l'année {0} ({1})": 'سنة {0} كاملة ({1})',
  Période: 'الفترة',
  'Toutes les dates ({0})': 'كل التواريخ ({0})',

  // steps.js
  'Aller au début': 'إلى البداية',
  'Coup précédent': 'النقلة السابقة',
  Lecture: 'تشغيل',
  'Coup suivant': 'النقلة التالية',
  'Aller à la fin': 'إلى النهاية',
  Pause: 'توقّف',

  // chess/analysis.js
  'un pion': 'بيدق',
  'un cavalier': 'حصان',
  'un fou': 'فيل',
  'une tour': 'قلعة',
  'la dame': 'الملكة',
  '{0} s': '{0} ث',
  '{0} min {1} s': '{0} د و{1} ث',
  '{0} min': '{0} د',
  "la dame ou l'équivalent": 'ما يعادل الملكة',
  "l'équivalent d'une tour": 'ما يعادل قلعة',
  "l'équivalent d'une pièce": 'ما يعادل قطعة',
  'du matériel ({0} pions)': 'ما يعادل {0} بيادق',
  'Tu avais un mat en {0} avec {1}.': 'كان عندك كش مات في {0 نقلات} بـ: {1}.',
  'Ton adversaire avait un mat en {0} avec {1}.': 'كان عند خصمك كش مات في {0 نقلات} بـ: {1}.',
  'Tu avais un mat, et ce coup le laisse passer.': 'كان عندك كش مات، وهذه النقلة ضيّعته.',
  'Ce coup permet un mat en {0}, en commençant par {1}.':
    'هذه النقلة تسمح بكش مات في {0 نقلات}، بداية من: {1}.',
  'Ce coup laisse prendre {0} en {1} par {2}.': 'هذه النقلة تترك له أخذ {0} في {1} بواسطة {2}.',
  'Après {0}, tu perds {1}.': 'بعد {0}، تخسر {1}.',
  'Après {0}, ton adversaire perd {1}.': 'بعد {0}، يخسر خصمك {1}.',
  '{0} gagnait {1}.': 'كانت النقلة «{0}» تربح {1}.',
  'Tu pouvais gagner du matériel, et ce coup laisse passer l’occasion.':
    'كان يمكنك ربح قطعة، وهذه النقلة ضيّعت الفرصة.',
  tes: 'حظوظك',
  ses: 'حظوظه',
  ', la meilleure réponse étant {0}': '، وأحسن رد هو {0}',
  'Pas de perte immédiate, mais la position se dégrade : {0} chances passent de {1} % à {2} %{3}.':
    'لا خسارة مباشرة، لكن الوضعية تسوء: {0} تنزل من {1}% إلى {2}%{3}.',
  'Le meilleur coup était {0}.': 'أفضل نقلة كانت: {0}.',
  'Il y a mieux.': 'توجد نقلة أفضل.',
  ouverture: 'الافتتاح',
  'milieu de jeu': 'وسط اللعب',
  finale: 'النهاية',
  "C'est la pendule qui t'a fait perdre : la position finale restait jouable ({0} % de chances).":
    'الساعة هي التي هزمتك: الوضعية الأخيرة كانت قابلة للعب ({0}% من الحظوظ).',
  'Tu as perdu au temps, mais ta position était déjà mauvaise.': 'خسرت بالوقت، لكن وضعيتك كانت سيئة أصلا.',
  'Tu as été mis en échec et mat.': 'تعرّضت لكش مات.',
  'Tu as abandonné alors que la position restait défendable ({0} % de chances).':
    'استسلمت بينما كانت الوضعية قابلة للدفاع ({0}% من الحظوظ).',
  'Tu as abandonné dans une position perdante.': 'استسلمت في وضعية خاسرة.',
  'Tu as quitté la partie.': 'غادرت المباراة.',
  '{0}, au coup {1} : {2}. Tes chances passent de {3} % à {4} %. {5}':
    '{0}، في النقلة {1}: {2}. حظوظك تنزل من {3}% إلى {4}%. {5}',
  'Le tournant': 'نقطة التحوّل',
  'Ta plus grosse erreur': 'أكبر خطأ عندك',
  "Aucune grosse erreur isolée : ton adversaire a pris l'avantage petit à petit.":
    'لا يوجد خطأ كبير واحد: خصمك أخذ الأفضلية شيئا فشيئا.',
  "Tu n'as fait aucune grosse erreur.": 'لم ترتكب أي خطأ كبير.',
  'Tu avais pourtant une position gagnante, encore au coup {0}.':
    'ومع ذلك كانت وضعيتك رابحة إلى حدود النقلة {0}.',
  'Tes {0} erreurs sont toutes dans la même phase : {1}.': 'أخطاؤك ({0}) كلها في نفس المرحلة: {1}.',
  'Sur tes {0} erreurs, {1} {2} dans la phase : {3}.': 'من أصل {0 أخطاء}، {1} في مرحلة: {3}.',
  'Tu étais en manque de temps sur ces coups : il te restait {0} en moyenne.':
    'كان الوقت ينقصك في هذه النقلات: بقي لك {0} في المتوسط.',
  "Tu as joué ces erreurs vite, en {0} en moyenne, alors qu'il te restait {1}.":
    'لعبت هذه الأخطاء بسرعة، في {0} في المتوسط، بينما بقي لك {1}.',

  // chess/clock.js
  'Moins de 2 s': 'أقل من 2 ث',
  '2 à 5 s': 'من 2 إلى 5 ث',
  '5 à 10 s': 'من 5 إلى 10 ث',
  '10 à 20 s': 'من 10 إلى 20 ث',
  'Plus de 20 s': 'أكثر من 20 ث',
  'Tu perds trop souvent au temps': 'تخسر كثيرا بسبب الوقت',
  'Joue tes huit premiers coups de mémoire, et garde une minute pour la fin. Dans une position simple, un bon coup rapide vaut mieux que le meilleur coup trop tard.':
    'العب نقلاتك الثماني الأولى من الذاكرة، واحتفظ بدقيقة للنهاية. في وضعية بسيطة، نقلة جيدة وسريعة أحسن من أفضل نقلة تأتي متأخرة.',
  'Tu te trompes surtout en jouant vite': 'تخطئ خصوصا عندما تلعب بسرعة',
  'Ces erreurs arrivent alors qu’il te restait du temps. Avant chaque coup, prends trois secondes : quels échecs, quelles prises, quelles menaces mon adversaire aura-t-il ?':
    'هذه الأخطاء تقع بينما ما زال عندك الوقت. قبل كل نقلة خذ ثلاث ثوان: ما هي الكشات، والقطع التي قد تُؤخذ، والتهديدات التي ستكون عند خصمي؟',
  'Tu perds avec beaucoup de temps en réserve': 'تخسر وعندك وقت كثير باق',
  'Ce temps ne sert plus à rien une fois la partie perdue. Dépense-le dans les moments tendus : une prise possible, un roi exposé, une pièce attaquée.':
    'هذا الوقت لا ينفع بعد الخسارة. اصرفه في اللحظات الصعبة: قطعة يمكن أخذها، ملك مكشوف، قطعة مهاجَمة.',

  // chess/continuation.js
  'Ton coup {0}.': 'نقلتك: {0}.',
  'Sa réponse {0}.': 'ردّه: {0}.',
  'Le moteur ne répond pas ({0}).': 'المحرّك لا يجيب ({0}).',

  // chess/engine.js
  'Le moteur met trop de temps à démarrer.': 'المحرّك يأخذ وقتا طويلا ليبدأ.',
  'Le moteur ne démarre pas.': 'المحرّك لا يشتغل.',

  // chess/habits.js
  'ta dame': 'ملكتك',
  'Tes coups de dame': 'نقلات ملكتك',
  'Tes coups de tour': 'نقلات قلعتك',
  'Tes coups de fou': 'نقلات فيلك',
  'Tes coups de cavalier': 'نقلات حصانك',
  'ton roi': 'ملكك',
  'Tes coups de roi': 'نقلات ملكك',
  'quand tu joues {0}': 'عندما تلعب {0}',
  "Avant de bouger ta dame, regarde deux choses : ce qu'elle protégeait, et quelle pièce adverse peut attaquer sa nouvelle case.":
    'قبل تحريك ملكتك، انظر إلى أمرين: ما كانت تحميه، وأي قطعة للخصم يمكنها مهاجمة خانتها الجديدة.',
  'Avant de la bouger, regarde ce qu’elle protégeait, puis qui attaque sa nouvelle case.':
    'قبل تحريكها، انظر إلى ما كانت تحميه، ثم من يهاجم خانتها الجديدة.',
  'Tes coups en arrière': 'نقلاتك إلى الوراء',
  'quand tu recules une pièce': 'عندما تُرجع قطعة إلى الوراء',
  "Reculer veut souvent dire que tu réponds à une menace. Cherche d'abord un coup qui défend ou qui contre-attaque : il est souvent meilleur.":
    'الرجوع يعني غالبا أنك تردّ على تهديد. ابحث أولا عن نقلة تدافع أو تهاجم بالمقابل: غالبا هي أحسن.',
  'Tes prises': 'عندما تأخذ قطعة',
  'quand tu prends quelque chose': 'عندما تأخذ شيئا',
  'Avant de prendre, regarde qui peut reprendre, et ce que ta pièce ne défendra plus.':
    'قبل أن تأخذ، انظر من يستطيع أن يسترجع، وما الذي لن تحميه قطعتك بعد ذلك.',
  'Tes réponses à une prise': 'ردودك بعد أن يأخذ لك قطعة',
  'juste après une prise adverse': 'مباشرة بعد أن يأخذ الخصم',
  'Reprendre n’est pas obligatoire. Compare toujours deux façons de reprendre.':
    'الاسترجاع ليس إجباريا. قارن دائما بين طريقتين للاسترجاع.',
  'Ton début de partie': 'بداية مباراتك',
  'dans les dix premiers coups': 'في النقلات العشر الأولى',
  'Révise tes variantes dans « Apprendre » : ces erreurs sont les plus faciles à éviter.':
    'راجع تفريعاتك في «تعلّم»: هذه الأخطاء هي الأسهل تفاديا.',
  'Ton milieu de partie': 'وسط مباراتك',
  'au milieu de la partie': 'في وسط المباراة',
  "C'est là qu'il faut dépenser ton temps. À chaque coup adverse, demande-toi ce qu'il attaque avant de penser à ton plan.":
    'هنا يجب أن تصرف وقتك. عند كل نقلة للخصم، اسأل نفسك ماذا تهاجم قبل أن تفكر في خطتك.',
  'Tes finales': 'نهاياتك',
  'en finale': 'في النهاية',
  'Travaille la rubrique « Finales » : peu de pièces, mais chaque coup compte.':
    'اشتغل على قسم «النهايات»: قطع قليلة، لكن كل نقلة مهمة.',
  'Quand tu es devant': 'عندما تكون متفوقا',
  "quand tu as déjà une pièce d'avance": 'عندما تكون عندك قطعة زائدة',
  'Enlève les menaces, puis échange les pièces. Tu n’as plus besoin de compliquer.':
    'أزل التهديدات ثم بادل القطع. لم تعد محتاجا إلى تعقيد اللعب.',
  'le roi': 'الملك',

  // chess/lines.js
  'le pion': 'البيدق',
  'le cavalier': 'الحصان',
  'le fou': 'الفيل',
  'la tour': 'القلعة',
  '{0} en {1}': '{0} في {1}',
  '{0} et {1}': '{0} و{1}',
  'fait échec et mat': 'كش مات',
  'amène une position nulle': 'الوصول إلى تعادل',
  "met le roi à l'abri et rapproche la tour du centre": 'وضع الملك في أمان وتقريب القلعة من الوسط',
  '{0} en passant': '{0} بالأخذ بالمرور',
  'reprend {0}': 'استرجاع: أخذ {0}',
  'prend {0}': 'أخذ {0}',
  'transforme le pion en {0}': 'ترقية البيدق إلى {0}',
  'fait échec et attaque aussi {0}': 'كش مع مهاجمة {0} أيضا',
  'fait échec': 'كش',
  'attaque à la fois {0}': 'مهاجمة عدة أهداف معا: {0}',
  'attaque {0}': 'مهاجمة {0}',
  'menace mat par {0}': 'تهديد بكش مات بـ: {0}',
  "sort le roi de l'échec": 'إخراج الملك من الكش',
  "pare l'échec": 'صدّ الكش',
  "met {0} à l'abri": 'وضع {0} في أمان',
  'protège {0}': 'حماية {0}',
  "pare l'attaque sur {0}": 'إبعاد الهجوم عن {0}',
  'prépare la sortie du fou': 'تحضير خروج الفيل',
  'donne une case de fuite au roi': 'فتح خانة هروب للملك',
  'contrôle la case {0}': 'مراقبة الخانة {0}',
  'avance un pion, sans menace directe': 'تقديم بيدق، بدون تهديد مباشر',
  'est le seul coup possible': 'النقلة الوحيدة الممكنة',
  "avance un pion passé, que plus aucun pion adverse n'arrête": 'تقديم بيدق حر لا يوقفه أي بيدق للخصم',
  'prend de la place au centre': 'أخذ مساحة في الوسط',
  'ouvre le passage au fou': 'فتح الطريق للفيل',
  'ouvre le passage à la dame': 'فتح الطريق للملكة',
  'attaque le pion en {0} pour ouvrir le jeu': 'مهاجمة البيدق في {0} لفتح اللعب',
  'soutient le pion en {0}': 'دعم البيدق في {0}',
  "propose l'échange avec {0}": 'اقتراح تبادل مع {0}',
  'met {0} en jeu et prépare le roque': 'إدخال {0} في اللعب وتحضير التبييت',
  'met {0} en jeu': 'إدخال {0} في اللعب',
  'prend une colonne ouverte': 'احتلال عمود مفتوح',
  'rapproche le roi du centre': 'تقريب الملك من الوسط',
  'déplace le roi, sans menace directe': 'تحريك الملك، بدون تهديد مباشر',
  'place {0} sur une case plus active': 'وضع {0} في خانة أنشط',
  'ajoute une défense au pion en {0}': 'إضافة حماية للبيدق في {0}',
  'replace {0}, sans menace directe': 'تغيير مكان {0}، بدون تهديد مباشر',
  "L'idée : tu forces le mat en {0} coup{1}.": 'الفكرة: تفرض كش مات في {0 نقلات}.',
  "L'idée : ton adversaire force le mat en {0} coup{1}.": 'الفكرة: خصمك يفرض كش مات في {0 نقلات}.',
  "L'idée : tu récupères {0}.": 'الفكرة: تسترجع {0}.',
  "L'idée : tu gagnes {0}.": 'الفكرة: تربح {0}.',
  "L'idée : ton adversaire récupère {0}.": 'الفكرة: خصمك يسترجع {0}.',
  "L'idée : ton adversaire gagne {0}.": 'الفكرة: خصمك يربح {0}.',
  "Tes chances sont alors d'environ {0} %.": 'حظوظك عندها حوالي {0}%.',
  'Le matériel reste à peu près égal dans cette suite.': 'القطع تبقى متعادلة تقريبا في هذه التتمة.',

  // chess/mistakes.js
  'Pièces laissées en prise': 'قطع متروكة للأخذ',
  'Tactiques non vues': 'تكتيكات لم ترها',
  'Mats non vus contre ton roi': 'كش مات على ملكك لم تره',
  'Occasions manquées': 'فرص ضائعة',
  'Autres erreurs de position': 'أخطاء أخرى في الوضعية',
  'Une pièce est partie sur une case attaquée, a été laissée attaquée, ou a perdu sa défense. Avant chaque coup, regarde ce que ton adversaire peut prendre.':
    'ذهبت قطعة إلى خانة مهاجَمة، أو بقيت تحت الهجوم، أو فقدت حمايتها. قبل كل نقلة، انظر ماذا يستطيع خصمك أن يأخذ.',
  "Ton coup a permis une combinaison : fourchette, clouage, échec suivi d'une prise. Avant chaque coup, cherche les échecs et les prises de ton adversaire.":
    'نقلتك سمحت بضربة تكتيكية: شوكة، تثبيت، أو كش يتبعه أخذ قطعة. قبل كل نقلة، ابحث عن كشات خصمك وما يمكنه أخذه.',
  'Ton coup a permis un mat forcé. Dès que la dame adverse approche de ton roi, compte ses cases de fuite.':
    'نقلتك سمحت بكش مات إجباري. بمجرد أن تقترب ملكة الخصم من ملكك، احسب خانات هروبه.',
  'Tu pouvais gagner du matériel ou mater, et tu as joué autre chose. Avant de suivre ton plan, regarde tous les échecs et toutes les prises.':
    'كان يمكنك ربح قطعة أو إعطاء كش مات، ولعبت شيئا آخر. قبل أن تتبع خطتك، انظر إلى كل الكشات وكل ما يمكن أخذه.',
  "Ta position s'est nettement dégradée sans perte immédiate : mauvais échange, roi affaibli, pièce passive. Le détail est dans chaque partie.":
    'وضعيتك ساءت بوضوح بدون خسارة مباشرة: تبادل سيئ، ملك ضعيف، قطعة خاملة. التفاصيل في كل مباراة.',
  'posée sur une case attaquée': 'وُضعت في خانة مهاجَمة',
  'déjà attaquée, laissée sur place': 'كانت مهاجَمة وتُركت في مكانها',
  'privée de sa défense': 'فقدت حمايتها',
  'Dans ces ouvertures, tes pièces sortent une par une et des pions les défendent : elles traînent moins sans protection.':
    'في هذه الافتتاحات، تخرج قطعك واحدة واحدة والبيادق تحميها: نادرا ما تبقى بدون حماية.',
  "Le centre reste solide et peu de lignes s'ouvrent tôt : tu as moins de coups tactiques à surveiller en début de partie.":
    'الوسط يبقى متينا وقليل من الخطوط يُفتح مبكرا: عندك تكتيكات أقل لتراقبها في البداية.',
  'Tu roques vite et un cavalier garde ton roi : les attaques de mat arrivent plus tard.':
    'تبيّت بسرعة وحصان يحرس ملكك: هجمات كش مات تأتي متأخرة.',
  "Le jeu est ouvert et les combinaisons arrivent souvent : tu t'entraînes à repérer les coups gagnants.":
    'اللعب مفتوح والضربات التكتيكية كثيرة: تتدرّب على رؤية النقلات الرابحة.',

  // chess/pace.js
  'de blitz': 'في البليتز',
  rapides: 'في السريع',
  'de bullet': 'في البوليت',
  'en différé': 'بالمراسلة',

  // chess/problems.js
  'Pièce sans défense': 'قطعة بدون حماية',
  'Une pièce que rien ne protège se prend.': 'القطعة التي لا يحميها شيء تُؤخذ.',
  Fourchette: 'شوكة',
  'C’est une fourchette : une seule pièce attaque deux cibles à la fois.':
    'هذه شوكة: قطعة واحدة تهاجم هدفين معا.',
  Clouage: 'تثبيت',
  'C’est un clouage : la pièce ne peut pas bouger sans découvrir plus important derrière elle.':
    'هذا تثبيت: لا يمكن للقطعة أن تتحرّك دون كشف قطعة أهم وراءها.',
  Enfilade: 'سيخ',
  'C’est une enfilade : la pièce attaquée doit partir, et celle de derrière tombe.':
    'هذا سيخ: القطعة المهاجَمة مضطرة للذهاب، والتي وراءها تسقط.',
  Découverte: 'هجوم مكشوف',
  'C’est une découverte : une pièce s’écarte et ouvre la ligne d’une autre.':
    'هذا هجوم مكشوف: قطعة تبتعد فتفتح خط قطعة أخرى.',
  'Pièce piégée': 'قطعة محاصرة',
  'La pièce attaquée n’a plus de case sûre où aller.': 'القطعة المهاجَمة لم تعد لها خانة آمنة تذهب إليها.',
  'Bien défendre': 'حسن الدفاع',
  'Ici, la priorité était de bien défendre.': 'هنا كانت الأولوية هي الدفاع الجيد.',
  Déviation: 'إبعاد',
  'C’est une déviation : tu forces une pièce à quitter ce qu’elle gardait.':
    'هذا إبعاد: تجبر قطعة على ترك ما كانت تحرسه.',
  Sacrifice: 'تضحية',
  'C’est un sacrifice : tu donnes du matériel, et la suite te rend plus.':
    'هذه تضحية: تعطي قطعة، والتتمة تعيد لك أكثر.',
  'Mat en 1': 'كش مات في نقلة',
  'Mat en 2': 'كش مات في نقلتين',
  'Mat en 3': 'كش مات في 3 نقلات',
  'Mat du couloir': 'مات الصف الأخير',
  'Le roi est coincé sur sa dernière rangée par ses propres pions.': 'الملك محبوس في صفه الأخير وراء بيادقه.',
  'Attaque du roi': 'الهجوم على الملك',
  Promotion: 'ترقية',
  'Le pion qui arrive au bout change tout.': 'البيدق الذي يصل إلى النهاية يغيّر كل شيء.',
  Finale: 'نهاية',
  Sicilienne: 'الدفاع الصقلي',
  'Gambit dame': 'مناورة الملكة',
  Slave: 'الدفاع السلافي',
  'Caro-Kann': 'كارو-كان',
  Londres: 'نظام لندن',
  'problèmes introuvables': 'المسائل غير موجودة',

  // chess/rival.js
  'C’est un bon coup, l’un des meilleurs ici.': 'نقلة جيدة، من أحسن النقلات هنا.',
  'C’est un bon coup, même si d’autres sont un peu meilleurs.': 'نقلة جيدة، ولو أن أخرى أحسن قليلا.',
  'C’est un coup imprécis : il avait mieux.': 'نقلة غير دقيقة: كان عنده أحسن.',
  'Tu as raison d’être surpris : c’est une erreur. La variante t’apprend à en profiter.':
    'معك حق أن تتفاجأ: هذا خطأ. التفريعة تعلّمك كيف تستغله.',
  'Il est déjà mal : aucun coup ne le sauve vraiment, et celui-ci est parmi les moins mauvais.':
    'وضعه سيئ أصلا: لا نقلة تنقذه فعلا، وهذه من أقلها سوءا.',
  'Tu as raison d’être surpris : c’est une grosse erreur. La variante t’apprend à en profiter.':
    'معك حق أن تتفاجأ: هذا خطأ كبير. التفريعة تعلّمك كيف تستغله.',
  'Son coup est une erreur : profites-en.': 'نقلته خطأ: استغلّها.',
  'Son coup est imprécis.': 'نقلته غير دقيقة.',
  '{0} ou {1}': '{0} أو {1}',
  'Dans tes parties, tes adversaires l’ont joué {0} fois sur {1} dans cette position.':
    'في مبارياتك، لعبها خصومك {0} من أصل {1} في هذه الوضعية.',
  'Son coup : {0}': 'نقلته: {0}',
  'Ce coup {0}.': 'هذه النقلة: {0}.',
  'Ensuite, toi': 'بعدها، أنت',
  'Il répond': 'يردّ',
  'Comment en profiter': 'كيف تستغلها',
  'Ce qu’il pouvait jouer': 'ما كان يمكنه أن يلعب',
  'Il pouvait aussi jouer {0}.': 'كان يمكنه أيضا أن يلعب {0}.',
  'Le moteur ne lui trouve pas de bonne solution ici.': 'المحرّك لا يجد له حلا جيدا هنا.',
  'Presque rien d’autre : les autres coups sont nettement moins bons.':
    'لا شيء آخر تقريبا: النقلات الأخرى أسوأ بوضوح.',
  'Autres coups': 'نقلات أخرى',
  'C’était mieux pour lui.': 'كانت أحسن له.',
  'Aussi bon.': 'بنفس الجودة.',
  'Un peu moins bon.': 'أقل جودة قليلا.',
  'À la place : {0}': 'بدلا منها: {0}',

  // chess/scouting.js
  "dans l'ouverture": 'في الافتتاح',
  '{0} contre {1}': '{0} ضد {1}',
  'laisse souvent des pièces en prise. Garde la tension, multiplie les petites menaces et regarde à chaque coup ce qui est sans défense.':
    'يترك غالبا قطعا للأخذ. حافظ على الضغط، أكثر من التهديدات الصغيرة، وانظر في كل نقلة إلى ما ليس محميا.',
  'tombe dans les combinaisons. Garde les pièces, ouvre le jeu et cherche les doubles attaques.':
    'يقع في الضربات التكتيكية. احتفظ بالقطع، افتح اللعب وابحث عن الهجوم المزدوج.',
  'défend mal son roi. Garde les dames et amène tes pièces près du roque.':
    'لا يحمي ملكه جيدا. احتفظ بالملكتين وقرّب قطعك من ملكه المبيّت.',
  'laisse passer des gains. Si tu es en difficulté, continue à poser des problèmes : tout n’est pas perdu.':
    'يضيّع فرص الربح. إذا كنت في صعوبة، واصل خلق المشاكل له: لم يضع كل شيء.',
  'perd le fil quand la position est calme. Joue solide, sans te presser, et attends la faute adverse.':
    'يفقد الخيط عندما تكون الوضعية هادئة. العب بمتانة وبدون استعجال، وانتظر خطأه.',
  'Ici, tu perds surtout des pièces laissées en prise. Vérifie chacune de tes pièces avant de jouer.':
    'هنا تخسر خصوصا قطعا متروكة للأخذ. راجع كل قطعة من قطعك قبل أن تلعب.',
  'Ici, tu te fais surtout surprendre par des combinaisons. Cherche les échecs et les prises adverses avant chaque coup.':
    'هنا تفاجئك خصوصا الضربات التكتيكية. ابحث عن كشات الخصم وما يمكنه أخذه قبل كل نقلة.',
  'Ici, le danger est sur ton roi. Roque tôt et garde un cavalier à côté.':
    'هنا الخطر على ملكك. بيّت مبكرا واحتفظ بحصان بجانبه.',
  'Ici, tu laisses surtout passer des gains. Après une erreur adverse, prends le temps de chercher la punition.':
    'هنا تضيّع خصوصا فرص الربح. بعد خطأ من الخصم، خذ وقتك لتبحث عن العقاب.',
  'Ici, tu perds surtout des positions calmes. Améliore ta pièce la moins active au lieu de forcer.':
    'هنا تخسر خصوصا وضعيات هادئة. حسّن أقل قطعك نشاطا بدل أن تستعجل الهجوم.',
  'Ton adversaire {0} ({1} de ses {2} grosses erreurs, sur {3} parties analysées.)':
    'خصمك {0} ({1} من أصل {2} من أخطائه الكبيرة، بعد تحليل {3 مباريات}.)',
  'Ses erreurs arrivent surtout {0} : {1} sur {2}.': 'أخطاؤه تقع خصوصا {0}: {1} من أصل {2}.',
  'Ses défaites viennent souvent du temps ({0} sur {1}). Joue vite et garde la position compliquée.':
    'خساراته تأتي غالبا من الوقت ({0} من أصل {1}). العب بسرعة وأبق الوضعية معقّدة.',
  '{0} ({1} des points sur {2} parties, contre {3} en moyenne avec les {4})':
    '{0} ({1} من النقاط في {2 مباريات}، مقابل {3} في المتوسط مع {4})',
  'Son début le moins réussi : {0}. Cherche cette position.': 'أسوأ بداية عنده: {0}. ابحث عن هذه الوضعية.',
  'Son début le plus réussi : {0}. Prépare ta réponse.': 'أنجح بداية عنده: {0}. حضّر ردّك.',
  '{0} ({1} erreurs sur {2}.)': '{0} ({1} من أصل {2} خطأ.)',

  // chess/session.js
  'Ton adversaire vient de jouer {0}. {1}': 'خصمك لعب للتو: {0}. {1}',
  'Contre {0}, tu as joué la flèche rouge : grosse erreur. Trouve mieux.':
    'ضد {0}، لعبت السهم الأحمر: خطأ كبير. جد أحسن منه.',
  "Contre l'ordinateur, tu as joué la flèche rouge : grosse erreur. Trouve mieux.":
    'ضد الحاسوب، لعبت السهم الأحمر: خطأ كبير. جد أحسن منه.',
  'Coup {0} : tu as joué la flèche rouge. Trouve mieux.': 'النقلة {0}: لعبت السهم الأحمر. جد أحسن منه.',
  'Ton adversaire vient de jouer {0}. ': 'خصمك لعب للتو: {0}. ',
  'Tu as eu cette position {0} fois{1}. ': 'صادفت هذه الوضعية {0 مرات}{1}. ',
  ', surtout contre {0}': '، خصوصا ضد {0}',
  'Tes adversaires jouent souvent comme ça ({0} fois). ': 'خصومك يلعبون هكذا كثيرا ({0 مرات}). ',
  'Trouve une bonne réponse.': 'جد ردا جيدا.',
  'Trouve le meilleur coup.': 'جد أفضل نقلة.',
  'Mes propres fautes': 'أخطائي أنا',
  'Me défendre contre {0}': 'كيف أدافع ضد {0}',
  'Coup sûr ou gaffe': 'نقلة آمنة أم غلطة',
  'Mes erreurs dans cette partie': 'أخطائي في هذه المباراة',
  'Séance du jour': 'حصة اليوم',

  // chess/themes.js
  'Sauver ses pièces attaquées': 'إنقاذ القطع المهاجَمة',
  "Remarquer à temps qu'une pièce est attaquée, et choisir la meilleure façon de la sauver.":
    'أن تلاحظ في الوقت المناسب أن قطعة مهاجَمة، وتختار أحسن طريقة لإنقاذها.',
  "Après chaque coup adverse, demande-toi : qu'est-ce que ce coup attaque, et qu'est-ce qu'il ne défend plus ?":
    'بعد كل نقلة للخصم، اسأل نفسك: ماذا تهاجم هذه النقلة، وماذا لم تعد تحمي؟',
  'Compte les attaquants et les défenseurs de la pièce. Une pièce attaquée par une pièce moins chère est en danger même si elle est défendue.':
    'احسب المهاجمين والمدافعين عن القطعة. القطعة التي تهاجمها قطعة أرخص منها في خطر حتى لو كانت محمية.',
  'Cherche dans cet ordre : une contre-attaque plus forte, une fuite avec menace, une protection, puis une simple fuite.':
    'ابحث بهذا الترتيب: هجوم مضاد أقوى، هروب مع تهديد، حماية، ثم هروب عادي.',
  'Prendre ce qui est gratuit': 'خذ ما هو مجاني',
  'Voir les pièces que ton adversaire laisse sans défense avant de suivre ton propre plan.':
    'أن ترى القطع التي يتركها خصمك بدون حماية قبل أن تتبع خطتك.',
  'Avant chaque coup, regarde les prises possibles, même celles qui ont l’air absurdes.':
    'قبل كل نقلة، انظر إلى كل ما يمكن أخذه، حتى لو بدا غير معقول.',
  'Repère les pièces adverses que rien ne protège : ce sont tes cibles pour tout le reste de la partie.':
    'حدّد قطع الخصم التي لا يحميها شيء: هي أهدافك لبقية المباراة.',
  'Avant de prendre, vérifie une seule chose : que se passe-t-il si ton adversaire donne échec juste après ?':
    'قبل أن تأخذ، تحقّق من شيء واحد: ماذا يحدث لو أعطى خصمك كشا مباشرة بعدها؟',
  'La double attaque': 'الهجوم المزدوج',
  "Attaquer deux cibles d'un seul coup : ton adversaire ne peut en sauver qu'une.":
    'مهاجمة هدفين بضربة واحدة: خصمك لا يستطيع إنقاذ إلا واحد.',
  'Cherche deux cibles : le roi, la dame, ou des pièces sans défense.':
    'ابحث عن هدفين: الملك، الملكة، أو قطع بدون حماية.',
  "Pour le cavalier, regarde les cases d'où il attaque les deux. Des cibles sur la même couleur de case sont un bon signe.":
    'بالنسبة للحصان، انظر إلى الخانات التي يهاجم منها الاثنين. وجود الأهداف على خانات من نفس اللون علامة جيدة.',
  "Les doubles attaques les plus fortes commencent par un échec : l'adversaire n'a pas le choix.":
    'أقوى الهجمات المزدوجة تبدأ بكش: الخصم لا خيار له.',
  'En défense : ne laisse pas ton roi et ta dame sur deux cases accessibles au même cavalier.':
    'في الدفاع: لا تترك ملكك وملكتك في خانتين يصل إليهما نفس الحصان.',
  'Le clouage et l’enfilade': 'التثبيت والسيخ',
  'Exploiter deux pièces placées sur la même ligne ou la même diagonale.':
    'استغلال قطعتين على نفس الخط أو نفس القطر.',
  'Clouage : la pièce de devant ne peut plus bouger, car elle protège une pièce plus importante. Attaque-la une deuxième fois, avec un pion si possible.':
    'التثبيت: القطعة الأمامية لا تستطيع الحركة لأنها تحمي قطعة أهم. هاجمها مرة ثانية، وببيدق إن أمكن.',
  'Enfilade : la pièce importante est devant. Elle doit partir, et tu prends celle de derrière.':
    'السيخ: القطعة المهمة في الأمام. هي مضطرة للذهاب، فتأخذ التي وراءها.',
  "Une pièce clouée ne défend plus vraiment : ce qu'elle semble protéger est souvent à prendre.":
    'القطعة المثبّتة لا تحمي فعلا: ما يبدو أنها تحميه يمكن أخذه غالبا.',
  "En défense : évite d'aligner ton roi et ta dame face à une tour, un fou ou une dame.":
    'في الدفاع: تجنّب وضع ملكك وملكتك على خط واحد أمام قلعة أو فيل أو ملكة.',
  "L'attaque à la découverte": 'الهجوم المكشوف',
  "Bouger une pièce pour libérer l'attaque de celle qui est derrière.":
    'تحريك قطعة لتحرير هجوم القطعة التي وراءها.',
  'Repère tes tours, tes fous et ta dame qui visent une cible à travers une de tes propres pièces.':
    'حدّد قلاعك وأفيالك وملكتك التي تستهدف شيئا من خلال إحدى قطعك.',
  'La pièce qui bouge est libre de faire des dégâts : échec, prise, menace sur la dame.':
    'القطعة التي تتحرّك حرة في إحداث الضرر: كش، أخذ، أو تهديد الملكة.',
  "La découverte avec échec est la plus forte : l'autre pièce peut prendre presque n'importe quoi.":
    'الكشف مع كش هو الأقوى: القطعة الأخرى تستطيع أخذ أي شيء تقريبا.',
  "En défense : méfie-toi quand ta dame ou ton roi est en face d'une tour, même s'il y a une pièce entre les deux.":
    'في الدفاع: احذر عندما تكون ملكتك أو ملكك أمام قلعة، حتى لو كانت قطعة بينهما.',
  'Mater en un ou deux coups': 'كش مات في نقلة أو نقلتين',
  'Terminer la partie dès que le mat existe, au lieu de gagner du matériel.':
    'أنهِ المباراة بمجرد وجود كش مات، بدل ربح القطع.',
  'Regarde toujours tous les échecs possibles avant de jouer autre chose.':
    'انظر دائما إلى كل الكشات الممكنة قبل أن تلعب شيئا آخر.',
  'Compte les cases de fuite du roi. À zéro ou une case, cherche le mat sérieusement.':
    'احسب خانات هروب الملك. إذا كانت صفرا أو واحدة، ابحث عن كش مات بجد.',
  'Pour un mat en deux, cherche le coup qui enlève la dernière case de fuite, ou un échec qui force le roi.':
    'لكش مات في نقلتين، ابحث عن النقلة التي تزيل آخر خانة هروب، أو عن كش يجبر الملك.',
  'Le mat du couloir': 'مات الصف الأخير',
  'Punir un roi enfermé derrière ses pions, et ne jamais subir ce mat.':
    'معاقبة ملك محبوس وراء بيادقه، وعدم الوقوع أبدا في هذا المات.',
  'Si les trois pions devant le roi n’ont pas bougé, une tour ou une dame sur la dernière rangée fait mat.':
    'إذا لم تتحرّك البيادق الثلاثة أمام الملك، فإن قلعة أو ملكة في الصف الأخير تعطي كش مات.',
  'Cherche à éloigner ou à échanger la pièce qui garde cette rangée.':
    'حاول إبعاد أو مبادلة القطعة التي تحرس هذا الصف.',
  "En défense : donne une case de fuite à ton roi avec h3 ou h6 quand tu as un temps libre, surtout avant d'envoyer tes tours attaquer.":
    'في الدفاع: افتح خانة هروب لملكك بنقل البيدق إلى h3 أو h6 عندما يكون عندك وقت، خصوصا قبل إرسال قلاعك للهجوم.',
  'Parer une menace de mat': 'صدّ تهديد بكش مات',
  'Voir la menace un coup avant, et trouver la défense qui ne coûte rien.':
    'أن ترى التهديد قبله بنقلة، وتجد الدفاع الذي لا يكلّف شيئا.',
  'Quand la dame adverse s’approche de ton roi, demande-toi : si je ne fais rien, y a-t-il mat ?':
    'عندما تقترب ملكة الخصم من ملكك، اسأل نفسك: إذا لم أفعل شيئا، هل هناك كش مات؟',
  'Trois défenses : bloquer la ligne, protéger la case du mat, ou donner de l’air au roi.':
    'ثلاث طرق للدفاع: سدّ الخط، حماية خانة المات، أو فتح متنفّس للملك.',
  'Préfère la défense qui attaque quelque chose en même temps.': 'فضّل الدفاع الذي يهاجم شيئا في نفس الوقت.',
  "Un cavalier en f3 ou f6 garde h2 ou h7 : ne l'éloigne pas sans raison.":
    'الحصان في f3 أو f6 يحرس h2 أو h7: لا تبعده بدون سبب.',
  'La méthode avant chaque coup': 'الطريقة قبل كل نقلة',
  'Une routine de quelques secondes qui évite la plupart des gaffes.':
    'عادة تأخذ بضع ثوان وتجنّبك معظم الغلطات الكبيرة.',
  "Regarde le coup que ton adversaire vient de jouer. Qu'est-ce qu'il attaque maintenant ? Qu'est-ce qu'il ne défend plus ?":
    'انظر إلى النقلة التي لعبها خصمك. ماذا تهاجم الآن؟ ماذا لم تعد تحمي؟',
  'Cherche dans cet ordre : tes échecs, tes prises, tes menaces.':
    'ابحث بهذا الترتيب: كشاتك، ما يمكنك أخذه، تهديداتك.',
  'Choisis un coup, mais ne le joue pas encore.': 'اختر نقلة، لكن لا تلعبها بعد.',
  'Imagine-le sur l’échiquier, et refais la même recherche pour ton adversaire : ses échecs, ses prises, ses menaces.':
    'تخيّلها على الرقعة، وأعد نفس البحث لخصمك: كشاته، ما يمكنه أخذه، تهديداته.',
  'Si rien ne te gêne, joue. Dans une position calme, tout cela prend trois secondes.':
    'إذا لم يزعجك شيء، العب. في وضعية هادئة، كل هذا يأخذ ثلاث ثوان.',
  "Échanger quand tu as l'avantage": 'التبادل عندما تكون متفوقا',
  'Transformer une pièce de plus en victoire, sans prendre de risque.':
    'تحويل قطعة زائدة إلى فوز، بدون مخاطرة.',
  'Avec une pièce de plus, échange les pièces, pas les pions. Moins il reste de pièces, plus ton avantage pèse.':
    'عندما تكون عندك قطعة زائدة، بادل القطع وليس البيادق. كلما قلّت القطع، زاد وزن تفوّقك.',
  "Propose surtout l'échange des dames : sans dame, ton adversaire n'a presque plus d'attaque.":
    'اقترح خصوصا تبادل الملكتين: بدون ملكة، يكاد هجوم خصمك يختفي.',
  'Avant de chercher un gain de plus, enlève les menaces adverses.':
    'قبل أن تبحث عن ربح آخر، أزل تهديدات الخصم.',
  "Quand tu es en retard de matériel, fais l'inverse : garde les pièces et complique le jeu.":
    'عندما تكون متأخرا في القطع، افعل العكس: احتفظ بالقطع وعقّد اللعب.',
  'Tu as un fou de plus. Échange les pièces et gagne.': 'عندك فيل زائد. بادل القطع واربح.',
  'Attaquer un roi roqué : le sacrifice en h7': 'الهجوم على ملك مبيّت: التضحية في h7',
  'Reconnaître le moment où ton fou peut se donner en h7 pour ouvrir le roi.':
    'معرفة اللحظة التي يمكن فيها لفيلك أن يضحّي بنفسه في h7 لكشف الملك.',
  'Il faut trois choses : un fou qui vise h7, un cavalier qui peut aller en g5, et une dame qui peut aller en h5.':
    'تلزم ثلاثة أشياء: فيل يستهدف h7، حصان يستطيع الذهاب إلى g5، وملكة تستطيع الذهاب إلى h5.',
  "Vérifie que le cavalier noir n'est plus en f6 : c'est lui qui défend h7.":
    'تحقّق أن الحصان الأسود لم يعد في f6: هو الذي يحمي h7.',
  'Ton pion en e5 aide beaucoup : il chasse ce cavalier et prend des cases au roi.':
    'بيدقك في e5 يساعد كثيرا: يطرد هذا الحصان ويأخذ خانات من الملك.',
  "Si une des trois conditions manque, prépare-la d'abord.": 'إذا نقص شرط من الثلاثة، حضّره أولا.',
  'Sacrifie en h7 et mène l’attaque jusqu’au bout.': 'ضحّ في h7 وقُد الهجوم إلى آخره.',
  'Les tours : colonne ouverte et septième rangée': 'القلاع: العمود المفتوح والصف السابع',
  "Donner du travail à tes tours : c'est souvent le meilleur plan quand tu ne sais pas quoi jouer.":
    'أعط شغلا لقلاعك: غالبا هي أحسن خطة عندما لا تعرف ماذا تلعب.',
  'Dès qu’une colonne n’a plus de pion, mets-y une tour avant ton adversaire.':
    'بمجرد أن يخلو عمود من البيادق، ضع فيه قلعة قبل خصمك.',
  'Entre ensuite sur la septième rangée : la tour attaque les pions et enferme le roi.':
    'بعدها ادخل إلى الصف السابع: القلعة تهاجم البيادق وتحبس الملك.',
  'Avec deux tours, place-les l’une derrière l’autre sur la même colonne.':
    'إذا كانت عندك قلعتان، ضعهما واحدة وراء الأخرى في نفس العمود.',
  "Une tour active vaut souvent mieux qu'un pion.": 'القلعة النشيطة تساوي غالبا أكثر من بيدق.',
  'Prends la septième rangée et essaie de gagner un pion.': 'خذ الصف السابع وحاول ربح بيدق.',
  'Jouer contre un pion isolé': 'اللعب ضد بيدق معزول',
  "Attaquer un pion qu'aucun autre pion ne peut défendre.": 'مهاجمة بيدق لا يستطيع أي بيدق آخر حمايته.',
  'Bloque-le : place une pièce juste devant, un cavalier de préférence.':
    'أوقفه: ضع قطعة أمامه مباشرة، ويُفضّل حصان.',
  'Attaque-le ensuite avec tes tours et ta dame sur la même colonne.':
    'بعدها هاجمه بقلاعك وملكتك في نفس العمود.',
  'Échange les pièces légères : le pion devient une vraie faiblesse en finale.':
    'بادل القطع الخفيفة: يصبح البيدق ضعفا حقيقيا في النهاية.',
  'Si c’est toi qui as le pion isolé, garde les pièces et attaque avant la finale.':
    'إذا كان البيدق المعزول عندك أنت، احتفظ بالقطع وهاجم قبل النهاية.',
  'Bloque le pion d4, attaque-le et essaie de le gagner.': 'أوقف البيدق d4، هاجمه وحاول أن تربحه.',
  'Mater avec la dame': 'كش مات بالملكة',
  'Mater avec le roi et la dame, sans tomber dans le pat.':
    'كش مات بالملك والملكة، دون الوقوع في التعادل بالاختناق.',
  "Place ta dame à un saut de cavalier du roi adverse : il n'a plus que quelques cases.":
    'ضع ملكتك على بعد قفزة حصان من ملك الخصم: لن تبقى له إلا خانات قليلة.',
  "Quand il bouge, copie son déplacement avec ta dame. Il finit au bord de l'échiquier.":
    'عندما يتحرّك، قلّد حركته بملكتك. سينتهي في حافة الرقعة.',
  'Au bord, arrête la dame et laisse-lui deux cases. Fais venir ton roi.':
    'عند الحافة، أوقف الملكة واترك له خانتين. قرّب ملكك.',
  "Avant chaque coup, vérifie qu'il lui reste une case : sinon, c'est pat et la partie est nulle.":
    'قبل كل نقلة، تحقّق أنه بقيت له خانة: وإلا فهو اختناق والمباراة تعادل.',
  'Mate avec la dame, sans pat.': 'أعط كش مات بالملكة، بدون اختناق.',
  "Mater avec deux tours : l'escalier": 'كش مات بقلعتين: السلّم',
  'Pousser le roi au bord, rangée par rangée.': 'دفع الملك إلى الحافة، صفا بعد صف.',
  'Une tour coupe une rangée, la suivante donne échec sur la rangée voisine. Puis on alterne.':
    'قلعة تقطع صفا، والثانية تعطي كشا في الصف المجاور. ثم تتناوبان.',
  "Si le roi s'approche d'une tour, déplace-la à l'autre bout de sa rangée.":
    'إذا اقترب الملك من قلعة، انقلها إلى الطرف الآخر من صفها.',
  "Tu n'as pas besoin de ton roi.": 'لا تحتاج إلى ملكك.',
  'Mate avec les deux tours.': 'أعط كش مات بالقلعتين.',
  'Mater avec une tour': 'كش مات بقلعة واحدة',
  'Mater avec le roi et une seule tour. Plus long, mais toujours gagné.':
    'كش مات بالملك وقلعة واحدة. أطول، لكنه رابح دائما.',
  'La tour enferme le roi adverse dans un rectangle. À chaque fois que possible, réduis ce rectangle.':
    'القلعة تحبس ملك الخصم في مستطيل. كلما أمكن، صغّر هذا المستطيل.',
  'Ton roi avance pour protéger la tour et gagner du terrain.': 'ملكك يتقدّم ليحمي القلعة ويربح المساحة.',
  'Quand les deux rois se font face avec une case entre eux, un échec de la tour le fait reculer.':
    'عندما يتقابل الملكان وبينهما خانة، كش القلعة يجبره على الرجوع.',
  "Si tu n'as rien de mieux, joue un coup d'attente avec la tour, le long de sa ligne.":
    'إذا لم يكن عندك أحسن، العب نقلة انتظار بالقلعة على طول خطها.',
  'Mate avec la tour en moins de 50 coups.': 'أعط كش مات بالقلعة في أقل من 50 نقلة.',
  'La règle du carré': 'قاعدة المربّع',
  "Savoir d'un coup d'œil si un roi rattrape un pion.": 'أن تعرف بنظرة واحدة هل يلحق الملك بالبيدق.',
  "Trace un carré dont un côté va du pion jusqu'à sa case de promotion.":
    'ارسم مربّعا ضلعه من البيدق إلى خانة ترقيته.',
  'Si le roi adverse peut entrer dans ce carré à son tour, il rattrape le pion. Sinon, le pion passe.':
    'إذا استطاع ملك الخصم دخول هذا المربّع في دوره، يلحق بالبيدق. وإلا فالبيدق يمر.',
  'Attention : depuis sa case de départ, un pion avance de deux cases. Compte à partir de la case suivante.':
    'انتبه: من خانته الأولى، يتقدّم البيدق خانتين. احسب من الخانة التالية.',
  'Le pion passe-t-il ? Promeus-le, puis mate.': 'هل يمر البيدق؟ رقّه، ثم أعط كش مات.',
  'Roi et pion : l’opposition': 'ملك وبيدق: التقابل',
  'Gagner avec un seul pion de plus, là où beaucoup de parties se jouent.':
    'الفوز ببيدق واحد زائد، حيث تُحسم كثير من المباريات.',
  'Le roi passe devant le pion, pas derrière.': 'الملك يمشي أمام البيدق، لا وراءه.',
  "Deux rois face à face avec une case entre eux : celui qui n'a pas le trait a l'opposition, et l'autre doit céder.":
    'ملكان متقابلان بينهما خانة: من ليس عليه الدور يملك التقابل، والآخر مضطر للتراجع.',
  "Avec ton roi sur la sixième rangée devant ton pion, c'est gagné quel que soit le trait (sauf avec un pion au bord).":
    'إذا كان ملكك في الصف السادس أمام بيدقك، فأنت رابح مهما كان الدور (إلا مع بيدق في الحافة).',
  "En défense, garde ton roi juste devant le pion et reprends l'opposition.":
    'في الدفاع، احتفظ بملكك أمام البيدق مباشرة واسترجع التقابل.',
  'Fais passer ton roi devant le pion, puis promeus-le.': 'مرّر ملكك أمام البيدق، ثم رقّه.',
  'Sauver la nulle contre un pion': 'إنقاذ التعادل ضد بيدق',
  'Tenir une finale perdue en apparence, avec ton roi seul.': 'الصمود في نهاية تبدو خاسرة، بملكك وحده.',
  'Reste devant le pion, sur la même colonne.': 'ابق أمام البيدق، في نفس العمود.',
  'Quand tu dois reculer, recule tout droit. Un pas de côté perd.':
    'عندما تضطر للرجوع، ارجع في خط مستقيم. خطوة جانبية تخسر.',
  "Quand le roi adverse avance à côté de son pion, mets-toi juste en face de lui : c'est l'opposition.":
    'عندما يتقدّم ملك الخصم بجانب بيدقه، قف أمامه مباشرة: هذا هو التقابل.',
  'À la fin, soit tu prends le pion, soit tu es pat.': 'في الأخير، إما تأخذ البيدق وإما تتعادل بالاختناق.',
  'Tiens la nulle pendant 15 coups.': 'حافظ على التعادل 15 نقلة.',
  'Le pion passé éloigné': 'البيدق الحر البعيد',
  "Se servir d'un pion pour attirer le roi adverse loin des autres.":
    'استعمال بيدق لجذب ملك الخصم بعيدا عن البقية.',
  'Un pion passé loin des autres oblige le roi adverse à partir le chercher.':
    'بيدق حر بعيد عن الآخرين يجبر ملك الخصم على الذهاب إليه.',
  'Pendant ce temps, ton roi va manger ses pions de l’autre côté.':
    'في هذه الأثناء، يذهب ملكك ليأكل بيادقه في الجهة الأخرى.',
  'Avance d’abord ton roi au centre. Pousse le pion au moment où l’autre roi doit choisir.':
    'قدّم ملكك إلى الوسط أولا. ادفع البيدق عندما يضطر الملك الآخر إلى الاختيار.',
  'Utilise ton pion a pour gagner les pions de l’aile roi.':
    'استعمل بيدقك في العمود a لتربح بيادق جناح الملك.',
  'Dame contre pion presque promu': 'ملكة ضد بيدق على وشك الترقية',
  'Arrêter un pion à une case de la promotion, puis gagner.': 'إيقاف بيدق على بعد خانة من الترقية، ثم الفوز.',
  'Approche ta dame avec des échecs et des clouages.': 'قرّب ملكتك بالكشات والتثبيت.',
  "Quand le roi adverse est obligé de se mettre devant son pion, avance ton propre roi d'une case.":
    'عندما يضطر ملك الخصم للوقوف أمام بيدقه، قدّم ملكك خانة.',
  'Recommence jusqu’à prendre le pion ou mater.': 'أعد ذلك حتى تأخذ البيدق أو تعطي كش مات.',
  'Exception : avec un pion a, c, f ou h, l’adversaire peut souvent annuler si ton roi est loin.':
    'استثناء: مع بيدق في a أو c أو f أو h، يستطيع الخصم التعادل غالبا إذا كان ملكك بعيدا.',
  'Empêche la promotion et gagne.': 'امنع الترقية واربح.',
  'Gagner avec une pièce de plus': 'الفوز بقطعة زائدة',
  'Transformer un cavalier de plus en victoire, avec des pions des deux côtés.':
    'تحويل حصان زائد إلى فوز، مع وجود بيادق في الجهتين.',
  'Commence par ton roi : amène-le au centre.': 'ابدأ بملكك: خذه إلى الوسط.',
  'Attaque un pion avec ta pièce et ton roi en même temps : il ne pourra pas être défendu assez.':
    'هاجم بيدقا بقطعتك وملكك معا: لن يستطيع حمايته بما يكفي.',
  'Crée un pion passé, puis pousse-le avec ton roi à côté.': 'اصنع بيدقا حرا، ثم ادفعه وملكك بجانبه.',
  "Évite d'échanger tous les pions : seul, ton cavalier ne peut pas mater.":
    'تجنّب مبادلة كل البيادق: الحصان وحده لا يستطيع إعطاء كش مات.',
  'Tu as un cavalier de plus. Gagne des pions, puis promeus.': 'عندك حصان زائد. اربح بيادق، ثم رقّ واحدا.',
  'Finale de tours : tenir la nulle': 'نهاية القلاع: الحفاظ على التعادل',
  'La défense de Philidor, la plus utile quand tu as un pion de moins.':
    'دفاع فيليدور، الأنفع عندما ينقصك بيدق.',
  'Ton roi reste sur la case de promotion, ou juste à côté.': 'ملكك يبقى في خانة الترقية أو بجانبها مباشرة.',
  'Garde ta tour sur la sixième rangée : le roi adverse ne peut pas avancer.':
    'احتفظ بقلعتك في الصف السادس: ملك الخصم لا يستطيع التقدّم.',
  'Dès que le pion arrive sur cette rangée, descends ta tour tout en bas.':
    'بمجرد وصول البيدق إلى هذا الصف، أنزل قلعتك إلى آخر الرقعة.',
  "Donne alors des échecs par derrière : le roi adverse n'a plus d'abri.":
    'عندها أعط كشات من الوراء: ملك الخصم لم يعد له مأوى.',
  'Finale de tours : construire le pont': 'نهاية القلاع: بناء الجسر',
  'Gagner la finale la plus fréquente : tour et pion contre tour.':
    'الفوز بالنهاية الأكثر شيوعا: قلعة وبيدق ضد قلعة.',
  'Ton roi est devant ton pion, sur la case de promotion. La tour adverse te donne des échecs.':
    'ملكك أمام بيدقك، في خانة الترقية. قلعة الخصم تعطيك كشات.',
  "Repousse d'abord le roi adverse d'une colonne avec un échec.": 'أبعد أولا ملك الخصم عمودا واحدا بكش.',
  'Place ta tour sur la quatrième rangée : elle servira de bouclier.': 'ضع قلعتك في الصف الرابع: ستكون درعا.',
  'Sors ton roi : quand les échecs arrivent, ta tour s’interpose.':
    'أخرج ملكك: عندما تأتي الكشات، تقف قلعتك بينهما.',
  'Construis le pont et fais une dame.': 'ابن الجسر واحصل على ملكة.',
  'Une de tes pièces est attaquée. Trouve la meilleure réponse.': 'إحدى قطعك مهاجَمة. جد أحسن رد.',
  'Ton adversaire a oublié quelque chose. Trouve-le.': 'خصمك نسي شيئا. جده.',
  'Attaque deux cibles en même temps.': 'هاجم هدفين في نفس الوقت.',
  'Profite de deux pièces alignées.': 'استغل قطعتين على خط واحد.',
  "Libère l'attaque d'une pièce qui est derrière.": 'حرّر هجوم قطعة توجد في الوراء.',
  'Trouve le mat en un coup.': 'جد كش مات في نقلة واحدة.',
  'Trouve le mat en deux coups.': 'جد كش مات في نقلتين.',
  'Le roi est enfermé : trouve le mat.': 'الملك محبوس: جد كش مات.',
  'Ton adversaire menace mat. Trouve la bonne défense.': 'خصمك يهدّد بكش مات. جد الدفاع الصحيح.',

  // chess/why.js
  '{0} : échec et mat.': '{0}: كش مات.',
  '{0} {1}.': '{0}: {1}.',
  'Ton roi est en échec': 'ملكك في كش',
  'Il faut d’abord parer cet échec.': 'يجب أولا صدّ هذا الكش.',
  'il te mate en {0} coup{1}': 'يعطيك كش مات في {0 نقلات}',
  'il gagne {0}': 'يربح {0}',
  'D’abord, le danger': 'أولا، الخطر',
  'Si tu ne fais rien, ton adversaire joue {0} : échec et mat.': 'إذا لم تفعل شيئا، يلعب خصمك {0}: كش مات.',
  'Si tu ne fais rien, ton adversaire joue {0} et {1}.': 'إذا لم تفعل شيئا، يلعب خصمك {0} و{1}.',
  'Ce qu’il menace': 'ما يهدّد به',
  'Ce qu’il vise': 'ما يستهدفه',
  'Et ton coup ?': 'ونقلتك؟',
  'Tu as joué {0}.': 'لعبت {0}.',
  '{0} garde l’avantage, mais tu avais un mat en {1}.':
    '{0} تحافظ على الأفضلية، لكن كان عندك كش مات في {1 نقلات}.',
  '{0} n’est pas mauvais : tes chances sont presque les mêmes ({1} au lieu de {2}).':
    '{0} ليست سيئة: حظوظك تقريبا نفسها ({1} بدل {2}).',
  'Tes chances tombent à {0}, au lieu de {1}.': 'حظوظك تنزل إلى {0} بدل {1}.',
  'Et tu ne peux plus éviter le mat.': 'ولم يعد بإمكانك تفادي كش مات.',
  'Au bout de cette suite, tu perds {0}.': 'في نهاية هذه التتمة، تخسر {0}.',
  'Le mat forcé n’est plus là.': 'كش مات الإجباري لم يعد موجودا.',
  'Tu gagnes moins qu’avec le bon coup : {0} de chances au lieu de {1}.':
    'تربح أقل مما تعطيه النقلة الجيدة: {0} من الحظوظ بدل {1}.',
  'Il continue': 'يواصل',
  'Pourquoi ça ne marche pas': 'لماذا لا تنجح',
  'Ton adversaire répond : {0}': 'خصمك يردّ: {0}',
  'Ton coup dans la partie': 'نقلتك في المباراة',
  'Le bon coup': 'النقلة الجيدة',
  Résultat: 'النتيجة',
  'Le danger est écarté.': 'زال الخطر.',
  'Pourquoi ce coup ?': 'لماذا هذه النقلة؟',
  'Je prépare l’explication…': 'أحضّر الشرح…',
  'Je n’ai pas d’explication sûre pour ce coup.': 'ليس عندي شرح مؤكّد لهذه النقلة.',

  // chess/words.js
  roi: 'الملك',
  dame: 'الملكة',
  tour: 'القلعة',
  fou: 'الفيل',
  cavalier: 'الحصان',
  pion: 'البيدق',
  'grand roque': 'تبييت طويل',
  'petit roque': 'تبييت قصير',
  prend: 'يأخذ',
  'et devient {0}': 'ويترقّى إلى {0}',
  mat: 'كش مات',
  'la {0}': '{0}',
  'le {0}': '{0}',
  'Très bon coup': 'نقلة ممتازة',
  'Bon coup': 'نقلة جيدة',
  Imprécision: 'غير دقيقة',
  Erreur: 'خطأ',
  Gaffe: 'غلطة فادحة',

  // data/chesscom.js
  'chess.com demande de patienter. Nouvel essai à partir de {0}.':
    'موقع chess.com يطلب الانتظار. محاولة جديدة ابتداء من {0}.',
  'chess.com est injoignable. Vérifie ta connexion.': 'لا يمكن الوصول إلى chess.com. تحقّق من اتصالك.',
  'chess.com a répondu par une erreur ({0}).': 'أجاب chess.com بخطأ ({0}).',

  // data/sync.js
  '{0} à {1}': '{0} على {1}',
  'Hors ligne. Tes nouvelles parties arriveront avec Internet.':
    'بدون إنترنت. مبارياتك الجديدة ستصل عند عودة الاتصال.',
  'Recherche de nouvelles parties…': 'جاري البحث عن مباريات جديدة…',
  ', reçue {0} min après la fin': '، وصلت بعد {0} د من نهايتها',
  '{0} nouvelle{1}': 'جديد: {0 مباريات}',
  'Rien de nouveau': 'لا جديد',
  '{0}{1}, vérifié à {2}.': '{0}{1}، آخر تحقّق {2}.',

  // views/defence.js
  '{0} partie{1}, {2} des points pour toi': '{0 مباريات}، {2} من النقاط لك',
  'Dans tes parties contre {0}': 'في مبارياتك ضد {0}',
  'Vue {0} fois, {1} des points pour toi.': 'ظهرت {0 مرات}، {1} من النقاط لك.',
  'Vue {0} fois chez tes adversaires.': 'ظهرت {0 مرات} عند خصومك.',
  '{0} grosse{1} erreur{2} ici.': '{0 أخطاء كبيرة} هنا.',
  "D'habitude, tu joues {0}.": 'عادة تلعب {0}.',
  'Ici, tout part de ce que tes adversaires jouent vraiment contre toi. Plus tu joues, plus la liste se précise.':
    'هنا كل شيء مبني على ما يلعبه خصومك فعلا ضدك. كلما لعبت أكثر، صارت اللائحة أدق.',
  'M’entraîner à répondre': 'تدرّب على الرد',
  'Les positions à préparer': 'الوضعيات التي يجب تحضيرها',
  'Elles reviennent souvent. Celles où tu perds le plus de points sont en premier.':
    'تتكرّر كثيرا. التي تخسر فيها أكبر عدد من النقاط تأتي أولا.',
  'Il me faut un peu plus de parties pour trouver les positions qui reviennent.':
    'أحتاج إلى مباريات أكثر قليلا لأجد الوضعيات التي تتكرّر.',
  'Quand ils ont les blancs': 'عندما يلعبون بالأبيض',
  'Quand ils ont les noirs': 'عندما يلعبون بالأسود',
  'Contre un adversaire précis': 'ضد خصم معيّن',
  "S'entraîner contre ses débuts": 'التدرّب ضد بداياته',

  // views/errors.js
  'en baisse : {0} contre {1}': 'في انخفاض: {0} مقابل {1}',
  'en hausse : {0} contre {1}': 'في ارتفاع: {0} مقابل {1}',
  "{0} partie{1} {2} à analyser. Garde l'appli ouverte, le bilan se complète tout seul.":
    'بقيت {0 مباريات} {2} للتحليل. اترك التطبيق مفتوحا، الحصيلة تكتمل وحدها.',
  'Bilan en préparation': 'الحصيلة قيد التحضير',
  "Il faut au moins {0} parties {1} analysées. Il y en a {2} pour l'instant.":
    'أحتاج إلى تحليل {0 مباريات} {1} على الأقل. عندي الآن {2}.',
  'Ton erreur n° 1': 'خطؤك رقم 1',
  "M'entraîner sur mes propres fautes": 'تدرّب على أخطائي أنا',
  'Toutes tes grosses erreurs': 'كل أخطائك الكبيرة',
  '{0} erreurs dans tes {1} dernières parties {2} analysées. Touche une ligne pour voir le détail. La tendance compare tes {3} dernières parties aux {4} précédentes.':
    '{0 أخطاء} في آخر {1 مباريات} {2} تم تحليلها. المس سطرا لترى التفاصيل. الاتجاه يقارن آخر {3 مباريات} بـ {4} التي قبلها.',
  'Pièce {0}. ': 'قطعة {0}. ',
  'Déjà travaillée.': 'سبق التدرّب عليها.',
  'Contre {0}, le {1}': 'ضد {0}، يوم {1}',
  '{0} fois : pièce {1}': '{0 مرات}: قطعة {1}',
  "M'entraîner sur ces positions": 'تدرّب على هذه الوضعيات',
  '{0} position{1} déjà réussie{2}, plus proposée{3}.': '{0} وضعية نجحت فيها ولن تُعرض مجددا.',
  'Leçons pour la corriger': 'دروس لتصحيحه',
  "{0} erreur{1}, les plus récentes d'abord": '{0 أخطاء}، الأحدث أولا',
  'Voir plus': 'عرض المزيد',

  // views/explorer.js
  'Partie nulle.': 'المباراة تعادل.',
  'La position se répète : partie nulle.': 'الوضعية تتكرّر: تعادل.',
  'Échec et mat : les Noirs gagnent.': 'كش مات: الأسود يفوز.',
  'Échec et mat : les Blancs gagnent.': 'كش مات: الأبيض يفوز.',
  'Tu es mat.': 'كش مات عليك.',
  'Échec et mat, bravo !': 'كش مات، أحسنت!',
  'À toi de jouer': 'دورك',
  'À deux sur le même téléphone': 'لاعبان على نفس الهاتف',
  'Aux Blancs de jouer.': 'الدور على الأبيض.',
  'Aux Noirs de jouer.': 'الدور على الأسود.',
  'Tes chances passent de {0} % à {1} %.': 'حظوظك تنتقل من {0}% إلى {1}%.',
  "C'est le meilleur coup.": 'هذه أفضل نقلة.',
  'Je regarde ce coup…': 'أنظر إلى هذه النقلة…',
  "Joue les deux camps, ou laisse l'ordinateur répondre. Je te dis si le coup est bon.":
    'العب بالفريقين، أو اترك الحاسوب يرد. سأقول لك هل النقلة جيدة.',
  "Touche une pièce, puis sa case d'arrivée. Je te dis si le coup est bon.":
    'المس قطعة، ثم خانة الوصول. سأقول لك هل النقلة جيدة.',
  "L'ordinateur répond {0}. À toi.": 'الحاسوب يرد: {0}. دورك.',
  "L'ordinateur répond…": 'الحاسوب يرد…',
  'Continue avec ▶, ou joue ton propre coup.': 'واصل بـ ▶، أو العب نقلتك.',
  'Toute la suite': 'كل التتمة',
  'Meilleur coup': 'أفضل نقلة',
  Reprendre: 'واصل',
  "Adversaire : l'ordi": 'الخصم: الحاسوب',
  'Ligne de départ': 'تفريعة البداية',
  "Ligne de l'ordi": 'تفريعة الحاسوب',
  'Adversaire : moi': 'الخصم: أنا',
  'Son coup': 'نقلته',
  'Le coup suivant': 'النقلة التالية',

  // views/free.js
  'Avec l’avis du moteur': 'مع رأي المحرّك',
  'À deux, sans aide': 'لاعبان، بدون مساعدة',
  'Retourner l’échiquier': 'اقلب الرقعة',
  'Tout remettre': 'أعد كل شيء',
  'Continuer contre l’ordinateur': 'واصل ضد الحاسوب',

  // views/game.js
  'Tu quittes ici les coups connus.': 'هنا تخرج عن النقلات المعروفة.',
  'Ton adversaire quitte ici les coups connus.': 'هنا يخرج خصمك عن النقلات المعروفة.',
  'Le moteur démarre…': 'المحرّك يشتغل…',
  'Premier avis': 'رأي أولي',
  "Tu peux déjà regarder, j'affine l'analyse": 'يمكنك أن تتفرّج الآن، وأنا أدقّق التحليل',
  "L'analyse s'est arrêtée ({0}).": 'توقّف التحليل ({0}).',
  Réessayer: 'حاول مجددا',
  'Pourquoi tu as perdu': 'لماذا خسرت',
  "Ce qu'il faut retenir": 'ما يجب أن تتذكّره',
  'Pourquoi ça finit en nulle': 'لماذا انتهت بالتعادل',
  'ta précision': 'دقّتك',
  'la sienne': 'دقّته',
  'erreur{0} de ta part': 'أخطاء منك',
  'Tes erreurs': 'أخطاؤك',
  'Refaire ces coups': 'أعد هذه النقلات',
  'Revenir à la partie': 'الرجوع إلى المباراة',
  'Analyse…': 'تحليل…',
  'Mes erreurs ({0})': 'أخطائي ({0})',
  'Aucune erreur': 'لا أخطاء',
  'Erreur {0} sur {1}': 'الخطأ {0} من {1}',
  'Il fallait jouer {0}.': 'كان يجب لعب {0}.',
  'Voir la solution': 'شاهد الحل',
  'Voir la punition': 'شاهد العقاب',
  'Essayer moi-même': 'أجرّب بنفسي',
  "Rejouer contre l'ordi": 'أعد اللعب ضد الحاسوب',
  'Position de départ': 'وضعية البداية',
  'Essayer mes propres coups': 'أجرّب نقلاتي',
  "C'est le coup choisi par le moteur.": 'هذه هي النقلة التي اختارها المحرّك.',
  'Rien à redire.': 'لا ملاحظة.',
  'Le meilleur coup et sa suite': 'أفضل نقلة وتتمتها',
  'La punition expliquée': 'شرح العقاب',
  'La suite expliquée': 'شرح التتمة',
  "Rejouer cette position contre l'ordinateur": 'العب هذه الوضعية ضد الحاسوب',
  'La punition': 'العقاب',
  'La suite': 'التتمة',
  'position du coup {0} contre {1}': 'وضعية النقلة {0} ضد {1}',

  // views/home.js
  '{0} exercices sur {1}': 'التمارين: {0} من {1}',
  'Objectif du jour atteint. Tu peux continuer, ou revenir demain.':
    'هدف اليوم تحقّق. يمكنك أن تواصل، أو ترجع غدا.',
  'Encore {0} exercice{1} pour remplir ta journée.': 'بقي لك {0 تمارين} لتكمل يومك.',
  'Tes propres fautes, tes ouvertures et ce que jouent tes adversaires : environ 10 minutes.':
    'أخطاؤك أنت، افتتاحاتك وما يلعبه خصومك: حوالي 10 دقائق.',
  "{0} jour{1} d'affilée": '{0 أيام} على التوالي',
  "Aujourd'hui": 'اليوم',
  'Ta séance du jour': 'حصتك اليوم',
  Continuer: 'واصل',
  Commencer: 'ابدأ',
  'Analyse en cours : {0} %': 'التحليل جار: {0}%',
  "Touche pour lancer l'analyse.": 'المس لبدء التحليل.',
  'Le {0}': 'يوم {0}',
  'Corriger mes {0} erreurs': 'صحّح أخطائي ({0})',
  'Corriger mon erreur': 'صحّح خطئي',
  'Trouve le coup gagnant et fais monter ton score': 'جد النقلة الرابحة وارفع نقاطك',
  'Repérer le danger avant de jouer': 'انتبه للخطر قبل أن تلعب',
  'Trois minutes de tactique': 'ثلاث دقائق من التكتيك',
  'Gagner mes parties gagnées': 'أربح مبارياتي الرابحة',
  '{0} parties à rejouer': '{0 مباريات} لإعادة اللعب',
  'Finir quand tu es devant': 'كيف تنهي المباراة وأنت متفوق',
  'Joue les deux camps, avec l’avis du moteur': 'العب بالفريقين، مع رأي المحرّك',
  'Contre ce que jouent tes adversaires': 'ضد ما يلعبه خصومك',
  'Ce que tes parties disent de toi': 'ما تقوله مبارياتك عنك',
  '{0} faute{1} corrigée{2} sur {3}': 'أخطاء صحّحتها: {0} من {3}',
  'Voir mon profil complet': 'شاهد ملفي الكامل',
  'Ton objectif du moment': 'هدفك حاليا',
  "C'est ton erreur n° 1 : {0} fois dans tes {1} dernières parties {2}.":
    'هذا خطؤك رقم 1: {0 مرات} في آخر {1 مباريات} {2}.',
  'Voir les erreurs': 'شاهد الأخطاء',
  "M'entraîner": 'أتدرّب',
  'avantages gagnés': 'تفوّق تحوّل إلى فوز',
  'Où tu en es': 'أين وصلت',
  '{0} Voir mes progrès': '{0} شاهد تقدّمي',
  'Cette semaine : {0} partie{1}, {2}.': 'هذا الأسبوع: {0 مباريات}، {2}.',
  'Aucune partie cette semaine.': 'لا مباريات هذا الأسبوع.',
  'Nouvelle version prête : l’ouvrir': 'نسخة جديدة جاهزة: افتحها',
  'Je prépare l’appli pour fonctionner sans Internet : {0} %. Garde-la ouverte.':
    'أحضّر التطبيق ليعمل بدون إنترنت: {0}%. اتركه مفتوحا.',
  'Prêt : tu peux tout utiliser sans Internet.{0}': 'جاهز: يمكنك استعمال كل شيء بدون إنترنت.{0}',
  ' Place prise : {0} Mo.': ' المساحة المستعملة: {0} ميغا.',
  'Pas encore prêt. Rouvre l’appli avec Internet pour finir le téléchargement.':
    'ليس جاهزا بعد. افتح التطبيق مع الإنترنت لإكمال التحميل.',
  'Hors ligne': 'بدون إنترنت',
  'Bienvenue {0}': 'مرحبا {0}',
  'Tes parties arrivent, garde l’appli ouverte.': 'مبارياتك في الطريق، اترك التطبيق مفتوحا.',
  'Aucune partie trouvée pour l’instant. Joue une partie sur chess.com, ou commence par les exercices : tout le reste fonctionne déjà.':
    'لا توجد مباريات حاليا. العب مباراة في chess.com، أو ابدأ بالتمارين: كل الباقي يعمل من الآن.',
  Joueur: 'اللاعب',
  '. Chaque joueur a ses propres parties, analyses et progrès.': '. لكل لاعب مبارياته وتحليلاته وتقدّمه.',
  'Partager l’appli': 'شارك التطبيق',
  'Ta dernière partie': 'آخر مباراة لك',
  "S'entraîner": 'تدرّب',
  'Adresse copiée': 'تم نسخ الرابط',

  // views/importDialog.js
  '{0} partie{1} ajoutée{2}.': 'أُضيفت {0 مباريات}.',
  'Chargement…': 'جاري التحميل…',
  'Aucune partie reconnue. Copie bien tout le PGN.': 'لم أتعرّف على أي مباراة. انسخ PGN كاملا.',

  // views/learn.js
  'Niveau {0} sur {1}': 'المستوى {0} من {1}',
  '{0} des points sur {1} partie{2}': '{0} من النقاط في {1 مباريات}',
  'Ton point faible : {0}, alors que le niveau de tes adversaires laissait attendre {1}.':
    'نقطة ضعفك: {0}، بينما مستوى خصومك كان يسمح بـ {1}.',
  "Pas de vraie faiblesse ici. C'est la plus fréquente dans tes parties : {0}.":
    'لا ضعف حقيقي هنا. الأكثر ظهورا في مبارياتك: {0}.',
  'À renforcer': 'يحتاج إلى تقوية',
  'À consolider': 'يحتاج إلى تثبيت',
  'Nouvelle, selon tes erreurs': 'جديد، حسب أخطائك',
  'Avec les {0}': 'مع {0}',
  blancs: 'الأبيض',
  noirs: 'الأسود',
  Ouvertures: 'الافتتاحات',
  'Celles à travailler selon tes résultats': 'التي يجب أن تشتغل عليها حسب نتائجك',
  Tactique: 'التكتيك',
  'Fourchette, clouage, mats…': 'شوكة، تثبيت، كش مات…',
  Stratégie: 'الاستراتيجية',
  'Où placer tes pièces, quel plan suivre': 'أين تضع قطعك، وأي خطة تتبع',
  Finales: 'النهايات',
  'Gagner quand il reste peu de pièces': 'كيف تفوز عندما تبقى قطع قليلة',
  'Répondre à ce que jouent tes adversaires': 'الرد على ما يلعبه خصومك',
  Exercices: 'التمارين',
  'Problèmes, série éclair, coup sûr ou gaffe': 'مسائل، سلسلة سريعة، نقلة آمنة أم غلطة',
  Rubriques: 'الأقسام',
  'Environ 10 minutes': 'حوالي 10 دقائق',
  'Surtout tes propres fautes, puis tes ouvertures, tes adversaires et un peu de tactique. {0}':
    'خصوصا أخطاؤك أنت، ثم افتتاحاتك وخصومك وقليل من التكتيك. {0}',
  "{0} variante{1} à réviser aujourd'hui.": 'للمراجعة اليوم: {0 تفريعات}.',
  'Les rubriques': 'الأقسام',
  "Choisies d'après tes parties {0}. Elles changent avec tes résultats et laissent la place aux suivantes quand tu les sais.":
    'مختارة حسب مبارياتك {0}. تتغيّر مع نتائجك وتترك مكانها للتالية عندما تحفظها.',
  'Il me faut quelques parties {0} pour choisir.': 'أحتاج إلى بعض المباريات {0} لأختار.',
  'Tout mon répertoire et mes résultats': 'كل افتتاحاتي ونتائجي',
  'Les leçons liées à ton erreur n° 1 ({0}) sont en premier.': 'الدروس المرتبطة بخطئك رقم 1 ({0}) تأتي أولا.',
  "À jouer contre l'ordinateur, de la plus simple à la plus difficile. Réussies : {0} sur {1}.":
    'تُلعب ضد الحاسوب، من الأسهل إلى الأصعب. نجحت في {0} من {1}.',
  ', trop peu pour conclure': '، قليل جدا للحكم',
  '{0} des points sur {1} partie{2}{3}': '{0} من النقاط في {1 مباريات}{3}',
  'Pas encore jouée': 'لم تلعبها بعد',
  'Résultats de tes dernières parties {0}. En rouge : tu fais moins bien que ce que le niveau de tes adversaires laissait attendre.':
    'نتائج آخر مبارياتك {0}. بالأحمر: نتيجتك أقل مما كان ينتظره مستوى خصومك.',
  'Avec les blancs': 'بالأبيض',
  'Avec les noirs': 'بالأسود',
  'Tu as marqué {0} des points en {1} partie{2} {3}, pour {4} attendus.':
    'سجّلت {0} من النقاط في {1 مباريات} {3}، والمنتظر {4}.',
  "C'est trop peu de parties pour conclure.": 'عدد المباريات قليل جدا للحكم.',
  'Sur les 10 dernières : {0}.': 'في آخر 10: {0}.',
  '{0} grosse{1} erreur{2} avant le 12e coup.': '{0 أخطاء كبيرة} قبل النقلة 12.',
  '{0} fois, tu as joué {1} ici (en rouge). La variante à apprendre joue {2} : {3}':
    '{0 مرات} لعبت {1} هنا (بالأحمر). التفريعة التي يجب تعلّمها تلعب {2}: {3}',
  'Ensuite :': 'بعدها:',
  'Apprendre et réviser': 'تعلّم وراجع',
  "La jouer contre l'ordinateur": 'العبها ضد الحاسوب',
  'Dans tes parties': 'في مبارياتك',
  'Les variantes': 'التفريعات',
  'Touche une variante pour la dérouler, puis voir la suite. Trois réussites espacées de quelques jours et une variante est sue.':
    'المس تفريعة لتشاهدها، ثم انظر إلى التتمة. ثلاث نجاحات بينها بضعة أيام، وتصبح التفريعة محفوظة.',
  'Fermer l’explication': 'أغلق الشرح',
  'Et son coup ?': 'ونقلته؟',
  'Touche ⏯ pour dérouler les coups, ▶ pour aller un par un, ou joue toi-même.':
    'المس ⏯ لتشاهد النقلات، ▶ لتتقدّم واحدة واحدة، أو العب بنفسك.',
  'La suite, avec les meilleurs coups': 'التتمة، بأفضل النقلات',
  'Bien joué, c’est le coup prévu.': 'أحسنت، هذه هي النقلة المطلوبة.',
  'Fin de la variante : la suite vient du moteur.': 'نهاية التفريعة: التتمة من المحرّك.',
  'Le plan :': 'الخطة:',
  "Ce qu'il faut regarder": 'ما يجب الانتباه إليه',
  "L'exemple": 'المثال',
  'À toi': 'دورك',
  "Faire une série d'exercices": 'سلسلة تمارين',
  'Jouer cette position': 'العب هذه الوضعية',

  // views/list.js
  Toutes: 'الكل',
  Défaites: 'الخسارات',
  Victoires: 'الانتصارات',
  Nulles: 'التعادلات',
  '{0} partie{1} : {2}.': '{0 مباريات}: {2}.',
  'Aucune partie ici.': 'لا مباريات هنا.',
  "Aucune partie pour l'instant.": 'لا مباريات حاليا.',
  'Dans chess.com : ouvre la partie, touche la loupe (analyse), puis Options, Partager et Copier. Reviens ici et touche à nouveau « Coller ».':
    'في chess.com: افتح المباراة، المس العدسة (تحليل)، ثم خيارات، مشاركة، نسخ. ارجع إلى هنا والمس «الصقها» مرة أخرى.',
  "{0} Sinon, elle arrivera toute seule : chess.com peut mettre jusqu'à 12 heures à la publier.{1}":
    '{0} وإلا ستصل وحدها: قد يأخذ chess.com حتى 12 ساعة لنشرها.{1}',
  ' Dernière partie reçue : {0}.': ' آخر مباراة وصلت: {0}.',
  'Cette partie est déjà dans la liste.': 'هذه المباراة موجودة في اللائحة.',
  "Déjà vérifié il y a moins d'une minute. Nouvel essai automatique":
    'تحقّقت منذ أقل من دقيقة. محاولة جديدة تلقائيا',

  // views/opponents.js
  Suivi: 'المتابعة',
  'partie{0}': 'المباريات',
  "Historique : {0} mois sur {1} chargés. Le reste arrive petit à petit quand l'appli est ouverte, pour respecter les limites de chess.com.":
    'الأشهر المحمّلة: {0} من {1}. الباقي يصل شيئا فشيئا عندما يكون التطبيق مفتوحا، احتراما لحدود chess.com.',
  'Mes adversaires': 'خصومي',
  'Chercher un pseudo': 'ابحث عن اسم',
  "{0} adversaire{1}, les plus joués d'abord": '{0} خصم، الأكثر لعبا أولا',
  'Personne ici.': 'لا أحد هنا.',
  '{0} partie{1}': '{0 مباريات}',
  '{0} % des points': '{0}% من النقاط',
  'Toi : {0} % des points sur {1} partie{2}': 'أنت: {0}% من النقاط في {1 مباريات}',
  'Les ouvertures à préparer': 'الافتتاحات التي تحضّرها',
  "D'après {0} contre toi et {1} contre d'autres joueurs, mises à jour deux fois par jour.":
    'حسب {0} ضدك و{1} ضد لاعبين آخرين، تُحدّث مرتين في اليوم.',
  "D'après {0} contre toi. Les parties contre d'autres joueurs ne sont lues que pour tes adversaires les plus fréquents.":
    'حسب {0} ضدك. المباريات ضد لاعبين آخرين تُقرأ فقط للخصوم الذين تلعب معهم كثيرا.',
  '{0} partie{1} encore à analyser. Reste sur cette page, le plan se précise tout seul.':
    'بقيت {0 مباريات} للتحليل. ابق في هذه الصفحة، الخطة تتدقّق وحدها.',
  'Pas encore assez de parties analysées pour donner un conseil fiable.':
    'لا توجد مباريات محلّلة كافية لنصيحة موثوقة.',
  '{0} % des points pour toi': '{0}% من النقاط لك',
  '{0}, sur {1}.': '{0}، في {1}.',
  'Comment attaquer': 'كيف تهاجم',
  'Comment te défendre': 'كيف تدافع',
  '{0} {1} analysée{2} par le moteur.': '{0 مباريات} حلّلها المحرّك.',
  "M'entraîner contre ses débuts": 'أتدرّب ضد بداياته',
  'Son jeu': 'طريقة لعبه',
  'Ses grosses erreurs': 'أخطاؤه الكبيرة',
  'Exemples contre toi': 'أمثلة ضدك',
  'Vos parties': 'مبارياتكما',

  // views/play.js
  "L'ordinateur ne répond pas ({0}).": 'الحاسوب لا يجيب ({0}).',
  "Dans l'ouverture conseillée, le coup est {0}. Tu peux annuler, ou continuer librement.":
    'في الافتتاح المقترح، النقلة هي {0}. يمكنك التراجع، أو المواصلة بحرية.',
  'Ouverture terminée. À toi de jouer la suite !': 'انتهى الافتتاح. الآن العب التتمة أنت!',
  'position tenue': 'حافظت على الوضعية',
  "L'indice n'a pas pu être calculé.": 'تعذّر حساب التلميح.',
  répétition: 'تكرار الوضعية',
  'matériel insuffisant': 'قطع غير كافية',
  'règle des 50 coups': 'قاعدة 50 نقلة',
  'Objectif atteint, bravo !': 'تحقّق الهدف، أحسنت!',
  'Pas encore. Rejoue la même position : c’est en recommençant que ça rentre.':
    'ليس بعد. أعد نفس الوضعية: بالتكرار ترسخ.',
  'Bien joué ! La prochaine partie sera au niveau {0}.': 'أحسنت! المباراة القادمة ستكون في المستوى {0}.',
  'Deux défaites de suite : je redescends au niveau {0}.': 'خسارتان متتاليتان: أنزل إلى المستوى {0}.',
  'Gagné, mais avec de l’aide : le niveau ne change pas.': 'فوز، لكن بمساعدة: المستوى لا يتغيّر.',
  'Bravo, tu bats le niveau maximum !': 'أحسنت، هزمت أعلى مستوى!',
  'Ordinateur (niveau {0})': 'الحاسوب (المستوى {0})',
  'Partie libre': 'مباراة حرة',
  'Bien plus facile que tes adversaires': 'أسهل بكثير من خصومك',
  'Un peu plus facile que tes adversaires': 'أسهل قليلا من خصومك',
  'Comme tes adversaires': 'مثل خصومك',
  'Un peu plus dur que tes adversaires': 'أصعب قليلا من خصومك',
  'Plus dur que tes adversaires': 'أصعب من خصومك',
  'Très dur': 'صعب جدا',
  'Baisser le niveau': 'أنقص المستوى',
  'Augmenter le niveau': 'زد المستوى',
  'Partie nulle': 'تعادل',
  "L'ordinateur réfléchit…": 'الحاسوب يفكّر…',
  'Échec ! À toi de jouer.': 'كش! دورك.',
  'À toi de jouer.': 'دورك.',
  'Ordinateur niveau {0}': 'الحاسوب، المستوى {0}',
  "Confirmer l'abandon": 'أكّد الاستسلام',

  // views/player.js
  'Écris ton pseudo chess.com, sans espace ni accent.':
    'اكتب اسم حسابك في chess.com بحروف لاتينية، بدون فراغ.',
  'Je te cherche sur chess.com…': 'أبحث عنك في chess.com…',
  'Je ne trouve pas « {0} » sur chess.com. Vérifie l’orthographe.':
    'لا أجد «{0}» في chess.com. تحقّق من الكتابة.',

  // views/practice.js
  'Préparation…': 'تحضير…',
  'Tout est fait, bravo !': 'كل شيء تم، أحسنت!',
  'Tu sais ces variantes. Elles reviendront dans quelques jours, pour ne pas les oublier.':
    'أنت تحفظ هذه التفريعات. سترجع بعد بضعة أيام حتى لا تنساها.',
  'Les exercices réussis ne reviennent plus. Ceux que tu as ratés reviendront à partir de demain.':
    'التمارين التي نجحت فيها لا ترجع. التي أخطأت فيها سترجع ابتداء من الغد.',
  'Faire des problèmes': 'حل المسائل',
  'Tout refaire': 'أعد كل شيء',
  'Rien à travailler ici': 'لا شيء للتدرّب هنا',
  "Il faut d'abord des parties analysées, ou une connexion pour charger les exercices.":
    'يلزم أولا مباريات محلّلة، أو اتصال لتحميل التمارين.',
  'Ton coup, {0} :': 'نقلتك، {0}:',
  'Les derniers coups': 'النقلات الأخيرة',
  'Regarde bien…': 'انظر جيدا…',
  'Tu joues': 'أنت تلعب',
  'Ton adversaire joue': 'خصمك يلعب',
  'Début de la partie': 'بداية المباراة',
  'Ton coup.': 'نقلتك.',
  'Le coup de ton adversaire.': 'نقلة خصمك.',
  "C'est déjà ce que tu joues d'habitude : continue.": 'هذا ما تلعبه عادة: واصل.',
  "D'habitude, tu joues {0} ici.": 'عادة تلعب {0} هنا.',
  'Sans faute, bravo !': 'بدون خطأ، أحسنت!',
  '{0} sur {1} du premier coup': '{0} من {1} من أول محاولة',
  'Tu as passé {0} exercice{1}.': 'تجاوزت {0 تمارين}.',
  'Ces exercices sont faits : ils ne reviendront plus.': 'هذه التمارين انتهت: لن ترجع.',
  'Ce que tu as réussi ne reviendra plus. Ce que tu as raté reviendra un autre jour.':
    'ما نجحت فيه لن يرجع. ما أخطأت فيه سيرجع في يوم آخر.',
  'Bon coup peut-être, mais il y a un mat.': 'ربما نقلة جيدة، لكن يوجد كش مات.',
  'Le moteur ne répond pas ({0}). Réessaie.': 'المحرّك لا يجيب ({0}). حاول مجددا.',
  'Bien vu !': 'رأيتها، أحسنت!',
  '{0} : pas encore': '{0}: ليس بعد',
  'Oui ! Termine maintenant.': 'نعم! الآن أنهها.',
  'Ton adversaire répond {0}.': 'خصمك يرد: {0}.',
  '{0} marche bien. Le moteur préfère {1}. {2} {3}': '{0} تعمل جيدا. المحرّك يفضّل {1}. {2} {3}',
  'Essaie encore': 'حاول مرة أخرى',
  'La solution': 'الحل',
  stable: 'مستقر',
  pat: 'اختناق',
  'Début inhabituel': 'بداية غير معتادة',
  'La solution : {0}': 'الحل: {0}',
  "Le moteur n'a pas répondu.": 'المحرّك لم يجب.',
  'La bonne pièce est surlignée.': 'القطعة الصحيحة مضيئة.',
  'Maintenant, refais-la de mémoire.': 'الآن أعدها من الذاكرة.',
  'Variante réussie': 'نجحت في التفريعة',
  'Variante terminée': 'انتهت التفريعة',
  'Joue {0}': 'العب {0}',
  'Quel est le coup suivant ?': 'ما هي النقلة التالية؟',
  '{0} : à toi': '{0}: دورك',
  'Ici, on joue {0}': 'هنا نلعب {0}',
  "{0} Tu as proposé {1} : ce n'est pas forcément mauvais, mais ce n'est pas cette variante.":
    '{0} اقترحت {1}: ليست سيئة بالضرورة، لكنها ليست هذه التفريعة.',
  'Tu veux jouer {0}': 'تريد أن تلعب {0}',
  'Que peut faire ton adversaire après : un échec, une prise, une menace ?':
    'ماذا يستطيع خصمك أن يفعل بعدها: كش، أخذ، تهديد؟',
  'Je vérifie…': 'أتحقّق…',
  "C'était une gaffe.": 'كانت غلطة.',
  'Le coup était sûr.': 'النقلة كانت آمنة.',
  'Le coup était imprécis.': 'النقلة كانت غير دقيقة.',
  'Rien à craindre : tes chances restent à {0} %.': 'لا خوف: حظوظك تبقى {0}%.',
  'Tes chances baissent de {0} points.': 'حظوظك تنقص بـ {0} نقطة.',
  'Oui !': 'نعم!',
  'Non.': 'لا.',
  'Je cherche la suite…': 'أبحث عن التتمة…',
  ' La partie est finie.': ' انتهت المباراة.',
  'Revenir à l’exercice': 'الرجوع إلى التمرين',
  'L’exercice commence sur cette position : il n’y a pas de coup avant.':
    'التمرين يبدأ من هذه الوضعية: لا توجد نقلة قبلها.',
  'Voir mon résultat': 'شاهد نتيجتي',
  'Faire ceux que j’ai passés': 'حل التي تجاوزتها',
  'Encore une série': 'سلسلة أخرى',
  Terminer: 'إنهاء',
  Passer: 'تجاوز',
  'Pourquoi ?': 'لماذا؟',
  'Jouer d’ici': 'العب من هنا',
  'Voir la suite': 'شاهد التتمة',
  'Voir la partie': 'شاهد المباراة',
  "Jouer contre l'ordinateur": 'العب ضد الحاسوب',
  'Pourquoi pas ?': 'ولم لا؟',
  'Coup sûr': 'نقلة آمنة',
  'Montrer le coup': 'أرني النقلة',
  'Séance terminée': 'انتهت الحصة',
  'Tu as les {0}.': 'لونك: {0}.',
  'Tu reprends là où tu t’étais arrêté.': 'تواصل من حيث توقّفت.',
  Fini: 'انتهى',

  // views/problems.js
  '{0} réussi{1} sur {2}': 'نجحت في {0} من {2}',
  'À découvrir': 'للاكتشاف',
  'Ton score': 'نقاطك',
  '{0} réussi{1} sur {2}. Record : {3}. Meilleure série : {4}.':
    'نجحت في {0} من {2}. الرقم القياسي: {3}. أحسن سلسلة: {4}.',
  'Il s’ajuste vite : après une quinzaine de problèmes, ils seront à ton niveau.':
    'يتأقلم بسرعة: بعد حوالي خمس عشرة مسألة، ستكون في مستواك.',
  'Refaire mes problèmes ratés ({0})': 'أعد مسائلي الخاطئة ({0})',
  'Choisir un thème': 'اختر موضوعا',
  'Par ouverture': 'حسب الافتتاح',
  'Ton évolution': 'تطوّرك',
  'Score aux problèmes': 'نقاط المسائل',
  'Problèmes : base publique de Lichess (CC0), tirés de vraies parties.':
    'المسائل: قاعدة Lichess العلنية (CC0)، من مباريات حقيقية.',
  'Il me faut Internet pour charger d’autres problèmes de ce type.':
    'أحتاج إلى الإنترنت لتحميل مسائل أخرى من هذا النوع.',
  'Tu as fait tous les problèmes de ce thème !': 'حللت كل مسائل هذا الموضوع!',
  'Ton adversaire vient de jouer {0}.': 'خصمك لعب للتو: {0}.',
  'Pas celui-là': 'ليست هذه',
  'Il y a plus fort. Regarde encore.': 'يوجد أقوى. انظر مرة أخرى.',
  'Bravo !': 'أحسنت!',
  'Trouvé !': 'وجدتها!',
  'Continue…': 'واصل…',
  'Et maintenant ?': 'والآن؟',
  'Joue la pièce surlignée.': 'العب القطعة المضيئة.',
  'Revenir au problème': 'الرجوع إلى المسألة',
  'Problème suivant': 'المسألة التالية',
  'À refaire': 'تُعاد',
  'Série : {0}': 'السلسلة: {0}',
  'Juste avant': 'قبلها مباشرة',
  'Rejoue le coup avec la flèche de droite.': 'أعد عرض النقلة بسهم التقدّم.',
  'Tu as les {0}.{1}': 'لونك: {0}.{1}',
  ' Difficulté : {0}.': ' الصعوبة: {0}.',

  // views/profile.js
  'Tu fais {0} grosses erreurs pour 100 coups {1}, contre {2} en moyenne. Cela fait {3} fautes.':
    'معدّل أخطائك الكبيرة: {0} في كل 100 نقلة {1}، مقابل {2} في المتوسط. المجموع: {3}.',
  Ici: 'هنا',
  Moyenne: 'المتوسط',
  'Le réflexe :': 'ردّ الفعل الصحيح:',
  'Juste après une victoire ou une nulle': 'مباشرة بعد فوز أو تعادل',
  'Juste après une défaite': 'مباشرة بعد خسارة',
  'Après deux défaites de suite': 'بعد خسارتين متتاليتين',
  'Tes trois premières parties': 'مبارياتك الثلاث الأولى',
  'À partir de la quatrième': 'ابتداء من الرابعة',
  'Le matin': 'في الصباح',
  "L'après-midi": 'بعد الظهر',
  'Le soir': 'في المساء',
  'La nuit': 'في الليل',
  "Après une défaite, tu marques {0} des points, contre {1} après un bon résultat. Fais une pause, ou corrige la partie perdue avant d'en relancer une.":
    'بعد خسارة، تسجّل {0} من النقاط، مقابل {1} بعد نتيجة جيدة. خذ استراحة، أو صحّح المباراة الخاسرة قبل أن تبدأ أخرى.',
  'Tu joues moins bien à partir de la quatrième partie de suite : {0} des points, contre {1} au début. Trois parties, puis une pause.':
    'تلعب أقل جودة ابتداء من المباراة الرابعة المتتالية: {0} من النقاط، مقابل {1} في البداية. ثلاث مباريات، ثم استراحة.',
  'Il me faut des parties {0} analysées pour dresser ton profil. Garde l’appli ouverte, elles arrivent.':
    'أحتاج إلى مباريات {0} محلّلة لأرسم ملفك. اترك التطبيق مفتوحا، هي في الطريق.',
  '{0} partie{1}{2}': '{0 مباريات}{2}',
  ', trop peu pour être sûr': '، قليل جدا للتأكّد',
  'attendu {0}': 'المنتظر {0}',
  'Tout vient de tes {0} dernières parties {1} analysées : {2} coups, dont {3} grosses erreurs.':
    'كل شيء من آخر {0 مباريات} {1} تم تحليلها: {2 نقلات}، منها {3 أخطاء كبيرة}.',
  '{0} ratée{1}, à refaire.': 'أخطأت في {0}، تُعاد.',
  'Une faute est corrigée quand tu trouves le bon coup dans la même position.':
    'يُصحّح الخطأ عندما تجد النقلة الجيدة في نفس الوضعية.',
  'Les fautes qui se répètent': 'الأخطاء التي تتكرّر',
  'Aucune situation ne ressort nettement : tes erreurs sont réparties.': 'لا توجد حالة بارزة: أخطاؤك موزّعة.',
  'Ce que tu te fais prendre': 'ما يأخذه منك الخصوم',
  "Après une grosse erreur, ton adversaire a pris une pièce tout de suite {0} fois. Le plus souvent : {1} ({2} fois). Et c'est surtout {3} adverse qui prend ({4} fois) : garde un œil dessus à chaque coup.":
    'بعد خطأ كبير، أخذ خصمك قطعة مباشرة {0 مرات}. في الغالب: {1} ({2 مرات}). والتي تأخذ خصوصا هي {3} عند الخصم ({4 مرات}): راقبها في كل نقلة.',
  'Quand tu joues bien, quand tu joues mal': 'متى تلعب جيدا ومتى تلعب سيئا',
  'Part des points marqués. « Attendu » tient compte du classement de tes adversaires.':
    'نسبة النقاط المسجّلة. «المنتظر» يأخذ بالحسبان تصنيف خصومك.',
  'Aller plus loin': 'اذهب أبعد',
  'Mes erreurs par type': 'أخطائي حسب النوع',
  'Pièces en prise, tactiques, mats…': 'قطع متروكة، تكتيك، كش مات…',
  'Ce que ta pendule dit de tes erreurs': 'ما تقوله ساعتك عن أخطائك',
  'Les parties où tu étais devant': 'المباريات التي كنت فيها متفوقا',

  // views/progress.js
  "{0} jours d'affilée": '{0 أيام} على التوالي',
  'depuis le {0}': 'منذ {0}',
  'Pas de changement sur la période.': 'لا تغيير في هذه الفترة.',
  'Classement chess.com': 'تصنيف chess.com',
  'Record sur la période : {0}.': 'أعلى رقم في الفترة: {0}.',
  'Grosses erreurs par partie': 'الأخطاء الكبيرة في كل مباراة',
  'Par tranches de 25 parties {0}': 'كل 25 مباراة {0}',
  "Plus la courbe descend, mieux c'est.": 'كلما نزل المنحنى، كان أحسن.',
  'Ton entraînement': 'تدريبك',
  "{0} jour{1} d'affilée. Quelques exercices par jour valent mieux qu'une longue séance.":
    '{0 أيام} على التوالي. بضعة تمارين كل يوم أحسن من حصة طويلة.',
  'Fais un exercice aujourd’hui pour commencer une série.': 'قم بتمرين اليوم لتبدأ سلسلة.',
  'variantes sues': 'تفريعات محفوظة',
  'leçons sues': 'دروس محفوظة',
  'record éclair': 'أحسن سلسلة سريعة',
  'Ton classement': 'تصنيفك',
  'Il me faut des parties classées sur plusieurs jours.': 'أحتاج إلى مباريات مصنّفة على عدة أيام.',
  'Les fautes qui se répètent, et quand tu joues mal': 'الأخطاء التي تتكرّر، ومتى تلعب سيئا',
  '{0} % de tes avantages sont gagnés': '{0}% من تفوّقك يتحوّل إلى فوز',
  'Ton jeu': 'طريقة لعبك',
  'Tes résultats, ouverture par ouverture': 'نتائجك، افتتاحا بافتتاح',
  'Leurs habitudes, et comment les battre': 'عاداتهم، وكيف تهزمهم',
  'Il me faut des parties {0} analysées, avec leur pendule.': 'أحتاج إلى مباريات {0} محلّلة، مع ساعتها.',
  'Le conseil': 'النصيحة',
  "M'entraîner : coup sûr ou gaffe": 'أتدرّب: نقلة آمنة أم غلطة',
  'Ta gestion du temps ne montre pas de gros défaut.': 'تدبيرك للوقت لا يُظهر عيبا كبيرا.',
  'En chiffres': 'بالأرقام',
  "Sur tes {0} dernières parties {1} analysées. « Trop vite » : une grosse erreur jouée en moins de 4 secondes, alors qu'il te restait plus d'un quart de ton temps.":
    'في آخر {0 مباريات} {1} تم تحليلها. «بسرعة زائدة»: خطأ كبير لُعب في أقل من 4 ثوان، بينما بقي لك أكثر من ربع وقتك.',
  'de tes défaites au temps': 'من خساراتك بالوقت',
  'd’erreurs jouées trop vite': 'من الأخطاء لُعبت بسرعة زائدة',
  'du temps inutilisé quand tu perds': 'من الوقت لم تستعمله عندما تخسر',
  'Erreurs selon le temps de réflexion': 'الأخطاء حسب وقت التفكير',
  "Grosses erreurs pour 100 coups, à partir du 9e coup. Tes coups longs sont souvent les plus difficiles : c'est normal d'y voir plus d'erreurs.":
    'الأخطاء الكبيرة في كل 100 نقلة، ابتداء من النقلة 9. نقلاتك الطويلة هي غالبا الأصعب: من الطبيعي أن تكون فيها أخطاء أكثر.',
  '{0} coups': '{0 نقلات}',
  'Au 20e coup': 'في النقلة 20',
  'Tu as en moyenne autant de temps que ton adversaire.': 'عندك في المتوسط نفس وقت خصمك.',
  'Tu as en moyenne {0} du temps de départ {1} ton adversaire.':
    'عندك في المتوسط {0} من وقت البداية {1} خصمك.',
  "d'avance sur": 'زيادة على',
  'de retard sur': 'أقل من',

  // views/rush.js
  'Record : {0}': 'الرقم القياسي: {0}',
  'Trois minutes, trois erreurs': 'ثلاث دقائق، ثلاثة أخطاء',
  "Trouve le meilleur coup le plus vite possible. Les positions deviennent plus difficiles. À la troisième erreur, la série s'arrête.":
    'جد أفضل نقلة بأسرع ما يمكن. الوضعيات تصبح أصعب. عند الخطأ الثالث تتوقّف السلسلة.',
  "C'est parti": 'هيا بنا',
  'Les exercices ne se chargent pas. Vérifie ta connexion.': 'التمارين لا تُحمّل. تحقّق من اتصالك.',
  'Nouveau record !': 'رقم قياسي جديد!',
  '{0} tactique{1} trouvée{2}': 'وجدت {0 تكتيكات}',
  'Tes dernières séries : {0}.': 'سلاسلك الأخيرة: {0}.',
  'Reviens demain et bats ce score.': 'ارجع غدا واكسر هذا الرقم.',
  Recommencer: 'من جديد',
  'À revoir': 'للمراجعة',
  'Il fallait jouer {0}': 'كان يجب لعب {0}',
  '{0} erreurs restantes': 'بقيت لك أخطاء مسموحة: {0}',
  'Les {0} jouent': 'الدور على {0}',

  // views/winning.js
  abandon: 'استسلام',
  'temps écoulé': 'انتهى الوقت',
  départ: 'مغادرة',
  "l'équivalent d'une dame": 'ما يعادل ملكة',
  'une pièce': 'قطعة',
  'Je n’ai pas encore trouvé de partie où tu avais une pièce de plus.':
    'لم أجد بعد مباراة كانت عندك فيها قطعة زائدة.',
  nulle: 'تعادل',
  'perdue ({0})': 'خسارة ({0})',
  'fin inconnue': 'نهاية غير معروفة',
  'Tu avais {0} de plus': 'كان عندك {0} زيادة',
  '{0}Partie {1} contre {2}, le {3}': '{0}{1} ضد {2}، يوم {3}',
  'Gagnée depuis.': 'ربحتها بعد ذلك.',
  '{0} % de tes avantages gagnés': '{0}% من تفوّقك تحوّل إلى فوز',
  'Avec une pièce de plus, tu as gagné {0} partie{1} sur {2}. Chaque partie ci-dessous est un point que tu avais presque.':
    'بقطعة زائدة، ربحت {0} من {2 مباريات}. كل مباراة هنا هي نقطة كانت بين يديك تقريبا.',
  'Les trois règles': 'القواعد الثلاث',
  "Enlève d'abord ses menaces. Tu n'as plus besoin de prendre de risques.":
    'أزل تهديداته أولا. لم تعد محتاجا إلى المخاطرة.',
  'Échange les pièces, surtout les dames. Garde tes pions.': 'بادل القطع، خصوصا الملكتين. احتفظ ببيادقك.',
  'Avant chaque coup, vérifie que tu ne rends rien.': 'قبل كل نقلة، تحقّق أنك لا تعيد شيئا.',
  'Voir la leçon': 'شاهد الدرس',
  '{0} partie{1} à rejouer': '{0 مباريات} لإعادة اللعب',
  "Touche une partie : tu reprends au moment où tu étais nettement devant, contre l'ordinateur.{0}":
    'المس مباراة: تبدأ من اللحظة التي كنت فيها متفوقا بوضوح، ضد الحاسوب.{0}',
  ' {0} déjà gagnée{1}.': ' ربحت منها {0}.',
  'Je cherche le meilleur moment pour reprendre…': 'أبحث عن أحسن لحظة للانطلاق…',
  "Dans cette partie, l'adversaire avait de vraies menaces : ton avantage ne suffisait pas. Choisis-en une autre.":
    'في هذه المباراة كانت للخصم تهديدات حقيقية: تفوّقك لم يكن كافيا. اختر مباراة أخرى.',
  'Gagne cette position (contre {0})': 'اربح هذه الوضعية (ضد {0})',

  // chess/openings.js
  "Un pion au centre, et la voie s'ouvre pour le fou de c1.": 'بيدق في الوسط، والطريق يُفتح لفيل c1.',
  'Tu attaques d5. Si les noirs prennent, tu récupères le pion.': 'تهاجم d5. إذا أخذ الأسود، تسترجع البيدق.',
  'Une deuxième attaque sur d5.': 'هجوم ثان على d5.',
  'Tu échanges au bon moment : le centre est fixé et le plan devient simple.':
    'تبادل في الوقت المناسب: الوسط ثابت والخطة تصبح بسيطة.',
  'Le fou cloue le cavalier f6, qui défend d5.': 'الفيل يثبّت الحصان f6 الذي يحمي d5.',
  'Le pion d4 est soutenu et le fou de f1 peut sortir.': 'البيدق d4 مدعوم وفيل f1 يستطيع الخروج.',
  'Le fou vise h7, devant le roi noir.': 'الفيل يستهدف h7، أمام الملك الأسود.',
  "La dame s'aligne avec le fou sur h7.": 'الملكة تصطف مع الفيل على h7.',
  'Dernière pièce mineure en jeu.': 'آخر قطعة خفيفة تدخل اللعب.',
  "Ton roi est à l'abri, l'ouverture est réussie.": 'ملكك في أمان، والافتتاح ناجح.',
  'Un pion au centre.': 'بيدق في الوسط.',
  'Tu attaques d5.': 'تهاجم d5.',
  'Tu attaques d5 une deuxième fois.': 'تهاجم d5 للمرة الثانية.',
  'Tu demandes tout de suite au fou de se décider.': 'تطلب من الفيل أن يقرّر فورا.',
  'Tu gardes la paire de fous et ton centre devient plus solide.': 'تحتفظ بالفيلين ووسطك يصبح أمتن.',
  'Tu échanges ton pion doublé contre leur pion du centre.': 'تبادل بيدقك المزدوج ببيدقهم في الوسط.',
  'Tu soutiens d4 et tu ouvres le fou.': 'تدعم d4 وتفتح الطريق للفيل.',
  'Le fou vise h7. Il reste à sortir le cavalier et à roquer.': 'الفيل يستهدف h7. بقي إخراج الحصان والتبييت.',
  'Solide : tu protèges c4 avec le fou de f1 si les noirs prennent.': 'متين: تحمي c4 بفيل f1 إذا أخذ الأسود.',
  'Le cavalier contrôle e5.': 'الحصان يراقب e5.',
  'Le fou sort et le roque est prêt.': 'الفيل يخرج والتبييت جاهز.',
  'Tu reprends avec un fou bien placé.': 'تسترجع بفيل في مكان جيد.',
  'Le fou recule sur une bonne case, vers h7.': 'الفيل يرجع إلى خانة جيدة، نحو h7.',
  'Tu ajoutes une attaque sur d5.': 'تضيف هجوما على d5.',
  'Tu développes en contrôlant e5.': 'تُخرج قطعة وتراقب e5.',
  'Coup important : tu empêches …b5, qui garderait le pion.':
    'نقلة مهمة: تمنع …b5 الذي كان سيحافظ على البيدق.',
  'Ton fou de f1 attaque maintenant c4.': 'فيلك من f1 يهاجم الآن c4.',
  'Le pion est récupéré.': 'استرجعت البيدق.',
  "Roi à l'abri. Tu peux préparer e4.": 'الملك في أمان. يمكنك تحضير e4.',
  'Développement naturel.': 'تطوير طبيعي.',
  'Tu soutiens d4 et prépares le fou.': 'تدعم d4 وتحضّر الفيل.',
  'Le fou vise h7.': 'الفيل يستهدف h7.',
  'Tu reprends, puis tu roques.': 'تسترجع ثم تبيّت.',
  'Tu ouvres la voie vers b7, que le fou ne défend plus.': 'تفتح الطريق نحو b7 الذي لم يعد الفيل يحميه.',
  'Double attaque : b7 et d5.': 'هجوم مزدوج: b7 و d5.',
  'Tu développes. Le pion d5 reste en danger.': 'تُخرج قطعة. البيدق d5 يبقى في خطر.',
  'Tu proposes un pion.': 'تعرض بيدقا.',
  'Ton fou attaque tout de suite c4.': 'فيلك يهاجم c4 مباشرة.',
  'Pion récupéré, fou actif.': 'استرجعت البيدق والفيل نشيط.',
  'Tu développes et tu prépares le roque.': 'تُخرج قطعة وتحضّر التبييت.',
  "Roi à l'abri avant d'ouvrir le jeu.": 'الملك في أمان قبل فتح اللعب.',
  'Tu simplifies en gardant une position saine.': 'تبسّط وتحافظ على وضعية سليمة.',
  'Ton fou attaque c4.': 'فيلك يهاجم c4.',
  'Tu attaques la chaîne de pions à sa base.': 'تهاجم سلسلة البيادق من قاعدتها.',
  'Tu ouvres la grande diagonale vers a8.': 'تفتح القطر الكبير نحو a8.',
  'La dame attaque la tour a8, et aucun pion ne peut bloquer.':
    'الملكة تهاجم القلعة a8، ولا بيدق يستطيع سدّ الطريق.',
  'Tu gagnes une pièce avec échec.': 'تربح قطعة مع كش.',
  'La dame se retire en sécurité : tu as une pièce de plus.': 'الملكة ترجع إلى مكان آمن: عندك قطعة زائدة.',
  "Tu reprends d'abord le pion : pas d'échange de dames.": 'تسترجع البيدق أولا: لا تبادل للملكتين.',
  'Tes pièces ont des lignes ouvertes.': 'قطعك أمامها خطوط مفتوحة.',
  'Tu développes, puis tu roques.': 'تُخرج قطعة ثم تبيّت.',
  'Le cavalier devra reprendre : tu gagneras du temps sur lui.': 'الحصان مضطر للاسترجاع: ستربح وقتا عليه.',
  'Tu contrôles e5 avant de pousser e4.': 'تراقب e5 قبل دفع e4.',
  'Tu prends tout le centre en attaquant le cavalier.': 'تأخذ كل الوسط وتهاجم الحصان.',
  'Tu soutiens e4.': 'تدعم e4.',
  'Tu empêches …Fg4. Ensuite : Fe2 et petit roque.': 'تمنع …Fg4. بعدها: Fe2 ثم تبييت قصير.',
  'Tu protèges d4.': 'تحمي d4.',
  'Tu ouvres le jeu au bon moment.': 'تفتح اللعب في الوقت المناسب.',
  'Tu reprends avec le pion g : la dame garde d4.': 'تسترجع ببيدق g: الملكة تحرس d4.',
  'Tu protèges d4 solidement.': 'تحمي d4 بمتانة.',
  'Tu développes en attaquant la dame.': 'تُخرج قطعة وتهاجم الملكة.',
  'Tu prends le pion.': 'تأخذ البيدق.',
  'Tu attaques d4 et tu défends e5.': 'تهاجم d4 وتحمي e5.',
  'Le fou va se placer sur la grande diagonale.': 'الفيل سيأخذ مكانه على القطر الكبير.',
  'Fou actif, roque prêt.': 'فيل نشيط، والتبييت جاهز.',
  "Roi à l'abri, et toujours un pion de plus.": 'الملك في أمان، ودائما بيدق زائد.',
  'Tu attaques le centre laissé sans soutien.': 'تهاجم الوسط الذي بقي بدون دعم.',
  'Le coup à trouver : échec avant de reprendre.': 'النقلة التي يجب إيجادها: كش قبل الاسترجاع.',
  'Maintenant tu reprends le fou.': 'الآن تسترجع الفيل.',
  'Tu développes, avec la paire de fous.': 'تُخرج قطعك، ومعك الفيلان.',
  'Le pion est bon à prendre.': 'البيدق يمكن أخذه.',
  'Tu défends e5 en développant.': 'تحمي e5 وتُخرج قطعة.',
  'Tu défends encore e5.': 'تحمي e5 مرة أخرى.',
  "Tu pares l'échec. Les noirs vont prendre en b2, c'est prévu.":
    'تصدّ الكش. الأسود سيأخذ في b2، وهذا متوقّع.',
  'Surtout pas Fc3, qui perd à cause de …Fb4. Le cavalier sort et ta dame protège la tour a1.':
    'إياك و Fc3، تخسر بسبب …Fb4. الحصان يخرج وملكتك تحمي القلعة a1.',
  'Tu attaques la dame.': 'تهاجم الملكة.',
  'Le cavalier vise c7 et le fou b4 : tu as une grosse attaque.':
    'الحصان يستهدف c7 والفيل b4: عندك هجوم قوي.',
  'Tu prends.': 'تأخذ.',
  "Tu reprends encore : l'aile roi noire est affaiblie.": 'تسترجع مرة أخرى: جناح الملك عند الأسود ضعيف.',
  'Tu développes, sans chercher plus.': 'تُخرج قطعة، ولا تبحث عن أكثر.',
  'Tu cloues le cavalier.': 'تثبّت الحصان.',
  'Tu défends e5 et tu prépares le roque.': 'تحمي e5 وتحضّر التبييت.',
  'Une pièce de plus en jeu.': 'قطعة أخرى في اللعب.',
  "Tu gardes ton pion d'avance.": 'تحافظ على بيدقك الزائد.',
  'Tu développes avec une attaque sur la dame.': 'تُخرج قطعة مع هجوم على الملكة.',
  'Tu développes au lieu de te presser.': 'تُخرج قطعة بدل الاستعجال.',
  'Tu gardes un pion sain de plus.': 'تحافظ على بيدق سليم زائد.',
  'Tu continues à sortir tes pièces.': 'تواصل إخراج قطعك.',
  'Deux pions au centre : les noirs te les offrent.': 'بيدقان في الوسط: الأسود يهديهما لك.',
  'Tu soutiens d4.': 'تدعم d4.',
  'Simple et sûr.': 'بسيط وآمن.',
  "Roi à l'abri, centre solide.": 'الملك في أمان، والوسط متين.',
  'Tu prends le centre.': 'تأخذ الوسط.',
  'Tu développes sans répondre aux coups de pion.': 'تُخرج قطعك ولا ترد على نقلات البيادق.',
  'Le fou protège e4.': 'الفيل يحمي e4.',
  'Tu as plus de pièces sorties que les noirs.': 'عندك قطع خارجة أكثر من الأسود.',
  'Tu prends : les noirs doivent perdre du temps avec la dame.': 'تأخذ: الأسود مضطر لتضييع الوقت بالملكة.',
  'Tu enlèves le clouage.': 'تزيل التثبيت.',
  'Le cavalier menace c7 et le fou peut chasser la dame.': 'الحصان يهدّد c7 والفيل يستطيع طرد الملكة.',
  'Tu contrôles d5.': 'تراقب d5.',
  'Tu prépares e4.': 'تحضّر e4.',
  'Tout le centre est à toi.': 'كل الوسط لك.',
  'Tu soutiens d4 et e5.': 'تدعم d4 و e5.',
  'Tu prépares le roque.': 'تحضّر التبييت.',
  "Roi à l'abri avant d'ouvrir.": 'الملك في أمان قبل الفتح.',
  'Solide : tu soutiens d4 et le fou peut sortir.': 'متين: تدعم d4 والفيل يستطيع الخروج.',
  'Tu contrôles e4 et vises h7.': 'تراقب e4 وتستهدف h7.',
  'Tu développes et prépares le roque.': 'تُخرج قطعة وتحضّر التبييت.',
  'Tu avances : ce pion gêne les noirs longtemps.': 'تتقدّم: هذا البيدق يضايق الأسود طويلا.',
  'Tu soutiens d5.': 'تدعم d5.',
  'Tu gardes un pion fort en d5.': 'تحافظ على بيدق قوي في d5.',
  'Tu renforces le centre.': 'تقوّي الوسط.',
  'Tu contrôles d5 et tu restes sur ton terrain.': 'تراقب d5 وتبقى في لعبك المعتاد.',
  'Le fou ira en g2, face au centre.': 'الفيل سيذهب إلى g2، أمام الوسط.',
  'Il contrôle e4 et d5.': 'يراقب e4 و d5.',
  'Tu développes.': 'تُخرج قطعة.',
  "Roi à l'abri.": 'الملك في أمان.',
  "Tu proposes l'échange.": 'تقترح التبادل.',
  'Tu reprends avec la dame et tu gardes c3 pour ton cavalier.': 'تسترجع بالملكة وتترك c3 لحصانك.',
  'Tu contrôles d5 et e4.': 'تراقب d5 و e4.',
  'Solide, le fou de f1 va sortir.': 'متين، فيل f1 سيخرج.',
  'Les noirs te laissent le centre : prends-le.': 'الأسود يترك لك الوسط: خذه.',
  'Tu protèges e4.': 'تحمي e4.',
  "Tu pares l'échec en développant.": 'تصدّ الكش وتُخرج قطعة.',
  "Tu gagnes de l'espace.": 'تربح مساحة.',
  'Ton pion d5 gêne les noirs.': 'بيدقك d5 يضايق الأسود.',
  'Tu le soutiens.': 'تدعمه.',
  'Ton centre est très fort.': 'وسطك قوي جدا.',
  'Tu avances et tu prends de la place.': 'تتقدّم وتأخذ مساحة.',
  'Tu défends e4.': 'تحمي e4.',
  'Le roque est prêt.': 'التبييت جاهز.',
  'Tu prends tout le centre.': 'تأخذ كل الوسط.',
  'Si les noirs prennent d4, tu reprends avec un pion.': 'إذا أخذ الأسود d4، تسترجع ببيدق.',
  'Tu chasses le cavalier.': 'تطرد الحصان.',
  'Tu prends le centre. Tu pourras chasser encore le cavalier avec f4.':
    'تأخذ الوسط. يمكنك طرد الحصان مرة أخرى بنقل البيدق إلى f4.',
  'Tu ouvres le jeu.': 'تفتح اللعب.',
  'Le roi noir perd le droit de roquer.': 'الملك الأسود يفقد حق التبييت.',
  'Tu gagnes encore du temps sur le cavalier.': 'تربح وقتا مرة أخرى على الحصان.',
  'Tu te bats pour le centre avec un pion de côté.': 'تقاتل على الوسط ببيدق جانبي.',
  'Tu contrôles d4 et e5.': 'تراقب d4 و e5.',
  'Tu échanges un pion de côté contre un pion du centre.': 'تبادل بيدقا جانبيا ببيدق من الوسط.',
  'Tu fermes la diagonale vers f7 et tu libères le fou.': 'تغلق القطر نحو f7 وتحرّر الفيل.',
  'La dame contrôle e5 et la colonne c.': 'الملكة تراقب e5 والعمود c.',
  'Tu empêches un cavalier de venir en b5 attaquer ta dame.': 'تمنع الحصان من المجيء إلى b5 لمهاجمة ملكتك.',
  'Tu attaques e4 en développant.': 'تهاجم e4 وتُخرج قطعة.',
  'Tu te bats pour le centre.': 'تقاتل على الوسط.',
  'Tu contrôles d4.': 'تراقب d4.',
  'Solide.': 'متين.',
  'Reprends avec le pion b : tu renforces d5.': 'استرجع ببيدق b: تقوّي d5.',
  'Tu attaques e4 une deuxième fois.': 'تهاجم e4 للمرة الثانية.',
  'Bon échange pour toi.': 'تبادل جيد لك.',
  "Indispensable : tu empêches le cavalier d'entrer en d6.": 'ضرورية: تمنع الحصان من الدخول إلى d6.',
  'Tu attaques e4.': 'تهاجم e4.',
  'Tu prépares le roque. Le cavalier en a3 est mal placé.': 'تحضّر التبييت. الحصان في a3 مكانه سيئ.',
  "Ne t'accroche pas au pion : développe.": 'لا تتمسّك بالبيدق: أخرج قطعك.',
  'Tu retrouves une sicilienne normale.': 'ترجع إلى دفاع صقلي عادي.',
  'La dame contrôle e5.': 'الملكة تراقب e5.',
  'Tu acceptes le gambit : il est sain.': 'تقبل البيدق المعروض: لا خطر فيه.',
  'Tu contrôles e5 et d4.': 'تراقب e5 و d4.',
  'Tu empêches e5.': 'تمنع e5.',
  'Tu fermes la diagonale du fou vers f7.': 'تغلق قطر الفيل نحو f7.',
  "Il ne reste plus qu'à roquer.": 'لم يبق إلا التبييت.',
  'Encore un développement avec attaque, sur e4.': 'قطعة أخرى تخرج مع هجوم على e4.',
  'Tu libères le fou.': 'تحرّر الفيل.',
  'Tu cloues le cavalier qui défend e4.': 'تثبّت الحصان الذي يحمي e4.',
  "Le bon moment : Cc3 n'est pas possible.": 'الوقت المناسب: Cc3 غير ممكنة.',
  'Ta dame est bien au centre.': 'ملكتك مرتاحة في الوسط.',
  'Tu attaques d4.': 'تهاجم d4.',
  'Tu crées un pion isolé.': 'تخلق بيدقا معزولا عنده.',
  "La dame se retire en gardant d4 à l'œil.": 'الملكة ترجع وعينها على d4.',
  'Tu attaques e5.': 'تهاجم e5.',
  'Sors le fou avant de jouer …e6.': 'أخرج الفيل قبل أن تلعب …e6.',
  'Ta chaîne de pions est solide.': 'سلسلة بيادقك متينة.',
  'Ton fou va prendre la grande diagonale.': 'فيلك سيأخذ القطر الكبير.',
  'Il contrôle d4 et e5.': 'يراقب d4 و e5.',
  'Tu contrôles e5.': 'تراقب e5.',
  'Tu prépares le cavalier en e7.': 'تحضّر الحصان إلى e7.',
  'Le cavalier laisse la diagonale ouverte et surveille f5.': 'الحصان يترك القطر مفتوحا ويراقب f5.',
  'Tu prépares le fou.': 'تحضّر الفيل.',
  'Il contrôle le centre.': 'يراقب الوسط.',
  'Tu fermes la diagonale vers f7.': 'تغلق القطر نحو f7.',
  'Tu développes en surveillant f5.': 'تُخرج قطعة وتراقب f5.',
  "Tu évites l'échange et tu attaques le fou.": 'تتفادى التبادل وتهاجم الفيل.',
  'Le cavalier soutiendra …d5.': 'الحصان سيدعم …d5.',
  'Tu gagnes du temps sur le fou.': 'تربح وقتا على الفيل.',
  'Tu gardes un pion au centre.': 'تحافظ على بيدق في الوسط.',
  'Tu attaques le fou et le centre.': 'تهاجم الفيل والوسط.',
  'Tu développes, le roque suit.': 'تُخرج قطعة، والتبييت بعدها.',
  'Si les blancs prennent c6, tu reprendras avec ce cavalier.': 'إذا أخذ الأبيض c6، تسترجع بهذا الحصان.',
  'Tu demandes au fou de choisir.': 'تطلب من الفيل أن يختار.',
  'Tu as la paire de fous et des pions sains.': 'عندك الفيلان وبيادق سليمة.',
  'Tu occupes le centre.': 'تحتل الوسط.',
  'Tu défends d5 sans enfermer ton fou.': 'تحمي d5 دون أن تحبس فيلك.',
  'Tu prends au bon moment.': 'تأخذ في الوقت المناسب.',
  'Le fou sort avant …e6.': 'الفيل يخرج قبل …e6.',
  'Maintenant tu fermes la position.': 'الآن تغلق الوضعية.',
  'Tout est développé.': 'كل القطع خرجت.',
  'Tu défends d5.': 'تحمي d5.',
  'Tu reprends vers le centre.': 'تسترجع نحو الوسط.',
  'Développement.': 'إخراج قطعة.',
  'Ton fou sort aussi.': 'فيلك يخرج أيضا.',
  'Position équilibrée et sans danger.': 'وضعية متوازنة وبدون خطر.',
  'Tu attaques d4 tout de suite.': 'تهاجم d4 فورا.',
  'Tu ajoutes une attaque sur d4.': 'تضيف هجوما على d4.',
  "Tu proposes l'échange de leur meilleur fou.": 'تقترح تبادل أحسن فيل عندهم.',
  'Tu le défends en développant.': 'تحميه وتُخرج قطعة.',
  'Ton fou en g7 protégera le roque.': 'فيلك في g7 سيحمي ملكك المبيّت.',
  'Tu prends le centre : e4 devient difficile.': 'تأخذ الوسط: تصبح e4 صعبة عليه.',
  'Tu ajoutes une attaque.': 'تضيف هجوما.',
  'Solide, le fou de f8 va sortir.': 'متين، فيل f8 سيخرج.',
  'Tu défends e5.': 'تحمي e5.',
  'Deux pions au centre.': 'بيدقان في الوسط.',
  'Ton centre tient bien.': 'وسطك صامد.',
  'Tu ouvres le centre au bon moment.': 'تفتح الوسط في الوقت المناسب.',
  'Ton cavalier est bien placé.': 'حصانك في مكان جيد.',
  "Il s'écarte du fou de g2.": 'يبتعد عن فيل g2.',
  'Les blancs ont perdu un temps : prends le centre.': 'الأبيض ضيّع وقتا: خذ الوسط.',
  'Tu mets la pression sur le cavalier et tu prépares le roque.': 'تضغط على الحصان وتحضّر التبييت.',
  'Tu contrôles e4.': 'تراقب e4.',
  'Solide, le fou est protégé.': 'متين، الفيل محمي.',
  'Ton fou va viser le centre.': 'فيلك سيستهدف الوسط.',
  'Il contrôle e5.': 'يراقب e5.',
  'Tu prépares …d5.': 'تحضّر …d5.',
  'Tu échanges pour libérer ton jeu.': 'تبادل لتحرّر لعبك.',
  'Le fou sort en attaquant le cavalier.': 'الفيل يخرج ويهاجم الحصان.',
  'Il se retire en sécurité.': 'يرجع إلى مكان آمن.',
  'Tu donnes une case de fuite au fou.': 'تعطي الفيل خانة هروب.',
  'Tu empêches le cavalier de venir en e5.': 'تمنع الحصان من المجيء إلى e5.',
  'Chaîne solide.': 'سلسلة متينة.',
  'Tu attaques la base du centre blanc.': 'تهاجم قاعدة وسط الأبيض.',
  'Tu échanges sans perdre de temps.': 'تبادل دون تضييع الوقت.',
  "Tu prends : le pion d4 n'est plus défendu par la dame.": 'تأخذ: البيدق d4 لم تعد الملكة تحميه.',
  'Ton fou vise f2.': 'فيلك يستهدف f2.',
  "Roi à l'abri dès le cinquième coup.": 'الملك في أمان من النقلة الخامسة.',
  'La seule bonne réponse : tu bloques le fou.': 'الرد الجيد الوحيد: تسدّ طريق الفيل.',
  "Évite de reprendre en d5, c'est dangereux. Attaque le fou.":
    'تجنّب الاسترجاع في d5، هذا خطير. هاجم الفيل.',
  'Tu as un pion de moins mais tes pièces sortent vite.': 'ينقصك بيدق لكن قطعك تخرج بسرعة.',
  'Maintenant e5 est menacé : tu chasses le fou.': 'الآن e5 مهدّد: تطرد الفيل.',
  'Tu consolides e5.': 'تقوّي e5.',
  'Tu pares le mat en f7 et tu attaques la dame.': 'تصدّ كش مات في f7 وتهاجم الملكة.',
  'Tu bloques la nouvelle menace en f7.': 'تصدّ التهديد الجديد في f7.',
  'Le fou sort avant e3.': 'الفيل يخرج قبل e3.',
  'Tu renforces d4.': 'تقوّي d4.',
  'Le cavalier soutiendra e4 et e5.': 'الحصان سيدعم e4 و e5.',
  'Tu gardes ton bon fou.': 'تحافظ على فيلك الجيد.',
  'Une case de retrait pour ton fou.': 'خانة رجوع لفيلك.',
  "Tu défends b2 et tu proposes l'échange des dames.": 'تحمي b2 وتقترح تبادل الملكتين.',
  'Le fou vise f7.': 'الفيل يستهدف f7.',
  'Tu prépares d4.': 'تحضّر d4.',
  'Solide, tu gardes d4 pour plus tard.': 'متين، تترك d4 لوقت لاحق.',
  'Tu empêches un clouage en g4.': 'تمنع التثبيت في g4.',
  'Tu ouvres le centre tout de suite.': 'تفتح الوسط فورا.',
  'Ton cavalier est au centre.': 'حصانك في الوسط.',
  'Gambit dame refusé (2…e6)': 'مناورة الملكة المرفوضة (2…e6)',
  'Tu attaques d5 avec le pion c, puis tu échanges pour figer le centre. Tes pièces sortent sur des cases naturelles et ton fou de d3 vise le roque.':
    'تهاجم d5 ببيدق c، ثم تبادل لتثبيت الوسط. قطعك تخرج إلى خانات طبيعية وفيلك في d3 يستهدف الملك المبيّت.',
  "Roque, puis pousse b4 et b5 pour attaquer les pions de l'aile dame, ou prépare e4 si le centre s'y prête.":
    'بيّت، ثم ادفع b4 و b5 لمهاجمة بيادق جناح الملكة، أو حضّر e4 إذا سمح الوسط.',
  'Contre la Slave (2…c6)': 'ضد الدفاع السلافي (2…c6)',
  'Les noirs défendent d5 avec un pion sans enfermer leur fou de c8. Sors tes cavaliers, et réponds a4 dès que les noirs prennent c4.':
    'الأسود يحمي d5 ببيدق دون أن يحبس فيله في c8. أخرج حصانيك، ورد بنقل البيدق إلى a4 بمجرد أن يأخذ الأسود c4.',
  'Récupère le pion c4 avec le fou, roque, puis prépare e4.': 'استرجع البيدق c4 بالفيل، بيّت، ثم حضّر e4.',
  'Gambit dame accepté (2…dxc4)': 'مناورة الملكة المقبولة (2…dxc4)',
  "Les noirs ont pris un pion, mais ils ont abandonné le centre. Tu récupères c4 avec le fou. S'ils s'accrochent au pion, tu les punis.":
    'الأسود أخذ بيدقا لكنه ترك الوسط. تسترجع c4 بالفيل. إذا تمسّك بالبيدق، تعاقبه.',
  'Roque vite, puis occupe le centre avec tes tours et pousse e4.':
    'بيّت بسرعة، ثم احتل الوسط بقلاعك وادفع e4.',
  'Gambit dame, réponses rares': 'مناورة الملكة، ردود نادرة',
  "Après 2. c4, les noirs jouent souvent autre chose que …e6 ou …c6. Dans la plupart des cas, l'échange en d5 te donne le centre.":
    'بعد 2. c4، يلعب الأسود كثيرا شيئا آخر غير …e6 أو …c6. في معظم الحالات، التبادل في d5 يعطيك الوسط.',
  'Prends le centre avec e4 dès que possible, développe, puis roque.':
    'خذ الوسط بنقل البيدق إلى e4 بمجرد أن يمكن، أخرج قطعك، ثم بيّت.',
  'Contre le gambit Englund (1…e5)': 'ضد مناورة إنغلوند (1…e5)',
  'Les noirs donnent un pion pour tendre un piège. Prends-le, développe tes cavaliers, et ne cherche pas à tout garder.':
    'الأسود يعطي بيدقا لينصب فخا. خذه، أخرج حصانيك، ولا تحاول الاحتفاظ بكل شيء.',
  'Avec un pion de plus et tes pièces sorties, échange des pièces et roque.':
    'ببيدق زائد وقطع خارجة، بادل القطع وبيّت.',
  'Contre 1…g6 et 1…d6': 'ضد 1…g6 و 1…d6',
  "Les noirs te laissent le centre pour l'attaquer plus tard. Prends-le : d4 et e4, puis développe derrière tes pions.":
    'الأسود يترك لك الوسط ليهاجمه لاحقا. خذه: d4 و e4، ثم أخرج قطعك وراء بيادقك.',
  'Garde ton centre protégé. Quand tout est développé, avance e5 ou d5 pour gagner de la place.':
    'حافظ على وسطك محميا. عندما تخرج كل القطع، ادفع e5 أو d5 لتربح مساحة.',
  'Contre 1…Cf6 (défenses indiennes)': 'ضد 1…Cf6 (الدفاعات الهندية)',
  'Joue c4 et Cc3 pour contrôler le centre, puis place e4 si les noirs le permettent.':
    'العب c4 و Cc3 لمراقبة الوسط، ثم ضع e4 إذا سمح الأسود.',
  "Roque, puis joue sur l'aile dame avec c5 et b4.": 'بيّت، ثم العب على جناح الملكة بنقل البيدق إلى c5 و b4.',
  'Contre 1…e6': 'ضد 1…e6',
  'Réponds 2. c4. Si les noirs jouent …d5, tu retrouves ton Gambit dame. Sinon, tu as plus de place au centre.':
    'رد بنقل 2. c4. إذا لعب الأسود …d5، ترجع إلى مناورة الملكة. وإلا، عندك مساحة أكبر في الوسط.',
  'Garde ton avantage au centre, développe et roque.': 'حافظ على تفوّقك في الوسط، أخرج قطعك وبيّت.',
  'Contre les réponses rares à 1. d4': 'ضد الردود النادرة على 1. d4',
  'Contre un coup inhabituel, la bonne réponse est presque toujours de prendre le centre.':
    'ضد نقلة غير معتادة، الرد الجيد هو دائما تقريبا أخذ الوسط.',
  'Deux pions au centre, les pièces derrière, puis le roque.': 'بيدقان في الوسط، القطع وراءهما، ثم التبييت.',
  'Sicilienne ouverte (avec d4)': 'الدفاع الصقلي المفتوح (مع d4)',
  'Tu échanges ton pion c contre le pion d des blancs, puis …e6 et …Dc7 te donnent une position solide et la colonne c.':
    'تبادل بيدقك c ببيدق d عند الأبيض، ثم …e6 و …Dc7 يعطيانك وضعية متينة والعمود c.',
  'Roque, joue …b5 et …Fb7, et mets une tour sur la colonne c.':
    'بيّت، العب …b5 و …Fb7، وضع قلعة في العمود c.',
  'Contre 2. d4 (Smith-Morra)': 'ضد 2. d4 (سميث-مورا)',
  'Prends les pions et développe sans te presser. Les blancs ont de l’initiative, toi un pion de plus.':
    'خذ البيادق وأخرج قطعك بدون استعجال. الأبيض عنده المبادرة، وأنت عندك بيدق زائد.',
  'Roque, joue …a6 et surveille les colonnes c et d.': 'بيّت، العب …a6 وراقب العمودين c و d.',
  'Contre 2. c3 (Alapin)': 'ضد 2. c3 (ألابين)',
  'Le pion c3 prive le cavalier blanc de sa meilleure case. Joue …d5 tout de suite : ta dame ne sera pas chassée.':
    'البيدق c3 يحرم الحصان الأبيض من أحسن خانة. العب …d5 فورا: لن تُطرد ملكتك.',
  'Développe, roque, puis attaque le pion d4 isolé.': 'أخرج قطعك، بيّت، ثم هاجم البيدق المعزول d4.',
  'Contre 2. Cc3 (sicilienne fermée)': 'ضد 2. Cc3 (الصقلي المغلق)',
  'Les blancs préparent une attaque contre ton roi. Place ton fou en g7 : il contrôle le centre et garde ton roque.':
    'الأبيض يحضّر هجوما على ملكك. ضع فيلك في g7: يراقب الوسط ويحرس ملكك المبيّت.',
  'Roque, puis avance …b5 et …b4 pour attaquer sur l’aile dame.':
    'بيّت، ثم ادفع …b5 و …b4 للهجوم على جناح الملكة.',
  'Sicilienne contre Fc4 et Fb5': 'الصقلي ضد Fc4 و Fb5',
  'Contre le fou en c4, joue …e6 puis …d5 : tu attaques le fou et tu prends le centre en même temps.':
    'ضد الفيل في c4، العب …e6 ثم …d5: تهاجم الفيل وتأخذ الوسط في نفس الوقت.',
  "Roque, puis profite de ton avance au centre. Le fou blanc n'a plus de cible.":
    'بيّت، ثم استغل تقدّمك في الوسط. فيل الأبيض لم يعد له هدف.',
  'Défense slave contre 1. d4': 'الدفاع السلافي ضد 1. d4',
  "Tu défends d5 avec …c6 : le fou de c8 reste libre de sortir. C'est solide et facile à retenir.":
    'تحمي d5 بنقل …c6: فيل c8 يبقى حرا في الخروج. متين وسهل الحفظ.',
  'Sors le fou de c8 avant de jouer …e6, roque, puis pousse …c5 ou …e5.':
    'أخرج فيل c8 قبل أن تلعب …e6، بيّت، ثم ادفع …c5 أو …e5.',
  'Contre les débuts rares': 'ضد البدايات النادرة',
  'Quand les blancs ne prennent pas le centre, prends-le toi-même au lieu de jouer …c5 par habitude.':
    'عندما لا يأخذ الأبيض الوسط، خذه أنت بدل لعب …c5 بحكم العادة.',
  'Un ou deux pions au centre, les cavaliers, les fous, puis le roque.':
    'بيدق أو بيدقان في الوسط، الحصانان، الفيلان، ثم التبييت.',
  'Caro-Kann (1…c6)': 'كارو-كان (1…c6)',
  'Tu prépares …d5 avec un pion. Tes pièces sortent sans se gêner et ton roi est rarement attaqué tôt.':
    'تحضّر …d5 ببيدق. قطعك تخرج دون أن تتزاحم وملكك نادرا ما يُهاجَم مبكرا.',
  'Sors le fou de c8 avant …e6, développe, puis pousse …c5.':
    'أخرج فيل c8 قبل …e6، أخرج بقية القطع، ثم ادفع …c5.',
  'Défense classique (1…e5)': 'الدفاع الكلاسيكي (1…e5)',
  'Tu prends ta part du centre et tu développes vite. Les combinaisons arrivent souvent : parfait pour progresser en tactique.':
    'تأخذ حصتك من الوسط وتُخرج قطعك بسرعة. الضربات التكتيكية كثيرة: ممتاز لتتقدّم في التكتيك.',
  'Cavaliers, fou, roque, puis …d6 ou …d5.': 'الحصانان، الفيل، التبييت، ثم …d6 أو …d5.',
  'Système de Londres (2. Ff4)': 'نظام لندن (2. Ff4)',
  'Les mêmes coups contre presque tout : d4, Ff4, e3, Cf3, c3. Ta position est solide et tu réfléchis moins en début de partie.':
    'نفس النقلات ضد كل شيء تقريبا: d4، Ff4، e3، Cf3، c3. وضعيتك متينة وتفكّر أقل في بداية المباراة.',
  'Fou en d3, cavalier en e5, puis attaque sur le roi.': 'الفيل في d3، الحصان في e5، ثم الهجوم على الملك.',
  'Partie italienne': 'الافتتاح الإيطالي',
  'Le fou en c4 vise f7, le point faible des noirs. Le jeu est ouvert et tu apprends à voir les combinaisons.':
    'الفيل في c4 يستهدف f7، نقطة ضعف الأسود. اللعب مفتوح وتتعلّم رؤية الضربات التكتيكية.',
  'Roque, puis prépare d4 avec c3.': 'بيّت، ثم حضّر d4 بنقل البيدق إلى c3.',
  "Variante d'échange": 'تفريعة التبادل',
  'Les noirs clouent par …Fb4': 'الأسود يثبّت بنقل …Fb4',
  'Les noirs jouent aussi …c6 (semi-slave)': 'الأسود يلعب أيضا …c6 (نصف سلافي)',
  'Les noirs prennent en c4': 'الأسود يأخذ في c4',
  'Les noirs jouent …e6': 'الأسود يلعب …e6',
  'Les noirs sortent trop tôt …Ff5': 'الأسود يُخرج مبكرا …Ff5',
  'La suite normale': 'التتمة العادية',
  "Les noirs s'accrochent par …b5": 'الأسود يتمسّك بنقل …b5',
  'Les noirs rendent le pion par …e5': 'الأسود يعيد البيدق بنقل …e5',
  '2…Cf6': '2…Cf6',
  '2…Cc6': '2…Cc6',
  '2…e5 (contre-gambit Albin)': '2…e5 (مناورة ألبين المضادة)',
  '2…Ff5': '2…Ff5',
  'Le piège principal': 'الفخ الرئيسي',
  '2…f6': '2…f6',
  '2…Fc5': '2…Fc5',
  '2…d6': '2…d6',
  'Installation classique': 'التمركز الكلاسيكي',
  'Avec …a6 et …b5': 'مع …a6 و …b5',
  'Avec …c5': 'مع …c5',
  'Est-indienne (…g6)': 'الهندي الملكي (…g6)',
  'Nimzo-indienne (…Fb4)': 'نيمزو-هندي (…Fb4)',
  'Benoni (…c5)': 'بينوني (…c5)',
  '2…f5 (hollandaise)': '2…f5 (الهولندي)',
  '2…Fb4+': '2…Fb4+',
  '2…b6': '2…b6',
  '2…c5': '2…c5',
  '1…c5': '1…c5',
  '1…b6': '1…b6',
  '1…Cc6': '1…Cc6',
  'Avec Cc3 et le développement normal': 'مع Cc3 والتطوير العادي',
  'Les blancs échangent en c6': 'الأبيض يبادل في c6',
  'Le cavalier saute en b5': 'الحصان يقفز إلى b5',
  'Les blancs jouent d4 au deuxième coup, puis Cf3': 'الأبيض يلعب d4 في النقلة الثانية، ثم Cf3',
  'Les blancs offrent le pion c3': 'الأبيض يعرض البيدق c3',
  'Les blancs reprennent avec la dame': 'الأبيض يسترجع بالملكة',
  'Les blancs échangent en d5': 'الأبيض يبادل في d5',
  'Les blancs avancent en e5': 'الأبيض يتقدّم في e5',
  'Les blancs jouent g3': 'الأبيض يلعب g3',
  'Les blancs jouent f4': 'الأبيض يلعب f4',
  'Les blancs jouent Fb5': 'الأبيض يلعب Fb5',
  'Fou en c4, les blancs roquent': 'الفيل في c4، والأبيض يبيّت',
  'Fou en c4 et d3': 'الفيل في c4 و d3',
  'Fou en b5': 'الفيل في b5',
  'Ligne principale': 'التفريعة الرئيسية',
  'Contre le système de Londres (Ff4)': 'ضد نظام لندن (Ff4)',
  'Contre 2. e4 (Blackmar-Diemer)': 'ضد 2. e4 (بلاكمار-ديمر)',
  'Contre 1. Cf3': 'ضد 1. Cf3',
  'Contre 1. b3': 'ضد 1. b3',
  'Contre 1. c4': 'ضد 1. c4',
  'Contre 1. h3': 'ضد 1. h3',
  'Contre 1. e3': 'ضد 1. e3',
  'Contre 1. f4': 'ضد 1. f4',
  'Ligne classique': 'التفريعة الكلاسيكية',
  "Variante d'avance": 'تفريعة التقدّم',
  'Deux cavaliers': 'الحصانان',
  'Italienne, petit roque rapide': 'الإيطالي، تبييت قصير سريع',
  'Le cavalier attaque f7': 'الحصان يهاجم f7',
  'Partie espagnole': 'الافتتاح الإسباني',
  'Contre le mat du berger': 'ضد مات الراعي',
  'Contre …d5 et …c5': 'ضد …d5 و …c5',
  'Contre …g6': 'ضد …g6',
  'Contre …Db6': 'ضد …Db6',
  'Avec …Fc5': 'مع …Fc5',
  'Avec …Cf6': 'مع …Cf6',
  'Avec …d6': 'مع …d6',

  // chess/themes.js, exemples des leçons
  'Le fou se donne pour sortir le roi de son abri.': 'الفيل يضحّي بنفسه لإخراج الملك من مخبئه.',
  'Le cavalier arrive avec échec : la dame peut suivre.': 'الحصان يصل مع كش: الملكة تستطيع أن تتبعه.',
  "Mat menacé en h7. Le cavalier noir n'est plus là pour défendre.":
    'تهديد بكش مات في h7. الحصان الأسود لم يعد هناك للدفاع.',
  "Tu prends avec échec et tu gardes l'attaque.": 'تأخذ مع كش وتحافظ على الهجوم.',
  'La dame revient avec échec.': 'الملكة ترجع مع كش.',
  'Le roi est poussé vers le centre.': 'الملك مدفوع نحو الوسط.',
  'Encore un échec.': 'كش آخر.',
  "Le roi n'a plus de case : mat.": 'لم تبق للملك أي خانة: كش مات.',
  'La tour entre sur la septième rangée et attaque b7.': 'القلعة تدخل إلى الصف السابع وتهاجم b7.',
  "Le roi s'approche du centre : en finale, c'est une pièce forte.":
    'الملك يقترب من الوسط: في النهاية هو قطعة قوية.',
  'La tour attaque le pion par le côté.': 'القلعة تهاجم البيدق من الجانب.',
  "Le roi prend la sixième rangée, devant son pion, avec l'opposition.":
    'الملك يأخذ الصف السادس، أمام بيدقه، ومعه التقابل.',
  'Le roi contrôle la case de promotion.': 'الملك يراقب خانة الترقية.',
  'Maintenant le pion avance sous la protection du roi.': 'الآن البيدق يتقدّم تحت حماية الملك.',
  "Rien ne l'arrête.": 'لا شيء يوقفه.',
  'Le pion sera dame au prochain coup.': 'البيدق سيصبح ملكة في النقلة القادمة.',
  "Le roi noir doit s'éloigner d'une colonne.": 'الملك الأسود مضطر للابتعاد عمودا.',
  'La clé : la tour prépare le bouclier sur la quatrième rangée.':
    'المفتاح: القلعة تحضّر الدرع في الصف الرابع.',
  'Le roi sort, la promotion est menacée.': 'الملك يخرج، والترقية تهدّد.',
  'Il avance vers sa tour.': 'يتقدّم نحو قلعته.',
  'Toujours vers la quatrième rangée.': 'دائما نحو الصف الرابع.',
  'Encore un pas.': 'خطوة أخرى.',
  "Le bouclier est en place : plus d'échec, le pion passe.": 'الدرع في مكانه: لا كشات بعد الآن، والبيدق يمر.',

  // views/language.js
  Langue: 'اللغة',

  // chess/pace.js
  Blitz: 'بليتز',
  Rapide: 'سريع',
  Bullet: 'بوليت',
  Différé: 'بالمراسلة',
};
