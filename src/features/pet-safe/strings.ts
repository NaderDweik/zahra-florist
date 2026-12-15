// Copy for the pet-safe filter and warning list. The Arabic object has the same shape as the English one.
export const en = {
  kicker: 'Pets',
  title: 'Pets at home',
  lead: 'Some flowers are dangerous to cats and dogs. Use the filter to hide bouquets with a toxic stem, and read the list before you bring flowers home.',
  toggle: 'Hide bouquets that are toxic to cats or dogs',
  cardAvoid: 'Contains a flower that is toxic to pets.',
  cardCheck: 'Check with your vet if you have a pet.',
  catsTitle: 'Cats',
  dogsTitle: 'Dogs',
  level: { avoid: 'Toxic', check: 'Check with your vet', low: 'Not on the usual lists' } as Record<string, string>,
  call: 'If a pet eats any part of a plant, call a vet at once. Do not wait for symptoms. Take the plant with you, or tell the vet its name.',
  disclaimer: 'This is general guidance from common pet-safety lists. It is not veterinary advice. Lists differ, so if you are unsure, ask your vet before a flower comes into a home with pets.',
  footer: 'Pets at home',
};

export const ar: typeof en = {
  kicker: 'الحيوانات الأليفة',
  title: 'الحيوانات الأليفة في البيت',
  lead: 'بعض الزهور خطرة على القطط والكلاب. استخدمي الفلتر لإخفاء الباقات التي تحتوي على ساق سامة، واقرئي القائمة قبل أن تدخلي الزهور البيت.',
  toggle: 'إخفاء الباقات السامة للقطط أو الكلاب',
  cardAvoid: 'تحتوي على زهرة سامة للحيوانات الأليفة.',
  cardCheck: 'اسألي الطبيب البيطري إن كان لديك حيوان أليف.',
  catsTitle: 'القطط',
  dogsTitle: 'الكلاب',
  level: { avoid: 'سامة', check: 'اسألي الطبيب البيطري', low: 'ليست في القوائم الشائعة' } as Record<string, string>,
  call: 'إن أكل حيوان أليف أي جزء من نبات، فاتصلي بالطبيب البيطري فوراً. لا تنتظري ظهور الأعراض. خذي النبات معك، أو أخبريه باسمه.',
  disclaimer: 'هذه إرشادات عامة من قوائم شائعة لسلامة الحيوانات. وليست نصيحة بيطرية. القوائم تختلف، فإن لم تكوني متأكدة فاسألي الطبيب البيطري قبل أن تدخل زهرة البيت الذي فيه حيوانات.',
  footer: 'الحيوانات الأليفة',
};
