export const talks = [
  {
    title: 'Your Java tests deserve better than `assertEquals()` 🧪',
    organizer: 'Lava JUG',
    event: 'Community session',
    date: '2026-12-10',
    lead: 'A practical session on writing stronger Java tests with richer assertions and better feedback loops than plain equality checks.',
    details:
      'Talk delivered in French at Clermont-Ferrand for the Lava JUG community.',
    officialUrl: 'https://www.lavajug.org/2026/12/10/du-java.html',
    officialLabel: 'Official talk page (in French)',
    officialLang: 'fr',
    slidesUrl:
      'https://noti.st/romain-rochegude/JWfqY8/your-java-tests-deserve-better-than-assertequals',
    embedUrl: 'https://noti.st/romain-rochegude/JWfqY8/embed',
    embedTitle: 'Your Java tests deserve better than assertEquals() — slides',
    videoUrl: null,
    videoTitle:
      'Your Java tests deserve better than assertEquals() — talk recording',
  },
  {
    title: 'Your tests are lying to you.',
    organizer: 'Clermont’ech',
    event: 'API Hour #72',
    date: '2026-06-16',
    lead: 'A practical introduction to mutation testing: what happens when we deliberately change production code to find out whether our tests notice?',
    details:
      'The talk explores the gap between executing code and checking its behavior, and how mutation testing can make that gap visible.',
    officialUrl:
      'https://www.clermontech.org/talks/api-hour-72/romain-rochegude-mutation-testing-quand-vos-tests-sont-mis-a-lepreuve.html',
    officialLabel: 'Official talk page (in French)',
    officialLang: 'fr',
    slidesUrl: 'https://noti.st/romain-rochegude/P4T8gB',
    embedUrl: 'https://noti.st/romain-rochegude/P4T8gB/embed',
    embedTitle:
      'Your tests are lying to you: A practical introduction to mutation testing — slides',
    videoUrl: null,
    videoTitle:
      'Your tests are lying to you: A practical introduction to mutation testing — talk recording',
  },
].sort((a, b) => b.date.localeCompare(a.date));
