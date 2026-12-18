type Profile = { name: string; role: string; image: string };
const normalized = (value: string) => (value || '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();

// Names alone aren't unique. Keep namesakes with different roles or photos.
export function profileKey(person: Profile) {
  return JSON.stringify([normalized(person.name), normalized(person.role), (person.image || '').trim()]);
}

export function distinctProfiles<T extends Profile & {id:string}>(people: T[]) {
  const ids = new Set<string>();
  const profiles = new Set<string>();
  return people.filter(person => {
    const key = profileKey(person);
    if (ids.has(person.id) || profiles.has(key)) return false;
    ids.add(person.id);
    profiles.add(key);
    return true;
  });
}
