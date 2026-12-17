// Every namespace of this language, loaded together as one chunk when the language is picked.
const files = import.meta.glob<Record<string, unknown>>('./*.json', { eager: true, import: 'default' });
export default Object.fromEntries(Object.entries(files).map(([p, v]) => [p.slice(2, -5), v]));
