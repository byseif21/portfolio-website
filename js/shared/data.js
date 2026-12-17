// loads a data file and fails loudly if the request or the JSON is bad.
export async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.json();
}
