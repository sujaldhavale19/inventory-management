import React, { useState } from 'react';
import api from '../api';

const ProductRow = ({ product, onProductUpdated, onProductDeleted, onViewHistory }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [localData, setLocalData] = useState({ ...product });
  const [saving, setSaving] = useState(false);

  const handleChange = e => {
    const { name, value } = e.target;
    setLocalData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = {
        ...localData,
        stock: parseInt(localData.stock, 10) || 0,
        userInfo: 'demo-user'
      };
      const res = await api.put(`/products/${product.id}`, payload);
      onProductUpdated(res.data);
      setIsEditing(false);
    } catch (err) {
      console.error('Failed to update product', err);
      alert('Failed to update product. Check console for details.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this product?')) return;
    try {
      await api.delete(`/products/${product.id}`);
      onProductDeleted(product.id);
    } catch (err) {
      console.error('Failed to delete product', err);
      alert('Failed to delete product. Check console for details.');
    }
  };

  const stock = Number(localData.stock);
  const statusLabel = stock === 0 ? 'Out of Stock' : 'In Stock';
  const statusClass = stock === 0 ? 'status-badge out' : 'status-badge in';

  return (
    <tr>
      <td>
        {isEditing ? (
          <input
            className="input inline-input"
            name="name"
            value={localData.name}
            onChange={handleChange}
          />
        ) : (
          product.name
        )}
      </td>
      <td>
        {isEditing ? (
          <input
            className="input inline-input"
            name="unit"
            value={localData.unit || ''}
            onChange={handleChange}
          />
        ) : (
          product.unit || '-'
        )}
      </td>
      <td>
        {isEditing ? (
          <input
            className="input inline-input"
            name="category"
            value={localData.category || ''}
            onChange={handleChange}
          />
        ) : (
          product.category || '-'
        )}
      </td>
      <td>
        {isEditing ? (
          <input
            className="input inline-input"
            name="brand"
            value={localData.brand || ''}
            onChange={handleChange}
          />
        ) : (
          product.brand || '-'
        )}
      </td>
      <td>
        {isEditing ? (
          <input
            className="input inline-input"
            type="number"
            min="0"
            name="stock"
            value={localData.stock}
            onChange={handleChange}
          />
        ) : (
          product.stock
        )}
      </td>
      <td>
        {isEditing ? (
          <input
            className="input inline-input"
            name="status"
            value={localData.status || ''}
            onChange={handleChange}
          />
        ) : (
          <span className={statusClass}>{statusLabel}</span>
        )}
      </td>
      <td className="actions-cell">
        {isEditing ? (
          <>
            <button className="btn small primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </button>
            <button
              className="btn small"
              onClick={() => {
                setLocalData({ ...product });
                setIsEditing(false);
              }}
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <button className="btn small" onClick={() => setIsEditing(true)}>
              Edit
            </button>
            <button className="btn small danger" onClick={handleDelete}>
              Delete
            </button>
            <button className="btn small" onClick={() => onViewHistory(product)}>
              History
            </button>
          </>
        )}
      </td>
    </tr>
  );
};

export default ProductRow;
