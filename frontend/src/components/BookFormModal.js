import { useEffect, useState } from 'react';
import Modal from './Modal';
import { mockCategories } from '../mock/books';
import { FiAlertCircle } from 'react-icons/fi';

const EMPTY = {
  title: '',
  author: '',
  isbn: '',
  category: 'Software Engineering',
  price: '',
  quantity: '',
  description: '',
  coverUrl: '',
  publisher: '',
  publicationYear: '',
  language: 'English',
};

const validate = (form) => {
  const e = {};
  if (!form.title.trim()) e.title = 'Title is required';
  if (!form.author.trim()) e.author = 'Author is required';
  if (!form.isbn.trim()) e.isbn = 'ISBN is required';
  if (!form.category) e.category = 'Category is required';

  const price = Number(form.price);
  if (!form.price === '' || Number.isNaN(price) || price <= 0)
    e.price = 'Price must be greater than 0';

  const qty = Number(form.quantity);
  if (form.quantity === '' || Number.isNaN(qty) || qty < 1)
    e.quantity = 'Quantity must be at least 1';

  const year = Number(form.publicationYear);
  if (form.publicationYear !== '' && (Number.isNaN(year) || year < 1000 || year > 2100))
    e.publicationYear = 'Enter a valid year';

  return e;
};

export default function BookFormModal({
  open,
  onClose,
  onSubmit,
  initial = null,
  mode = 'create', // create | edit
  submitting = false,
}) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setForm({
        title: initial.title || '',
        author: initial.author || '',
        isbn: initial.isbn || '',
        category: initial.category || 'Software Engineering',
        price: initial.price ?? '',
        quantity: initial.quantity ?? '',
        description: initial.description || '',
        coverUrl: initial.coverUrl || '',
        publisher: initial.publisher || '',
        publicationYear: initial.publicationYear || '',
        language: initial.language || 'English',
      });
    } else {
      setForm(EMPTY);
    }
    setErrors({});
    setFormError('');
  }, [open, initial]);

  const setField = (k) => (e) => {
    setForm((p) => ({ ...p, [k]: e.target.value }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined }));
    if (formError) setFormError('');
  };

  const handleSubmit = async () => {
    setFormError('');
    const v = validate(form);
    if (Object.keys(v).length) {
      setErrors(v);
      return;
    }
    try {
      await onSubmit({
        ...form,
        price: Number(form.price),
        quantity: Number(form.quantity),
        publicationYear: form.publicationYear ? Number(form.publicationYear) : null,
      });
    } catch (err) {
      setFormError(err.message || 'Failed to save');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'create' ? 'Add New Book' : 'Edit Book'}
      size="lg"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Saving...' : mode === 'create' ? 'Create Book' : 'Save Changes'}
          </button>
        </>
      }
    >
      {formError && (
        <div className="alert-inline alert-danger d-flex align-items-center gap-2">
          <FiAlertCircle size={16} />
          <span>{formError}</span>
        </div>
      )}

      <div className="form-grid-2">
        <div className="form-field">
          <label className="form-label-sm">Title *</label>
          <input
            className={`form-control ${errors.title ? 'is-invalid' : ''}`}
            value={form.title}
            onChange={setField('title')}
            placeholder="e.g. Clean Code"
          />
          {errors.title && <div className="field-error">{errors.title}</div>}
        </div>

        <div className="form-field">
          <label className="form-label-sm">Author *</label>
          <input
            className={`form-control ${errors.author ? 'is-invalid' : ''}`}
            value={form.author}
            onChange={setField('author')}
            placeholder="e.g. Robert C. Martin"
          />
          {errors.author && <div className="field-error">{errors.author}</div>}
        </div>

        <div className="form-field">
          <label className="form-label-sm">ISBN *</label>
          <input
            className={`form-control ${errors.isbn ? 'is-invalid' : ''}`}
            value={form.isbn}
            onChange={setField('isbn')}
            placeholder="13-digit ISBN"
          />
          {errors.isbn && <div className="field-error">{errors.isbn}</div>}
        </div>

        <div className="form-field">
          <label className="form-label-sm">Category *</label>
          <select className="form-select" value={form.category} onChange={setField('category')}>
            {mockCategories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          {errors.category && <div className="field-error">{errors.category}</div>}
        </div>

        <div className="form-field">
          <label className="form-label-sm">Price (₹) *</label>
          <input
            type="number"
            className={`form-control ${errors.price ? 'is-invalid' : ''}`}
            value={form.price}
            onChange={setField('price')}
            min="1"
          />
          {errors.price && <div className="field-error">{errors.price}</div>}
        </div>

        <div className="form-field">
          <label className="form-label-sm">Quantity *</label>
          <input
            type="number"
            className={`form-control ${errors.quantity ? 'is-invalid' : ''}`}
            value={form.quantity}
            onChange={setField('quantity')}
            min="1"
          />
          {errors.quantity && <div className="field-error">{errors.quantity}</div>}
          {mode === 'edit' && initial && (
            <div className="field-hint">
              Currently available: {initial.availableQty} of {initial.quantity}
            </div>
          )}
        </div>

        <div className="form-field">
          <label className="form-label-sm">Publisher</label>
          <input
            className="form-control"
            value={form.publisher}
            onChange={setField('publisher')}
          />
        </div>

        <div className="form-field">
          <label className="form-label-sm">Publication Year</label>
          <input
            type="number"
            className={`form-control ${errors.publicationYear ? 'is-invalid' : ''}`}
            value={form.publicationYear}
            onChange={setField('publicationYear')}
          />
          {errors.publicationYear && <div className="field-error">{errors.publicationYear}</div>}
        </div>

        <div className="form-field">
          <label className="form-label-sm">Language</label>
          <input
            className="form-control"
            value={form.language}
            onChange={setField('language')}
          />
        </div>

        <div className="form-field">
          <label className="form-label-sm">Cover URL</label>
          <input
            className="form-control"
            value={form.coverUrl}
            onChange={setField('coverUrl')}
            placeholder="https://..."
          />
        </div>
      </div>

      <div className="form-field mt-3">
        <label className="form-label-sm">Description</label>
        <textarea
          className="form-control"
          rows="3"
          value={form.description}
          onChange={setField('description')}
        />
      </div>
    </Modal>
  );
}