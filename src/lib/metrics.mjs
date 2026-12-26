export function careerYears(now) {
  // October 2010 is the first month of the career shown on About.
  return now.getUTCFullYear() - 2010 - Number(now.getUTCMonth() < 9);
}

export function publishedCounts(articles, talks, now) {
  const today = now.toISOString().slice(0, 10);
  return {
    articles: articles.filter(({ data }) => !data.draft).length,
    talks: talks.filter(({ date }) => date <= today).length,
  };
}
