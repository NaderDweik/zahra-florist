// Copy for the gift card message helper. Drafts use {name}; the Arabic object has the same shape as the English one.
const drafts = {
  birthday: {
    warm: ['Happy birthday, {name}. I hope this year brings you everything you wished for.', 'Wishing you a lovely birthday, {name}, full of the people you love.'],
    playful: ['Happy birthday, {name}! Another year, and the flowers still cannot beat you.', 'Cake first, flowers second, love always. Happy birthday, {name}!'],
    formal: ['With warm wishes on your birthday, {name}.', 'Wishing you a happy birthday and a year of good health, {name}.'],
  },
  anniversary: {
    warm: ['Happy anniversary, {name}. Every year with you is my favourite one.', 'To {name}, with love on our anniversary. Thank you for every day.'],
    playful: ['Happy anniversary, {name}! I would pick you again, even with the dishes.', 'Another year of you, {name}. Still the best decision I ever made.'],
    formal: ['With best wishes on your anniversary, {name}.', 'Congratulations on your anniversary, {name}. Wishing you many more years together.'],
  },
  sympathy: {
    warm: ['{name}, I am thinking of you and sending my love during this hard time.', 'Sending you comfort and strength, {name}. I am here if you need me.'],
    playful: ['{name}, I wanted something soft to look at today. Be gentle with yourself.', '{name}, these flowers are a small hug. Take all the time you need.'],
    formal: ['With deepest sympathy, {name}.', 'Please accept my sincere condolences, {name}. Our thoughts are with you.'],
  },
  thanks: {
    warm: ['Thank you, {name}. Your kindness did not go unnoticed.', 'With heartfelt thanks, {name}, for everything you have done.'],
    playful: ['Thank you, {name}! I owe you a favour and a slice of cake.', 'Flowers are the least I can do, {name}. Thank you a thousand times.'],
    formal: ['With sincere thanks, {name}.', 'Thank you for your time and support, {name}. I am truly grateful.'],
  },
  baby: {
    warm: ['Congratulations, {name}. Wishing your family a happy and healthy start.', 'Welcome to the world, little one. Lots of love to your family, {name}.'],
    playful: ['Congratulations, {name}! Welcome to the very best kind of chaos.', 'A tiny new person and a lot of happy sleepless nights. Congratulations, {name}!'],
    formal: ['Warmest congratulations on the birth of your baby, {name}.', 'Congratulations, {name}, on your new arrival. Wishing you health and happiness.'],
  },
  wedding: {
    warm: ['Congratulations on your wedding, {name}. May your life together be full of love.', 'To {name}, on the start of a beautiful life together.'],
    playful: ['Congratulations, {name}! Now the dessert table is shared forever.', 'You two are officially a team, {name}. Congratulations!'],
    formal: ['With warm congratulations on your wedding, {name}.', 'Wishing you both happiness and joy on your wedding day, {name}.'],
  },
};

const draftsAr: typeof drafts = {
  birthday: {
    warm: ['عيد ميلاد سعيد، {name}. عاماً جميلاً مليئاً بالفرح والصحة.', 'كل عام وأنتم بخير، {name}، وسنة مليئة بمن تحبون.'],
    playful: ['عيد ميلاد سعيد، {name}! سنة جديدة، والكعكة أولاً والورد ثانياً.', 'عيد ميلاد سعيد، {name}. الكعكة جاهزة، والباقة وصلت أيضاً.'],
    formal: ['بأطيب التمنيات بمناسبة عيد الميلاد، {name}.', 'تهانينا القلبية بعيد الميلاد، {name}، ودوام الصحة والسعادة.'],
  },
  anniversary: {
    warm: ['ذكرى سعيدة، {name}. كل عام معك أجمل من الذي قبله.', 'إلى {name}، بكل الحب في ذكرانا. شكراً على كل يوم.'],
    playful: ['ذكرى سعيدة، {name}! سأختارك من جديد، حتى مع كومة الصحون.', 'سنة أخرى معك، {name}، ولا تزال أفضل قرار اتخذته.'],
    formal: ['بأطيب التهاني بمناسبة الذكرى، {name}.', 'تهانينا على الذكرى السعيدة، {name}، ودوام المحبة.'],
  },
  sympathy: {
    warm: ['{name}، نفكر بكم ونرسل لكم المحبة في هذه الأيام الصعبة.', 'نرسل لكم السكينة والصبر، {name}. نحن هنا إن احتجتم إلينا.'],
    playful: ['{name}، أردنا أن نرسل لكم شيئاً هادئاً يخفف عنكم اليوم.', '{name}، هذه الزهور عناق صغير منا. خذوا كل الوقت الذي تحتاجونه.'],
    formal: ['نتقدم بخالص التعازي، {name}.', 'ببالغ الحزن نتقدم بتعازينا الصادقة، {name}، سائلين الله الصبر والسلوان.'],
  },
  thanks: {
    warm: ['شكراً جزيلاً، {name}. لن ننسى لطفكم.', 'من القلب، شكراً {name}، على كل ما فعلتموه.'],
    playful: ['شكراً {name}! لكم علينا خدمة وقطعة كعك.', 'شكراً {name}! الورد أقل ما نقدمه، وشكراً ألف مرة.'],
    formal: ['مع خالص الشكر، {name}.', 'شكراً لوقتكم ودعمكم، {name}. نقدّر ذلك حقاً.'],
  },
  baby: {
    warm: ['مبروك المولود الجديد، {name}. نتمنى لعائلتكم بداية صحية وسعيدة.', 'أهلاً بالمولود الجديد! مبروك، {name}، ونتمنى لكم أياماً هادئة وسعيدة.'],
    playful: ['مبروك، {name}! أهلاً بأسعد فوضى في البيت.', 'مبروك، {name}! قليل من النوم وكثير من الفرح قادم.'],
    formal: ['تهانينا القلبية بقدوم المولود، {name}.', 'بأطيب التهاني بمناسبة المولود الجديد، {name}، ودوام الصحة.'],
  },
  wedding: {
    warm: ['مبروك الزفاف، {name}. نتمنى لكم حياة مليئة بالحب والسكينة.', 'بداية سعيدة لحياتكم معاً، {name}. مبروك!'],
    playful: ['مبروك، {name}! من الآن، الكعك مشترك إلى الأبد.', 'مبروك، {name}! صرتم فريقاً رسمياً، والفرح مضمون.'],
    formal: ['بأحر التهاني بمناسبة الزفاف، {name}.', 'تهانينا على زفافكم السعيد، {name}، وبالتوفيق لكم.'],
  },
};

export const en = {
  title: 'Need help with the words?',
  intro: 'Choose an occasion and a tone. The draft is a starting point, so edit it before you use it.',
  occasion: 'Occasion',
  tone: 'Tone',
  toneWarm: 'Warm',
  tonePlayful: 'Playful',
  toneFormal: 'Formal',
  footer: 'Card messages',
  name: 'Name on the card',
  nameHint: 'Leave this empty to use the To field above.',
  write: 'Write a draft',
  another: 'Another draft',
  use: 'Use this message',
  draftLabel: 'Your draft',
  needName: 'Add a name first, in the To field or in this box.',
  written: 'Draft ready. Edit it, then use it.',
  used: 'Message added to the card. You can still change it.',
  drafts,
};

export const ar: typeof en = {
  title: 'تحتاجين مساعدة في اختيار الكلمات؟',
  intro: 'اختاري المناسبة ونوع العبارة. المسودة نقطة بداية، فعدّليها قبل أن تستخدميها.',
  occasion: 'المناسبة',
  tone: 'النبرة',
  toneWarm: 'دافئة',
  tonePlayful: 'مرحة',
  toneFormal: 'رسمية',
  footer: 'رسائل البطاقات',
  name: 'الاسم على البطاقة',
  nameHint: 'اتركيه فارغاً لاستخدام حقل «إلى» أعلاه.',
  write: 'اكتبي مسودة',
  another: 'مسودة أخرى',
  use: 'استخدمي هذه الرسالة',
  draftLabel: 'مسودتك',
  needName: 'أضيفي اسماً أولاً، في حقل «إلى» أو في هذا المربع.',
  written: 'المسودة جاهزة. عدّليها ثم استخدميها.',
  used: 'أُضيفت الرسالة إلى البطاقة. يمكنك تغييرها.',
  drafts: draftsAr,
};
