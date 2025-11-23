import React, { useEffect, useState } from 'react';
import api from './api';
import ProductFilters from './components/ProductFilters';
import ProductTable from './components/ProductTable';
import InventoryHistorySidebar from './components/InventoryHistorySidebar';
import ImportExportControls from './components/ImportExportControls';

const App = () => {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (selectedCategory && selectedCategory !== 'All') {
        params.category = selectedCategory;
      }
      const res = await api.get('/products', { params });
      setProducts(res.data.data || []);
    } catch (err) {
      console.error(err);
      setError('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = async value => {
    setSearch(value);
    try {
      setLoading(true);
      const res = await api.get('/products/search', {
        params: { name: value }
      });
      setProducts(res.data.data || []);
    } catch (err) {
      console.error(err);
      setError('Failed to search products');
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryChange = value => {
    setSelectedCategory(value);
  };

  useEffect(() => {
    fetchProducts();
  }, [selectedCategory]);

  const handleProductUpdated = updatedProduct => {
    setProducts(prev =>
      prev.map(p => (p.id === updatedProduct.id ? updatedProduct : p))
    );
  };

  const handleProductDeleted = id => {
    setProducts(prev => prev.filter(p => p.id !== id));
  };

  const handleProductCreated = newProduct => {
    setProducts(prev => [...prev, newProduct]);
  };

  const categories = ['All', ...Array.from(new Set(products.map(p => p.category).filter(Boolean)))];

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Inventory Management</h1>
      </header>

      <main className="app-main">
        <div className="top-bar">
          <ProductFilters
            search={search}
            onSearchChange={handleSearchChange}
            categories={categories}
            selectedCategory={selectedCategory}
            onCategoryChange={handleCategoryChange}
            onProductCreated={handleProductCreated}
          />
          <ImportExportControls onImported={fetchProducts} />
        </div>

        {loading && <div className="status-message">Loading...</div>}
        {error && <div className="status-message error">{error}</div>}

        <ProductTable
          products={products}
          onProductUpdated={handleProductUpdated}
          onProductDeleted={handleProductDeleted}
          onViewHistory={setSelectedProduct}
        />

        {selectedProduct && (
          <InventoryHistorySidebar
            product={selectedProduct}
            onClose={() => setSelectedProduct(null)}
          />
        )}
      </main>
    </div>
  );
};

export default App;
