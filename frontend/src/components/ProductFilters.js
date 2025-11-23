import React, { useState } from 'react';
import api from '../api';

const ProductFilters = ({
  search,
  onSearchChange,
  categories,
  selectedCategory,
  onCategoryChange,
  onProductCreated
}) => {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    unit: '',
    category: '',
    brand: '',
    stock: 0,
    status: ''
  });
  const [creating, setCreating] = useState(false);

  const handleInputChange = e => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCreate = async e => {
    e.preventDefault();
    try {
      setCreating(true);
      const payload = {
        ...formData,
        stock: parseInt(formData.stock, 10) || 0
      };
      const res = await api.post('/products', payload);
      onProductCreated(res.data);
      setFormData({
        name: '',
        unit: '',
        category: '',
        brand: '',
        stock: 0,
        status: ''
      });
      setShowForm(false);
    } catch (err) {
      console.error('Failed to create product', err);
      alert('Failed to create product. Check console for details.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="filters-container">
      <div className="filters-main">
        <input
          type="text"
          placeholder="Search by product name..."
          value={search}
          onChange={e => onSearchChange(e.target.value)}
          className="input search-input"
        />

        <select
          value={selectedCategory}
          onChange={e => onCategoryChange(e.target.value)}
          className="input select-input"
        >
          {categories.map(cat => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <button
          className="btn primary"
          onClick={() => setShowForm(prev => !prev)}
        >
          {showForm ? 'Close' : 'Add New Product'}
        </button>
      </div>

      {showForm && (
        <form className="product-form" onSubmit={handleCreate}>
          <div className="form-row">
            <input
              className="input"
              name="name"
              placeholder="Name"
              value={formData.name}
              onChange={handleInputChange}
              required
            />
            <input
              className="input"
              name="unit"
              placeholder="Unit (e.g. pcs, kg)"
              value={formData.unit}
              onChange={handleInputChange}
            />
          </div>
          <div className="form-row">
            <input
              className="input"
              name="category"
              placeholder="Category"
              value={formData.category}
              onChange={handleInputChange}
            />
            <input
              className="input"
              name="brand"
              placeholder="Brand"
              value={formData.brand}
              onChange={handleInputChange}
            />
          </div>
          <div className="form-row">
            <input
              className="input"
              name="stock"
              type="number"
              min="0"
              placeholder="Stock"
              value={formData.stock}
              onChange={handleInputChange}
            />
            <input
              className="input"
              name="status"
              placeholder="Status"
              value={formData.status}
              onChange={handleInputChange}
            />
          </div>
          <button className="btn primary" type="submit" disabled={creating}>
            {creating ? 'Saving...' : 'Save Product'}
          </button>
        </form>
      )}
    </div>
  );
};

export default ProductFilters;
