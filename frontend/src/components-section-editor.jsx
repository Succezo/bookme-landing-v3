import { useEffect, useState } from 'react';

function fieldsFor(content) {
  return Object.fromEntries(Object.entries(content || {}).map(([key, value]) => [key, typeof value === 'string' ? value : JSON.stringify(value, null, 2)]));
}

export default function SectionEditor({ section, onUpdate, onDelete }) {
  const [fields, setFields] = useState(() => fieldsFor(section.content));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => { setFields(fieldsFor(section.content)); setError(''); }, [section.id, section.content]);
  async function save() {
    setSaving(true); setError('');
    try {
      const content = {};
      for (const [key, value] of Object.entries(fields)) {
        if (typeof section.content?.[key] === 'string' || !(key in (section.content || {}))) content[key] = value;
        else {
          try { content[key] = JSON.parse(value); }
          catch { throw new Error(`${key} must contain valid JSON`); }
        }
      }
      await onUpdate({ content });
    } catch (error) { setError(error.message); }
    finally { setSaving(false); }
  }
  return <div className="card p-5 space-y-3">
    <div className="flex justify-between items-center"><h3 className="font-semibold capitalize">{section.type}</h3><button disabled={saving} className="text-red-600" onClick={onDelete}>Delete section</button></div>
    {Object.entries(fields).map(([key, value]) => <label key={key} className="block text-sm">
      <span className="block mb-1 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
      <textarea className="input w-full" value={value} onChange={event => setFields(current => ({ ...current, [key]: event.target.value }))} />
    </label>)}
    {Object.keys(fields).length === 0 && <label className="block text-sm">Heading<input className="input w-full" onChange={event => setFields({ headline: event.target.value })} /></label>}
    {error && <p role="alert" className="text-red-600">{error}</p>}
    <button className="btn btn-primary" disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Save section'}</button>
  </div>;
}
