import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Phone, X, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { contactsApi } from '../lib/api';
import type { Contact, ContactCreate } from '../types/user';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { Badge } from '../components/ui/Badge';

const RELATIONSHIPS = ['Wife', 'Husband', 'Mother', 'Father', 'Friend', 'Sibling', 'Other'];
const MAX_CONTACTS = 5;

const EMPTY_FORM: ContactCreate = { name: '', phone: '', relationship: null };

function validatePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 10) return 'Enter a 10-digit mobile number';
  if (!/^[6-9]/.test(digits)) return 'Must start with 6–9';
  return null;
}

interface ContactFormProps {
  initial?: ContactCreate;
  onSave: (data: ContactCreate) => Promise<void>;
  onCancel: () => void;
  saving: boolean;
}

function ContactForm({ initial = EMPTY_FORM, onSave, onCancel, saving }: ContactFormProps) {
  const [form, setForm] = useState<ContactCreate>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof ContactCreate, string>>>({});

  const set = (field: keyof ContactCreate, value: string | null) =>
    setForm((f) => ({ ...f, [field]: value }));

  const validate = (): boolean => {
    const e: typeof errors = {};
    if (!form.name.trim() || form.name.trim().length < 2) e.name = 'At least 2 characters';
    const phoneErr = validatePhone(form.phone);
    if (phoneErr) e.phone = phoneErr;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    const digits = form.phone.replace(/\D/g, '');
    await onSave({ ...form, name: form.name.trim(), phone: `+91${digits}` });
  };

  return (
    <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
      <div>
        <label className="mb-1 block text-xs font-medium text-gray-700">Name *</label>
        <input
          type="text"
          value={form.name}
          onChange={(e) => set('name', e.target.value)}
          placeholder="e.g. Priya"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-danger focus:ring-1 focus:ring-danger"
          autoFocus
        />
        {errors.name && <p className="mt-0.5 text-xs text-red-500">{errors.name}</p>}
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-gray-700">Phone *</label>
        <div className="flex overflow-hidden rounded-lg border border-gray-300 focus-within:border-danger focus-within:ring-1 focus-within:ring-danger">
          <span className="flex items-center bg-gray-100 px-3 text-sm text-gray-500">+91</span>
          <input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={form.phone.replace(/\D/g, '').slice(0, 10)}
            onChange={(e) => set('phone', e.target.value.replace(/\D/g, ''))}
            placeholder="9876543210"
            className="flex-1 px-3 py-2 text-sm outline-none"
          />
        </div>
        {errors.phone && <p className="mt-0.5 text-xs text-red-500">{errors.phone}</p>}
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-gray-700">Relationship</label>
        <select
          value={form.relationship ?? ''}
          onChange={(e) => set('relationship', e.target.value || null)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-danger focus:ring-1 focus:ring-danger"
        >
          <option value="">— Optional —</option>
          {RELATIONSHIPS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>

      <div className="flex gap-2 pt-1">
        <Button variant="primary" className="flex-1 gap-1.5" loading={saving} onClick={() => void handleSubmit()}>
          <Check size={14} /> Save Contact
        </Button>
        <Button variant="secondary" className="gap-1.5" onClick={onCancel} disabled={saving}>
          <X size={14} /> Cancel
        </Button>
      </div>
    </div>
  );
}

interface ContactCardProps {
  contact: Contact;
  onEdit: () => void;
  onDelete: () => void;
  deleting: boolean;
}

function ContactCard({ contact, onEdit, onDelete, deleting }: ContactCardProps) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-danger font-semibold text-sm">
        {contact.name.charAt(0).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-gray-900 text-sm truncate">{contact.name}</span>
          {contact.relationship && (
            <Badge variant="neutral">{contact.relationship}</Badge>
          )}
        </div>
        <a href={`tel:${contact.phone}`} className="flex items-center gap-1 text-xs text-gray-500 hover:text-danger mt-0.5">
          <Phone size={11} />
          {contact.phone}
        </a>
      </div>
      <div className="flex gap-1 shrink-0">
        <button
          onClick={onEdit}
          className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors"
          title="Edit"
        >
          <Pencil size={15} />
        </button>
        <button
          onClick={onDelete}
          disabled={deleting}
          className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-danger transition-colors disabled:opacity-40"
          title="Delete"
        >
          {deleting ? <Spinner size="sm" /> : <Trash2 size={15} />}
        </button>
      </div>
    </div>
  );
}

export default function Contacts() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    contactsApi.list()
      .then((r) => setContacts(r.data))
      .catch(() => toast.error('Failed to load contacts'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async (data: ContactCreate) => {
    setSaving(true);
    try {
      const r = await contactsApi.add(data);
      setContacts((prev) => [...prev, r.data]);
      setShowAdd(false);
      toast.success('Contact added');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      toast.error(msg ?? 'Failed to add contact');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (id: string, data: ContactCreate) => {
    setSaving(true);
    try {
      const r = await contactsApi.update(id, data);
      setContacts((prev) => prev.map((c) => (c.id === id ? r.data : c)));
      setEditingId(null);
      toast.success('Contact updated');
    } catch {
      toast.error('Failed to update contact');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await contactsApi.remove(id);
      setContacts((prev) => prev.filter((c) => c.id !== id));
      toast.success('Contact removed');
    } catch {
      toast.error('Failed to delete contact');
    } finally {
      setDeletingId(null);
    }
  };

  const atLimit = contacts.length >= MAX_CONTACTS;

  return (
    <div className="mx-auto max-w-lg p-4 md:p-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Emergency Contacts</h1>
          <p className="text-sm text-gray-500">{contacts.length} / {MAX_CONTACTS} contacts</p>
        </div>
        {!showAdd && (
          <Button
            variant="primary"
            className="gap-1.5"
            onClick={() => { setShowAdd(true); setEditingId(null); }}
            disabled={atLimit}
            title={atLimit ? 'Maximum 5 contacts reached' : undefined}
          >
            <Plus size={15} /> Add
          </Button>
        )}
      </div>

      {atLimit && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Maximum {MAX_CONTACTS} contacts reached. Delete one to add another.
        </div>
      )}

      {showAdd && (
        <div className="mb-4">
          <ContactForm
            onSave={handleAdd}
            onCancel={() => setShowAdd(false)}
            saving={saving}
          />
        </div>
      )}

      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : contacts.length === 0 && !showAdd ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-gray-200 py-14 text-center">
          <Phone size={32} className="text-gray-300" />
          <div>
            <p className="font-medium text-gray-600">No emergency contacts yet</p>
            <p className="text-sm text-gray-400">Add contacts so SOS alerts reach your family</p>
          </div>
          <Button variant="primary" className="mt-1 gap-1.5" onClick={() => setShowAdd(true)}>
            <Plus size={14} /> Add First Contact
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {contacts.map((contact) => (
            editingId === contact.id ? (
              <ContactForm
                key={contact.id}
                initial={{ name: contact.name, phone: contact.phone.replace('+91', ''), relationship: contact.relationship }}
                onSave={(data) => handleEdit(contact.id, data)}
                onCancel={() => setEditingId(null)}
                saving={saving}
              />
            ) : (
              <ContactCard
                key={contact.id}
                contact={contact}
                onEdit={() => { setEditingId(contact.id); setShowAdd(false); }}
                onDelete={() => void handleDelete(contact.id)}
                deleting={deletingId === contact.id}
              />
            )
          ))}
        </div>
      )}
    </div>
  );
}
